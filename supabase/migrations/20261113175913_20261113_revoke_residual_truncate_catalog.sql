/*
# Phase 1 follow-up: revoke residual TRUNCATE/REFERENCES/TRIGGER on catalog tables

1. What this does
- The original schema granted ALL privileges on catalog tables. The Phase 1
  migration revoked INSERT/UPDATE/DELETE, but TRUNCATE remained. TRUNCATE
  bypasses row level security and would let any user empty a catalog table.
- REFERENCES and TRIGGER are not data-modification paths through the Data API
  but are not needed; revoke for least privilege.

2. Security changes
- Catalog tables (courses, careers, career_roadmaps, jobs, internships, mentors)
  now grant ONLY SELECT to anon and authenticated.
- No policy or data changes.
*/

REVOKE TRUNCATE, REFERENCES, TRIGGER ON courses, careers, career_roadmaps, jobs, internships, mentors FROM anon, authenticated;