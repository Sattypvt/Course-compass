import { useEffect, useState, useMemo } from 'react';
import { Search, MapPin, Briefcase } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Job } from '@/types';
import JobCard from '@/components/JobCard';
import LoadingSpinner from '@/components/LoadingSpinner';
import EmptyState from '@/components/EmptyState';

export default function Jobs() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [experienceLevel, setExperienceLevel] = useState('all');
  const [skillFilter, setSkillFilter] = useState('');

  useEffect(() => {
    supabase.from('jobs').select('*').order('posted_at', { ascending: false }).then(({ data }) => {
      setJobs(data as Job[] ?? []);
      setLoading(false);
    });
  }, []);

  const allSkills = useMemo(() => {
    const skills = new Set<string>();
    jobs.forEach(j => j.required_skills?.forEach(s => skills.add(s)));
    return Array.from(skills).sort();
  }, [jobs]);

  const filtered = useMemo(() => {
    let result = [...jobs];
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(j =>
        j.title.toLowerCase().includes(q) ||
        j.company?.toLowerCase().includes(q) ||
        j.description?.toLowerCase().includes(q)
      );
    }
    if (remoteOnly) result = result.filter(j => j.is_remote);
    if (experienceLevel !== 'all') result = result.filter(j => j.experience_level === experienceLevel);
    if (skillFilter) result = result.filter(j => j.required_skills?.includes(skillFilter));
    return result;
  }, [jobs, search, remoteOnly, experienceLevel, skillFilter]);

  if (loading) return <LoadingSpinner message="Loading jobs..." />;

  return (
    <div className="container-max px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Job Opportunities</h1>
        <p className="mt-2 text-slate-500">Find full-time roles that match your skills and experience</p>
        <span className="mt-2 inline-block badge bg-blue-100 text-blue-700">Real companies — representative listings with genuine career page links</span>
      </div>

      <div className="mb-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input type="text" placeholder="Search jobs, companies..." value={search} onChange={e => setSearch(e.target.value)} className="input-field pl-10" />
        </div>
        <select value={skillFilter} onChange={e => setSkillFilter(e.target.value)} className="input-field sm:w-40">
          <option value="">All Skills</option>
          {allSkills.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={experienceLevel} onChange={e => setExperienceLevel(e.target.value)} className="input-field sm:w-40">
          <option value="all">All Levels</option>
          <option value="Entry">Entry</option>
          <option value="Mid">Mid</option>
          <option value="Senior">Senior</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer whitespace-nowrap">
          <input type="checkbox" checked={remoteOnly} onChange={e => setRemoteOnly(e.target.checked)} className="rounded border-slate-300 text-violet-600 focus:ring-violet-500" />
          Remote only
        </label>
      </div>

      <p className="mb-4 text-sm text-slate-500">{filtered.length} job{filtered.length !== 1 ? 's' : ''} found</p>
      {filtered.length === 0 ? (
        <EmptyState message="No jobs match your search" />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filtered.map(job => <JobCard key={job.id} item={job} type="job" />)}
        </div>
      )}
    </div>
  );
}
