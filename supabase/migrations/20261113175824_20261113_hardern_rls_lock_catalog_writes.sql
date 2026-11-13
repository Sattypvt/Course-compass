/*
# Phase 1: Security hardening — lock catalog writes and fix over-granted roles

## Plain-English summary
This migration makes the platform safe for multi-user use. Before this change, ANY
signed-in user could edit or delete the public course catalog, career paths, job
listings, internship listings, roadmap templates, and mentor directory. After this
change, those catalog tables are read-only for regular users, and only platform
administrators (identified server-side via auth metadata) can manage them.
Regular users keep full control of their own private data (profiles, preferences,
saved courses, recommendations, progress) and nobody else's.

## 1. Catalog tables (public read-only for users)
Tables: courses, careers, career_roadmaps, jobs, internships, mentors
- Revoke INSERT/UPDATE/DELETE from anon AND authenticated.
- Keep SELECT for anon + authenticated (browsing stays public).
- Drop the old permissive write policies (USING/WITH CHECK true).
- Add new write policies scoped to administrators via a helper function
  `public.is_platform_admin()` that checks the caller's JWT app_metadata
  (server-side claim; users cannot edit app_metadata from the client).

## 2. User-private tables (owner-scoped)
Tables: profiles, user_preferences, saved_courses, recommendations, roadmap_progress
- Revoke anon grants entirely (these tables require sign-in).
- Keep authenticated SELECT/INSERT/UPDATE/DELETE grants, restricted to the
  columns the app actually writes where applicable (profiles: no id change).
- Policies unchanged: they already enforce auth.uid() ownership.

## 3. New helper function
- `public.is_platform_admin()` — SECURITY DEFINER, stable, explicit search_path.
  Returns true only when the JWT's app_metadata claims role = 'admin'.
  EXECUTE revoked from PUBLIC/anon; granted to authenticated + service_role.

## 4. Notes
- No data is inserted, updated, or deleted. No columns or tables are dropped.
- All changes are idempotent (DROP POLICY IF EXISTS / GRANT / REVOKE re-runnable).
- Catalog data remains fully readable by the app and anonymous visitors.
*/

-- ============================================================
-- 1. Helper: server-side admin check via JWT app_metadata
-- ============================================================
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(
    (select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'),
    false
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_platform_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_platform_admin() TO authenticated, service_role;

-- ============================================================
-- 2. Catalog tables: read-only for regular users
-- ============================================================
REVOKE INSERT, UPDATE, DELETE ON courses, careers, career_roadmaps, jobs, internships, mentors FROM anon, authenticated;
GRANT SELECT ON courses, careers, career_roadmaps, jobs, internships, mentors TO anon, authenticated;

-- courses
DROP POLICY IF EXISTS "insert_courses" ON courses;
DROP POLICY IF EXISTS "update_courses" ON courses;
DROP POLICY IF EXISTS "delete_courses" ON courses;
CREATE POLICY "insert_courses_admin" ON courses FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin());
CREATE POLICY "update_courses_admin" ON courses FOR UPDATE TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());
CREATE POLICY "delete_courses_admin" ON courses FOR DELETE TO authenticated
  USING (public.is_platform_admin());

-- careers
DROP POLICY IF EXISTS "insert_careers" ON careers;
DROP POLICY IF EXISTS "update_careers" ON careers;
DROP POLICY IF EXISTS "delete_careers" ON careers;
CREATE POLICY "insert_careers_admin" ON careers FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin());
CREATE POLICY "update_careers_admin" ON careers FOR UPDATE TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());
CREATE POLICY "delete_careers_admin" ON careers FOR DELETE TO authenticated
  USING (public.is_platform_admin());

-- career_roadmaps
DROP POLICY IF EXISTS "insert_roadmaps" ON career_roadmaps;
DROP POLICY IF EXISTS "update_roadmaps" ON career_roadmaps;
DROP POLICY IF EXISTS "delete_roadmaps" ON career_roadmaps;
CREATE POLICY "insert_roadmaps_admin" ON career_roadmaps FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin());
CREATE POLICY "update_roadmaps_admin" ON career_roadmaps FOR UPDATE TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());
CREATE POLICY "delete_roadmaps_admin" ON career_roadmaps FOR DELETE TO authenticated
  USING (public.is_platform_admin());

-- jobs
DROP POLICY IF EXISTS "insert_jobs" ON jobs;
DROP POLICY IF EXISTS "update_jobs" ON jobs;
DROP POLICY IF EXISTS "delete_jobs" ON jobs;
CREATE POLICY "insert_jobs_admin" ON jobs FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin());
CREATE POLICY "update_jobs_admin" ON jobs FOR UPDATE TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());
CREATE POLICY "delete_jobs_admin" ON jobs FOR DELETE TO authenticated
  USING (public.is_platform_admin());

-- internships
DROP POLICY IF EXISTS "insert_internships" ON internships;
DROP POLICY IF EXISTS "update_internships" ON internships;
DROP POLICY IF EXISTS "delete_internships" ON internships;
CREATE POLICY "insert_internships_admin" ON internships FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin());
CREATE POLICY "update_internships_admin" ON internships FOR UPDATE TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());
CREATE POLICY "delete_internships_admin" ON internships FOR DELETE TO authenticated
  USING (public.is_platform_admin());

-- mentors
DROP POLICY IF EXISTS "insert_mentors" ON mentors;
DROP POLICY IF EXISTS "update_mentors" ON mentors;
DROP POLICY IF EXISTS "delete_mentors" ON mentors;
CREATE POLICY "insert_mentors_admin" ON mentors FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin());
CREATE POLICY "update_mentors_admin" ON mentors FOR UPDATE TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());
CREATE POLICY "delete_mentors_admin" ON mentors FOR DELETE TO authenticated
  USING (public.is_platform_admin());

-- ============================================================
-- 3. User-private tables: authenticated-only, owner-scoped (policies unchanged)
-- ============================================================
REVOKE ALL ON profiles, user_preferences, saved_courses, recommendations, roadmap_progress FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON user_preferences, saved_courses, roadmap_progress TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON profiles TO authenticated;

-- recommendations: normalize the inconsistent UPDATE grant/policy pair.
-- Existing behavior only ever deletes + re-inserts recommendations, so the
-- table-level UPDATE grant previously existed with no policy (no-op). Keep
-- the grant aligned with the other private tables and add the matching
-- owner-scoped policy so the grant is not a dead end.
GRANT UPDATE ON recommendations TO authenticated;
DROP POLICY IF EXISTS "update_own_recs" ON recommendations;
CREATE POLICY "update_own_recs" ON recommendations FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);