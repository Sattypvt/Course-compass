import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const DAILY_LIMIT = 15;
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
  if (start === -1 || end === -1 || end <= start) throw new Error("No JSON found in AI response");
  return JSON.parse(candidate.slice(start, end + 1));
}

function cleanStringArray(value: unknown, maxItems: number, maxLen = 100): string[] {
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
    const raw = (body ?? {}) as { target_career?: unknown; current_skills?: unknown };
    const targetCareer = typeof raw.target_career === "string" ? raw.target_career.trim().slice(0, 120) : "";
    if (!targetCareer) return jsonResponse({ error: "Target career is required" }, 400);
    const currentSkills = cleanStringArray(raw.current_skills, 40, 60);

    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await serviceClient
      .from("ai_usage")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("feature", "skill_gap")
      .gte("created_at", since);
    if (countError) return jsonResponse({ error: "Could not verify usage limits" }, 500);
    if ((count ?? 0) >= DAILY_LIMIT) {
      return jsonResponse({ error: "Daily skill gap analysis limit reached. Please try again tomorrow." }, 429);
    }

    const geminiKey = Deno.env.get("GEMINI_API_KEY");
    if (!geminiKey) return jsonResponse({ error: "AI service not configured", fallback: true }, 503);

    const { data: courses } = await serviceClient
      .from("courses")
      .select("title,skills,category")
      .limit(100);
    const courseCatalog = (courses ?? [])
      .map((c) => `- ${c.title} | skills: ${Array.isArray(c.skills) ? c.skills.join(", ") : ""} | category: ${c.category ?? "n/a"}`)
      .join("\n");

    const prompt = `You are a career skill gap analyst. Compare the student's current skills against the requirements for the target career.

TARGET CAREER: ${targetCareer}
STUDENT'S CURRENT SKILLS: ${currentSkills.join(", ") || "none listed"}

AVAILABLE COURSES IN CATALOG:
${courseCatalog || "No courses in catalog"}

Respond with ONLY valid JSON (no extra text) in exactly this shape:
{
  "required_skills": ["<all skills typically required for this career>"],
  "acquired_skills": ["<skills the student already has that are relevant>"],
  "missing_skills": ["<required skills the student does NOT have>"],
  "priority_skills": ["<top 3-5 missing skills to learn first, ordered by importance>"],
  "recommended_courses": [ { "title": "<exact course title from the catalog above>", "reason": "<which gap it fills>" } ],
  "proficiency_map": { "<skill>": "<none|basic|intermediate|advanced>" }
}
Rules: required_skills should have 8-15 items. proficiency_map should cover ALL required skills with the student's level for each. Only recommend courses that exist in the catalog. 3-6 recommended_courses.`;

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
            generationConfig: { temperature: 0.4, maxOutputTokens: 2048 },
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

    const requiredSkills = cleanStringArray(parsed.required_skills, 20);
    const acquiredSkills = cleanStringArray(parsed.acquired_skills, 20);
    const missingSkills = cleanStringArray(parsed.missing_skills, 20);
    const prioritySkills = cleanStringArray(parsed.priority_skills, 10);
    const proficiencyMap: Record<string, string> = parsed.proficiency_map && typeof parsed.proficiency_map === "object" && !Array.isArray(parsed.proficiency_map)
      ? Object.fromEntries(
          Object.entries(parsed.proficiency_map as Record<string, unknown>)
            .filter(([k, v]) => typeof k === "string" && typeof v === "string")
            .map(([k, v]) => [k.slice(0, 60), (v as string).slice(0, 20)])
            .slice(0, 30)
        )
      : {};

    const rawCourses = Array.isArray(parsed.recommended_courses) ? parsed.recommended_courses : [];
    const recommendedCourses = rawCourses
      .filter((c): c is Record<string, unknown> => typeof c === "object" && c !== null)
      .slice(0, 6)
      .map((c) => ({
        title: typeof c.title === "string" ? c.title.trim().slice(0, 200) : "",
        reason: typeof c.reason === "string" ? c.reason.trim().slice(0, 300) : "",
      }))
      .filter((c) => c.title);

    const { data: saved, error: saveError } = await serviceClient
      .from("skill_assessments")
      .insert({
        user_id: userId,
        target_career: targetCareer,
        current_skills: currentSkills,
        required_skills: requiredSkills,
        acquired_skills: acquiredSkills,
        missing_skills: missingSkills,
        priority_skills: prioritySkills,
        recommended_courses: recommendedCourses,
        proficiency_map: proficiencyMap,
      })
      .select("id")
      .single();

    if (saveError || !saved) return jsonResponse({ error: "Could not save assessment" }, 500);

    EdgeRuntime.waitUntil(serviceClient.from("ai_usage").insert({ user_id: userId, feature: "skill_gap" }));

    return jsonResponse({
      assessment_id: (saved as { id: string }).id,
      target_career: targetCareer,
      current_skills: currentSkills,
      required_skills: requiredSkills,
      acquired_skills: acquiredSkills,
      missing_skills: missingSkills,
      priority_skills: prioritySkills,
      recommended_courses: recommendedCourses,
      proficiency_map: proficiencyMap,
      source: "ai",
    }, 200);
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return jsonResponse({ error: "AI request timed out", fallback: true }, 504);
    }
    return jsonResponse({ error: "Unexpected server error", fallback: true }, 500);
  }
});
