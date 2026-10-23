import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Circle, Target, Award, Rocket, BookOpen } from 'lucide-react';
import * as Icons from 'lucide-react';
import { Code } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Career, CareerRoadmap, RoadmapProgress } from '@/types';
import { useAuth } from '@/context/AuthContext';
import LoadingSpinner from '@/components/LoadingSpinner';

export default function CareerDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [career, setCareer] = useState<Career | null>(null);
  const [roadmap, setRoadmap] = useState<CareerRoadmap[]>([]);
  const [progress, setProgress] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [careerRes, roadmapRes] = await Promise.all([
        supabase.from('careers').select('*').eq('id', id).maybeSingle(),
        supabase.from('career_roadmaps').select('*').eq('career_id', id).order('stage_order'),
      ]);
      setCareer(careerRes.data as Career | null);
      setRoadmap(roadmapRes.data as CareerRoadmap[] ?? []);

      if (user) {
        const { data: progData } = await supabase
          .from('roadmap_progress')
          .select('*')
          .in('roadmap_stage_id', (roadmapRes.data as CareerRoadmap[] ?? []).map(r => r.id))
          .eq('user_id', user.id);
        const progMap: Record<string, boolean> = {};
        (progData ?? []).forEach((p: RoadmapProgress) => {
          progMap[p.roadmap_stage_id] = p.completed;
        });
        setProgress(progMap);
      }
      setLoading(false);
    })();
  }, [id, user]);

  const toggleProgress = async (stageId: string) => {
    if (!user) return;
    const isCompleted = progress[stageId];
    if (isCompleted) {
      await supabase.from('roadmap_progress').delete().eq('roadmap_stage_id', stageId).eq('user_id', user.id);
      setProgress(prev => { const n = { ...prev }; delete n[stageId]; return n; });
    } else {
      await supabase.from('roadmap_progress').insert({ roadmap_stage_id: stageId, user_id: user.id, completed: true, completed_at: new Date().toISOString() });
      setProgress(prev => ({ ...prev, [stageId]: true }));
    }
  };

  if (loading) return <LoadingSpinner message="Loading career details..." />;
  if (!career) return (
    <div className="container-max px-4 py-20 text-center">
      <h2 className="text-xl font-semibold text-slate-900">Career not found</h2>
      <Link to="/careers" className="btn-primary mt-4">Back to Careers</Link>
    </div>
  );

  const IconComponent = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[career.icon_name ?? 'Code'] ?? Code;
  const completedCount = Object.values(progress).filter(Boolean).length;
  const progressPercent = roadmap.length > 0 ? Math.round((completedCount / roadmap.length) * 100) : 0;

  return (
    <div className="container-max px-4 py-10 sm:px-6 lg:px-8">
      <Link to="/careers" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-violet-700 mb-6">
        <ArrowLeft className="h-4 w-4" />
        Back to Careers
      </Link>

      {/* Career header */}
      <div className="card p-6 sm:p-8 mb-8">
        <div className="flex items-start gap-4 mb-6">
          <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-violet-500/20">
            <IconComponent className="h-8 w-8 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{career.title}</h1>
            {career.avg_salary && <p className="mt-1 text-slate-500">{career.avg_salary}</p>}
          </div>
        </div>

        <p className="text-slate-600 leading-relaxed mb-6">{career.description}</p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {career.required_skills && career.required_skills.length > 0 && (
            <div>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Target className="h-4 w-4 text-violet-600" />
                Required Skills
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {career.required_skills.map(s => (
                  <span key={s} className="rounded-md bg-violet-50 px-2 py-1 text-xs text-violet-700">{s}</span>
                ))}
              </div>
            </div>
          )}
          {career.qualifications && career.qualifications.length > 0 && (
            <div>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Award className="h-4 w-4 text-violet-600" />
                Qualifications
              </h3>
              <ul className="space-y-1">
                {career.qualifications.map((q, i) => (
                  <li key={i} className="text-xs text-slate-600 flex items-start gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-violet-500 mt-0.5 flex-shrink-0" />
                    {q}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {career.suggested_projects && career.suggested_projects.length > 0 && (
            <div>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Rocket className="h-4 w-4 text-violet-600" />
                Suggested Projects
              </h3>
              <ul className="space-y-1">
                {career.suggested_projects.map((p, i) => (
                  <li key={i} className="text-xs text-slate-600 flex items-start gap-1.5">
                    <Rocket className="h-3.5 w-3.5 text-violet-500 mt-0.5 flex-shrink-0" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Roadmap */}
      {roadmap.length > 0 && (
        <div className="card p-6 sm:p-8">
          <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
            <h2 className="text-xl font-bold text-slate-900">Learning Roadmap</h2>
            {user && (
              <div className="flex items-center gap-3">
                <span className="text-sm text-slate-500">{completedCount}/{roadmap.length} completed</span>
                <div className="h-2 w-24 rounded-full bg-slate-200">
                  <div className="h-2 rounded-full bg-gradient-to-r from-violet-500 to-purple-600 transition-all" style={{ width: `${progressPercent}%` }} />
                </div>
              </div>
            )}
          </div>

          {!user && (
            <div className="mb-6 rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-700">
              <Link to="/login" className="font-semibold underline">Sign in</Link> to track your progress through this roadmap.
            </div>
          )}

          <div className="space-y-4">
            {roadmap.map((stage, idx) => {
              const isCompleted = progress[stage.id];
              return (
                <div key={stage.id} className="relative">
                  {idx < roadmap.length - 1 && (
                    <div className={`absolute left-5 top-12 bottom-0 w-0.5 ${isCompleted ? 'bg-violet-600' : 'bg-slate-200'}`} />
                  )}
                  <div className={`flex gap-4 rounded-xl border-2 p-4 transition-all ${isCompleted ? 'border-violet-300 bg-violet-50' : 'border-slate-200 bg-white'}`}>
                    <button
                      onClick={() => user && toggleProgress(stage.id)}
                      disabled={!user}
                      className="flex-shrink-0 mt-0.5"
                      aria-label={isCompleted ? 'Mark as incomplete' : 'Mark as complete'}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="h-10 w-10 text-violet-600" />
                      ) : (
                        <Circle className="h-10 w-10 text-slate-300 hover:text-violet-400" />
                      )}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">
                          {stage.stage_order}
                        </span>
                        <h3 className="font-semibold text-slate-900">{stage.stage_title}</h3>
                      </div>
                      <p className="text-sm text-slate-600 mb-3">{stage.description}</p>

                      {stage.skills && stage.skills.length > 0 && (
                        <div className="mb-3">
                          <p className="text-xs font-medium text-slate-500 mb-1">Skills to learn:</p>
                          <div className="flex flex-wrap gap-1.5">
                            {stage.skills.map(s => <span key={s} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{s}</span>)}
                          </div>
                        </div>
                      )}

                      {stage.projects && stage.projects.length > 0 && (
                        <div className="mb-3">
                          <p className="text-xs font-medium text-slate-500 mb-1">Projects:</p>
                          <ul className="space-y-0.5">
                            {stage.projects.map((p, i) => (
                              <li key={i} className="text-xs text-slate-600 flex items-start gap-1.5">
                                <Rocket className="h-3 w-3 text-violet-500 mt-0.5 flex-shrink-0" />
                                {p}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {stage.resources && stage.resources.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-slate-500 mb-1">Resources:</p>
                          <ul className="space-y-0.5">
                            {stage.resources.map((r, i) => (
                              <li key={i} className="text-xs text-violet-600 flex items-start gap-1.5">
                                <BookOpen className="h-3 w-3 mt-0.5 flex-shrink-0" />
                                {r}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
