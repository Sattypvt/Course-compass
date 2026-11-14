/*
# Phase 5: Resume analyzer (private storage + analyses table)

## Plain-English summary
Users upload PDF resumes for AI analysis. Resumes go into a PRIVATE storage
bucket (no public URLs — access only via short-lived signed URLs) with each
user restricted to their own folder. Analysis results are stored in a
per-user table so users can revisit past analyses.

## 1. New Tables
- `resume_analyses`
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, default auth.uid(), cascade delete)
  - `file_path` (text, not null) — storage path inside the private bucket, prefixed by user id
  - `file_name` (text, not null)
  - `target_role` (text, not null) — the role the user is aiming for
  - `extracted_skills` (text[])
  - `education` (text[])
  - `experience` (text[]) — summarized roles/tenure lines
  - `missing_skills` (text[]) — gap vs target role
  - `suggestions` (text[]) — resume improvement suggestions
  - `recommended_courses` (jsonb) — [{title, reason}] matched to missing skills
  - `suitability_score` (int, 0-100)
  - `suitability_note` (text)
  - `created_at` (timestamptz)

## 2. Storage
- Private bucket `resumes` (no public access).
- RLS-style storage policies: each user can upload/list/read/delete only
  objects under `{user_id}/` in the bucket.

## 3. Security
- Table: RLS enabled, authenticated-only, owner-scoped.
- Files are validated in the edge function: PDF only, <= 5 MB.
- No anon access anywhere.
*/

CREATE TABLE IF NOT EXISTS public.resume_analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  file_path text NOT NULL,
  file_name text NOT NULL,
  target_role text NOT NULL,
  extracted_skills text[] NOT NULL DEFAULT '{}',
  education text[] NOT NULL DEFAULT '{}',
  experience text[] NOT NULL DEFAULT '{}',
  missing_skills text[] NOT NULL DEFAULT '{}',
  suggestions text[] NOT NULL DEFAULT '{}',
  recommended_courses jsonb NOT NULL DEFAULT '[]',
  suitability_score int,
  suitability_note text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.resume_analyses ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON public.resume_analyses TO authenticated;

DROP POLICY IF EXISTS "select_own_resumes" ON public.resume_analyses;
CREATE POLICY "select_own_resumes" ON public.resume_analyses FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_resumes" ON public.resume_analyses;
CREATE POLICY "insert_own_resumes" ON public.resume_analyses FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_resumes" ON public.resume_analyses;
CREATE POLICY "delete_own_resumes" ON public.resume_analyses FOR DELETE
TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_resume_analyses_user ON public.resume_analyses(user_id);

-- Private storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('resumes', 'resumes', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "resumes_upload_own" ON storage.objects;
CREATE POLICY "resumes_upload_own" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'resumes' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "resumes_read_own" ON storage.objects;
CREATE POLICY "resumes_read_own" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'resumes' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "resumes_delete_own" ON storage.objects;
CREATE POLICY "resumes_delete_own" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'resumes' AND (storage.foldername(name))[1] = auth.uid()::text);