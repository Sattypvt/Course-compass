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
- AI provider: Google Gemini; all seven AI functions migrated to the `gemini-flash-latest` alias so future model retirements don't break the app (original `gemini-2.0-flash` was shut down June 2026 and caused app-wide "AI service errors")
- Error reporting improved in AI mentor so future failures surface real causes instead of generic messages
- Sign-in fix shipped prior to the AI model fix
- Project deliverables include a zipped project and a PowerPoint presentation
- Environment runs on Bolt's servers; no local folder for the user
- GitHub push not possible from Bolt environment (no GitHub connection); user must upload manually or via local terminal with git
- Source zip excludes `node_modules`, build output, and `.env` secrets
- Prior downloaded zips predate the sign-in and AI fixes; regeneration offered but not yet requested
- Running locally: unzip → `npm install` → `npm run dev` + supply `.env`

## Open questions & assumptions

- Target audience demographics (students vs professionals) unconfirmed
- Full list of the seven AI features and their implementation details not fully inventoried
- Whether user's downloaded zip predates fixes; regeneration pending user confirmation
- Visual design, color palette, typography not yet defined
- Deployment strategy not discussed
- `.env.example` template and README polish offered but not yet confirmed by user