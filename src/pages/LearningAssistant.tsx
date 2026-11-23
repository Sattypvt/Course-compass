import { useEffect, useState } from 'react';
import {
  BookOpen, Sparkles, AlertCircle, Loader2, Trash2, Lightbulb,
  GraduationCap, CheckCircle2, XCircle, ChevronDown, ChevronUp, Brain,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { explainConcept, generateQuiz, fetchLearningSessions, deleteLearningSession } from '@/lib/aiLearningAssistant';
import { LearningSession, LearningQuizResponse } from '@/types';
import LoadingSpinner from '@/components/LoadingSpinner';

type Level = 'beginner' | 'intermediate' | 'advanced';

const levelColors: Record<Level, string> = {
  beginner: 'bg-emerald-100 text-emerald-700',
  intermediate: 'bg-blue-100 text-blue-700',
  advanced: 'bg-violet-100 text-violet-700',
};

interface QuizState {
  quizzes: LearningQuizResponse['quizzes'];
  answers: Record<number, number>;
  submitted: Record<number, boolean>;
}

export default function LearningAssistant() {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<LearningSession[]>([]);
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState<Level>('beginner');
  const [explaining, setExplaining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentExplanation, setCurrentExplanation] = useState<{ sessionId: string; topic: string; level: Level; text: string } | null>(null);
  const [expandedSession, setExpandedSession] = useState<string | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizState, setQuizState] = useState<QuizState | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState<Record<number, boolean>>({});

  useEffect(() => {
    (async () => {
      if (!user) return;
      try {
        const data = await fetchLearningSessions();
        setSessions(data);
        if (profile?.field_of_interest?.length) {
          setTopic(profile.field_of_interest[0]);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load sessions');
      } finally {
        setLoading(false);
      }
    })();
  }, [user, profile]);

  const handleExplain = async () => {
    if (!topic.trim()) {
      setError('Please enter a topic to explain');
      return;
    }
    setExplaining(true);
    setError(null);
    try {
      const result = await explainConcept(topic.trim(), level);
      setCurrentExplanation({
        sessionId: result.session_id,
        topic: result.topic,
        level: result.level,
        text: result.explanation,
      });
      setQuizState(null);
      setQuizAnswers({});
      setQuizSubmitted({});
      if (user) {
        const updated = await fetchLearningSessions();
        setSessions(updated);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get explanation');
    } finally {
      setExplaining(false);
    }
  };

  const handleGenerateQuiz = async () => {
    if (!currentExplanation) return;
    setQuizLoading(true);
    setError(null);
    try {
      const result = await generateQuiz(currentExplanation.sessionId);
      setQuizState({ quizzes: result.quizzes, answers: {}, submitted: {} });
      setQuizAnswers({});
      setQuizSubmitted({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate quiz');
    } finally {
      setQuizLoading(false);
    }
  };

  const handleQuizAnswer = (qIndex: number, optionIndex: number) => {
    if (quizSubmitted[qIndex]) return;
    setQuizAnswers((prev) => ({ ...prev, [qIndex]: optionIndex }));
  };

  const handleSubmitQuiz = () => {
    setQuizSubmitted(
      Object.fromEntries(quizState!.quizzes.map((_, i) => [i, true]))
    );
  };

  const handleDeleteSession = async (id: string) => {
    try {
      await deleteLearningSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (currentExplanation?.sessionId === id) {
        setCurrentExplanation(null);
        setQuizState(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete session');
    }
  };

  const handleViewSession = (session: LearningSession) => {
    setCurrentExplanation({
      sessionId: session.id,
      topic: session.topic,
      level: session.level as Level,
      text: session.explanation ?? '',
    });
    setQuizState(null);
    setQuizAnswers({});
    setQuizSubmitted({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) return <LoadingSpinner message="Loading learning assistant..." />;

  const quizScore = quizState
    ? quizState.quizzes.filter((q, i) => quizAnswers[i] === q.correct_index).length
    : 0;

  return (
    <div className="container-max px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-violet-100 px-4 py-1.5 text-sm font-medium text-violet-700">
          <BookOpen className="h-4 w-4" />
          AI Learning Assistant
        </div>
        <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">Master Any Concept</h1>
        <p className="mt-3 text-slate-500 max-w-2xl mx-auto">
          Get clear, adaptive explanations of technical concepts, then test your understanding with AI-generated quizzes.
        </p>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 flex-shrink-0" /> {error}
          <button onClick={() => setError(null)} className="ml-auto text-xs underline">Dismiss</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Input + History */}
        <div className="lg:col-span-1 space-y-6">
          {/* Input form */}
          <div className="card p-6">
            <h2 className="mb-4 text-base font-semibold text-slate-900">Ask for an Explanation</h2>
            <div className="space-y-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="topic">Topic or Concept</label>
                <input
                  id="topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Recursion, Gradient Descent"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Your Level</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['beginner', 'intermediate', 'advanced'] as Level[]).map((l) => (
                    <button
                      key={l}
                      onClick={() => setLevel(l)}
                      className={`rounded-lg border px-2 py-2 text-xs font-medium capitalize transition-all ${
                        level === l
                          ? 'border-violet-500 bg-violet-50 text-violet-700'
                          : 'border-slate-300 bg-white text-slate-600 hover:border-violet-300'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <button onClick={handleExplain} disabled={explaining} className="btn-primary w-full justify-center">
                {explaining ? <><Loader2 className="h-4 w-4 animate-spin" /> Explaining...</> : <><Sparkles className="h-4 w-4" /> Explain Concept</>}
              </button>
            </div>
          </div>

          {/* History */}
          {sessions.length > 0 && (
            <div className="card p-6">
              <h2 className="mb-3 text-base font-semibold text-slate-900">Past Sessions</h2>
              <div className="space-y-2 max-h-[400px] overflow-y-auto scrollbar-hide">
                {sessions.map((s) => (
                  <div key={s.id} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        onClick={() => handleViewSession(s)}
                        className="text-left text-sm font-medium text-slate-900 hover:text-violet-700 min-w-0 flex-1"
                      >
                        {s.topic}
                      </button>
                      <button onClick={() => handleDeleteSession(s.id)} className="text-red-500 hover:text-red-700 p-1 flex-shrink-0">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <span className={`badge ${levelColors[s.level as Level]}`}>{s.level}</span>
                      <span className="text-xs text-slate-400">
                        {new Date(s.created_at).toLocaleDateString()}
                      </span>
                      {s.quizzes && s.quizzes.length > 0 && (
                        <span className="badge bg-amber-100 text-amber-700">{s.quizzes.length} quizzes</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Explanation + Quiz */}
        <div className="lg:col-span-2 space-y-6">
          {!currentExplanation && !explaining && (
            <div className="card p-12 text-center">
              <Brain className="mx-auto h-12 w-12 text-slate-300 mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Ready to learn</h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Enter a topic on the left and get an AI-powered explanation tailored to your level. Then generate a quiz to test your understanding.
              </p>
            </div>
          )}

          {explaining && (
            <div className="card p-12 text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-violet-600 mb-4" />
              <p className="text-sm text-slate-500">Crafting your explanation...</p>
            </div>
          )}

          {/* Explanation */}
          {currentExplanation && !explaining && (
            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">{currentExplanation.topic}</h2>
                  <span className={`badge mt-1 ${levelColors[currentExplanation.level]}`}>{currentExplanation.level} level</span>
                </div>
                <GraduationCap className="h-6 w-6 text-violet-600" />
              </div>
              <div className="prose prose-sm max-w-none">
                <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {currentExplanation.text}
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-200">
                {!quizState ? (
                  <button onClick={handleGenerateQuiz} disabled={quizLoading} className="btn-secondary">
                    {quizLoading ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating Quiz...</> : <><Lightbulb className="h-4 w-4" /> Test Your Understanding</>}
                  </button>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-semibold text-slate-900">Quiz</h3>
                      {Object.keys(quizSubmitted).length === quizState.quizzes.length && (
                        <span className={`badge ${quizScore >= quizState.quizzes.length / 2 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                          Score: {quizScore}/{quizState.quizzes.length}
                        </span>
                      )}
                    </div>
                    {quizState.quizzes.map((q, qi) => {
                      const isSubmitted = quizSubmitted[qi];
                      const selectedAnswer = quizAnswers[qi];
                      const isCorrect = selectedAnswer === q.correct_index;
                      return (
                        <div key={qi} className="rounded-xl border border-slate-200 p-4">
                          <div className="flex items-start gap-2 mb-3">
                            {isSubmitted && (
                              isCorrect
                                ? <CheckCircle2 className="h-5 w-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                                : <XCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                            )}
                            <p className="text-sm font-medium text-slate-900">{qi + 1}. {q.question_text}</p>
                          </div>
                          <div className="space-y-2">
                            {q.options.map((opt, oi) => {
                              const isSelected = selectedAnswer === oi;
                              const isCorrectOpt = oi === q.correct_index;
                              let optClass = 'border-slate-200 bg-white text-slate-700 hover:border-violet-300';
                              if (isSubmitted) {
                                if (isCorrectOpt) optClass = 'border-emerald-300 bg-emerald-50 text-emerald-800';
                                else if (isSelected) optClass = 'border-red-300 bg-red-50 text-red-800';
                                else optClass = 'border-slate-200 bg-white text-slate-500';
                              } else if (isSelected) {
                                optClass = 'border-violet-500 bg-violet-50 text-violet-700';
                              }
                              return (
                                <button
                                  key={oi}
                                  onClick={() => handleQuizAnswer(qi, oi)}
                                  disabled={isSubmitted}
                                  className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2.5 text-sm text-left transition-all ${optClass} ${isSubmitted ? 'cursor-default' : 'cursor-pointer'}`}
                                >
                                  <span className="flex h-5 w-5 items-center justify-center rounded-full border border-current text-xs font-bold flex-shrink-0">
                                    {String.fromCharCode(65 + oi)}
                                  </span>
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                          {isSubmitted && (
                            <div className="mt-3 rounded-lg bg-slate-50 p-3">
                              <p className="text-xs text-slate-600"><span className="font-medium">Explanation:</span> {q.explanation}</p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {Object.keys(quizSubmitted).length < quizState.quizzes.length && (
                      <button
                        onClick={handleSubmitQuiz}
                        disabled={Object.keys(quizAnswers).length < quizState.quizzes.length}
                        className="btn-primary w-full justify-center"
                      >
                        Submit All Answers
                      </button>
                    )}
                    {Object.keys(quizSubmitted).length === quizState.quizzes.length && (
                      <button onClick={() => { setQuizState(null); setQuizAnswers({}); setQuizSubmitted({}); }} className="btn-secondary w-full justify-center">
                        <Sparkles className="h-4 w-4" /> New Quiz
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
