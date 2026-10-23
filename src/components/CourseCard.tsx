import { Link } from 'react-router-dom';
import { Clock, Star, Users, Bookmark, BookmarkCheck, ExternalLink, BarChart } from 'lucide-react';
import { Course } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { useState } from 'react';

interface Props {
  course: Course;
  isSaved?: boolean;
  onToggleSave?: () => void;
}

const difficultyColors: Record<string, string> = {
  Beginner: 'bg-green-100 text-green-700',
  Intermediate: 'bg-amber-100 text-amber-700',
  Advanced: 'bg-red-100 text-red-700',
};

export default function CourseCard({ course, isSaved: savedProp, onToggleSave }: Props) {
  const { user } = useAuth();
  const [isSaved, setIsSaved] = useState(savedProp ?? false);
  const [saving, setSaving] = useState(false);

  const toggleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      window.location.href = '/login';
      return;
    }
    setSaving(true);
    if (isSaved) {
      await supabase.from('saved_courses').delete().eq('course_id', course.id).eq('user_id', user.id);
      setIsSaved(false);
    } else {
      await supabase.from('saved_courses').insert({ course_id: course.id, user_id: user.id });
      setIsSaved(true);
    }
    setSaving(false);
    onToggleSave?.();
  };

  return (
    <Link
      to={`/courses/${course.id}`}
      className="card group flex flex-col p-5 hover:border-violet-300"
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {course.category && (
            <span className="badge bg-violet-100 text-violet-700">{course.category}</span>
          )}
          {course.difficulty && (
            <span className={`badge ${difficultyColors[course.difficulty] ?? 'bg-slate-100 text-slate-700'}`}>
              {course.difficulty}
            </span>
          )}
          {course.is_free ? (
            <span className="badge bg-emerald-100 text-emerald-700">Free</span>
          ) : (
            course.price != null && course.price > 0 && (
              <span className="badge bg-slate-100 text-slate-700">${course.price}</span>
            )
          )}
        </div>
        {user && (
          <button
            onClick={toggleSave}
            disabled={saving}
            className="flex-shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-violet-50 hover:text-violet-600 transition-colors"
            aria-label={isSaved ? 'Remove from saved' : 'Save course'}
          >
            {isSaved ? <BookmarkCheck className="h-5 w-5 text-violet-600" /> : <Bookmark className="h-5 w-5" />}
          </button>
        )}
      </div>

      <h3 className="mb-2 text-base font-semibold text-slate-900 group-hover:text-violet-700 transition-colors line-clamp-2">
        {course.title}
      </h3>
      <p className="mb-3 text-sm text-slate-500 line-clamp-2 flex-1">
        {course.description}
      </p>

      {course.skills && course.skills.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {course.skills.slice(0, 3).map((skill) => (
            <span key={skill} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
              {skill}
            </span>
          ))}
          {course.skills.length > 3 && (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
              +{course.skills.length - 3} more
            </span>
          )}
        </div>
      )}

      <div className="flex items-center gap-4 text-xs text-slate-500 border-t border-slate-100 pt-3">
        {course.provider && (
          <span className="flex items-center gap-1 truncate">
            <BarChart className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="truncate">{course.provider}</span>
          </span>
        )}
        {course.duration_text && (
          <span className="flex items-center gap-1 flex-shrink-0">
            <Clock className="h-3.5 w-3.5" />
            {course.duration_text}
          </span>
        )}
        {course.rating != null && course.rating > 0 && (
          <span className="flex items-center gap-1 flex-shrink-0">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {course.rating}
          </span>
        )}
      </div>
    </Link>
  );
}
