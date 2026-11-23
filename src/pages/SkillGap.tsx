import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Target, Sparkles, TrendingUp, AlertCircle, CheckCircle2, Brain,
  ArrowRight, Trash2, GraduationCap, Lightbulb, Loader2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { analyzeSkillGap, fetchSkillAssessments, deleteSkillAssessment } from '@/lib/aiSkillGap';
import { SkillAssessment, SkillGapResponse } from '@/types';
import { supabase } from '@/lib/supabase';
import LoadingSpinner from '@/components/LoadingSpinner';

const proficiencyColors: Record<string, string> = {
  none: 'bg-slate-200 text-slate-600',
  basic: 'bg-amber-100 text-amber-700',
  intermediate: 'bg-blue-100 text-blue-700',
  advanced: 'bg-emerald-100 text-emerald-700',
};

const proficiencyWidth: Record<string, string> = {
  none: '0%',
  basic: '33%',
  intermediate: '66%',
  advanced: '100%',
};

export default function SkillGap() {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [assessments, setAssessments] = useState<SkillAssessment[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [targetCareer, setTargetCareer] = useState('');
  const [currentSkills, setCurrentSkills] = useState('');
  const [latestResult, setLatestResult] = useState<SkillGapResponse | null>(null);
  const [careers, setCareers] = useState<{ id: string; title: string; required_skills: string[] }[]>([]);

  useEffect(() => {
    (async () => {
      if (!user) return;
      try {
        const [assessRes, careersRes] = await Promise.all([
          fetchSkillAssessments(user.id),
          supabase.from('careers').select('id, title, required_skills'),
        ]);
        setAssessments(assessRes);
        setCareers((careersRes.data ?? []) as { id: string; title: string; required_skills: string[] }[]);
        if (assessRes.length > 0) {
          setLatestResult({
            assessment_id: assessRes[0].id,
            target_career: assessRes[0].target_career,
            current_skills: assessRes[0].current_skills,
            required_skills: assessRes[0].required_skills,
            acquired_skills: assessRes[0].acquired_skills,
            missing_skills: assessRes[0].missing_skills,
            priority_skills: assessRes[0].priority_skills,
            recommended_courses: assessRes[0].recommended_courses,
            proficiency_map: assessRes[0].proficiency_map,
            source: 'ai',
          });
        }
        if (profile?.skills?.length) setCurrentSkills(profile.skills.join(', '));
        if (profile?.career_goal) setTargetCareer(profile.career_goal);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load data');
      } finally {
        setLoading(false);
      }
    })();
  }, [user, profile]);

  const handleAnalyze = async () => {
    if (!targetCareer.trim()) {
      setError('Please enter a target career');
      return;
    }
    setAnalyzing(true);
    setError(null);
    try {
      const skills = currentSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const result = await analyzeSkillGap(targetCareer.trim(), skills);
      setLatestResult(result);
      if (user) {
        const updated = await fetchSkillAssessments(user.id);
        setAssessments(updated);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteSkillAssessment(id);
      setAssessments((prev) => prev.filter((a) => a.id !== id));
      if (latestResult?.assessment_id === id) setLatestResult(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete');
    }
  };

  const handleCareerSelect = (careerTitle: string, requiredSkills: string[]) => {
    setTargetCareer(careerTitle);
    if (!currentSkills && profile?.skills?.length) {
      setCurrentSkills(profile.skills.join(', '));
    }
  };

  if (loading) return <LoadingSpinner message="Loading skill assessments..." />;

  const acquiredCount = latestResult?.acquired_skills.length ?? 0;
  const missingCount = latestResult?.missing_skills.length ?? 0;
  const totalSkills = acquiredCount + missingCount;
  const progressPct = totalSkills > 0 ? Math.round((acquiredCount / totalSkills) * 100) : 0;

  return (
    <div className="container-max px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-violet-100 px-4 py-1.5 text-sm font-medium text-violet-700">
          <Target className="h-4 w-4" />
          AI Skill Gap Analyzer
        </div>
        <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">Discover Your Skill Gaps</h1>
        <p className="mt-3 text-slate-500 max-w-2xl mx-auto">
          Compare your current skills against what your target career requires. Get a visual proficiency map and personalized course recommendations to close the gaps.
        </p>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 flex-shrink-0" /> {error}
        </div>
      )}

      {/* Input form */}
      <div className="card p-6 mb-8">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Run New Analysis</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="target-career">Target Career</label>
            <input
              id="target-career"
              value={targetCareer}
              onChange={(e) => setTargetCareer(e.target.value)}
              placeholder="e.g. AI/ML Engineer"
              className="input-field"
            />
            {careers.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {careers.slice(0, 6).map((c) => (
                  <button
                    key={c.id}
                    onClick={() => handleCareerSelect(c.title, c.required_skills)}
                    className="badge bg-slate-100 text-slate-600 hover:bg-violet-100 hover:text-violet-700 transition-colors cursor-pointer"
                  >
                    {c.title}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="current-skills">Your Current Skills (comma-separated)</label>
            <input
              id="current-skills"
              value={currentSkills}
              onChange={(e) => setCurrentSkills(e.target.value)}
              placeholder="e.g. Python, SQL, Statistics"
              className="input-field"
            />
          </div>
        </div>
        <div className="mt-4">
          <button onClick={handleAnalyze} disabled={analyzing} className="btn-primary">
            {analyzing ? <><Loader2 className="h-4 w-4 animate-spin" /> Analyzing...</> : <><Sparkles className="h-4 w-4" /> Analyze Skill Gap</>}
          </button>
        </div>
      </div>

      {/* Results */}
      {latestResult && (
        <div className="space-y-6 animate-fade-in">
          {/* Progress overview */}
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Brain className="h-5 w-5 text-violet-600" />
                {latestResult.target_career}
              </h2>
              <span className="badge bg-violet-100 text-violet-700">{progressPct}% Ready</span>
            </div>
            <div className="mb-2 h-3 w-full rounded-full bg-slate-200">
              <div
                className="h-3 rounded-full bg-gradient-to-r from-violet-500 to-purple-600 transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="flex gap-6 mt-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                <span className="text-sm text-slate-600"><strong>{acquiredCount}</strong> acquired</span>
              </div>
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-amber-500" />
                <span className="text-sm text-slate-600"><strong>{missingCount}</strong> missing</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Priority skills */}
            {latestResult.priority_skills.length > 0 && (
              <div className="card p-6">
                <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
                  <TrendingUp className="h-5 w-5 text-fuchsia-600" />
                  Priority Skills to Learn
                </h3>
                <div className="space-y-2">
                  {latestResult.priority_skills.map((skill, i) => (
                    <div key={skill} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-fuchsia-100 text-xs font-bold text-fuchsia-700">{i + 1}</span>
                      <span className="text-sm font-medium text-slate-700">{skill}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recommended courses */}
            {latestResult.recommended_courses.length > 0 && (
              <div className="card p-6">
                <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
                  <GraduationCap className="h-5 w-5 text-violet-600" />
                  Recommended Courses to Fill Gaps
                </h3>
                <div className="space-y-3">
                  {latestResult.recommended_courses.map((course, i) => (
                    <div key={i} className="rounded-xl border border-slate-200 p-3">
                      <p className="text-sm font-medium text-slate-900">{course.title}</p>
                      <p className="mt-1 text-xs text-slate-500">{course.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Proficiency map */}
          {Object.keys(latestResult.proficiency_map).length > 0 && (
            <div className="card p-6">
              <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
                <Lightbulb className="h-5 w-5 text-amber-500" />
                Skill Proficiency Dashboard
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {Object.entries(latestResult.proficiency_map).map(([skill, level]) => (
                  <div key={skill} className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-700">{skill}</span>
                      <span className={`badge ${proficiencyColors[level] ?? proficiencyColors.none}`}>{level}</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-200">
                      <div
                        className={`h-2 rounded-full transition-all ${level === 'advanced' ? 'bg-emerald-500' : level === 'intermediate' ? 'bg-blue-500' : level === 'basic' ? 'bg-amber-500' : 'bg-slate-300'}`}
                        style={{ width: proficiencyWidth[level] ?? '0%' }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Missing skills full list */}
          {latestResult.missing_skills.length > 0 && (
            <div className="card p-6">
              <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
                <AlertCircle className="h-5 w-5 text-amber-500" />
                All Missing Skills
              </h3>
              <div className="flex flex-wrap gap-2">
                {latestResult.missing_skills.map((skill) => (
                  <span key={skill} className="badge bg-amber-100 text-amber-700">{skill}</span>
                ))}
              </div>
            </div>
          )}

          {/* Acquired skills */}
          {latestResult.acquired_skills.length > 0 && (
            <div className="card p-6">
              <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                Already Acquired Skills
              </h3>
              <div className="flex flex-wrap gap-2">
                {latestResult.acquired_skills.map((skill) => (
                  <span key={skill} className="badge bg-emerald-100 text-emerald-700">{skill}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* History */}
      {assessments.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Past Analyses</h2>
          <div className="space-y-3">
            {assessments.map((a) => (
              <div key={a.id} className="card p-4 flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900">{a.target_career}</p>
                  <p className="text-xs text-slate-500">
                    {a.acquired_skills.length} acquired, {a.missing_skills.length} missing
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => setLatestResult({
                      assessment_id: a.id,
                      target_career: a.target_career,
                      current_skills: a.current_skills,
                      required_skills: a.required_skills,
                      acquired_skills: a.acquired_skills,
                      missing_skills: a.missing_skills,
                      priority_skills: a.priority_skills,
                      recommended_courses: a.recommended_courses,
                      proficiency_map: a.proficiency_map,
                      source: 'ai',
                    })}
                    className="btn-ghost text-xs"
                  >
                    View
                  </button>
                  <button onClick={() => handleDelete(a.id)} className="text-red-500 hover:text-red-700 p-1.5">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!latestResult && assessments.length === 0 && !analyzing && (
        <div className="card p-12 text-center">
          <Target className="mx-auto h-12 w-12 text-slate-300 mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No skill analyses yet</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
            Enter your target career and current skills above, then click "Analyze Skill Gap" to get your personalized proficiency map.
          </p>
          <Link to="/careers" className="btn-secondary">
            Explore Careers <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </div>
  );
}
