/*
# Phase 6 — Smart Student Dashboard: weekly goals + learning activity log

1. Plain-English explanation
The upgraded dashboard shows a 6-week learning-activity chart, a weekly goal
with an on-track indicator, and personalized insights. To power these without
guessing, we add two owner-scoped tables:
- `activity_log`: one row per learning action the user takes (saving a course,
  completing a roadmap stage, analyzing a resume, chatting with the AI mentor,
  generating a roadmap). The frontend records these events; the chart counts
  events per day for the last 6 weeks.
- `weekly_goals`: one row per user storing their target number of learning
  actions per week and the ISO week it applies to, so "on track / ahead /
  behind" can be computed.

2. New Tables
- `activity_log`
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, defaults to authenticated user, FK to auth.users cascade)
  - `activity_type` (text, not null): 'course_saved' | 'course_removed' | 'stage_completed' | 'stage_uncompleted' | 'milestone_completed' | 'milestone_uncompleted' | 'resume_analyzed' | 'mentor_chat' | 'roadmap_generated'
  - `created_at` (timestamptz, defaults to now)
- `weekly_goals`
  - `user_id` (uuid, primary key, FK to auth.users cascade) — one goal per user
  - `target_actions` (int, not null, 1-50, check constraint)
  - `updated_at` (timestamptz, defaults to now)

3. Modified Tables
- None.

4. Security changes
- RLS enabled on both tables.
- Owner-scoped CRUD for authenticated users only via auth.uid() predicates.
- SELECT/INSERT/DELETE granted to authenticated on activity_log (no UPDATE:
  log rows are immutable, we only append and delete).
- SELECT/INSERT/UPDATE granted to authenticated on weekly_goals (single-row
  upsert per user; no DELETE needed — deleting the user cascades the row).
- No grants to anon: a signed-out visitor has no dashboard.

5. Important notes
1.活动 log is append-only by design — history should not be editable.
2. The UNIQUE/PK on weekly_goals.user_id makes an upsert safe and idempotent.
3. No service_role grants needed: no edge function touches these tables.
*/

CREATE TABLE IF NOT EXISTS activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  activity_type text NOT NULL CHECK (activity_type IN (
    'course_saved', 'course_removed',
    'stage_completed', 'stage_uncompleted',
    'milestone_completed', 'milestone_uncompleted',
    'resume_analyzed', 'mentor_chat', 'roadmap_generated'
  )),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_activity" ON activity_log;
CREATE POLICY "select_own_activity" ON activity_log
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_activity" ON activity_log;
CREATE POLICY "insert_own_activity" ON activity_log
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_activity" ON activity_log;
CREATE POLICY "delete_own_activity" ON activity_log
FOR DELETE TO authenticated USING (auth.uid() = user_id);

GRANT SELECT, INSERT, DELETE ON activity_log TO authenticated;

CREATE INDEX IF NOT EXISTS idx_activity_user_created ON activity_log(user_id, created_at);

CREATE TABLE IF NOT EXISTS weekly_goals (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  target_actions int NOT NULL DEFAULT 3 CHECK (target_actions BETWEEN 1 AND 50),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE weekly_goals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_goal" ON weekly_goals;
CREATE POLICY "select_own_goal" ON weekly_goals
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_goal" ON weekly_goals;
CREATE POLICY "insert_own_goal" ON weekly_goals
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_goal" ON weekly_goals;
CREATE POLICY "update_own_goal" ON weekly_goals
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE ON weekly_goals TO authenticated;
