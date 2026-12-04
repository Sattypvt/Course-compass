import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const DAILY_LIMIT = 50;
const GEMINI_TIMEOUT_MS = 20_000;
const MAX_MESSAGE_CHARS = 4000;
const MAX_HISTORY_MESSAGES = 20;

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
  if (start === -1 || end <= start) throw new Error("No JSON found in AI response");
  return JSON.parse(candidate.slice(start, end + 1));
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
      conversation_id?: unknown;
      message?: unknown;
    };

    const message = typeof raw.message === "string" ? raw.message.trim().slice(0, MAX_MESSAGE_CHARS) : "";
    if (!message) return jsonResponse({ error: "Message is required" }, 400);

    const conversationId = typeof raw.conversation_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.conversation_id)
      ? raw.conversation_id
      : null;

    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await serviceClient
      .from("ai_usage")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("feature", "mentor")
      .gte("created_at", since);
    if (countError) return jsonResponse({ error: "Could not verify usage limits" }, 500);
    if ((count ?? 0) >= DAILY_LIMIT) {
      return jsonResponse({ error: "Daily AI mentor limit reached. Please try again tomorrow." }, 429);
    }

    const geminiKey = Deno.env.get("GEMINI_API_KEY");
    if (!geminiKey) return jsonResponse({ error: "AI service not configured", fallback: true }, 503);

    // Verify conversation ownership if provided
    if (conversationId) {
      const { data: conv, error: convError } = await serviceClient
        .from("chat_conversations")
        .select("id")
        .eq("id", conversationId)
        .eq("user_id", userId)
        .maybeSingle();
      if (convError || !conv) return jsonResponse({ error: "Conversation not found" }, 404);
    }

    // Build user context from profile and progress (private to this user)
    const [profileRes, prefsRes, progressRes, roadmapRes] = await Promise.all([
      serviceClient.from("profiles").select("full_name, education_level, field_of_interest, skills, career_goal").eq("id", userId).maybeSingle(),
      serviceClient.from("user_preferences").select("education_level, learning_style, budget, available_time").eq("user_id", userId).maybeSingle(),
      serviceClient.from("roadmap_progress").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("completed", true),
      serviceClient.from("ai_roadmaps").select("target_career").eq("user_id", userId).order("created_at", { ascending: false }).limit(3),
    ]);

    const p = profileRes.data;
    const prefs = prefsRes.data;
    const contextLines = [
      p?.full_name ? `Name: ${p.full_name}` : "",
      p?.education_level ? `Education: ${p.education_level}` : "",
      Array.isArray(p?.field_of_interest) && p.field_of_interest.length ? `Interests: ${p.field_of_interest.join(", ")}` : "",
      Array.isArray(p?.skills) && p.skills.length ? `Skills: ${p.skills.join(", ")}` : "",
      p?.career_goal ? `Career goal: ${p.career_goal}` : "",
      prefs?.learning_style ? `Learning style: ${prefs.learning_style}` : "",
      prefs?.budget ? `Budget: ${prefs.budget}` : "",
      typeof progressRes.count === "number" ? `Completed roadmap stages: ${progressRes.count}` : "",
      Array.isArray(roadmapRes.data) && roadmapRes.data.length
        ? `Active roadmaps: ${roadmapRes.data.map((r) => r.target_career).join(", ")}`
        : "",
    ].filter(Boolean).join("\n");

    // Fetch recent history for continuity (only for this user's conversation)
    let historyText = "";
    if (conversationId) {
      const { data: history } = await serviceClient
        .from("chat_messages")
        .select("role, content")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: false })
        .limit(MAX_HISTORY_MESSAGES);
      if (history) {
        historyText = (history as { role: string; content: string }[])
          .reverse()
          .map((m) => `${m.role === "user" ? "Student" : "Mentor"}: ${m.content.slice(0, 1000)}`)
          .join("\n");
      }
    }

    const systemPrompt = `You are "Course Compass AI", a friendly, knowledgeable career mentor for students and career switchers, part of the Course Compass learning platform.

STUDENT CONTEXT (private to this student):
${contextLines || "No profile information available yet."}

${historyText ? `RECENT CONVERSATION:\n${historyText}\n` : ""}
Guidelines:
- Be encouraging but honest; give concrete, actionable advice.
- When suggesting skills to learn, mention free resources where possible (with URLs when you know them).
- Keep answers focused and reasonably concise (under ~300 words unless asked for depth).
- If asked about something unrelated to careers, learning, or skills, gently redirect.
- Never invent job listings, course offerings, or platform features that were not described here.
- Format with short paragraphs or bullet lists for readability.`;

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
            contents: [{ parts: [{ text: `${systemPrompt}\n\nStudent's new message: ${message}` }] }],
            generationConfig: { temperature: 0.6, maxOutputTokens: 1024 },
          }),
          signal: controller.signal,
        },
      );
    } finally {
      clearTimeout(timeout);
    }

    if (!geminiRes.ok) {
      let detail = "AI service error";
      if (geminiRes.status === 429) detail = "AI rate limited";
      else if (geminiRes.status === 400) detail = "AI request rejected (check GEMINI_API_KEY)";
      else if (geminiRes.status === 401 || geminiRes.status === 403) detail = "AI key unauthorized";
      else if (geminiRes.status === 404) detail = "AI model not found";
      const bodyText = await geminiRes.text().catch(() => "");
      const snippet = bodyText.slice(0, 200);
      console.error("Gemini error", geminiRes.status, snippet);
      return jsonResponse({ error: detail, fallback: true, ai_status: geminiRes.status, ai_detail: snippet }, 502);
    }

    const geminiData = await geminiRes.json();
    const replyText: string | undefined = geminiData?.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text ?? "")
      .join("");
    if (!replyText) return jsonResponse({ error: "Empty AI response", fallback: true }, 502);

    // Persist messages + conversation title (server-side, service role)
    let convId = conversationId;
    let conversationTitle: string | null = null;
    if (!convId) {
      // Derive a short title from the first user message
      conversationTitle = message.slice(0, 60) + (message.length > 60 ? "…" : "");
      const { data: newConv, error: convInsertError } = await serviceClient
        .from("chat_conversations")
        .insert({ user_id: userId, title: conversationTitle })
        .select("id, title")
        .single();
      if (convInsertError || !newConv) {
        return jsonResponse({ error: "Could not start conversation" }, 500);
      }
      convId = newConv.id;
      conversationTitle = newConv.title;
    }

    const { error: msgError } = await serviceClient.from("chat_messages").insert([
      { conversation_id: convId, role: "user", content: message },
      { conversation_id: convId, role: "assistant", content: replyText.slice(0, 8000) },
    ]);
    if (msgError) return jsonResponse({ error: "Could not save conversation" }, 500);

    await serviceClient
      .from("chat_conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", convId);

    EdgeRuntime.waitUntil(
      serviceClient.from("ai_usage").insert({ user_id: userId, feature: "mentor" })
    );

    return jsonResponse(
      {
        conversation_id: convId,
        conversation_title: conversationTitle,
        reply: replyText,
        source: "ai",
      },
      200
    );
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return jsonResponse({ error: "AI request timed out", fallback: true }, 504);
    }
    return jsonResponse({ error: "Unexpected server error", fallback: true }, 500);
  }
});

// extractJson kept for symmetry with other functions; chat returns plain text
void extractJson;
