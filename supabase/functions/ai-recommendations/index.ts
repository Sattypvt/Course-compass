import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const DAILY_LIMIT = 20;
const GEMINI_TIMEOUT_MS = 15_000;

interface Prefs {
  education_level?: unknown;
  academic_year?: unknown;
  degree?: unknown;
  field_of_interest?: unknown;
  existing_skills?: unknown;
  learning_style?: unknown;
  career_goal?: unknown;
  budget?: unknown;
  available_time?: unknown;
}

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function cleanStringArray(value: unknown, maxItems: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim())
    .filter((v) => v.length > 0 && v.length <= 100)
    .slice(0, maxItems);
}

function validatePrefs(raw: unknown): Prefs {
  if (typeof raw !== "object" || raw === null) throw new Error("Invalid preferences");
  const p = raw as Prefs;
  const str = (v: unknown, max = 200) =>
    typeof v === "string" ? v.trim().slice(0, max) : "";
  return {
    education_level: str(p.education_level),
    academic_year: str(p.academic_year),
    degree: str(p.degree),
    learning_style: str(p.learning_style),
    career_goal: str(p.career_goal),
    budget: str(p.budget),
    available_time: str(p.available_time),
    field_of_interest: cleanStringArray(p.field_of_interest, 10),
    existing_skills: cleanStringArray(p.existing_skills, 40),
  };
}

function extractJson(text: string): unknown {
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenceMatch ? fenceMatch[1] : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) throw new Error("No JSON found in AI response");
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
    if (!userData?.user) {
      return jsonResponse({ error: "Sign in required" }, 401);
    }
    const userId = userData.user.id;

    const body = await req.json().catch(() => null);
    const prefs = validatePrefs((body as { preferences?: unknown })?.preferences);

    // Rate limit: count today's requests for this feature via service role
    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await serviceClient
      .from("ai_usage")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("feature", "recommendations")
      .gte("created_at", since);

    if (countError) {
      return jsonResponse({ error: "Could not verify usage limits" }, 500);
    }
    if ((count ?? 0) >= DAILY_LIMIT) {
      return jsonResponse(
        { error: "Daily AI recommendation limit reached. Please try again tomorrow." },
        429
      );
    }

    const geminiKey = Deno.env.get("GEMINI_API_KEY");
    if (!geminiKey) {
      return jsonResponse({ error: "AI service not configured", fallback: true }, 503);
    }

    // Fetch courses with service role (public catalog, but reliable server-side read)
    const { data: courses, error: coursesError } = await serviceClient
      .from("courses")
      .select("id,title,description,provider,category,difficulty,duration_hours,price,is_free,skills,rating");
    if (coursesError || !courses) {
      return jsonResponse({ error: "Could not load course catalog" }, 500);
    }

    const catalogSummary = (courses as Record<string, unknown>[])
      .map(
        (c) =>
          `- id: ${c.id} | ${c.title} | provider: ${c.provider ?? "n/a"} | category: ${c.category ?? "n/a"} | difficulty: ${c.difficulty ?? "n/a"} | ${c.duration_hours ?? 0}h | ${c.is_free ? "free" : `$${c.price ?? 0}`} | skills: ${Array.isArray(c.skills) ? (c.skills as string[]).join(", ") : ""}`
      )
      .join("\n");

    const prompt = `You are a course recommendation advisor. Recommend courses from ONLY the catalog below for this student.

STUDENT PROFILE:
- Education level: ${prefs.education_level || "unspecified"}
- Academic year: ${prefs.academic_year || "unspecified"}
- Degree: ${prefs.degree || "unspecified"}
- Fields of interest: ${prefs.field_of_interest?.join(", ") || "unspecified"}
- Existing skills: ${prefs.existing_skills?.join(", ") || "none listed"}
- Preferred learning style: ${prefs.learning_style || "unspecified"}
- Career goal: ${prefs.career_goal || "unspecified"}
- Budget: ${prefs.budget || "unspecified"}
- Available study time: ${prefs.available_time || "unspecified"}

COURSE CATALOG:
${catalogSummary}

Respond with ONLY valid JSON (no extra text) in exactly this shape:
{
  "recommendations": [
    { "course_id": "<id from catalog>", "match_score": <0-100 integer>, "reason": "<1-2 sentence explanation referencing the student's profile>", "missing_skills": ["<skills the student will gain>"], "prerequisites": ["<prerequisite skills>"] }
  ],
  "skill_gaps": ["<skills the student is missing for their career goal>"],
  "alternatives": [ { "course_id": "<id>", "reason": "<why this alternative helps>" } ]
}
Rules:
- Return 3-6 recommendations sorted by match_score descending.
- Only use course ids from the catalog.
- match_score must be an integer 0-100.
- Treat the degree and fields of interest as hard preferences, not optional hints.
- Recommend courses that directly support the student's selected branch and fields. Do not recommend unrelated areas just because they are popular.
- For Civil Engineering, prioritize CAD / AutoCAD, BIM / Revit, structural engineering, construction, surveying, project planning, and related technical courses. Do not recommend web development unless the student explicitly selected it as a field of interest.`;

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
    if (!text) {
      return jsonResponse({ error: "Empty AI response", fallback: true }, 502);
    }

    let parsed: {
      recommendations?: { course_id?: unknown; match_score?: unknown; reason?: unknown; missing_skills?: unknown; prerequisites?: unknown }[];
      skill_gaps?: unknown;
      alternatives?: { course_id?: unknown; reason?: unknown }[];
    };
    try {
      parsed = extractJson(text) as typeof parsed;
    } catch {
      return jsonResponse({ error: "AI returned unparseable output", fallback: true }, 502);
    }

    const validIds = new Set((courses as { id: string }[]).map((c) => c.id));
    const recommendations = cleanStringArray(
      parsed.recommendations?.map((r) => (typeof r === "object" && r !== null ? r.course_id : null)),
      10
    )
      .filter((id) => validIds.has(id))
      .map((id) => {
        const rec = parsed.recommendations!.find((r) => r.course_id === id)!;
        const score = typeof rec.match_score === "number" ? Math.min(Math.max(Math.round(rec.match_score), 0), 100) : 50;
        const reason = typeof rec.reason === "string" ? rec.reason.slice(0, 500) : "Recommended based on your profile";
        return {
          course_id: id,
          match_score: score,
          reason,
          missing_skills: cleanStringArray(rec.missing_skills, 8),
          prerequisites: cleanStringArray(rec.prerequisites, 8),
        };
      });

    const alternatives = (Array.isArray(parsed.alternatives) ? parsed.alternatives : [])
      .filter((a) => typeof a === "object" && a !== null && validIds.has(String(a.course_id)))
      .slice(0, 4)
      .map((a) => ({
        course_id: String(a.course_id),
        reason: typeof a.reason === "string" ? a.reason.slice(0, 300) : "",
      }));

    if (recommendations.length === 0) {
      return jsonResponse({ error: "AI returned no valid recommendations", fallback: true }, 502);
    }

    // Log usage (fire and forget)
    EdgeRuntime.waitUntil(
      serviceClient.from("ai_usage").insert({ user_id: userId, feature: "recommendations" })
    );

    return jsonResponse(
      {
        recommendations,
        skill_gaps: cleanStringArray(parsed.skill_gaps, 10),
        alternatives,
        source: "ai",
      },
      200
    );
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return jsonResponse({ error: "AI request timed out", fallback: true }, 504);
    }
    const message = err instanceof Error ? err.message : "Unexpected error";
    if (message === "Invalid preferences") {
      return jsonResponse({ error: message }, 400);
    }
    return jsonResponse({ error: "Unexpected server error", fallback: true }, 500);
  }
});
