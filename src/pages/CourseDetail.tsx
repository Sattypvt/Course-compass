import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, Star, Users, ExternalLink, Bookmark, BookmarkCheck, CheckCircle2, BarChart, Building2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Course } from '@/types';
import { useAuth } from '@/context/AuthContext';
import LoadingSpinner from '@/components/LoadingSpinner';

export default function CourseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('courses').select('*').eq('id', id).maybeSingle();
      setCourse(data as Course | null);
      if (user && data) {
        const { data: saved } = await supabase
          .from('saved_courses')
          .select('id')
          .eq('course_id', id)
          .eq('user_id', user.id)
          .maybeSingle();
        setIsSaved(!!saved);
      }
      setLoading(false);
    })();
  }, [id, user]);

  const toggleSave = async () => {
    if (!user) { navigate('/login'); return; }
    setSaving(true);
    if (isSaved) {
      await supabase.from('saved_courses').delete().eq('course_id', id).eq('user_id', user.id);
      setIsSaved(false);
    } else {
      await supabase.from('saved_courses').insert({ course_id: id, user_id: user.id });
      setIsSaved(true);
    }
    setSaving(false);
  };

  if (loading) return <LoadingSpinner message="Loading course..." />;
  if (!course) return (
    <div className="container-max px-4 py-20 text-center">
      <h2 className="text-xl font-semibold text-slate-900">Course not found</h2>
      <Link to="/courses" className="btn-primary mt-4">Back to Courses</Link>
    </div>
  );

  return (
    <div className="container-max px-4 py-10 sm:px-6 lg:px-8">
      <Link to="/courses" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-violet-700 mb-6">
        <ArrowLeft className="h-4 w-4" />
        Back to Courses
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="mb-4 flex flex-wrap gap-2">
            {course.category && <span className="badge bg-violet-100 text-violet-700">{course.category}</span>}
            {course.difficulty && <span className="badge bg-slate-100 text-slate-700">{course.difficulty}</span>}
            {course.is_free ? (
              <span className="badge bg-emerald-100 text-emerald-700">Free</span>
            ) : (
              <span className="badge bg-slate-100 text-slate-700">${course.price}</span>
            )}
          </div>

          <h1 className="text-3xl font-bold text-slate-900 mb-3">{course.title}</h1>
          {course.provider && (
            <p className="mb-4 text-slate-500 flex items-center gap-1.5">
              <Building2 className="h-4 w-4" />
              {course.provider}
            </p>
          )}
          <p className="text-slate-600 leading-relaxed mb-6">{course.description}</p>

          {course.skills && course.skills.length > 0 && (
            <div className="mb-6">
              <h3 className="mb-3 font-semibold text-slate-900">Skills You'll Learn</h3>
              <div className="flex flex-wrap gap-2">
                {course.skills.map(skill => (
                  <span key={skill} className="rounded-lg bg-violet-50 px-3 py-1.5 text-sm text-violet-700 flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-1">
          <div className="card p-6 sticky top-20">
            <h3 className="mb-4 font-semibold text-slate-900">Course Details</h3>
            <div className="space-y-3 text-sm">
              {course.duration_text && (
                <div className="flex items-center gap-2 text-slate-600">
                  <Clock className="h-4 w-4 text-slate-400" />
                  <span>Duration: {course.duration_text}</span>
                </div>
              )}
              {course.rating != null && course.rating > 0 && (
                <div className="flex items-center gap-2 text-slate-600">
                  <Star className="h-4 w-4 text-amber-400" />
                  <span>Rating: {course.rating}/5</span>
                </div>
              )}
              {course.students_count != null && course.students_count > 0 && (
                <div className="flex items-center gap-2 text-slate-600">
                  <Users className="h-4 w-4 text-slate-400" />
                  <span>{course.students_count.toLocaleString()} students enrolled</span>
                </div>
              )}
              {course.difficulty && (
                <div className="flex items-center gap-2 text-slate-600">
                  <BarChart className="h-4 w-4 text-slate-400" />
                  <span>Level: {course.difficulty}</span>
                </div>
              )}
            </div>

            <div className="mt-6 space-y-2">
              {course.course_url && (
                <a href={course.course_url} target="_blank" rel="noopener noreferrer" className="btn-primary w-full">
                  Visit Course
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
              {user && (
                <button onClick={toggleSave} disabled={saving} className="btn-secondary w-full">
                  {isSaved ? <><BookmarkCheck className="h-4 w-4 text-violet-600" /> Saved</> : <><Bookmark className="h-4 w-4" /> Save Course</>}
                </button>
              )}
              {!user && (
                <Link to="/login" className="btn-secondary w-full">Sign in to save</Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
