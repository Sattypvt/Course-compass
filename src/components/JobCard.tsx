import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, MapPin, Briefcase, Clock, ExternalLink, Building2 } from 'lucide-react';
import { Job, Internship } from '@/types';

interface Props {
  item: Job | Internship;
  type: 'job' | 'internship';
}

export default function JobCard({ item, type }: Props) {
  const [expanded, setExpanded] = useState(false);
  const isJob = type === 'job';
  const job = item as Job;
  const internship = item as Internship;

  return (
    <div className="card p-5 hover:border-violet-300">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-semibold text-slate-900 mb-1">{item.title}</h3>
          <p className="text-sm text-slate-500 flex items-center gap-1.5">
            <Building2 className="h-4 w-4 flex-shrink-0" />
            <span className="truncate">{item.company}</span>
          </p>
        </div>
        <span className={`badge flex-shrink-0 ${isJob ? 'bg-violet-100 text-violet-700' : 'bg-fuchsia-100 text-fuchsia-700'}`}>
          {isJob ? 'Job' : 'Internship'}
        </span>
      </div>

      <p className={`text-sm text-slate-600 mb-3 ${expanded ? '' : 'line-clamp-2'}`}>
        {item.description}
      </p>
      {item.description && item.description.length > 120 && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="text-xs font-medium text-violet-600 hover:text-violet-700 mb-3"
        >
          {expanded ? 'Show less' : 'Show more'}
        </button>
      )}

      <div className="flex flex-wrap gap-2 mb-3">
        {item.required_skills?.slice(0, 4).map((skill) => (
          <span key={skill} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
            {skill}
          </span>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 border-t border-slate-100 pt-3 mb-3">
        {item.location && (
          <span className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {item.location}
          </span>
        )}
        <span className="flex items-center gap-1">
          {item.is_remote ? 'Remote' : 'On-site'}
        </span>
        {isJob && job.experience_level && (
          <span className="flex items-center gap-1">
            <Briefcase className="h-3.5 w-3.5" />
            {job.experience_level}
          </span>
        )}
        {!isJob && internship.duration_weeks && (
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {internship.duration_weeks} weeks
          </span>
        )}
        {isJob && job.salary_range && (
          <span className="font-medium text-slate-700">{job.salary_range}</span>
        )}
        {!isJob && internship.stipend && (
          <span className="font-medium text-slate-700">{internship.stipend}</span>
        )}
      </div>

      {item.application_url && (
        <a
          href={item.application_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-violet-700 hover:text-violet-800"
        >
          Apply Now
          <ExternalLink className="h-4 w-4" />
        </a>
      )}
    </div>
  );
}
