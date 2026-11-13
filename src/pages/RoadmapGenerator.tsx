import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Map, Sparkles, Loader2, Trash2, Calendar, Clock, CheckCircle2, Circle,
  GraduationCap, Wrench, FolderKanban, BookOpen, Award, Briefcase, AlertTriangle,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { generateAIRoadmap, fetchSavedRoadmaps, deleteSavedRoadmap, toggleMilestone } from '@/lib/aiRoadmap';
import { AIRoadmap } from '@/types';
import LoadingSpinner from '@/components/LoadingSpinner';

const popularCareers = [
  'AI/ML Engineer', 'Web Developer', 'Data Analyst', 'Cybersecurity Analyst',
  'Cloud Engineer', 'UI/UX Designer', 'Data Scientist', 'Mobile Developer',
];

const skillSuggestions = [
  'Python', 'JavaScript', 'HTML', 'CSS', 'React', 'Node.js', 'SQL', 'Java',
  'Git', 'Linux', 'Docker', 'AWS', 'Figma', 'Tableau', 'Statistics', 'Networking',
];

export default function RoadmapGenerator() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [targetCareer, setTargetCareer] = useState('');
  const [currentSkills, setCurrentSkills] = useState<string[]>([]);
  const [weeklyHours, setWeeklyHours] = useState<number>(10);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedRoadmaps, setSavedRoadmaps] = useState<AIRoadmap[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setLoadingSaved(false);
      return;
    }
    fetchSavedRoadmaps(user.id)
      .then(setSavedRoadmaps)
      .catch(() => setSavedRoadmaps([]))
      .finally(() => setLoadingSaved(false));
  }, [user]);

  const toggleSkill = (skill: string) => {
    setCurrentSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const handleGenerate = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const result = await generateAIRoadmap(targetCareer.trim(), currentSkills, weeklyHours);
      navigate(`/roadmap/${result.roadmap_id}`, { state: { fresh: true } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteSavedRoadmap(id);
      setSavedRoadmaps((prev) => prev.filter((r) => r.id !== id));
    } catch {
      setError('Could not delete roadmap.');
    } finally {
      setDeletingId(null);
    }
  };

  if (authLoading || loadingSaved) return <LoadingSpinner message="Loading roadmaps..." />;

  return (
    <div className="container-max px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-violet-100 px-4 py-1.5 text-sm font-medium text-violet-700">
          <Sparkles className="h-4 w-4" />
          AI Career Roadmap Generator
        </div>
        <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">Build Your Personalized Career Path</h1>
        <p className="mx-auto mt-3 max-w-2xl text-slate-500">
          Enter your target career and current skills. Our AI creates a beginner-to-advanced roadmap with
          milestones, projects, free resources, and a realistic timeline.
        </p>
      </div>

      {/* Generator form */}
      <div className="card mx-auto max-w-3xl p-6 sm:p-8">
        <label className="mb-2 block text-sm font-semibold text-slate-700">Target career</label>
        <input
          value={targetCareer}
          onChange={(e) => setTargetCareer(e.target.value)}
          placeholder="e.g. AI/ML Engineer"
          maxLength={120}
          className="input-field"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {popularCareers.map((c) => (
            <button
              key={c}
              onClick={() => setTargetCareer(c)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                targetCareer === c
                  ? 'border-violet-500 bg-violet-50 text-violet-700'
                  : 'border-slate-200 text-slate-600 hover:border-violet-300'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <label className="mb-2 mt-6 block text-sm font-semibold text-slate-700">
          Current skills <span className="font-normal text-slate-400">(optional)</span>
        </label>
        <div className="flex flex-wrap gap-2">
          {skillSuggestions.map((s) => (
            <button
              key={s}
              onClick={() => toggleSkill(s)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                currentSkills.includes(s)
                  ? 'border-violet-500 bg-violet-50 text-violet-700'
                  : 'border-slate-200 text-slate-600 hover:border-violet-300'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <label className="mb-2 mt-6 block text-sm font-semibold text-slate-700">
          Study time: <span className="text-violet-600">{weeklyHours} hours / week</span>
        </label>
        <input
          type="range"
          min={2}
          max={40}
          step={2}
          value={weeklyHours}
          onChange={(e) => setWeeklyHours(Number(e.target.value))}
          className="w-full accent-violet-600"
        />

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        <button
          onClick={handleGenerate}
          disabled={!targetCareer.trim() || generating}
          className="btn-primary mt-6 w-full justify-center disabled:opacity-50 disabled:pointer-events-none"
        >
          {generating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating your roadmap...
            </>
          ) : (
            <>
              <Map className="h-4 w-4" />
              Generate Roadmap
            </>
          )}
        </button>
        {!user && (
          <p className="mt-2 text-center text-xs text-slate-500">
            You'll be asked to sign in so your roadmap can be saved.
          </p>
        )}
      </div>

      {/* Saved roadmaps */}
      {user && (
        <div className="mx-auto mt-10 max-w-3xl">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Map className="h-5 w-5 text-violet-600" />
            Your Saved Roadmaps ({savedRoadmaps.length})
          </h2>
          {savedRoadmaps.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center">
              <p className="text-sm text-slate-500">No saved roadmaps yet. Generate your first one above.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {savedRoadmaps.map((r) => {
                const milestones = r.milestones ?? [];
                const done = milestones.filter((m) => m.completed).length;
                const pct = milestones.length > 0 ? Math.round((done / milestones.length) * 100) : 0;
                return (
                  <div key={r.id} className="card flex items-center gap-4 p-4">
                    <Link to={`/roadmap/${r.id}`} className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold text-slate-900 hover:text-violet-700">
                        {r.target_career}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {r.estimated_timeline} · {done}/{milestones.length} milestones
                      </p>
                      <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100">
                        <div
                          className="h-1.5 rounded-full bg-gradient-to-r from-violet-500 to-purple-600"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </Link>
                    <button
                      onClick={() => handleDelete(r.id)}
                      disabled={deletingId === r.id}
                      className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                      aria-label="Delete roadmap"
                    >
                      {deletingId === r.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
