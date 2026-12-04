# Project memory

## Product intent & audience

- Project name: "Course Compass"
- AI-powered educational and career guidance platform
- Seven AI-driven features (per assistant summary), including: AI mentor chat, skill gap analyzer, mock interviews, plus course recommendations and interactive roadmaps
- Persistent database storage via Supabase
- Audience likely students or career-changers seeking learning paths

## Brand personality & voice

- Helpful, instructional, and clear communication style
- Direct guidance with step-by-step explanations

## Visual design & UX direction

- Web-based platform built with Vite + React
- Interactive roadmaps implied as a key UX element
- No specific design tokens or visual direction inferred yet

## Decisions, constraints & rationale

- Framework: Vite + React
- Backend/Database: Supabase (requires `.env` with Supabase URL, anon key, service-role key)
- AI provider: Google Gemini; all seven AI functions use the Flash-Lite model (switched from `gemini-flash-latest` alias). Original `gemini-2.0-flash` was shut down June 2026 and caused app-wide "AI service errors"
- Rationale for Flash-Lite: free tier ~500 requests/day vs ~20 for regular Flash, higher per-minute limits, separate quota bucket per model — sufficient for heavy demo use
- Free-tier limits are not guaranteed and daily quota resets at midnight Pacific; paid-key option remains available as fallback
- Error reporting improved in AI mentor so future failures surface real causes instead of generic messages
- Sign-in fix shipped prior to the AI model fixes
- **Vercel deployment fixed**: SPA routing issue — all routes except home returned 404 on direct load/refresh. Fixed by adding a rewrite rule in `vercel.json` so Vercel serves the app for every URL (Bolt preview handles this automatically)
- The Vercel deployment already contained the latest code and correct Supabase URL; Vercel project must have Supabase URL and anon key set as Environment Variables (already configured on the live project)
- User must apply fix outside Bolt: download refreshed `Course_Compass_Project.zip`, then either push new `vercel.json` to GitHub repo (triggers Vercel auto-redeploy) or re-import zip in Vercel
- Project deliverables include a zipped project and a PowerPoint presentation
- Environment runs on Bolt's servers; no local folder for the user
- GitHub push not possible from Bolt environment; user must upload manually or via local terminal with git
- Source zip excludes `node_modules`, build output, and `.env` secrets
- Running locally: unzip → `npm install` → `npm run dev` + supply `.env`

## Open questions & assumptions

- Target audience demographics (students vs professionals) unconfirmed
- Full list of the seven AI features and their implementation details not fully inventoried
- Whether user will successfully redeploy with new `vercel.json`; confirmation pending
- Visual design, color palette, typography not yet defined
- `.env.example` template and README polish offered but not yet confirmed by user