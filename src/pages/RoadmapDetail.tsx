import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Map, Loader2, Calendar, Clock, CheckCircle2, Circle,
  Wrench, FolderKanban, BookOpen, Award, Briefcase, AlertTriangle, ArrowLeft,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { fetchSavedRoadmaps, toggleMilestone } from '@/lib/aiRoadmap';
import { AIRoadmap, AIRoadmapMilestone } from '@/types';
import LoadingSpinner from '@/components/LoadingSpinner';

function MilestoneList({
  milestones,
  onToggle,
  busyId,
}: {
  milestones: AIRoadmapMilestone[];
  onToggle: (m: AIRoadmapMilestone) => void;
  busyId: string | null;
}) {
  return (
    <div className="space-y-4">
      {milestones.map((m, idx) => (
        <div key={m.id ?? idx} className="card p-5">
          <div className="flex items-start gap-3">
            <button
              onClick={() => onToggle(m)}
              disabled={busyId === m.id || !m.id}
              className="mt-0.5 flex-shrink-0 disabled:opacity-50"
              aria-label={m.completed ? 'Mark incomplete' : 'Mark complete'}
            >
              {m.completed ? (
                <CheckCircle2 className="h-6 w-6 text-emerald-500" />
              ) : (
                <Circle className="h-6 w-6 text-slate-300 transition-colors hover:text-violet-400" />
              )}
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold ${
                    m.completed ? 'bg-emerald-100 text-emerald-700' : 'bg-violet-100 text-violet-700'
                  }`}
                >
                  {idx + 1}
                </span>
                <h3 className={`font-semibold text-slate-900 ${m.completed ? 'line-through opacity-60' : ''}`}>
                  {m.stage_title}
                </h3>
                {m.estimated_duration && (
                  <span className="badge bg-slate-100 text-slate-600">
                    <Clock className="mr-1 h-3 w-3" />
                    {m.estimated_duration}
                  </span>
                )}
              </div>
              {m.description && <p className="mt-2 text-sm text-slate-600">{m.description}</p>}

              {m.skills.length > 0 && (
                <div className="mt-3">
                  <p className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-500">
                    <Wrench className="h-3.5 w-3.5" /> Skills to gain
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {m.skills.map((s) => (
                      <span key={s} className="rounded-md bg-violet-50 px-2 py-0.5 text-xs text-violet-700">{s}</span>
                    ))}
                  </div>
                </div>
              )}

              {m.projects.length > 0 && (
                <div className="mt-3">
                  <p className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-500">
                    <FolderKanban className="h-3.5 w-3.5" /> Build
                  </p>
                  <ul className="list-inside list-disc space-y-0.5 text-xs text-slate-600">
                    {m.projects.map((p, i) => <li key={i}>{p}</li>)}
                  </ul>
                </div>
              )}

              {m.resources.length > 0 && (
                <div className="mt-3">
                  <p className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-500">
                    <BookOpen className="h-3.5 w-3.5" /> Free resources
                  </p>
                  <ul className="space-y-0.5 text-xs text-slate-600">
                    {m.resources.map((r, i) => {
                      const urlMatch = r.match(/(https?:\/\/\S+)/);
                      if (urlMatch) {
                        const label = r.replace(urlMatch[0], '').trim() || urlMatch[0];
                        return (
                          <li key={i}>
                            <a href={urlMatch[0]} target="_blank" rel="noopener noreferrer" className="text-violet-600 hover:underline">
                              {label}
                            </a>
                          </li>
                        );
                      }
                      return <li key={i}>{r}</li>;
                    })}
                  </ul>
                </div>
              )}

              {m.certifications.length > 0 && (
                <div className="mt-3">
                  <p className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-500">
                    <Award className="h-3.5 w-3.5" /> Certifications
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {m.certifications.map((c, i) => (
                      <span key={i} className="rounded-md bg-amber-50 px-2 py-0.5 text-xs text-amber-700">{c}</span>
                    ))}
                  </div>
                </div>
              )}

              {m.portfolio_suggestions.length > 0 && (
                <div className="mt-3">
                  <p className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-500">
                    <Briefcase className="h-3.5 w-3.5" /> Portfolio additions
                  </p>
                  <ul className="list-inside list-disc space-y-0.5 text-xs text-slate-600">
                    {m.portfolio_suggestions.map((p, i) => <li key={i}>{p}</li>)}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function RoadmapDetail() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fresh = (location.state as { fresh?: boolean } | null)?.fresh ?? false;

  const [roadmap, setRoadmap] = useState<AIRoadmap | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    fetchSavedRoadmaps(user.id)
      .then((all) => {
        const found = all.find((r) => r.id === id);
        if (found) setRoadmap(found);
        else setError('Roadmap not found.');
      })
      .catch(() => setError('Could not load roadmap.'))
      .finally(() => setLoading(false));
  }, [id, user, authLoading, navigate]);

  const handleToggle = async (m: AIRoadmapMilestone) => {
    if (!m.id || !roadmap) return;
    setBusyId(m.id);
    const next = !m.completed;
    try {
      await toggleMilestone(m.id, next);
      setRoadmap({
        ...roadmap,
        milestones: (roadmap.milestones ?? []).map((x) =>
          x.id === m.id ? { ...x, completed: next, completed_at: next ? new Date().toISOString() : null } : x
        ),
      });
    } catch {
      setError('Could not update milestone.');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <LoadingSpinner message="Loading roadmap..." />;

  if (error || !roadmap) {
    return (
      <div className="container-max px-4 py-16 text-center">
        <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" />
        <p className="mt-3 text-slate-600">{error ?? 'Roadmap not found.'}</p>
        <Link to="/roadmap-generator" className="btn-primary mt-4">Back to Roadmaps</Link>
      </div>
    );
  }

  const milestones = [...(roadmap.milestones ?? [])].sort((a, b) => a.stage_order - b.stage_order);
  const done = milestones.filter((m) => m.completed).length;
  const pct = milestones.length > 0 ? Math.round((done / milestones.length) * 100) : 0;

  return (
    <div className="container-max px-4 py-10 sm:px-6 lg:px-8">
      <Link to="/roadmap-generator" className="mb-6 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-violet-600">
        <ArrowLeft className="h-4 w-4" /> All roadmaps
      </Link>

      {fresh && (
        <div className="mb-6 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-500" />
          <div>
            <p className="text-sm font-medium text-emerald-800">Your roadmap is ready and saved.</p>
            <p className="text-xs text-emerald-600">Click the circles to track milestones as you complete them.</p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="card mb-6 p-6 sm:p-8">
        <div className="mb-3 flex items-center gap-2 text-sm font-medium text-violet-600">
          <Map className="h-4 w-4" /> AI Career Roadmap
        </div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{roadmap.target_career}</h1>
        {roadmap.summary && <p className="mt-3 text-sm text-slate-600">{roadmap.summary}</p>}
        <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500">
          {roadmap.estimated_timeline && (
            <span className="badge bg-violet-50 text-violet-700"><Calendar className="mr-1 h-3 w-3" />{roadmap.estimated_timeline}</span>
          )}
          <span className="badge bg-slate-50 text-slate-600">{milestones.length} milestones</span>
        </div>
        {roadmap.current_skills.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {roadmap.current_skills.map((s) => (
              <span key={s} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{s}</span>
            ))}
          </div>
        )}

        {/* Progress */}
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600">{done} of {milestones.length} milestones complete</span>
            <span className="font-semibold text-violet-600">{pct}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100">
            <div
              className="h-2 rounded-full bg-gradient-to-r from-violet-500 to-purple-600 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3">
          <AlertTriangle className="h-4 w-4 text-red-500" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <MilestoneList milestones={milestones} onToggle={handleToggle} busyId={busyId} />
    </div>
  );
}
