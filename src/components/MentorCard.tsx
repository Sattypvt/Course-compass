import { Linkedin, Award, Briefcase } from 'lucide-react';
import { Mentor } from '@/types';

interface Props {
  mentor: Mentor;
}

export default function MentorCard({ mentor }: Props) {
  return (
    <div className="card p-6 hover:border-violet-300">
      <div className="flex items-start gap-4 mb-4">
        <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-xl font-bold text-white shadow-lg shadow-violet-500/20">
          {mentor.name.charAt(0)}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-semibold text-slate-900">{mentor.name}</h3>
          {mentor.title && <p className="text-sm text-slate-600">{mentor.title}</p>}
          {mentor.company && <p className="text-sm text-slate-500">{mentor.company}</p>}
        </div>
      </div>

      {mentor.bio && (
        <p className="mb-4 text-sm text-slate-600 line-clamp-3">{mentor.bio}</p>
      )}

      {mentor.expertise && mentor.expertise.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-1.5">
          {mentor.expertise.map((exp) => (
            <span key={exp} className="rounded-md bg-violet-50 px-2 py-0.5 text-xs text-violet-700">
              {exp}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center gap-4 text-xs text-slate-500 border-t border-slate-100 pt-3">
        {mentor.experience_years != null && (
          <span className="flex items-center gap-1">
            <Briefcase className="h-3.5 w-3.5" />
            {mentor.experience_years} yrs exp
          </span>
        )}
        {mentor.is_demo && (
          <span className="flex items-center gap-1 text-amber-600">
            <Award className="h-3.5 w-3.5" />
            Demo Profile
          </span>
        )}
        {mentor.linkedin_url && (
          <a
            href={mentor.linkedin_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-violet-600 hover:text-violet-700"
          >
            <Linkedin className="h-3.5 w-3.5" />
            LinkedIn
          </a>
        )}
      </div>
    </div>
  );
}
