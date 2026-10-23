import { useEffect, useState, useMemo } from 'react';
import { Search } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Internship } from '@/types';
import JobCard from '@/components/JobCard';
import LoadingSpinner from '@/components/LoadingSpinner';
import EmptyState from '@/components/EmptyState';

export default function Internships() {
  const [internships, setInternships] = useState<Internship[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [skillFilter, setSkillFilter] = useState('');

  useEffect(() => {
    supabase.from('internships').select('*').order('posted_at', { ascending: false }).then(({ data }) => {
      setInternships(data as Internship[] ?? []);
      setLoading(false);
    });
  }, []);

  const allSkills = useMemo(() => {
    const skills = new Set<string>();
    internships.forEach(i => i.required_skills?.forEach(s => skills.add(s)));
    return Array.from(skills).sort();
  }, [internships]);

  const filtered = useMemo(() => {
    let result = [...internships];
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(i =>
        i.title.toLowerCase().includes(q) ||
        i.company?.toLowerCase().includes(q) ||
        i.description?.toLowerCase().includes(q)
      );
    }
    if (remoteOnly) result = result.filter(i => i.is_remote);
    if (skillFilter) result = result.filter(i => i.required_skills?.includes(skillFilter));
    return result;
  }, [internships, search, remoteOnly, skillFilter]);

  if (loading) return <LoadingSpinner message="Loading internships..." />;

  return (
    <div className="container-max px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Internship Opportunities</h1>
        <p className="mt-2 text-slate-500">Gain hands-on experience with internships matched to your skills</p>
        <span className="mt-2 inline-block badge bg-blue-100 text-blue-700">Real companies — representative listings with genuine career page links</span>
      </div>

      <div className="mb-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input type="text" placeholder="Search internships, companies..." value={search} onChange={e => setSearch(e.target.value)} className="input-field pl-10" />
        </div>
        <select value={skillFilter} onChange={e => setSkillFilter(e.target.value)} className="input-field sm:w-40">
          <option value="">All Skills</option>
          {allSkills.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer whitespace-nowrap">
          <input type="checkbox" checked={remoteOnly} onChange={e => setRemoteOnly(e.target.checked)} className="rounded border-slate-300 text-violet-600 focus:ring-violet-500" />
          Remote only
        </label>
      </div>

      <p className="mb-4 text-sm text-slate-500">{filtered.length} internship{filtered.length !== 1 ? 's' : ''} found</p>
      {filtered.length === 0 ? (
        <EmptyState message="No internships match your search" />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filtered.map(intern => <JobCard key={intern.id} item={intern} type="internship" />)}
        </div>
      )}
    </div>
  );
}
