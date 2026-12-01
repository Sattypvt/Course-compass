# Project memory

## Product intent & audience

- Project name: "Course Compass"
- AI-powered educational and career guidance platform
- Core features: personalized course recommendations, interactive roadmaps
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
- Project deliverables include a zipped project and a PowerPoint presentation
- Environment runs on Bolt's servers; no local folder for the user
- Working directory in agent environment: `/tmp/cc-agent/71963847/project`
- GitHub push not possible from Bolt environment (no GitHub connection); user must upload manually or via local terminal with git
- Source zip excludes `node_modules`, build output, and `.env` secrets
- Running locally: unzip → `npm install` → `npm run dev` + supply `.env`

## Open questions & assumptions

- No explicit `.bolt/prompt` instructions exist; all context is inferred
- Target audience demographics (students vs professionals) unconfirmed
- AI recommendation engine implementation details unknown
- Visual design, color palette, typography not yet defined
- Deployment strategy not discussed
- `.env.example` template and README polish offered but not yet confirmed by user