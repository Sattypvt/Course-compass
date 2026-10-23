import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Target, TrendingUp, User, BookOpen, Award, Sparkles, BarChart3, Clock } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Course, Career, CareerRoadmap, Recommendation, RoadmapProgress } from '@/types';
import LoadingSpinner from '@/components/LoadingSpinner';

export default function Dashboard() {
  const { user, profile, refreshProfile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [savedCourses, setSavedCourses] = useState<{ course: Course; saved_id: string }[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [careers, setCareers] = useState<Career[]>([]);
  const [roadmapProgress, setRoadmapProgress] = useState<RoadmapProgress[]>([]);
  const [allRoadmaps, setAllRoadmaps] = useState<CareerRoadmap[]>([]);
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      if (!user) return;
      const [savedRes, recRes, careersRes, progressRes] = await Promise.all([
        supabase.from('saved_courses').select('id, course_id, created_at, course:courses(*)').eq('user_id', user.id).order('created_at', { ascending: false }),
        supabase.from('recommendations').select('id, course_id, reason, match_score, missing_skills, source, created_at, course:courses(*)').eq('user_id', user.id).order('created_at', { ascending: false }),
        supabase.from('careers').select('*'),
        supabase.from('roadmap_progress').select('*').eq('user_id', user.id).eq('completed', true),
      ]);

      setSavedCourses((savedRes.data ?? []).map((s: any) => ({ course: s.course as Course, saved_id: s.id })));
      setRecommendations((recRes.data ?? []) as unknown as Recommendation[]);
      setCareers(careersRes.data as Career[] ?? []);
      setRoadmapProgress(progressRes.data as RoadmapProgress[] ?? []);

      if (progressRes.data && progressRes.data.length > 0) {
        const stageIds = (progressRes.data as RoadmapProgress[]).map(p => p.roadmap_stage_id);
        const { data: stages } = await supabase.from('career_roadmaps').select('*').in('id', stageIds);
        setAllRoadmaps(stages as CareerRoadmap[] ?? []);
      }

      setFullName(profile?.full_name ?? '');
      setBio(profile?.bio ?? '');
      setLoading(false);
    })();
  }, [user, profile]);

  const handleSaveProfile = async () => {
    if (!user) return;
    setSaving(true);
    await supabase.from('profiles').update({ full_name: fullName, bio, updated_at: new Date().toISOString() }).eq('id', user.id);
    await refreshProfile();
    setSaving(false);
    setEditing(false);
  };

  const removeSavedCourse = async (savedId: string) => {
    await supabase.from('saved_courses').delete().eq('id', savedId);
    setSavedCourses(prev => prev.filter(s => s.saved_id !== savedId));
  };

  if (loading) return <LoadingSpinner message="Loading your dashboard..." />;

  const totalStages = allRoadmaps.length;
  const careerMatchMap = new Map<string, { career: Career; completed: number; total: number }>();
  allRoadmaps.forEach(stage => {
    const career = careers.find(c => c.id === stage.career_id);
    if (career) {
      const existing = careerMatchMap.get(career.id);
      if (existing) {
        existing.completed += 1;
      } else {
        careerMatchMap.set(career.id, { career, completed: 1, total: 0 });
      }
    }
  });

  return (
    <div className="container-max px-4 py-10 sm:px-6 lg:px-8">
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
            <div><p className="text-2xl font-bold text-slate-900">{totalStages}</p><p className="text-xs text-slate-500">Stages Completed</p></div>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100"><Award className="h-5 w-5 text-amber-600" /></div>
            <div><p className="text-2xl font-bold text-slate-900">{careerMatchMap.size}</p><p className="text-xs text-slate-500">Careers Tracked</p></div>
          </div>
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
          {careerMatchMap.size === 0 ? (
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
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
