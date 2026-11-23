import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mic, Sparkles, AlertCircle, CheckCircle2, Loader2, Trash2,
  TrendingUp, Award, ChevronRight, ArrowLeft, User, Code, MessageSquare,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  generateInterviewQuestions, evaluateAnswer, generateInterviewSummary,
  fetchInterviews, fetchInterviewDetail, deleteInterview,
} from '@/lib/aiMockInterview';
import {
  MockInterview, InterviewQuestion, AnswerFeedbackResponse, InterviewSummaryResponse,
} from '@/types';
import { logActivity } from '@/lib/dashboard';
import LoadingSpinner from '@/components/LoadingSpinner';

type Difficulty = 'beginner' | 'intermediate' | 'advanced';

const categoryIcons: Record<string, typeof Code> = {
  technical: Code,
  hr: User,
  behavioral: MessageSquare,
};

const categoryColors: Record<string, string> = {
  technical: 'bg-violet-100 text-violet-700',
  hr: 'bg-blue-100 text-blue-700',
  behavioral: 'bg-emerald-100 text-emerald-700',
};

export default function MockInterview() {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [interviews, setInterviews] = useState<MockInterview[]>([]);
  const [view, setView] = useState<'list' | 'setup' | 'active' | 'result'>('list');
  const [targetRole, setTargetRole] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('intermediate');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Active interview state
  const [activeInterviewId, setActiveInterviewId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [answer, setAnswer] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [feedback, setFeedback] = useState<AnswerFeedbackResponse | null>(null);
  const [summary, setSummary] = useState<InterviewSummaryResponse | null>(null);
  const [generatingSummary, setGeneratingSummary] = useState(false);

  useEffect(() => {
    (async () => {
      if (!user) return;
      try {
        const data = await fetchInterviews();
        setInterviews(data);
        if (profile?.career_goal) setTargetRole(profile.career_goal);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load interviews');
      } finally {
        setLoading(false);
      }
    })();
  }, [user, profile]);

  const handleGenerate = async () => {
    if (!targetRole.trim()) {
      setError('Please enter a target role');
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const skills = profile?.skills ?? [];
      const result = await generateInterviewQuestions(targetRole.trim(), difficulty, skills);
      setActiveInterviewId(result.interview_id);
      setQuestions(result.questions.map((q, i) => ({
        id: `temp-${i}`,
        interview_id: result.interview_id,
        question_order: i + 1,
        question_text: q.question_text,
        category: q.category,
        difficulty: q.difficulty,
        created_at: new Date().toISOString(),
      })));
      setCurrentQ(0);
      setAnswer('');
      setFeedback(null);
      setSummary(null);
      setView('active');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate questions');
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!answer.trim() || !activeInterviewId) return;
    setEvaluating(true);
    setError(null);
    try {
      const q = questions[currentQ];
      const result = await evaluateAnswer(activeInterviewId, q.id, answer.trim());
      setFeedback(result);
      logActivity('mentor_chat');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to evaluate answer');
    } finally {
      setEvaluating(false);
    }
  };

  const handleNextQuestion = () => {
    if (currentQ < questions.length - 1) {
      setCurrentQ(currentQ + 1);
      setAnswer('');
      setFeedback(null);
    } else {
      handleFinish();
    }
  };

  const handleFinish = async () => {
    if (!activeInterviewId) return;
    setGeneratingSummary(true);
    setError(null);
    try {
      const result = await generateInterviewSummary(activeInterviewId);
      setSummary(result);
      setView('result');
      logActivity('mock_interview_completed');
      if (user) {
        const updated = await fetchInterviews();
        setInterviews(updated);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate summary');
    } finally {
      setGeneratingSummary(false);
    }
  };

  const handleViewInterview = async (interviewId: string) => {
    try {
      const { interview, questions: qs } = await fetchInterviewDetail(interviewId);
      setActiveInterviewId(interviewId);
      setQuestions(qs);
      if (interview.status === 'completed') {
        setSummary({
          interview_id: interviewId,
          overall_score: interview.overall_score ?? 0,
          overall_feedback: interview.overall_feedback ?? '',
          source: 'ai',
        });
        setView('result');
      } else {
        const firstUnanswered = qs.findIndex((q) => !q.answer);
        if (firstUnanswered >= 0) {
          setCurrentQ(firstUnanswered);
        } else {
          setCurrentQ(0);
        }
        setView('active');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load interview');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteInterview(id);
      setInterviews((prev) => prev.filter((i) => i.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete');
    }
  };

  const handleReset = () => {
    setView('list');
    setActiveInterviewId(null);
    setQuestions([]);
    setCurrentQ(0);
    setAnswer('');
    setFeedback(null);
    setSummary(null);
    setError(null);
  };

  if (loading) return <LoadingSpinner message="Loading mock interviews..." />;

  // ===== LIST VIEW =====
  if (view === 'list') {
    return (
      <div className="container-max px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-violet-100 px-4 py-1.5 text-sm font-medium text-violet-700">
            <Mic className="h-4 w-4" />
            AI Mock Interview System
          </div>
          <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">Practice Interviews with AI</h1>
          <p className="mt-3 text-slate-500 max-w-2xl mx-auto">
            Get role-specific interview questions, submit your answers, and receive AI-powered feedback with scores and improved answer suggestions.
          </p>
        </div>

        {error && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 flex-shrink-0" /> {error}
          </div>
        )}

        <div className="card p-6 mb-8">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Start a New Mock Interview</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="target-role">Target Role</label>
              <input
                id="target-role"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Frontend Developer"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Difficulty</label>
              <div className="flex gap-2">
                {(['beginner', 'intermediate', 'advanced'] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={`flex-1 rounded-xl border px-4 py-2.5 text-sm font-medium capitalize transition-all ${
                      difficulty === d
                        ? 'border-violet-500 bg-violet-50 text-violet-700'
                        : 'border-slate-300 bg-white text-slate-600 hover:border-violet-300'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-4">
            <button onClick={() => { setError(null); setView('setup'); }} className="btn-primary">
              <Sparkles className="h-4 w-4" /> Configure Interview
            </button>
          </div>
        </div>

        {interviews.length > 0 && (
          <div>
            <h2 className="mb-4 text-lg font-semibold text-slate-900">Past Interviews</h2>
            <div className="space-y-3">
              {interviews.map((iv) => (
                <div key={iv.id} className="card p-4 flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">{iv.target_role}</p>
                    <div className="mt-1 flex items-center gap-2 flex-wrap">
                      <span className="badge bg-slate-100 text-slate-600 capitalize">{iv.difficulty}</span>
                      <span className={`badge capitalize ${iv.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                        {iv.status}
                      </span>
                      {iv.overall_score !== null && (
                        <span className="badge bg-violet-100 text-violet-700">Score: {iv.overall_score}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button onClick={() => handleViewInterview(iv.id)} className="btn-ghost text-xs">
                      {iv.status === 'completed' ? 'Review' : 'Continue'} <ChevronRight className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(iv.id)} className="text-red-500 hover:text-red-700 p-1.5">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {interviews.length === 0 && (
          <div className="card p-12 text-center">
            <Mic className="mx-auto h-12 w-12 text-slate-300 mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">No mock interviews yet</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Set up your first interview above to practice with AI-generated questions and get instant feedback.
            </p>
          </div>
        )}
      </div>
    );
  }

  // ===== SETUP VIEW =====
  if (view === 'setup') {
    return (
      <div className="container-max px-4 py-10 sm:px-6 lg:px-8 max-w-2xl">
        <button onClick={handleReset} className="btn-ghost mb-6">
          <ArrowLeft className="h-4 w-4" /> Back to Interviews
        </button>
        <div className="card p-8">
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Configure Your Interview</h1>
          <p className="text-sm text-slate-500 mb-6">The AI will generate 5 role-specific questions — 3 technical, 1 behavioral, and 1 HR.</p>

          {error && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 flex-shrink-0" /> {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="setup-role">Target Role</label>
              <input
                id="setup-role"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Frontend Developer"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Difficulty Level</label>
              <div className="grid grid-cols-3 gap-2">
                {(['beginner', 'intermediate', 'advanced'] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={`rounded-xl border px-4 py-3 text-sm font-medium capitalize transition-all ${
                      difficulty === d
                        ? 'border-violet-500 bg-violet-50 text-violet-700'
                        : 'border-slate-300 bg-white text-slate-600 hover:border-violet-300'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            {profile?.skills && profile.skills.length > 0 && (
              <div>
                <p className="text-xs text-slate-500">Your skills will be used to tailor questions: {profile.skills.join(', ')}</p>
              </div>
            )}
          </div>
          <div className="mt-6">
            <button onClick={handleGenerate} disabled={generating} className="btn-primary w-full justify-center">
              {generating ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating Questions...</> : <><Sparkles className="h-4 w-4" /> Start Interview</>}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ===== ACTIVE VIEW =====
  if (view === 'active') {
    const q = questions[currentQ];
    const CatIcon = q ? categoryIcons[q.category] ?? Code : Code;
    return (
      <div className="container-max px-4 py-10 sm:px-6 lg:px-8 max-w-3xl">
        {error && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 flex-shrink-0" /> {error}
          </div>
        )}

        {/* Progress */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-700">Question {currentQ + 1} of {questions.length}</span>
            <span className="text-xs text-slate-500">{targetRole}</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200">
            <div
              className="h-2 rounded-full bg-gradient-to-r from-violet-500 to-purple-600 transition-all"
              style={{ width: `${((currentQ + (feedback ? 1 : 0)) / questions.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Question */}
        {q && (
          <div className="card p-6 mb-6">
            <div className="flex items-center gap-2 mb-3">
              <span className={`badge ${categoryColors[q.category]}`}>
                <CatIcon className="h-3 w-3 mr-1" /> {q.category}
              </span>
              <span className="badge bg-slate-100 text-slate-600 capitalize">{q.difficulty}</span>
            </div>
            <p className="text-lg font-medium text-slate-900">{q.question_text}</p>
          </div>
        )}

        {/* Answer input */}
        {!feedback ? (
          <div className="card p-6">
            <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="answer">Your Answer</label>
            <textarea
              id="answer"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Type your answer here..."
              className="input-field min-h-[160px] resize-y"
              disabled={evaluating}
            />
            <div className="mt-4 flex justify-end">
              <button onClick={handleSubmitAnswer} disabled={!answer.trim() || evaluating} className="btn-primary">
                {evaluating ? <><Loader2 className="h-4 w-4 animate-spin" /> Evaluating...</> : <>Submit Answer</>}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 animate-fade-in">
            {/* Score */}
            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-semibold text-slate-900">AI Feedback</h3>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold text-violet-600">{feedback.score}</span>
                  <span className="text-sm text-slate-500">/ 100</span>
                </div>
              </div>
              <div className="mb-4 h-3 w-full rounded-full bg-slate-200">
                <div
                  className={`h-3 rounded-full transition-all ${feedback.score >= 70 ? 'bg-emerald-500' : feedback.score >= 40 ? 'bg-amber-500' : 'bg-red-500'}`}
                  style={{ width: `${feedback.score}%` }}
                />
              </div>
              <p className="text-sm text-slate-600 mb-4">{feedback.feedback}</p>

              {feedback.strengths.length > 0 && (
                <div className="mb-3">
                  <p className="text-sm font-medium text-emerald-700 mb-1.5">Strengths</p>
                  <ul className="space-y-1">
                    {feedback.strengths.map((s, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0 mt-0.5" /> {s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {feedback.improvements.length > 0 && (
                <div className="mb-3">
                  <p className="text-sm font-medium text-amber-700 mb-1.5">Areas to Improve</p>
                  <ul className="space-y-1">
                    {feedback.improvements.map((s, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                        <AlertCircle className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5" /> {s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Improved answer */}
            {feedback.improved_answer && (
              <div className="card p-6">
                <h3 className="mb-3 text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-violet-600" />
                  Suggested Improved Answer
                </h3>
                <div className="rounded-xl bg-violet-50 p-4">
                  <p className="text-sm text-slate-700 whitespace-pre-wrap">{feedback.improved_answer}</p>
                </div>
              </div>
            )}

            {/* Navigation */}
            <div className="flex justify-end">
              {currentQ < questions.length - 1 ? (
                <button onClick={handleNextQuestion} className="btn-primary">
                  Next Question <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button onClick={handleFinish} disabled={generatingSummary} className="btn-primary">
                  {generatingSummary ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating Summary...</> : <>Finish & Get Summary</>}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ===== RESULT VIEW =====
  if (view === 'result' && summary) {
    return (
      <div className="container-max px-4 py-10 sm:px-6 lg:px-8 max-w-3xl">
        <button onClick={handleReset} className="btn-ghost mb-6">
          <ArrowLeft className="h-4 w-4" /> Back to Interviews
        </button>

        {error && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 flex-shrink-0" /> {error}
          </div>
        )}

        {/* Score card */}
        <div className="card p-8 text-center mb-6">
          <Award className="mx-auto h-16 w-16 text-violet-600 mb-4" />
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Interview Complete</h1>
          <p className="text-sm text-slate-500 mb-6">{targetRole} — {difficulty}</p>
          <div className="inline-flex items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 px-8 py-4 shadow-lg shadow-violet-500/20">
            <span className="text-4xl font-bold text-white">{summary.overall_score}</span>
            <span className="ml-1 text-lg text-violet-200">/100</span>
          </div>
        </div>

        {/* Feedback */}
        <div className="card p-6 mb-6">
          <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900">
            <TrendingUp className="h-5 w-5 text-violet-600" />
            Overall Feedback
          </h3>
          <p className="text-sm text-slate-600 whitespace-pre-wrap">{summary.overall_feedback}</p>
        </div>

        {/* Question review */}
        <div className="card p-6 mb-6">
          <h3 className="mb-4 text-base font-semibold text-slate-900">Question Review</h3>
          <div className="space-y-4">
            {questions.map((q, i) => {
              const CatIcon = categoryIcons[q.category] ?? Code;
              return (
                <div key={q.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`badge ${categoryColors[q.category]}`}>
                      <CatIcon className="h-3 w-3 mr-1" /> {q.category}
                    </span>
                    <span className="text-xs text-slate-400">Q{i + 1}</span>
                    {q.answer?.score !== null && q.answer?.score !== undefined && (
                      <span className="ml-auto badge bg-violet-100 text-violet-700">{q.answer.score}/100</span>
                    )}
                  </div>
                  <p className="text-sm font-medium text-slate-900 mb-2">{q.question_text}</p>
                  {q.answer && (
                    <>
                      <p className="text-xs text-slate-500 mb-1">Your answer:</p>
                      <p className="text-sm text-slate-600 mb-2 line-clamp-3">{q.answer.answer_text}</p>
                      {q.answer.feedback && (
                        <p className="text-xs text-slate-500 mt-2"><span className="font-medium">Feedback:</span> {q.answer.feedback}</p>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex justify-center gap-3">
          <button onClick={handleReset} className="btn-primary">
            <Sparkles className="h-4 w-4" /> New Interview
          </button>
          <Link to="/dashboard" className="btn-secondary">
            View Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return null;
}
