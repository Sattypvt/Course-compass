import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark, Target, TrendingUp, BookOpen, Award, Sparkles, BarChart3,
  Flame, CalendarCheck, ArrowRight, Pencil, Check, MessageSquare, FileText,
  Map as MapIcon, Lightbulb, AlertCircle, Mic, Brain, Plus, Trash2,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Course, Career, CareerRoadmap, Recommendation, RoadmapProgress, AIRoadmap, MockInterview, LearningGoal } from '@/types';
import { fetchWeeklyGoal, saveWeeklyGoal, fetchActivityCounts } from '@/lib/dashboard';
import { fetchLearningGoals, createLearningGoal, updateLearningGoalStatus, deleteLearningGoal } from '@/lib/learningGoals';
import LoadingSpinner from '@/components/LoadingSpinner';

function BarChart({ data }: { data: { date: string; count: number }[] }) {
  const max = Math.max(1, ...data.map(d => d.count));
  return (
    <div>
      <div className="flex h-28 items-end gap-[3px]">
        {data.map(d => (
          <div
            key={d.date}
            title={`${d.date}: ${d.count} ${d.count === 1 ? 'action' : 'actions'}`}
            className="flex-1 rounded-t-sm bg-violet-500/80 transition-colors hover:bg-violet-600"
            style={{ height: `${Math.max(4, (d.count / max) * 100)}%`, minHeight: '4px' }}
          />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] text-slate-400">
        <span>{new Date(data[0]?.date ?? '').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
        <span>Today</span>
      </div>
    </div>
  );
}

interface NextAction { label: string; to: string; cta: string }

export default function Dashboard() {
  const { user, profile, refreshProfile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savedCourses, setSavedCourses] = useState<{ course: Course; saved_id: string }[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [careers, setCareers] = useState<Career[]>([]);
  const [roadmapProgress, setRoadmapProgress] = useState<RoadmapProgress[]>([]);
  const [allRoadmaps, setAllRoadmaps] = useState<CareerRoadmap[]>([]);
  const [aiRoadmaps, setAiRoadmaps] = useState<AIRoadmap[]>([]);
  const [resumeCount, setResumeCount] = useState(0);
  const [interviews, setInterviews] = useState<MockInterview[]>([]);
  const [skillGapCount, setSkillGapCount] = useState(0);
  const [learningGoals, setLearningGoals] = useState<LearningGoal[]>([]);
  const [newGoal, setNewGoal] = useState('');
  const [activity, setActivity] = useState<{ date: string; count: number }[]>([]);
  const [goal, setGoal] = useState<number>(3);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState('3');
  const [savingGoal, setSavingGoal] = useState(false);
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      if (!user) return;
      try {
        const [savedRes, recRes, careersRes, progressRes, aiRoadmapsRes, resumesRes, interviewsRes, skillGapRes, goalsRes, goalRes, activityRes] = await Promise.all([
          supabase.from('saved_courses').select('id, course_id, created_at, course:courses(*)').eq('user_id', user.id).order('created_at', { ascending: false }),
          supabase.from('recommendations').select('id, course_id, reason, match_score, missing_skills, source, created_at, course:courses(*)').eq('user_id', user.id).order('created_at', { ascending: false }),
          supabase.from('careers').select('*'),
          supabase.from('roadmap_progress').select('*').eq('user_id', user.id).eq('completed', true),
          supabase.from('ai_roadmaps').select('*, milestones:ai_roadmap_milestones(*)').eq('user_id', user.id).order('created_at', { ascending: false }),
          supabase.from('resume_analyses').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
          supabase.from('mock_interviews').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(10),
          supabase.from('skill_assessments').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
          fetchLearningGoals(user.id),
          fetchWeeklyGoal(user.id),
          fetchActivityCounts(user.id, 42),
        ]);

        setSavedCourses((savedRes.data ?? []).map((s: any) => ({ course: s.course as Course, saved_id: s.id })));
        setRecommendations((recRes.data ?? []) as unknown as Recommendation[]);
        setCareers(careersRes.data as Career[] ?? []);
        setRoadmapProgress(progressRes.data as RoadmapProgress[] ?? []);
        setAiRoadmaps((aiRoadmapsRes.data ?? []) as unknown as AIRoadmap[]);
        setResumeCount(resumesRes.count ?? 0);
        setInterviews((interviewsRes.data ?? []) as MockInterview[]);
        setSkillGapCount(skillGapRes.count ?? 0);
        setLearningGoals(goalsRes);
        if (goalRes !== null) { setGoal(goalRes); setGoalDraft(String(goalRes)); }
        setActivity(activityRes);

        if (progressRes.data && progressRes.data.length > 0) {
          const stageIds = (progressRes.data as RoadmapProgress[]).map(p => p.roadmap_stage_id);
          const { data: stages } = await supabase.from('career_roadmaps').select('*').in('id', stageIds);
          setAllRoadmaps(stages as CareerRoadmap[] ?? []);
        }
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Could not load your dashboard.');
      } finally {
        setFullName(profile?.full_name ?? '');
        setBio(profile?.bio ?? '');
        setLoading(false);
      }
    })();
  }, [user, profile]);

  const handleSaveProfile = async () => {
    if (!user) return;
    setSaving(true);
    await refreshProfile();
    await supabase.from('profiles').update({ full_name: fullName, bio, updated_at: new Date().toISOString() }).eq('id', user.id);
    await refreshProfile();
    setSaving(false);
    setEditing(false);
  };

  const handleSaveGoal = async () => {
    if (!user) return;
    setSavingGoal(true);
    try {
      const parsed = parseInt(goalDraft, 10);
      if (Number.isNaN(parsed) || parsed < 1 || parsed > 50) throw new Error('Goal must be between 1 and 50');
      await saveWeeklyGoal(user.id, parsed);
      setGoal(parsed);
      setEditingGoal(false);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not save goal');
    } finally {
      setSavingGoal(false);
    }
  };

  const removeSavedCourse = async (savedId: string) => {
    await supabase.from('saved_courses').delete().eq('id', savedId);
    setSavedCourses(prev => prev.filter(s => s.saved_id !== savedId));
  };

  if (loading) return <LoadingSpinner message="Loading your dashboard..." />;

  const totalStages = allRoadmaps.length;
  const careerMatchMap = new globalThis.Map<string, { career: Career; completed: number }>();
  allRoadmaps.forEach(stage => {
    const career = careers.find(c => c.id === stage.career_id);
    if (career) {
      const existing = careerMatchMap.get(career.id);
      if (existing) existing.completed += 1;
      else careerMatchMap.set(career.id, { career, completed: 1 });
    }
  });

  const aiMilestonesTotal = aiRoadmaps.reduce((n, r) => n + (r.milestones?.length ?? 0), 0);
  const aiMilestonesDone = aiRoadmaps.reduce((n, r) => n + (r.milestones?.filter(m => m.completed).length ?? 0), 0);

  const thisWeek = activity.slice(-7).reduce((n, d) => n + d.count, 0);
  const lastWeek = activity.slice(-14, -7).reduce((n, d) => n + d.count, 0);
  const weekDelta = thisWeek - lastWeek;
  const streak = useMemo(() => {
    let s = 0;
    for (let i = activity.length - 1; i >= 0; i--) {
      if (activity[i].count > 0) s++;
      else break;
    }
    return s;
  }, [activity]);
  const weekPct = Math.min(100, Math.round((thisWeek / Math.max(1, goal)) * 100));

  // Smart next best actions — most specific first.
  const nextActions: NextAction[] = [];
  if (!profile?.field_of_interest?.length && !profile?.career_goal) {
    nextActions.push({ label: 'Tell us your interests so we can personalize everything', to: '/courses', cta: 'Set preferences' });
  }
  if (recommendations.length === 0) {
    nextActions.push({ label: 'Run the AI Course Finder to get your first picks', to: '/courses', cta: 'Find courses' });
  }
  if (aiRoadmaps.length === 0) {
    nextActions.push({ label: 'Generate an AI roadmap for your dream career', to: '/roadmap-generator', cta: 'Build roadmap' });
  } else if (aiMilestonesDone < aiMilestonesTotal) {
    const next = aiRoadmaps
      .flatMap(r => (r.milestones ?? []).filter(m => !m.completed).map(m => ({ r, m })))
      .sort((a, b) => a.m.stage_order - b.m.stage_order)[0];
    if (next) {
      nextActions.push({ label: `Next step on ${next.r.target_career}: ${next.m.stage_title}`, to: `/roadmap/${next.r.id}`, cta: 'Continue' });
    }
  }
  if (resumeCount === 0) {
    nextActions.push({ label: 'Get your resume reviewed by AI before you apply anywhere', to: '/resume-analyzer', cta: 'Analyze resume' });
  }
  if (skillGapCount === 0) {
    nextActions.push({ label: 'Run an AI skill gap analysis to see where you stand', to: '/skill-gap', cta: 'Analyze skills' });
  }
  if (interviews.length === 0) {
    nextActions.push({ label: 'Practice a mock interview to prepare for real ones', to: '/mock-interview', cta: 'Start interview' });
  }

  // Insights — plain observations from real data, no fabrication.
  const insights: { icon: typeof Lightbulb; tone: string; text: string }[] = [];
  if (weekDelta > 0) insights.push({ icon: TrendingUp, tone: 'text-emerald-600', text: `You did ${thisWeek} learning actions this week — up ${weekDelta} from last week. Keep it going!` });
  else if (thisWeek === 0 && lastWeek > 0) insights.push({ icon: AlertCircle, tone: 'text-amber-600', text: 'No activity this week yet. Pick up where you left off to keep momentum.' });
  else if (thisWeek > 0 && weekDelta < 0) insights.push({ icon: TrendingUp, tone: 'text-slate-500', text: `Slightly quieter than last week (${thisWeek} vs ${lastWeek}). One small step today resets the trend.` });
  if (streak >= 3) insights.push({ icon: Flame, tone: 'text-orange-500', text: `${streak}-day activity streak — consistency beats intensity.` });
  if (recommendations.length > 0 && savedCourses.length === 0) insights.push({ icon: Bookmark, tone: 'text-violet-600', text: 'You have recommendations but nothing saved. Save a course to start building your plan.' });
  if (aiMilestonesTotal > 0) {
    const pct = Math.round((aiMilestonesDone / aiMilestonesTotal) * 100);
    insights.push({ icon: MapIcon, tone: 'text-fuchsia-600', text: `You've completed ${aiMilestonesDone} of ${aiMilestonesTotal} AI roadmap steps (${pct}%).` });
  }

  return (
    <div className="container-max px-4 py-10 sm:px-6 lg:px-8">
      {loadError && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4" /> {loadError}
        </div>
      )}

      {/* Profile header */}
      <div className="card p-6 sm:p-8 mb-8">
        <div className="flex flex-col sm:flex-row items-start gap-6">
          <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-2xl font-bold text-white shadow-lg shadow-violet-500/20">
            {(profile?.full_name ?? 'U').charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0 w-full">
            {editing ? (
              <div className="space-y-3">
                <input value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Full name" className="input-field" />
                <textarea value={bio} onChange={e => setBio(e.target.value)} placeholder="Tell us about yourself..." className="input-field min-h-[80px]" />
                <div className="flex gap-2">
                  <button onClick={handleSaveProfile} disabled={saving} className="btn-primary">Save</button>
                  <button onClick={() => { setEditing(false); setFullName(profile?.full_name ?? ''); setBio(profile?.bio ?? ''); }} className="btn-secondary">Cancel</button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <h1 className="text-2xl font-bold text-slate-900">{profile?.full_name || 'Your Profile'}</h1>
                    <p className="text-sm text-slate-500">{user?.email}</p>
                  </div>
                  <button onClick={() => setEditing(true)} className="btn-ghost">Edit Profile</button>
                </div>
                {profile?.bio && <p className="mt-3 text-sm text-slate-600">{profile.bio}</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  {profile?.education_level && <span className="badge bg-slate-100 text-slate-700">{profile.education_level}</span>}
                  {profile?.field_of_interest?.map(f => <span key={f} className="badge bg-violet-100 text-violet-700">{f}</span>)}
                  {profile?.career_goal && <span className="badge bg-fuchsia-100 text-fuchsia-700">Goal: {profile.career_goal}</span>}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Stats overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100"><Bookmark className="h-5 w-5 text-violet-600" /></div>
            <div><p className="text-2xl font-bold text-slate-900">{savedCourses.length}</p><p className="text-xs text-slate-500">Saved Courses</p></div>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-fuchsia-100"><Sparkles className="h-5 w-5 text-fuchsia-600" /></div>
            <div><p className="text-2xl font-bold text-slate-900">{recommendations.length}</p><p className="text-xs text-slate-500">Recommendations</p></div>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100"><Target className="h-5 w-5 text-emerald-600" /></div>
            <div><p className="text-2xl font-bold text-slate-900">{totalStages + aiMilestonesDone}</p><p className="text-xs text-slate-500">Steps Completed</p></div>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100"><Flame className="h-5 w-5 text-amber-600" /></div>
            <div><p className="text-2xl font-bold text-slate-900">{streak}</p><p className="text-xs text-slate-500">Day Streak</p></div>
          </div>
        </div>
      </div>

      {/* Activity chart + weekly goal */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="card p-6 lg:col-span-2">
          <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold text-slate-900">
            <BarChart3 className="h-5 w-5 text-violet-600" />
            Learning Activity
          </h2>
          <p className="mb-4 text-xs text-slate-500">Last 6 weeks — courses saved, steps completed, resumes analyzed, mentor chats</p>
          <BarChart data={activity} />
        </div>

        <div className="card p-6 flex flex-col">
          <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold text-slate-900">
            <CalendarCheck className="h-5 w-5 text-emerald-600" />
            Weekly Goal
          </h2>
          <p className="mb-4 text-xs text-slate-500">Learning actions you aim for each week</p>
          {editingGoal ? (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-slate-700" htmlFor="goal-input">Actions per week (1–50)</label>
              <input
                id="goal-input"
                type="number"
                min={1}
                max={50}
                value={goalDraft}
                onChange={e => setGoalDraft(e.target.value)}
                className="input-field"
              />
              <div className="flex gap-2">
                <button onClick={handleSaveGoal} disabled={savingGoal} className="btn-primary flex-1 justify-center">Save</button>
                <button onClick={() => setEditingGoal(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold text-slate-900">{thisWeek}</span>
                <span className="text-sm text-slate-500">/ {goal} this week</span>
                <button
                  onClick={() => { setGoalDraft(String(goal)); setEditingGoal(true); }}
                  className="ml-auto rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Edit weekly goal"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 h-2.5 w-full rounded-full bg-slate-200">
                <div
                  className={`h-2.5 rounded-full transition-all ${thisWeek >= goal ? 'bg-gradient-to-r from-emerald-500 to-emerald-400' : 'bg-gradient-to-r from-violet-500 to-purple-500'}`}
                  style={{ width: `${weekPct}%` }}
                />
              </div>
              <p className="mt-2 text-xs font-medium">
                {thisWeek >= goal
                  ? <span className="text-emerald-600">Goal reached — brilliant work!</span>
                  : <span className="text-slate-500">{goal - thisWeek} more to hit your goal</span>}
              </p>
              <div className="mt-auto pt-4">
                <span className={`badge ${thisWeek >= goal ? 'bg-emerald-100 text-emerald-700' : weekPct >= 50 ? 'bg-violet-100 text-violet-700' : 'bg-amber-100 text-amber-700'}`}>
                  {thisWeek >= goal ? 'On track' : weekPct >= 50 ? 'Making progress' : 'Just getting started'}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Insights + Next best actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Lightbulb className="h-5 w-5 text-amber-500" />
            Insights
          </h2>
          {insights.length === 0 ? (
            <p className="text-sm text-slate-500">Start learning to unlock personalized insights about your progress.</p>
          ) : (
            <ul className="space-y-3">
              {insights.map((ins, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <ins.icon className={`mt-0.5 h-4 w-4 flex-shrink-0 ${ins.tone}`} />
                  <span className="text-sm text-slate-600">{ins.text}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-900">
            <ArrowRight className="h-5 w-5 text-fuchsia-600" />
            Next Best Actions
          </h2>
          {nextActions.length === 0 ? (
            <p className="text-sm text-slate-500">You're all caught up! Explore new careers or chat with your AI mentor for what's next.</p>
          ) : (
            <ul className="space-y-3">
              {nextActions.slice(0, 4).map((a, i) => (
                <li key={i} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
                  <span className="text-sm text-slate-700 min-w-0">{a.label}</span>
                  <Link to={a.to} className="btn-secondary flex-shrink-0 text-xs">{a.cta}</Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Saved Courses */}
        <div className="card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Bookmark className="h-5 w-5 text-violet-600" />
            Saved Courses
          </h2>
          {savedCourses.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-500">No saved courses yet.</p>
              <Link to="/courses" className="btn-secondary mt-3">Browse Courses</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {savedCourses.map(({ course, saved_id }) => (
                <div key={saved_id} className="flex items-start gap-3 rounded-xl border border-slate-200 p-3">
                  <div className="flex-1 min-w-0">
                    <Link to={`/courses/${course.id}`} className="text-sm font-medium text-slate-900 hover:text-violet-700 line-clamp-1">{course.title}</Link>
                    <p className="text-xs text-slate-500">{course.provider}</p>
                    <div className="mt-1 flex gap-2">
                      {course.is_free ? <span className="badge bg-emerald-100 text-emerald-700">Free</span> : <span className="badge bg-slate-100 text-slate-700">${course.price}</span>}
                      {course.difficulty && <span className="badge bg-slate-100 text-slate-700">{course.difficulty}</span>}
                    </div>
                  </div>
                  <button onClick={() => removeSavedCourse(saved_id)} className="text-xs text-red-500 hover:text-red-700 flex-shrink-0">Remove</button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recommendations */}
        <div className="card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Sparkles className="h-5 w-5 text-fuchsia-600" />
            Recommended For You
          </h2>
          {recommendations.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-500">No recommendations yet.</p>
              <a href="/#course-finder" className="btn-secondary mt-3">Find Courses</a>
            </div>
          ) : (
            <div className="space-y-3">
              {recommendations.slice(0, 5).map((rec) => (
                <div key={rec.id} className="rounded-xl border border-slate-200 p-3">
                  <Link to={`/courses/${rec.course_id}`} className="text-sm font-medium text-slate-900 hover:text-violet-700 line-clamp-1">
                    {rec.course?.title}
                  </Link>
                  <p className="mt-1 text-xs text-slate-500 line-clamp-2">{rec.reason}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="badge bg-violet-100 text-violet-700">{rec.match_score}% match</span>
                    <span className="text-xs text-slate-400">{rec.source}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Career Progress */}
        <div className="card p-6 lg:col-span-2">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-900">
            <TrendingUp className="h-5 w-5 text-emerald-600" />
            Career Roadmap Progress
          </h2>
          {careerMatchMap.size === 0 && aiRoadmaps.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-500">No roadmap progress yet. Start tracking a career path.</p>
              <Link to="/careers" className="btn-secondary mt-3">Explore Careers</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {Array.from(careerMatchMap.values()).map(({ career, completed }) => (
                <Link key={career.id} to={`/careers/${career.id}`} className="rounded-xl border border-slate-200 p-4 hover:border-violet-300 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-slate-900 text-sm">{career.title}</h3>
                    <span className="text-xs font-medium text-violet-600">{completed} stages done</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-200">
                    <div className="h-2 rounded-full bg-gradient-to-r from-violet-500 to-purple-600" style={{ width: `${Math.min((completed / 5) * 100, 100)}%` }} />
                  </div>
                </Link>
              ))}
              {aiRoadmaps.map(r => {
                const done = r.milestones?.filter(m => m.completed).length ?? 0;
                const total = r.milestones?.length ?? 0;
                return (
                  <Link key={r.id} to={`/roadmap/${r.id}`} className="rounded-xl border border-slate-200 p-4 hover:border-violet-300 transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-medium text-slate-900 text-sm flex items-center gap-1.5">
                        <Award className="h-3.5 w-3.5 text-fuchsia-500" />{r.target_career}
                      </h3>
                      <span className="text-xs font-medium text-fuchsia-600">{done}/{total} steps</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-200">
                      <div className="h-2 rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Mock Interview Performance */}
        <div className="card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Mic className="h-5 w-5 text-violet-600" />
            Mock Interviews
          </h2>
          {interviews.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-500">No interviews yet.</p>
              <Link to="/mock-interview" className="btn-secondary mt-3">Start Practice</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {interviews.slice(0, 4).map((iv) => (
                <Link key={iv.id} to="/mock-interview" className="block rounded-xl border border-slate-200 p-3 hover:border-violet-300 transition-colors">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-sm font-medium text-slate-900 line-clamp-1">{iv.target_role}</p>
                    {iv.overall_score !== null && (
                      <span className="text-sm font-bold text-violet-600 flex-shrink-0">{iv.overall_score}/100</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="badge bg-slate-100 text-slate-600 capitalize">{iv.difficulty}</span>
                    <span className={`badge capitalize ${iv.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{iv.status}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Learning Goals */}
        <div className="card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Target className="h-5 w-5 text-emerald-600" />
            Learning Goals
          </h2>
          <div className="flex gap-2 mb-3">
            <input
              value={newGoal}
              onChange={(e) => setNewGoal(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && newGoal.trim() && user) { createLearningGoal(newGoal.trim(), 'skill', null).then((g) => { if (g) setLearningGoals(prev => [g, ...prev]); setNewGoal(''); }).catch(() => {}); } }}
              placeholder="Add a learning goal..."
              className="input-field text-sm"
            />
            <button
              onClick={() => { if (newGoal.trim() && user) { createLearningGoal(newGoal.trim(), 'skill', null).then((g) => { if (g) setLearningGoals(prev => [g, ...prev]); setNewGoal(''); }).catch(() => {}); } }}
              className="btn-secondary flex-shrink-0"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          {learningGoals.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">Set goals to track your learning milestones.</p>
          ) : (
            <div className="space-y-2 max-h-[200px] overflow-y-auto scrollbar-hide">
              {learningGoals.slice(0, 6).map((g) => (
                <div key={g.id} className="flex items-center gap-2 rounded-xl border border-slate-200 p-2.5">
                  <button
                    onClick={() => { updateLearningGoalStatus(g.id, g.status === 'completed' ? 'active' : 'completed').then(() => setLearningGoals(prev => prev.map(x => x.id === g.id ? { ...x, status: x.status === 'completed' ? 'active' : 'completed' } : x))).catch(() => {}); }}
                    className={`flex h-5 w-5 items-center justify-center rounded-full border flex-shrink-0 ${g.status === 'completed' ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300'}`}
                  >
                    {g.status === 'completed' && <Check className="h-3 w-3" />}
                  </button>
                  <span className={`text-sm flex-1 min-w-0 ${g.status === 'completed' ? 'line-through text-slate-400' : 'text-slate-700'}`}>{g.title}</span>
                  <button onClick={() => { deleteLearningGoal(g.id).then(() => setLearningGoals(prev => prev.filter(x => x.id !== g.id))).catch(() => {}); }} className="text-red-500 hover:text-red-700 p-1 flex-shrink-0">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick links */}
        <div className="card p-6 lg:col-span-2">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Quick Links</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <Link to="/ai-mentor" className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 p-4 transition-colors hover:border-violet-300 hover:bg-violet-50/50">
              <MessageSquare className="h-5 w-5 text-violet-600" />
              <p className="text-xs font-medium text-slate-900">AI Mentor</p>
            </Link>
            <Link to="/skill-gap" className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 p-4 transition-colors hover:border-violet-300 hover:bg-violet-50/50">
              <Brain className="h-5 w-5 text-fuchsia-600" />
              <p className="text-xs font-medium text-slate-900">Skill Gap</p>
              <p className="text-[10px] text-slate-500">{skillGapCount} analyses</p>
            </Link>
            <Link to="/mock-interview" className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 p-4 transition-colors hover:border-violet-300 hover:bg-violet-50/50">
              <Mic className="h-5 w-5 text-violet-600" />
              <p className="text-xs font-medium text-slate-900">Interviews</p>
              <p className="text-[10px] text-slate-500">{interviews.length} sessions</p>
            </Link>
            <Link to="/learning-assistant" className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 p-4 transition-colors hover:border-violet-300 hover:bg-violet-50/50">
              <BookOpen className="h-5 w-5 text-emerald-600" />
              <p className="text-xs font-medium text-slate-900">Learn</p>
            </Link>
            <Link to="/resume-analyzer" className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 p-4 transition-colors hover:border-violet-300 hover:bg-violet-50/50">
              <FileText className="h-5 w-5 text-fuchsia-600" />
              <p className="text-xs font-medium text-slate-900">Resume</p>
              <p className="text-[10px] text-slate-500">{resumeCount} analyses</p>
            </Link>
            <Link to="/roadmap-generator" className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 p-4 transition-colors hover:border-violet-300 hover:bg-violet-50/50">
              <MapIcon className="h-5 w-5 text-emerald-600" />
              <p className="text-xs font-medium text-slate-900">Roadmaps</p>
              <p className="text-[10px] text-slate-500">{aiRoadmaps.length} saved</p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
