# Project memory

## Product intent & audience

- Project name: "Course Compass"
- AI-powered educational and career guidance platform
- Seven AI-driven features (per assistant summary), including: AI mentor chat, skill gap analyzer, mock interviews, plus course recommendations and interactive roadmaps
- Homepage includes an onboarding questionnaire capturing education level, academic year/status, degree/branch, and career interests
- Persistent database storage via Supabase
- Audience likely students or career-changers seeking learning paths

## Brand personality & voice

- Helpful, instructional, and clear communication style
- Direct guidance with step-by-step explanations

## Visual design & UX direction

- Web-based platform built with Vite + React
- Interactive roadmaps implied as a key UX element
- Questionnaire UX principle: each step's options must align with the previous selection (dependent/cascading dropdowns); changing an earlier choice resets dependent answers
- No specific design tokens or visual direction inferred yet

## Decisions, constraints & rationale

- Framework: Vite + React
- Backend/Database: Supabase (requires `.env` with Supabase URL, anon key, service-role key)
- AI provider: Google Gemini; all seven AI functions use the Flash-Lite model (switched from `gemini-flash-latest` alias). Original `gemini-2.0-flash` was shut down June 2026 and caused app-wide "AI service errors"
- Rationale for Flash-Lite: free tier ~500 requests/day vs ~20 for regular Flash, higher per-minute limits, separate quota bucket per model — sufficient for heavy demo use
- Free-tier limits are not guaranteed and daily quota resets at midnight Pacific; paid-key option remains available as fallback
- Error reporting improved in AI mentor so future failures surface real causes instead of generic messages
- Sign-in fix shipped prior to the AI model fixes
- **Vercel deployment fixed** (earlier): SPA routing 404s on non-home routes resolved via rewrite rule in `vercel.json`; Vercel project already has Supabase URL and anon key as Environment Variables
- User must apply fixes outside Bolt: download refreshed `Course_Compass_Project.zip`, then push to GitHub (triggers Vercel auto-redeploy) or re-import zip in Vercel
- **Onboarding questionnaire fixed**: was using one universal year list, degree list, and interest list for all users. Now context-aware:
  - PhD shows research stages instead of "first/second/third year"
  - High School shows enrollment status instead of academic years
  - College offers specific BTech branches (electrical, mechanical, civil, etc.)
  - Civil Engineering shows CAD/AutoCAD, BIM, structural, construction, surveying options instead of unrelated web-development choices
- AI recommendation instructions updated to treat selected branch as a hard preference (e.g., Civil → CAD/BIM/structural topics); backend function redeployed
- Questionnaire changes passed type checking and production build; source zip refreshed
- Project deliverables include a zipped project and a PowerPoint presentation
- Environment runs on Bolt's servers; no local folder for the user; GitHub push not possible from Bolt
- Source zip excludes `node_modules`, build output, and `.env` secrets
- Running locally: unzip → `npm install` → `npm run dev` + supply `.env`

## Open questions & assumptions

- Target audience demographics (students vs professionals) unconfirmed
- Full list of the seven AI features and their implementation details not fully inventoried
- Whether user has redeployed with the `vercel.json` fix and latest questionnaire changes; confirmation pending
- Visual design, color palette, typography not yet defined
- `.env.example` template and README polish offered but not yet confirmed by user