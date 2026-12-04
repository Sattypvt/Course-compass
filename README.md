# Course Compass

A career guidance platform that helps users discover courses, explore career paths, find jobs and internships, and connect with mentors.

## Features

- **Course Discovery** — Browse and filter courses by category, difficulty, and price. Save courses to your profile.
- **Career Roadmaps** — Explore career paths with step-by-step roadmaps and track your progress.
- **Job & Internship Board** — Search opportunities filtered by location and type.
- **Mentor Directory** — Connect with industry mentors.
- **Course Finder Wizard** — Answer a few questions and get personalized course recommendations.
- **User Dashboard** — Track saved courses, career progress, and recommendations in one place.

## Tech Stack

- **Frontend:** React + TypeScript + Vite
- **Styling:** Tailwind CSS
- **Backend:** Supabase (PostgreSQL, Auth, RLS)
- **Icons:** Lucide React

## Getting Started

1. Clone the repository
2. Run `npm install`
3. Create a `.env` file with your Supabase credentials:
   ```
   VITE_SUPABASE_URL=your-project-url
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
4. Run `npm run dev` to start the development server
5. Run `npm run build` to create a production build

## Deploying to Vercel

The included `vercel.json` routes every URL to the app, so pages like
`/dashboard` or `/ai-mentor` load correctly when opened directly or
refreshed. No extra Vercel settings are needed beyond the `.env` values
above, which must be added as Environment Variables in the Vercel
project before deploying.

## Project Structure

```
src/
├── components/    Reusable UI components
├── context/       Auth context provider
├── lib/           Supabase client and utilities
├── pages/         Route-level page components
├── types/         TypeScript type definitions
└── index.css      Global styles
```

## License

This project is for educational/demo purposes.
