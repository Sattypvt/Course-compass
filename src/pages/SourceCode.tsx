import { Link } from 'react-router-dom';
import { Github, Code2, Database, Cloud, FileText, ExternalLink } from 'lucide-react';

export default function SourceCode() {
  return (
    <div className="container-max px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 text-center">
        <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-violet-500/20">
          <Code2 className="h-8 w-8 text-white" />
        </div>
        <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">Source Code</h1>
        <p className="mt-3 text-slate-500 max-w-2xl mx-auto">
          Course Compass is built with React, TypeScript, Vite, Tailwind CSS, and Supabase.
        </p>
      </div>

      <div className="mx-auto max-w-2xl space-y-6">
        <div className="card p-6">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-slate-100">
              <Github className="h-6 w-6 text-slate-700" />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-slate-900">Repository</h2>
              <p className="mt-1 text-sm text-slate-500">
                The source code repository will be published to GitHub once the project is finalized.
                A link will appear here after the repository is created.
              </p>
              <div className="mt-4 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3">
                <p className="text-sm text-amber-700">
                  No GitHub repository has been created yet. The link will be added here once the repo is published.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Tech Stack</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
              <Code2 className="h-5 w-5 text-violet-600" />
              <div>
                <p className="text-sm font-medium text-slate-900">Frontend</p>
                <p className="text-xs text-slate-500">React + TypeScript + Vite</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
              <Database className="h-5 w-5 text-violet-600" />
              <div>
                <p className="text-sm font-medium text-slate-900">Database</p>
                <p className="text-xs text-slate-500">Supabase (PostgreSQL)</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
              <Cloud className="h-5 w-5 text-violet-600" />
              <div>
                <p className="text-sm font-medium text-slate-900">Hosting</p>
                <p className="text-xs text-slate-500">Bolt deployment</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
              <FileText className="h-5 w-5 text-violet-600" />
              <div>
                <p className="text-sm font-medium text-slate-900">Styling</p>
                <p className="text-xs text-slate-500">Tailwind CSS</p>
              </div>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="mb-3 text-lg font-semibold text-slate-900">Project Structure</h2>
          <pre className="rounded-xl bg-slate-900 p-4 text-xs text-slate-300 overflow-x-auto"><code>{`src/
├── components/     # Reusable UI components
├── context/        # Auth context provider
├── lib/            # Supabase client & utilities
├── pages/          # Route-level page components
├── types/          # TypeScript type definitions
├── App.tsx         # Root component with routing
└── index.css       # Global styles & Tailwind`}</code></pre>
        </div>

        <div className="text-center">
          <Link to="/" className="btn-primary">Back to Home</Link>
        </div>
      </div>
    </div>
  );
}
