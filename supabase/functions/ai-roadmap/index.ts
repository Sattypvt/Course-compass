import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const DAILY_LIMIT = 10;
const GEMINI_TIMEOUT_MS = 20_000;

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

function cleanStringArray(value: unknown, maxItems: number, maxLen = 200): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim())
    .filter((v) => v.length > 0 && v.length <= maxLen)
    .slice(0, maxItems);
}

interface Milestone {
  stage_order: number;
  stage_title: string;
  description: string;
  skills: string[];
  projects: string[];
  resources: string[];
  certifications: string[];
  portfolio_suggestions: string[];
  estimated_duration: string;
  completed: boolean;
  completed_at: null;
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
    const raw = (body ?? {}) as { target_career?: unknown; current_skills?: unknown; weekly_hours?: unknown };
    const targetCareer = typeof raw.target_career === "string" ? raw.target_career.trim().slice(0, 120) : "";
    const currentSkills = cleanStringArray(raw.current_skills, 40, 60);
    const weeklyHours = typeof raw.weekly_hours === "number" && raw.weekly_hours > 0 && raw.weekly_hours <= 60
      ? Math.round(raw.weekly_hours)
      : null;
    if (!targetCareer) return jsonResponse({ error: "Target career is required" }, 400);

    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await serviceClient
      .from("ai_usage")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("feature", "roadmap")
      .gte("created_at", since);
    if (countError) return jsonResponse({ error: "Could not verify usage limits" }, 500);
    if ((count ?? 0) >= DAILY_LIMIT) {
      return jsonResponse({ error: "Daily roadmap generation limit reached. Please try again tomorrow." }, 429);
    }

    const geminiKey = Deno.env.get("GEMINI_API_KEY");
    if (!geminiKey) return jsonResponse({ error: "AI service not configured", fallback: true }, 503);

    const prompt = `You are a career roadmap planner. Create a beginner-to-advanced learning roadmap for the target career below.

TARGET CAREER: ${targetCareer}
CURRENT SKILLS: ${currentSkills.join(", ") || "none listed"}
STUDY TIME: ${weeklyHours ? `${weeklyHours} hours per week` : "unspecified"}

Respond with ONLY valid JSON (no extra text) in exactly this shape:
{
  "summary": "<2-3 sentence overview of this person's path to the career, referencing their current skills>",
  "estimated_timeline": "<e.g. '6-9 months at 10 hrs/week'>",
  "milestones": [
    {
      "stage_title": "<stage name, e.g. 'Foundations'>",
      "description": "<2-3 sentences: what to master in this stage and why it matters>",
      "skills": ["<skills to gain>"],
      "projects": ["<1-2 practical project ideas with brief detail>"],
      "resources": ["<free resource name + URL, e.g. 'freeCodeCamp - https://www.freecodecamp.org'>"],
      "certifications": ["<relevant certification if any>"],
      "portfolio_suggestions": ["<what to add to the portfolio from this stage>"],
      "estimated_duration": "<e.g. '4-6 weeks'>"
    }
  ]
}
Rules: 4-6 milestones ordered beginner to advanced. Prefer free resources with real URLs. Skip certifications the person already has evidence of via current skills. Keep arrays to 3-5 items each.`;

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
            generationConfig: { temperature: 0.5, maxOutputTokens: 3072 },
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
      console.error("Gemini error", geminiRes.status, bodyText.slice(0, 200));
      return jsonResponse({ error: detail, fallback: true, ai_status: geminiRes.status, ai_detail: bodyText.slice(0, 200) }, 502);
    }

    const geminiData = await geminiRes.json();
    const text: string | undefined = geminiData?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text ?? "")
      .join("");
    if (!text) return jsonResponse({ error: "Empty AI response", fallback: true }, 502);

    const parsed = extractJson(text) as {
      summary?: unknown;
      estimated_timeline?: unknown;
      milestones?: unknown;
    };

    const rawMilestones = Array.isArray(parsed.milestones) ? parsed.milestones : [];
    const milestones: Milestone[] = rawMilestones
      .filter((m): m is Record<string, unknown> => typeof m === "object" && m !== null)
      .slice(0, 8)
      .map((m, i) => ({
        stage_order: i + 1,
        stage_title: typeof m.stage_title === "string" ? m.stage_title.trim().slice(0, 120) || `Stage ${i + 1}` : `Stage ${i + 1}`,
        description: typeof m.description === "string" ? m.description.trim().slice(0, 1000) : "",
        skills: cleanStringArray(m.skills, 6),
        projects: cleanStringArray(m.projects, 4, 300),
        resources: cleanStringArray(m.resources, 6, 300),
        certifications: cleanStringArray(m.certifications, 4),
        portfolio_suggestions: cleanStringArray(m.portfolio_suggestions, 4, 300),
        estimated_duration: typeof m.estimated_duration === "string" ? m.estimated_duration.trim().slice(0, 60) : "",
        completed: false,
        completed_at: null,
      }));

    if (milestones.length === 0) {
      return jsonResponse({ error: "AI returned no valid milestones", fallback: true }, 502);
    }

    const { data: roadmap, error: insertError } = await serviceClient
      .from("ai_roadmaps")
      .insert({
        user_id: userId,
        target_career: targetCareer,
        current_skills: currentSkills,
        summary: typeof parsed.summary === "string" ? parsed.summary.trim().slice(0, 1500) : "",
        estimated_timeline: typeof parsed.estimated_timeline === "string" ? parsed.estimated_timeline.trim().slice(0, 120) : "",
      })
      .select("id")
      .single();

    if (insertError || !roadmap) {
      return jsonResponse({ error: "Could not save roadmap" }, 500);
    }

    const rows = milestones.map((m) => ({ ...m, roadmap_id: roadmap.id }));
    const { error: milestoneError } = await serviceClient
      .from("ai_roadmap_milestones")
      .insert(rows);

    if (milestoneError) {
      return jsonResponse({ error: "Could not save roadmap milestones" }, 500);
    }

    EdgeRuntime.waitUntil(
      serviceClient.from("ai_usage").insert({ user_id: userId, feature: "roadmap" })
    );

    return jsonResponse(
      {
        roadmap_id: roadmap.id,
        target_career: targetCareer,
        summary: typeof parsed.summary === "string" ? parsed.summary : "",
        estimated_timeline: typeof parsed.estimated_timeline === "string" ? parsed.estimated_timeline : "",
        milestones,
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
