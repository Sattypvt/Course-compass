/*
# Phase 2: AI usage tracking table for rate limiting

## Plain-English summary
Adds a table that records each AI feature request per user so edge functions can
enforce per-user daily limits. This prevents a single user from hammering the
Gemini API (which costs money) and protects the platform from abuse.

## 1. New Tables
- `ai_usage`
  - `id` (uuid, primary key, auto-generated)
  - `user_id` (uuid, not null, references auth.users, cascade delete, defaults to authenticated user)
  - `feature` (text, not null) — which AI feature made the request: 'recommendations', 'roadmap', 'mentor', 'resume'
  - `created_at` (timestamptz, default now)

## 2. Security
- RLS enabled.
- Owner-scoped: users can SELECT and INSERT their own usage rows only.
- Edge functions use the service role (bypasses RLS) to log usage and count
  requests across all users; no grants for anon.
- Index on (user_id, feature, created_at) for fast rate-limit counting.
*/

CREATE TABLE IF NOT EXISTS public.ai_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  feature text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON public.ai_usage TO authenticated;
GRANT ALL ON public.ai_usage TO service_role;

DROP POLICY IF EXISTS "select_own_ai_usage" ON public.ai_usage;
CREATE POLICY "select_own_ai_usage" ON public.ai_usage FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_ai_usage" ON public.ai_usage;
CREATE POLICY "insert_own_ai_usage" ON public.ai_usage FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_ai_usage_user_feature_time
ON public.ai_usage(user_id, feature, created_at);