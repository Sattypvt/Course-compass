import { Link } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { ArrowRight, Code } from 'lucide-react';
import { Career } from '@/types';

interface Props {
  career: Career;
}

export default function CareerCard({ career }: Props) {
  const IconComponent = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[career.icon_name ?? 'Code'] ?? Code;

  return (
    <Link
      to={`/careers/${career.id}`}
      className="card group flex flex-col p-6 hover:border-violet-300"
    >
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-violet-500/20">
          <IconComponent className="h-6 w-6 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-semibold text-slate-900 group-hover:text-violet-700 transition-colors">
            {career.title}
          </h3>
          {career.avg_salary && (
            <p className="text-sm text-slate-500">{career.avg_salary}</p>
          )}
        </div>
      </div>

      <p className="mb-4 text-sm text-slate-600 line-clamp-2 flex-1">
        {career.description}
      </p>

      {career.required_skills && career.required_skills.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-1.5">
          {career.required_skills.slice(0, 4).map((skill) => (
            <span key={skill} className="rounded-md bg-violet-50 px-2 py-0.5 text-xs text-violet-700">
              {skill}
            </span>
          ))}
          {career.required_skills.length > 4 && (
            <span className="rounded-md bg-violet-50 px-2 py-0.5 text-xs text-violet-600">
              +{career.required_skills.length - 4} more
            </span>
          )}
        </div>
      )}

      <div className="flex items-center gap-1 text-sm font-medium text-violet-700 group-hover:gap-2 transition-all">
        View Roadmap
        <ArrowRight className="h-4 w-4" />
      </div>
    </Link>
  );
}
