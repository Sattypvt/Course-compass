import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFound({ message }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-100 to-purple-100">
        <Compass className="h-8 w-8 text-violet-600" />
      </div>
      <h3 className="mb-2 text-lg font-semibold text-slate-900">
        {message || 'Nothing found here yet'}
      </h3>
      <p className="mb-6 text-sm text-slate-500 max-w-sm">
        The content you're looking for isn't available. Try browsing our courses or careers.
      </p>
      <div className="flex gap-3">
        <Link to="/courses" className="btn-primary">Browse Courses</Link>
        <Link to="/careers" className="btn-secondary">Explore Careers</Link>
      </div>
    </div>
  );
}
