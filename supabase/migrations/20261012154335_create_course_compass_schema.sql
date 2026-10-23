/*
# Course Compass — Full Schema

Creates all tables for the Course Compass platform:
- profiles (user data linked to auth.users)
- user_preferences (education, interests, skills, career goals, budget, time)
- courses (catalog of courses with metadata)
- course_categories (categorization)
- saved_courses (bookmarks per user)
- recommendations (AI/rule-based recommendation history)
- careers (career paths)
- career_roadmaps (sequential learning stages per career)
- roadmap_progress (user progress through roadmap stages)
- jobs (job listings)
- internships (internship listings)
- mentors (mentor profiles)

Security: RLS enabled on all tables. Public catalog tables (courses, careers, career_roadmaps, jobs, internships, mentors) are readable by anon+authenticated. User-specific tables (profiles, user_preferences, saved_courses, recommendations, roadmap_progress) are owner-scoped to authenticated users.

Important notes:
1. Profile + user_preferences + saved_courses + recommendations + roadmap_progress use owner-scoped RLS with user_id DEFAULT auth.uid().
2. Courses, careers, career_roadmaps, jobs, internships, mentors are public-read (anon+authenticated), write by authenticated only.
3. All user-scoped tables have user_id uuid NOT NULL DEFAULT auth.uid() so inserts work without explicitly passing user_id.
*/

-- ============ PROFILES ============
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  avatar_url text,
  bio text DEFAULT '',
  education_level text DEFAULT '',
  field_of_interest text[] DEFAULT '{}',
  skills text[] DEFAULT '{}',
  career_goal text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles FOR SELECT TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile" ON profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "delete_own_profile" ON profiles;
CREATE POLICY "delete_own_profile" ON profiles FOR DELETE TO authenticated USING (auth.uid() = id);

-- ============ USER PREFERENCES ============
CREATE TABLE IF NOT EXISTS user_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  education_level text,
  field_of_interest text[] DEFAULT '{}',
  existing_skills text[] DEFAULT '{}',
  learning_style text,
  career_goal text,
  budget text,
  available_time text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_preferences" ON user_preferences;
CREATE POLICY "select_own_preferences" ON user_preferences FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_preferences" ON user_preferences;
CREATE POLICY "insert_own_preferences" ON user_preferences FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_preferences" ON user_preferences;
CREATE POLICY "update_own_preferences" ON user_preferences FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_preferences" ON user_preferences;
CREATE POLICY "delete_own_preferences" ON user_preferences FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ============ COURSES ============
CREATE TABLE IF NOT EXISTS courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  provider text,
  category text,
  difficulty text DEFAULT 'Beginner',
  duration_hours int DEFAULT 0,
  duration_text text,
  price numeric DEFAULT 0,
  is_free boolean DEFAULT false,
  skills text[] DEFAULT '{}',
  course_url text,
  rating numeric DEFAULT 0,
  students_count int DEFAULT 0,
  image_url text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_courses" ON courses;
CREATE POLICY "select_courses" ON courses FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "insert_courses" ON courses;
CREATE POLICY "insert_courses" ON courses FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "update_courses" ON courses;
CREATE POLICY "update_courses" ON courses FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "delete_courses" ON courses;
CREATE POLICY "delete_courses" ON courses FOR DELETE TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_courses_category ON courses(category);
CREATE INDEX IF NOT EXISTS idx_courses_difficulty ON courses(difficulty);
CREATE INDEX IF NOT EXISTS idx_courses_is_free ON courses(is_free);

-- ============ SAVED COURSES ============
CREATE TABLE IF NOT EXISTS saved_courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid REFERENCES courses(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, course_id)
);
ALTER TABLE saved_courses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_saved" ON saved_courses;
CREATE POLICY "select_own_saved" ON saved_courses FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_saved" ON saved_courses;
CREATE POLICY "insert_own_saved" ON saved_courses FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_saved" ON saved_courses;
CREATE POLICY "delete_own_saved" ON saved_courses FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_saved_courses_user ON saved_courses(user_id);

-- ============ RECOMMENDATIONS ============
CREATE TABLE IF NOT EXISTS recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid REFERENCES courses(id) ON DELETE CASCADE,
  reason text,
  match_score int DEFAULT 0,
  missing_skills text[] DEFAULT '{}',
  source text DEFAULT 'rule-based',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE recommendations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_recs" ON recommendations;
CREATE POLICY "select_own_recs" ON recommendations FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_recs" ON recommendations;
CREATE POLICY "insert_own_recs" ON recommendations FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_recs" ON recommendations;
CREATE POLICY "delete_own_recs" ON recommendations FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_recs_user ON recommendations(user_id);

-- ============ CAREERS ============
CREATE TABLE IF NOT EXISTS careers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  category text,
  icon_name text DEFAULT 'Code',
  avg_salary text,
  required_skills text[] DEFAULT '{}',
  qualifications text[] DEFAULT '{}',
  suggested_projects text[] DEFAULT '{}',
  resources text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE careers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_careers" ON careers;
CREATE POLICY "select_careers" ON careers FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "insert_careers" ON careers;
CREATE POLICY "insert_careers" ON careers FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "update_careers" ON careers;
CREATE POLICY "update_careers" ON careers FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "delete_careers" ON careers;
CREATE POLICY "delete_careers" ON careers FOR DELETE TO authenticated USING (true);

-- ============ CAREER ROADMAPS ============
CREATE TABLE IF NOT EXISTS career_roadmaps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  career_id uuid REFERENCES careers(id) ON DELETE CASCADE,
  stage_order int NOT NULL,
  stage_title text NOT NULL,
  description text,
  skills text[] DEFAULT '{}',
  projects text[] DEFAULT '{}',
  resources text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE career_roadmaps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_roadmaps" ON career_roadmaps;
CREATE POLICY "select_roadmaps" ON career_roadmaps FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "insert_roadmaps" ON career_roadmaps;
CREATE POLICY "insert_roadmaps" ON career_roadmaps FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "update_roadmaps" ON career_roadmaps;
CREATE POLICY "update_roadmaps" ON career_roadmaps FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "delete_roadmaps" ON career_roadmaps;
CREATE POLICY "delete_roadmaps" ON career_roadmaps FOR DELETE TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_roadmaps_career ON career_roadmaps(career_id);

-- ============ ROADMAP PROGRESS ============
CREATE TABLE IF NOT EXISTS roadmap_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  roadmap_stage_id uuid REFERENCES career_roadmaps(id) ON DELETE CASCADE,
  completed boolean DEFAULT false,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, roadmap_stage_id)
);
ALTER TABLE roadmap_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_progress" ON roadmap_progress;
CREATE POLICY "select_own_progress" ON roadmap_progress FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_progress" ON roadmap_progress;
CREATE POLICY "insert_own_progress" ON roadmap_progress FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_progress" ON roadmap_progress;
CREATE POLICY "update_own_progress" ON roadmap_progress FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_progress" ON roadmap_progress;
CREATE POLICY "delete_own_progress" ON roadmap_progress FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_progress_user ON roadmap_progress(user_id);

-- ============ JOBS ============
CREATE TABLE IF NOT EXISTS jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  company text,
  description text,
  required_skills text[] DEFAULT '{}',
  location text,
  is_remote boolean DEFAULT false,
  experience_level text DEFAULT 'Entry',
  salary_range text,
  job_type text DEFAULT 'Full-time',
  application_url text,
  posted_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_jobs" ON jobs;
CREATE POLICY "select_jobs" ON jobs FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "insert_jobs" ON jobs;
CREATE POLICY "insert_jobs" ON jobs FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "update_jobs" ON jobs;
CREATE POLICY "update_jobs" ON jobs FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "delete_jobs" ON jobs;
CREATE POLICY "delete_jobs" ON jobs FOR DELETE TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_jobs_remote ON jobs(is_remote);
CREATE INDEX IF NOT EXISTS idx_jobs_level ON jobs(experience_level);

-- ============ INTERNSHIPS ============
CREATE TABLE IF NOT EXISTS internships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  company text,
  description text,
  required_skills text[] DEFAULT '{}',
  location text,
  is_remote boolean DEFAULT false,
  duration_weeks int DEFAULT 12,
  stipend text,
  eligibility text,
  application_url text,
  posted_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);
ALTER TABLE internships ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_internships" ON internships;
CREATE POLICY "select_internships" ON internships FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "insert_internships" ON internships;
CREATE POLICY "insert_internships" ON internships FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "update_internships" ON internships;
CREATE POLICY "update_internships" ON internships FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "delete_internships" ON internships;
CREATE POLICY "delete_internships" ON internships FOR DELETE TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_internships_remote ON internships(is_remote);

-- ============ MENTORS ============
CREATE TABLE IF NOT EXISTS mentors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  title text,
  company text,
  expertise text[] DEFAULT '{}',
  bio text,
  experience_years int DEFAULT 0,
  avatar_url text,
  linkedin_url text,
  is_demo boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE mentors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_mentors" ON mentors;
CREATE POLICY "select_mentors" ON mentors FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "insert_mentors" ON mentors;
CREATE POLICY "insert_mentors" ON mentors FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "update_mentors" ON mentors;
CREATE POLICY "update_mentors" ON mentors FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "delete_mentors" ON mentors;
CREATE POLICY "delete_mentors" ON mentors FOR DELETE TO authenticated USING (true);