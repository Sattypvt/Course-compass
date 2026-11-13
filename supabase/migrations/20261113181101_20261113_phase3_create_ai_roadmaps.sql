/*
# Phase 3: AI career roadmaps (user-generated, saved roadmaps + milestones)

## Plain-English summary
Lets users generate a personalized career roadmap with AI, save it, revisit it,
and track milestone completion. Unlike the catalog `career_roadmaps` (curated
template data, read-only for users), these are private per-user roadmaps.

## 1. New Tables
- `ai_roadmaps`
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, default auth.uid(), cascade delete)
  - `target_career` (text, not null) — the career the user is aiming for
  - `current_skills` (text[]) — skills the user already has
  - `summary` (text) — AI-generated overview of the path
  - `estimated_timeline` (text) — e.g. "6-9 months at 10 hrs/week"
  - `created_at`, `updated_at` (timestamptz)

- `ai_roadmap_milestones`
  - `id` (uuid, primary key)
  - `roadmap_id` (uuid, not null, cascade delete, references ai_roadmaps)
  - `stage_order` (int, not null) — 1..N ordering
  - `stage_title` (text, not null) — e.g. "Foundations"
  - `description` (text)
  - `skills` (text[]) — skills gained in this stage
  - `projects` (text[]) — practical project ideas
  - `resources` (text[]) — free learning resources (title + URL text)
  - `certifications` (text[]) — recommended certifications
  - `portfolio_suggestions` (text[])
  - `estimated_duration` (text) — e.g. "4-6 weeks"
  - `completed` (boolean, default false)
  - `completed_at` (timestamptz, nullable)

## 2. Security
- RLS enabled on both tables; authenticated-only; owner-scoped via auth.uid().
- Milestone access is scoped through the parent roadmap's ownership.
- Users can update their milestones (toggle completed) and their roadmaps.
- Indexes on user_id and roadmap_id for fast lookups.
*/

CREATE TABLE IF NOT EXISTS public.ai_roadmaps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  target_career text NOT NULL,
  current_skills text[] NOT NULL DEFAULT '{}',
  summary text DEFAULT '',
  estimated_timeline text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_roadmap_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id uuid NOT NULL REFERENCES public.ai_roadmaps(id) ON DELETE CASCADE,
  stage_order int NOT NULL,
  stage_title text NOT NULL,
  description text DEFAULT '',
  skills text[] NOT NULL DEFAULT '{}',
  projects text[] NOT NULL DEFAULT '{}',
  resources text[] NOT NULL DEFAULT '{}',
  certifications text[] NOT NULL DEFAULT '{}',
  portfolio_suggestions text[] NOT NULL DEFAULT '{}',
  estimated_duration text DEFAULT '',
  completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz
);

ALTER TABLE public.ai_roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_roadmap_milestones ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_roadmaps TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_roadmap_milestones TO authenticated;

-- ai_roadmaps: owner-scoped
DROP POLICY IF EXISTS "select_own_ai_roadmaps" ON public.ai_roadmaps;
CREATE POLICY "select_own_ai_roadmaps" ON public.ai_roadmaps FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_ai_roadmaps" ON public.ai_roadmaps;
CREATE POLICY "insert_own_ai_roadmaps" ON public.ai_roadmaps FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_ai_roadmaps" ON public.ai_roadmaps;
CREATE POLICY "update_own_ai_roadmaps" ON public.ai_roadmaps FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_ai_roadmaps" ON public.ai_roadmaps;
CREATE POLICY "delete_own_ai_roadmaps" ON public.ai_roadmaps FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- milestones: scoped through parent roadmap ownership
DROP POLICY IF EXISTS "select_own_ai_milestones" ON public.ai_roadmap_milestones;
CREATE POLICY "select_own_ai_milestones" ON public.ai_roadmap_milestones FOR SELECT
TO authenticated USING (
  EXISTS (SELECT 1 FROM public.ai_roadmaps r WHERE r.id = roadmap_id AND r.user_id = auth.uid())
);

DROP POLICY IF EXISTS "insert_own_ai_milestones" ON public.ai_roadmap_milestones;
CREATE POLICY "insert_own_ai_milestones" ON public.ai_roadmap_milestones FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM public.ai_roadmaps r WHERE r.id = roadmap_id AND r.user_id = auth.uid())
);

DROP POLICY IF EXISTS "update_own_ai_milestones" ON public.ai_roadmap_milestones;
CREATE POLICY "update_own_ai_milestones" ON public.ai_roadmap_milestones FOR UPDATE
TO authenticated USING (
  EXISTS (SELECT 1 FROM public.ai_roadmaps r WHERE r.id = roadmap_id AND r.user_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.ai_roadmaps r WHERE r.id = roadmap_id AND r.user_id = auth.uid())
);

DROP POLICY IF EXISTS "delete_own_ai_milestones" ON public.ai_roadmap_milestones;
CREATE POLICY "delete_own_ai_milestones" ON public.ai_roadmap_milestones FOR DELETE
TO authenticated USING (
  EXISTS (SELECT 1 FROM public.ai_roadmaps r WHERE r.id = roadmap_id AND r.user_id = auth.uid())
);

CREATE INDEX IF NOT EXISTS idx_ai_roadmaps_user ON public.ai_roadmaps(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_roadmap_milestones_roadmap ON public.ai_roadmap_milestones(roadmap_id);