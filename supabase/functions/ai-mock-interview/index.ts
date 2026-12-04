import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const DAILY_LIMIT = 10;
const GEMINI_TIMEOUT_MS = 25_000;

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

const VALID_DIFFICULTIES = new Set(["beginner", "intermediate", "advanced"]);
const VALID_CATEGORIES = new Set(["technical", "hr", "behavioral"]);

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
      target_role?: unknown;
      difficulty?: unknown;
      interview_id?: unknown;
      question_id?: unknown;
      answer_text?: unknown;
      current_skills?: unknown;
    };

    const action = typeof raw.action === "string" ? raw.action : "";
    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // ---- Rate limit ----
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await serviceClient
      .from("ai_usage")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("feature", "interview")
      .gte("created_at", since);
    if (countError) return jsonResponse({ error: "Could not verify usage limits" }, 500);
    if ((count ?? 0) >= DAILY_LIMIT) {
      return jsonResponse({ error: "Daily interview limit reached. Please try again tomorrow." }, 429);
    }

    const geminiKey = Deno.env.get("GEMINI_API_KEY");
    if (!geminiKey) return jsonResponse({ error: "AI service not configured", fallback: true }, 503);

    // ---- ACTION: generate_questions ----
    if (action === "generate_questions") {
      const targetRole = typeof raw.target_role === "string" ? raw.target_role.trim().slice(0, 120) : "";
      if (!targetRole) return jsonResponse({ error: "Target role is required" }, 400);
      const difficulty = typeof raw.difficulty === "string" && VALID_DIFFICULTIES.has(raw.difficulty)
        ? raw.difficulty : "intermediate";
      const currentSkills = cleanStringArray(raw.current_skills, 20, 60);

      const { data: profile } = await serviceClient
        .from("profiles")
        .select("education_level, field_of_interest, career_goal")
        .eq("id", userId)
        .maybeSingle();

      const prompt = `You are an expert interviewer. Generate interview questions for a candidate targeting the role: "${targetRole}".

CANDIDATE CONTEXT:
- Difficulty level: ${difficulty}
- Current skills: ${currentSkills.join(", ") || "not specified"}
- Education: ${profile?.education_level || "not specified"}
- Career goal: ${profile?.career_goal || "not specified"}

Respond with ONLY valid JSON (no extra text) in exactly this shape:
{
  "questions": [
    { "question_text": "<the interview question>", "category": "<technical|hr|behavioral>", "difficulty": "${difficulty}" }
  ]
}
Rules: Generate 5 questions — 3 technical, 1 behavioral, 1 HR/general. Make them realistic and specific to the role. Keep each question under 200 characters.`;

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

      const parsed = extractJson(text) as { questions?: unknown };
      const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions : [];
      const questions = rawQuestions
        .filter((q): q is Record<string, unknown> => typeof q === "object" && q !== null)
        .slice(0, 8)
        .map((q, i) => ({
          question_text: typeof q.question_text === "string" ? q.question_text.trim().slice(0, 500) : "",
          category: typeof q.category === "string" && VALID_CATEGORIES.has(q.category) ? q.category : i < 3 ? "technical" : i === 3 ? "behavioral" : "hr",
          difficulty,
        }))
        .filter((q) => q.question_text);

      if (questions.length === 0) return jsonResponse({ error: "AI returned no valid questions", fallback: true }, 502);

      const { data: interview, error: interviewError } = await serviceClient
        .from("mock_interviews")
        .insert({ user_id: userId, target_role: targetRole, difficulty, status: "in_progress" })
        .select("id")
        .single();
      if (interviewError || !interview) return jsonResponse({ error: "Could not create interview" }, 500);

      const questionRows = questions.map((q, i) => ({
        interview_id: (interview as { id: string }).id,
        question_order: i + 1,
        question_text: q.question_text,
        category: q.category,
        difficulty: q.difficulty,
      }));
      const { error: qError } = await serviceClient.from("interview_questions").insert(questionRows);
      if (qError) return jsonResponse({ error: "Could not save questions" }, 500);

      EdgeRuntime.waitUntil(serviceClient.from("ai_usage").insert({ user_id: userId, feature: "interview" }));

      return jsonResponse({
        interview_id: (interview as { id: string }).id,
        questions,
        source: "ai",
      }, 200);
    }

    // ---- ACTION: evaluate_answer ----
    if (action === "evaluate_answer") {
      const interviewId = typeof raw.interview_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.interview_id) ? raw.interview_id : null;
      const questionId = typeof raw.question_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.question_id) ? raw.question_id : null;
      const answerText = typeof raw.answer_text === "string" ? raw.answer_text.trim().slice(0, 5000) : "";
      if (!interviewId || !questionId) return jsonResponse({ error: "Interview ID and question ID are required" }, 400);
      if (!answerText) return jsonResponse({ error: "Answer text is required" }, 400);

      const { data: question } = await serviceClient
        .from("interview_questions")
        .select("question_text, category, difficulty, interview:mock_interviews(target_role)")
        .eq("id", questionId)
        .maybeSingle();
      if (!question) return jsonResponse({ error: "Question not found" }, 404);

      const targetRole = (question.interview as { target_role?: string })?.target_role ?? "the role";

      const prompt = `You are an expert interview evaluator. Assess the candidate's answer to an interview question.

TARGET ROLE: ${targetRole}
QUESTION: ${(question as { question_text: string }).question_text}
CATEGORY: ${(question as { category: string }).category}
DIFFICULTY: ${(question as { difficulty: string }).difficulty}
CANDIDATE'S ANSWER: ${answerText}

Respond with ONLY valid JSON (no extra text) in exactly this shape:
{
  "score": <0-100 integer based on relevance, clarity, and technical accuracy>,
  "feedback": "<constructive feedback, 2-4 sentences>",
  "improved_answer": "<a model answer that demonstrates what a strong response looks like, under 300 words>",
  "strengths": ["<what the candidate did well>"],
  "improvements": ["<specific areas to improve>"]
}
Rules: Be fair but rigorous. 2-4 strengths, 2-4 improvements.`;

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

      const parsed = extractJson(text) as Record<string, unknown>;
      const score = typeof parsed.score === "number" ? Math.min(Math.max(Math.round(parsed.score), 0), 100) : 50;
      const feedback = typeof parsed.feedback === "string" ? parsed.feedback.trim().slice(0, 1000) : "";
      const improvedAnswer = typeof parsed.improved_answer === "string" ? parsed.improved_answer.trim().slice(0, 2000) : "";
      const strengths = cleanStringArray(parsed.strengths, 5);
      const improvements = cleanStringArray(parsed.improvements, 5);

      const { data: saved, error: saveError } = await serviceClient
        .from("interview_answers")
        .insert({
          question_id: questionId,
          interview_id: interviewId,
          answer_text: answerText,
          score,
          feedback,
          improved_answer: improvedAnswer,
          strengths,
          improvements,
        })
        .select("id")
        .single();
      if (saveError || !saved) return jsonResponse({ error: "Could not save answer" }, 500);

      EdgeRuntime.waitUntil(serviceClient.from("ai_usage").insert({ user_id: userId, feature: "interview" }));

      return jsonResponse({
        answer_id: (saved as { id: string }).id,
        score,
        feedback,
        improved_answer: improvedAnswer,
        strengths,
        improvements,
        source: "ai",
      }, 200);
    }

    // ---- ACTION: generate_summary ----
    if (action === "generate_summary") {
      const interviewId = typeof raw.interview_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.interview_id) ? raw.interview_id : null;
      if (!interviewId) return jsonResponse({ error: "Interview ID is required" }, 400);

      const { data: interview } = await serviceClient
        .from("mock_interviews")
        .select("target_role, difficulty")
        .eq("id", interviewId)
        .maybeSingle();
      if (!interview) return jsonResponse({ error: "Interview not found" }, 404);

      const { data: questions } = await serviceClient
        .from("interview_questions")
        .select("id, question_text, category, answer:interview_answers(score, feedback)")
        .eq("interview_id", interviewId)
        .order("question_order", { ascending: true });

      if (!questions || !Array.isArray(questions) || questions.length === 0) {
        return jsonResponse({ error: "No questions found for this interview" }, 400);
      }

      const answered = (questions as { id: string; question_text: string; category: string; answer: { score: number; feedback: string } | null }[])
        .filter((q) => q.answer);
      if (answered.length === 0) return jsonResponse({ error: "No answers to summarize" }, 400);

      const summaryInput = answered
        .map((q) => `Q: ${q.question_text}\nScore: ${q.answer!.score}\nFeedback: ${q.answer!.feedback}`)
        .join("\n\n");

      const prompt = `You are an interview coach. Summarize the candidate's mock interview performance.

TARGET ROLE: ${(interview as { target_role: string }).target_role}
DIFFICULTY: ${(interview as { difficulty: string }).difficulty}

INTERVIEW RESULTS:
${summaryInput}

Respond with ONLY valid JSON (no extra text) in exactly this shape:
{
  "overall_score": <0-100 integer weighted average>,
  "overall_feedback": "<3-5 sentence summary of performance, key strengths, and top areas to work on>"
}`;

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
              generationConfig: { temperature: 0.5, maxOutputTokens: 1024 },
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

      const parsed = extractJson(text) as Record<string, unknown>;
      const overallScore = typeof parsed.overall_score === "number" ? Math.min(Math.max(Math.round(parsed.overall_score), 0), 100) : 50;
      const overallFeedback = typeof parsed.overall_feedback === "string" ? parsed.overall_feedback.trim().slice(0, 2000) : "";

      await serviceClient
        .from("mock_interviews")
        .update({ status: "completed", overall_score: overallScore, overall_feedback: overallFeedback, completed_at: new Date().toISOString() })
        .eq("id", interviewId);

      EdgeRuntime.waitUntil(serviceClient.from("ai_usage").insert({ user_id: userId, feature: "interview" }));

      return jsonResponse({
        interview_id: interviewId,
        overall_score: overallScore,
        overall_feedback: overallFeedback,
        source: "ai",
      }, 200);
    }

    return jsonResponse({ error: "Unknown action. Use generate_questions, evaluate_answer, or generate_summary." }, 400);
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return jsonResponse({ error: "AI request timed out", fallback: true }, 504);
    }
    return jsonResponse({ error: "Unexpected server error", fallback: true }, 500);
  }
});
