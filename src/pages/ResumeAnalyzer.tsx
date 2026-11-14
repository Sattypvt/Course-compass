import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText, Upload, Loader2, Trash2, AlertTriangle, CheckCircle2,
  Wrench, GraduationCap, Briefcase, Target, Lightbulb, BookOpen, Gauge,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { analyzeResume, fetchResumeAnalyses, deleteResumeAnalysis } from '@/lib/aiResume';
import { ResumeAnalysis } from '@/types';
import LoadingSpinner from '@/components/LoadingSpinner';

const MAX_FILE_BYTES = 5 * 1024 * 1024;

function ScoreBadge({ score }: { score: number | null }) {
  if (score === null) return null;
  const color =
    score >= 75 ? 'bg-emerald-100 text-emerald-700' :
    score >= 50 ? 'bg-amber-100 text-amber-700' :
    'bg-red-100 text-red-700';
  return (
    <div className={`flex items-center gap-2 rounded-xl px-3 py-2 ${color}`}>
      <Gauge className="h-5 w-5" />
      <span className="text-lg font-bold">{score}%</span>
      <span className="text-xs font-medium">role fit</span>
    </div>
  );
}

function AnalysisCard({ a, onDelete, deleting }: { a: ResumeAnalysis; onDelete: () => void; deleting: boolean }) {
  return (
    <div className="card p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <FileText className="h-4 w-4 flex-shrink-0 text-violet-600" />
            <span className="truncate">{a.file_name}</span>
          </h3>
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
            <Target className="h-3 w-3" /> Target: {a.target_role}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ScoreBadge score={a.suitability_score} />
          <button
            onClick={onDelete}
            disabled={deleting}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
            aria-label="Delete analysis"
          >
            {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {a.suitability_note && <p className="mb-4 text-sm text-slate-600">{a.suitability_note}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {a.extracted_skills.length > 0 && (
          <div>
            <p className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-500">
              <Wrench className="h-3.5 w-3.5" /> Skills found
            </p>
            <div className="flex flex-wrap gap-1.5">
              {a.extracted_skills.map((s, i) => (
                <span key={i} className="rounded-md bg-violet-50 px-2 py-0.5 text-xs text-violet-700">{s}</span>
              ))}
            </div>
          </div>
        )}
        {a.missing_skills.length > 0 && (
          <div>
            <p className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-500">
              <AlertTriangle className="h-3.5 w-3.5" /> Skill gaps for this role
            </p>
            <div className="flex flex-wrap gap-1.5">
              {a.missing_skills.map((s, i) => (
                <span key={i} className="rounded-md bg-amber-50 px-2 py-0.5 text-xs text-amber-700">{s}</span>
              ))}
            </div>
          </div>
        )}
        {a.education.length > 0 && (
          <div>
            <p className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-500">
              <GraduationCap className="h-3.5 w-3.5" /> Education
            </p>
            <ul className="list-inside list-disc space-y-0.5 text-xs text-slate-600">
              {a.education.map((e, i) => <li key={i}>{e}</li>)}
            </ul>
          </div>
        )}
        {a.experience.length > 0 && (
          <div>
            <p className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-500">
              <Briefcase className="h-3.5 w-3.5" /> Experience
            </p>
            <ul className="list-inside list-disc space-y-0.5 text-xs text-slate-600">
              {a.experience.map((e, i) => <li key={i}>{e}</li>)}
            </ul>
          </div>
        )}
      </div>

      {a.suggestions.length > 0 && (
        <div className="mt-4 rounded-xl bg-slate-50 p-4">
          <p className="mb-2 flex items-center gap-1 text-xs font-semibold text-slate-500">
            <Lightbulb className="h-3.5 w-3.5" /> Improvement suggestions
          </p>
          <ul className="space-y-1.5 text-xs text-slate-600">
            {a.suggestions.map((s, i) => (
              <li key={i} className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-emerald-500" />
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}

      {a.recommended_courses.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 flex items-center gap-1 text-xs font-semibold text-slate-500">
            <BookOpen className="h-3.5 w-3.5" /> Close the gaps — recommended learning
          </p>
          <div className="space-y-2">
            {a.recommended_courses.map((c, i) => (
              <div key={i} className="rounded-xl border border-slate-200 p-3">
                <p className="text-xs font-semibold text-slate-800">{c.title}</p>
                {c.reason && <p className="mt-0.5 text-xs text-slate-500">{c.reason}</p>}
              </div>
            ))}
          </div>
          <Link to="/courses" className="btn-secondary mt-3 text-xs">Browse matching courses</Link>
        </div>
      )}
    </div>
  );
}

export default function ResumeAnalyzer() {
  const { user, loading: authLoading } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [targetRole, setTargetRole] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analyses, setAnalyses] = useState<ResumeAnalysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    fetchResumeAnalyses(user.id)
      .then(setAnalyses)
      .catch(() => setError('Could not load previous analyses.'))
      .finally(() => setLoading(false));
  }, [user, authLoading]);

  const validateAndSetFile = (f: File | null) => {
    setError(null);
    if (!f) return;
    const isPdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Only PDF files are accepted.');
      return;
    }
    if (f.size > MAX_FILE_BYTES) {
      setError('File must be 5 MB or smaller.');
      return;
    }
    setFile(f);
  };

  const handleAnalyze = async () => {
    if (!user) return;
    if (!file || !targetRole.trim()) return;
    setAnalyzing(true);
    setError(null);
    try {
      await analyzeResume(file, targetRole.trim());
      const refreshed = await fetchResumeAnalyses(user.id);
      setAnalyses(refreshed);
      setFile(null);
      setTargetRole('');
      const input = document.getElementById('resume-file-input') as HTMLInputElement | null;
      if (input) input.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDelete = async (a: ResumeAnalysis) => {
    setDeletingId(a.id);
    try {
      await deleteResumeAnalysis(a.id, a.id ? `${a.file_name}` : '');
      setAnalyses((prev) => prev.filter((x) => x.id !== a.id));
    } catch {
      setError('Could not delete analysis.');
    } finally {
      setDeletingId(null);
    }
  };

  if (authLoading || loading) return <LoadingSpinner message="Loading resume analyzer..." />;

  return (
    <div className="container-max px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-violet-100 px-4 py-1.5 text-sm font-medium text-violet-700">
          <FileText className="h-4 w-4" />
          AI Resume Analyzer
        </div>
        <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">Get Your Resume Reviewed by AI</h1>
        <p className="mx-auto mt-3 max-w-2xl text-slate-500">
          Upload your resume as a PDF, choose your target role, and get skill extraction, gap analysis,
          improvement suggestions, and course recommendations. Your resume stays private.
        </p>
      </div>

      {/* Upload form */}
      <div className="card mx-auto max-w-2xl p-6 sm:p-8">
        <label
          htmlFor="resume-file-input"
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            validateAndSetFile(e.dataTransfer.files?.[0] ?? null);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
            dragOver ? 'border-violet-400 bg-violet-50' : 'border-slate-300 hover:border-violet-300 hover:bg-slate-50'
          }`}
        >
          <Upload className="mb-3 h-8 w-8 text-violet-500" />
          {file ? (
            <>
              <p className="text-sm font-medium text-slate-800">{file.name}</p>
              <p className="mt-0.5 text-xs text-slate-500">{(file.size / 1024 / 1024).toFixed(2)} MB — click to change</p>
            </>
          ) : (
            <>
              <p className="text-sm font-medium text-slate-700">Click to upload or drag & drop</p>
              <p className="mt-0.5 text-xs text-slate-500">PDF only, up to 5 MB</p>
            </>
          )}
        </label>
        <input
          id="resume-file-input"
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => validateAndSetFile(e.target.files?.[0] ?? null)}
        />

        <label className="mb-2 mt-6 block text-sm font-semibold text-slate-700">Target role</label>
        <input
          value={targetRole}
          onChange={(e) => setTargetRole(e.target.value)}
          placeholder="e.g. Frontend Developer Intern"
          maxLength={120}
          className="input-field"
        />

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        <button
          onClick={handleAnalyze}
          disabled={!file || !targetRole.trim() || analyzing}
          className="btn-primary mt-6 w-full justify-center disabled:opacity-50 disabled:pointer-events-none"
        >
          {analyzing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing your resume...
            </>
          ) : (
            <>
              <FileText className="h-4 w-4" />
              Analyze Resume
            </>
          )}
        </button>
        {!user && (
          <p className="mt-2 text-center text-xs text-slate-500">
            Sign in to upload a resume and keep your analyses private.
          </p>
        )}
      </div>

      {/* Past analyses */}
      {user && (
        <div className="mx-auto mt-10 max-w-3xl">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Your Analyses ({analyses.length})</h2>
          {analyses.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center">
              <p className="text-sm text-slate-500">No analyses yet. Upload a resume above to get started.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {analyses.map((a) => (
                <AnalysisCard
                  key={a.id}
                  a={a}
                  deleting={deletingId === a.id}
                  onDelete={() => handleDelete(a)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
