import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const DAILY_LIMIT = 10;
const GEMINI_TIMEOUT_MS = 30_000;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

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

    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Rate limit
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await serviceClient
      .from("ai_usage")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("feature", "resume")
      .gte("created_at", since);
    if (countError) return jsonResponse({ error: "Could not verify usage limits" }, 500);
    if ((count ?? 0) >= DAILY_LIMIT) {
      return jsonResponse({ error: "Daily resume analysis limit reached. Please try again tomorrow." }, 429);
    }

    const geminiKey = Deno.env.get("GEMINI_API_KEY");
    if (!geminiKey) return jsonResponse({ error: "AI service not configured", fallback: true }, 503);

    // Parse multipart form
    const form = await req.formData().catch(() => null);
    if (!form) return jsonResponse({ error: "Invalid request format" }, 400);
    const file = form.get("file");
    const targetRoleRaw = form.get("target_role");
    const targetRole = typeof targetRoleRaw === "string" ? targetRoleRaw.trim().slice(0, 120) : "";
    if (!targetRole) return jsonResponse({ error: "Target role is required" }, 400);
    if (!(file instanceof File)) return jsonResponse({ error: "Resume file is required" }, 400);

    // Validate file: type and size
    const isPdf =
      file.type === "application/pdf" ||
      (file.name || "").toLowerCase().endsWith(".pdf");
    if (!isPdf) return jsonResponse({ error: "Only PDF files are accepted" }, 415);
    if (file.size > MAX_FILE_BYTES) return jsonResponse({ error: "File must be 5 MB or smaller" }, 413);
    if (file.size === 0) return jsonResponse({ error: "File is empty" }, 400);

    // Upload to private bucket, user-scoped folder
    const fileName = file.name.replace(/[^\w.\- ]/g, "_").slice(0, 120);
    const filePath = `${userId}/${Date.now()}_${fileName}`;
    const { error: uploadError } = await serviceClient.storage
      .from("resumes")
      .upload(filePath, file, { contentType: "application/pdf" });
    if (uploadError) return jsonResponse({ error: "Could not store the file" }, 500);

    try {
      // Ask Gemini (multimodal) to analyze the PDF directly
      const bytes = new Uint8Array(await file.arrayBuffer());
      let b64 = "";
      const chunk = 0x8000;
      for (let i = 0; i < bytes.length; i += chunk) {
        b64 += String.fromCharCode(...bytes.subarray(i, i + chunk));
      }

      const prompt = `Analyze this resume for a candidate targeting the role: "${targetRole}".

Extract facts from the resume, assess fit for the target role, and give concrete improvement advice.

Respond with ONLY valid JSON in exactly this shape:
{
  "extracted_skills": ["<technical and soft skills found in the resume>"],
  "education": ["<education entries, e.g. 'B.Tech Computer Science, 2022'>"],
  "experience": ["<brief entries, e.g. 'Software Engineer at Acme (2022-2024)'>"],
  "missing_skills": ["<skills typically required for the target role that are NOT evidenced in the resume>"],
  "suggestions": ["<specific, actionable resume improvement suggestions>"],
  "recommended_courses": [ { "title": "<course/skill area to learn>", "reason": "<which missing skill it closes>" } ],
  "suitability_score": <0-100 integer for fit to the target role>,
  "suitability_note": "<1-2 sentence justification of the score>"
}
Rules: base everything ONLY on what is in the resume plus general knowledge of the target role. 3-6 suggestions, 3-6 missing skills, 3-5 recommended courses.`;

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
              contents: [
                {
                  parts: [
                    { text: prompt },
                    { inlineData: { mimeType: "application/pdf", data: b64 } },
                  ],
                },
              ],
              generationConfig: { temperature: 0.4, maxOutputTokens: 2048 },
            }),
            signal: controller.signal,
          },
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

      const rawCourses = Array.isArray(parsed.recommended_courses) ? parsed.recommended_courses : [];
      const recommendedCourses = rawCourses
        .filter((c): c is Record<string, unknown> => typeof c === "object" && c !== null)
        .slice(0, 5)
        .map((c) => ({
          title: typeof c.title === "string" ? c.title.trim().slice(0, 200) : "",
          reason: typeof c.reason === "string" ? c.reason.trim().slice(0, 300) : "",
        }))
        .filter((c) => c.title);

      const score = typeof parsed.suitability_score === "number"
        ? Math.min(Math.max(Math.round(parsed.suitability_score), 0), 100)
        : null;

      // Save analysis
      const { data: saved, error: saveError } = await serviceClient
        .from("resume_analyses")
        .insert({
          user_id: userId,
          file_path: filePath,
          file_name: fileName,
          target_role: targetRole,
          extracted_skills: cleanStringArray(parsed.extracted_skills, 25, 60),
          education: cleanStringArray(parsed.education, 10, 200),
          experience: cleanStringArray(parsed.experience, 12, 200),
          missing_skills: cleanStringArray(parsed.missing_skills, 10, 80),
          suggestions: cleanStringArray(parsed.suggestions, 8, 400),
          recommended_courses: recommendedCourses,
          suitability_score: score,
          suitability_note: typeof parsed.suitability_note === "string" ? parsed.suitability_note.trim().slice(0, 600) : "",
        })
        .select("id")
        .single();

      if (saveError || !saved) {
        return jsonResponse({ error: "Could not save analysis" }, 500);
      }

      EdgeRuntime.waitUntil(
        serviceClient.from("ai_usage").insert({ user_id: userId, feature: "resume" })
      );

      return jsonResponse({ analysis_id: (saved as { id: string }).id }, 200);
    } catch (err) {
      // Clean up the uploaded file if analysis failed before saving
      await serviceClient.storage.from("resumes").remove([filePath]).catch(() => {});
      throw err;
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return jsonResponse({ error: "AI request timed out", fallback: true }, 504);
    }
    return jsonResponse({ error: "Unexpected server error", fallback: true }, 500);
  }
});
