import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Career } from '@/types';
import CareerCard from '@/components/CareerCard';
import LoadingSpinner from '@/components/LoadingSpinner';
import EmptyState from '@/components/EmptyState';

export default function Careers() {
  const [careers, setCareers] = useState<Career[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from('careers').select('*').then(({ data }) => {
      setCareers(data as Career[] ?? []);
      setLoading(false);
    });
  }, []);

  if (loading) return <LoadingSpinner message="Loading careers..." />;

  return (
    <div className="container-max px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">Explore Career Paths</h1>
        <p className="mt-3 text-slate-500 max-w-2xl mx-auto">
          Discover different career options, understand required skills, and follow step-by-step roadmaps to reach your goals.
        </p>
      </div>

      {careers.length === 0 ? (
        <EmptyState message="No careers available yet" />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {careers.map(career => <CareerCard key={career.id} career={career} />)}
        </div>
      )}
    </div>
  );
}
