import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Mentor } from '@/types';
import MentorCard from '@/components/MentorCard';
import LoadingSpinner from '@/components/LoadingSpinner';
import EmptyState from '@/components/EmptyState';

export default function Mentors() {
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expertiseFilter, setExpertiseFilter] = useState('');

  useEffect(() => {
    supabase.from('mentors').select('*').then(({ data }) => {
      setMentors(data as Mentor[] ?? []);
      setLoading(false);
    });
  }, []);

  const allExpertise = Array.from(new Set(mentors.flatMap(m => m.expertise ?? []))).sort();

  const filtered = mentors.filter(m => {
    if (search) {
      const q = search.toLowerCase();
      if (!m.name.toLowerCase().includes(q) && !m.title?.toLowerCase().includes(q) && !m.bio?.toLowerCase().includes(q)) return false;
    }
    if (expertiseFilter && !m.expertise?.includes(expertiseFilter)) return false;
    return true;
  });

  if (loading) return <LoadingSpinner message="Loading mentors..." />;

  return (
    <div className="container-max px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">Learn from Mentors</h1>
        <p className="mt-3 text-slate-500 max-w-2xl mx-auto">
          Connect with experienced professionals who can guide you on your learning journey.
        </p>
        <span className="mt-2 inline-block badge bg-amber-100 text-amber-700">Demo profiles — sample data</span>
      </div>

      <div className="mb-6 flex flex-col sm:flex-row gap-3">
        <input type="text" placeholder="Search mentors..." value={search} onChange={e => setSearch(e.target.value)} className="input-field flex-1" />
        <select value={expertiseFilter} onChange={e => setExpertiseFilter(e.target.value)} className="input-field sm:w-48">
          <option value="">All Expertise</option>
          {allExpertise.map(e => <option key={e} value={e}>{e}</option>)}
        </select>
      </div>

      <p className="mb-4 text-sm text-slate-500">{filtered.length} mentor{filtered.length !== 1 ? 's' : ''} found</p>
      {filtered.length === 0 ? (
        <EmptyState message="No mentors match your search" />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(mentor => <MentorCard key={mentor.id} mentor={mentor} />)}
        </div>
      )}
    </div>
  );
}
