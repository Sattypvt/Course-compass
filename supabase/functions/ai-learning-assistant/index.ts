import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const DAILY_LIMIT = 30;
const GEMINI_TIMEOUT_MS = 20_000;
const VALID_LEVELS = new Set(["beginner", "intermediate", "advanced"]);

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function extractJson(text: string): unknown {
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenceMatch ? fenceMatch[1] : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) throw new Error("No JSON found in AI response");
  return JSON.parse(candidate.slice(start, end + 1));
}

function cleanStringArray(value: unknown, maxItems: number, maxLen = 300): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim())
    .filter((v) => v.length > 0 && v.length <= maxLen)
    .slice(0, maxItems);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: userData } = await supabase.auth.getUser();
    if (!userData?.user) return jsonResponse({ error: "Sign in required" }, 401);
    const userId = userData.user.id;

    const body = await req.json().catch(() => null);
    const raw = (body ?? {}) as {
      action?: unknown;
      topic?: unknown;
      level?: unknown;
      session_id?: unknown;
    };

    const action = typeof raw.action === "string" ? raw.action : "";
    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await serviceClient
      .from("ai_usage")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("feature", "learning")
      .gte("created_at", since);
    if (countError) return jsonResponse({ error: "Could not verify usage limits" }, 500);
    if ((count ?? 0) >= DAILY_LIMIT) {
      return jsonResponse({ error: "Daily learning assistant limit reached. Please try again tomorrow." }, 429);
    }

    const geminiKey = Deno.env.get("GEMINI_API_KEY");
    if (!geminiKey) return jsonResponse({ error: "AI service not configured", fallback: true }, 503);

    // ---- ACTION: explain ----
    if (action === "explain") {
      const topic = typeof raw.topic === "string" ? raw.topic.trim().slice(0, 300) : "";
      if (!topic) return jsonResponse({ error: "Topic is required" }, 400);
      const level = typeof raw.level === "string" && VALID_LEVELS.has(raw.level) ? raw.level : "beginner";

      const { data: profile } = await serviceClient
        .from("profiles")
        .select("skills, field_of_interest")
        .eq("id", userId)
        .maybeSingle();

      const prompt = `You are a patient, expert learning assistant for students. Explain the following concept clearly.

TOPIC: ${topic}
LEVEL: ${level}
STUDENT CONTEXT:
- Existing skills: ${Array.isArray(profile?.skills) ? profile.skills.join(", ") : "none listed"}
- Interests: ${Array.isArray(profile?.field_of_interest) ? profile.field_of_interest.join(", ") : "not specified"}

Provide a clear, structured explanation adapted to the ${level} level. Use analogies, examples, and break down complex ideas. If the topic involves code, include a short code snippet. Keep it under 400 words. Use markdown formatting with headers, bullet points, and code blocks where helpful.`;

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);
      let geminiRes: Response;
      try {
        geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.5, maxOutputTokens: 2048 },
            }),
            signal: controller.signal,
          }
        );
      } finally {
        clearTimeout(timeout);
      }

      if (!geminiRes.ok) {
        const detail = geminiRes.status === 429 ? "AI rate limited" : "AI service error";
        return jsonResponse({ error: detail, fallback: true }, 502);
      }

      const geminiData = await geminiRes.json();
      const text: string | undefined = geminiData?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text ?? "")
        .join("");
      if (!text) return jsonResponse({ error: "Empty AI response", fallback: true }, 502);

      const { data: session, error: sessionError } = await serviceClient
        .from("learning_sessions")
        .insert({ user_id: userId, topic, level, explanation: text.slice(0, 5000) })
        .select("id")
        .single();
      if (sessionError || !session) return jsonResponse({ error: "Could not save session" }, 500);

      EdgeRuntime.waitUntil(serviceClient.from("ai_usage").insert({ user_id: userId, feature: "learning" }));

      return jsonResponse({
        session_id: (session as { id: string }).id,
        topic,
        level,
        explanation: text,
        source: "ai",
      }, 200);
    }

    // ---- ACTION: generate_quiz ----
    if (action === "generate_quiz") {
      const sessionId = typeof raw.session_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.session_id) ? raw.session_id : null;
      if (!sessionId) return jsonResponse({ error: "Session ID is required" }, 400);

      const { data: session } = await serviceClient
        .from("learning_sessions")
        .select("topic, level")
        .eq("id", sessionId)
        .maybeSingle();
      if (!session) return jsonResponse({ error: "Session not found" }, 404);

      const topic = (session as { topic: string }).topic;
      const level = (session as { level: string }).level;

      const prompt = `You are a quiz generator for a learning platform. Create a multiple-choice quiz to test understanding of the following topic.

TOPIC: ${topic}
LEVEL: ${level}

Respond with ONLY valid JSON (no extra text) in exactly this shape:
{
  "quizzes": [
    {
      "question_text": "<a clear question>",
      "options": ["<option A>", "<option B>", "<option C>", "<option D>"],
      "correct_index": <0-3 integer>,
      "explanation": "<why the correct answer is right and others are wrong>"
    }
  ]
}
Rules: Generate exactly 4 questions. Each with exactly 4 options. Make questions progressively challenging. Explanations should be 1-2 sentences.`;

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);
      let geminiRes: Response;
      try {
        geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.6, maxOutputTokens: 2048 },
            }),
            signal: controller.signal,
          }
        );
      } finally {
        clearTimeout(timeout);
      }

      if (!geminiRes.ok) {
        const detail = geminiRes.status === 429 ? "AI rate limited" : "AI service error";
        return jsonResponse({ error: detail, fallback: true }, 502);
      }

      const geminiData = await geminiRes.json();
      const text: string | undefined = geminiData?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text ?? "")
        .join("");
      if (!text) return jsonResponse({ error: "Empty AI response", fallback: true }, 502);

      const parsed = extractJson(text) as { quizzes?: unknown };
      const rawQuizzes = Array.isArray(parsed.quizzes) ? parsed.quizzes : [];
      const quizzes = rawQuizzes
        .filter((q): q is Record<string, unknown> => typeof q === "object" && q !== null)
        .slice(0, 6)
        .map((q) => {
          const options = cleanStringArray(q.options, 4, 200);
          const correctIndex = typeof q.correct_index === "number" ? Math.min(Math.max(Math.round(q.correct_index), 0), options.length - 1) : 0;
          return {
            session_id: sessionId,
            question_text: typeof q.question_text === "string" ? q.question_text.trim().slice(0, 500) : "",
            options,
            correct_index: correctIndex,
            explanation: typeof q.explanation === "string" ? q.explanation.trim().slice(0, 500) : "",
          };
        })
        .filter((q) => q.question_text && q.options.length === 4);

      if (quizzes.length === 0) return jsonResponse({ error: "AI returned no valid quizzes", fallback: true }, 502);

      const { error: quizError } = await serviceClient.from("learning_quizzes").insert(quizzes);
      if (quizError) return jsonResponse({ error: "Could not save quizzes" }, 500);

      EdgeRuntime.waitUntil(serviceClient.from("ai_usage").insert({ user_id: userId, feature: "learning" }));

      return jsonResponse({
        quizzes: quizzes.map((q) => ({
          question_text: q.question_text,
          options: q.options,
          correct_index: q.correct_index,
          explanation: q.explanation,
        })),
        source: "ai",
      }, 200);
    }

    return jsonResponse({ error: "Unknown action. Use explain or generate_quiz." }, 400);
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return jsonResponse({ error: "AI request timed out", fallback: true }, 504);
    }
    return jsonResponse({ error: "Unexpected server error", fallback: true }, 500);
  }
});
