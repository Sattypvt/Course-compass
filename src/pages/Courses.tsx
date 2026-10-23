import { useEffect, useState, useMemo } from 'react';
import { Search, Filter, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Course } from '@/types';
import CourseCard from '@/components/CourseCard';
import LoadingSpinner from '@/components/LoadingSpinner';
import EmptyState from '@/components/EmptyState';

const categories = ['AI & Machine Learning', 'Web Development', 'Data Science', 'Data Analytics', 'Cloud Computing', 'Cybersecurity', 'UI/UX Design', 'Computer Science', 'Mobile Development'];
const difficulties = ['Beginner', 'Intermediate', 'Advanced'];
const priceOptions = [
  { label: 'All', value: 'all' },
  { label: 'Free', value: 'free' },
  { label: 'Paid', value: 'paid' },
];
const sortOptions = [
  { label: 'Most Popular', value: 'popular' },
  { label: 'Highest Rated', value: 'rating' },
  { label: 'Shortest First', value: 'duration' },
  { label: 'Price: Low to High', value: 'price' },
];

export default function Courses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeCategories, setActiveCategories] = useState<string[]>([]);
  const [activeDifficulties, setActiveDifficulties] = useState<string[]>([]);
  const [priceFilter, setPriceFilter] = useState('all');
  const [sortBy, setSortBy] = useState('popular');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    supabase.from('courses').select('*').order('students_count', { ascending: false })
      .then(({ data }) => {
        setCourses(data as Course[] ?? []);
        setLoading(false);
      });
  }, []);

  const toggleCategory = (cat: string) => {
    setActiveCategories((prev) => prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]);
  };
  const toggleDifficulty = (diff: string) => {
    setActiveDifficulties((prev) => prev.includes(diff) ? prev.filter(d => d !== diff) : [...prev, diff]);
  };

  const filtered = useMemo(() => {
    let result = [...courses];
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(c =>
        c.title.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q) ||
        c.provider?.toLowerCase().includes(q) ||
        c.skills?.some(s => s.toLowerCase().includes(q))
      );
    }
    if (activeCategories.length > 0) {
      result = result.filter(c => c.category && activeCategories.includes(c.category));
    }
    if (activeDifficulties.length > 0) {
      result = result.filter(c => c.difficulty && activeDifficulties.includes(c.difficulty));
    }
    if (priceFilter === 'free') result = result.filter(c => c.is_free);
    if (priceFilter === 'paid') result = result.filter(c => !c.is_free);

    switch (sortBy) {
      case 'rating': result.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)); break;
      case 'duration': result.sort((a, b) => (a.duration_hours ?? 0) - (b.duration_hours ?? 0)); break;
      case 'price': result.sort((a, b) => (a.price ?? 0) - (b.price ?? 0)); break;
      default: result.sort((a, b) => (b.students_count ?? 0) - (a.students_count ?? 0));
    }
    return result;
  }, [courses, search, activeCategories, activeDifficulties, priceFilter, sortBy]);

  const clearFilters = () => {
    setActiveCategories([]);
    setActiveDifficulties([]);
    setPriceFilter('all');
    setSearch('');
  };

  if (loading) return <LoadingSpinner message="Loading courses..." />;

  return (
    <div className="container-max px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Explore Courses</h1>
        <p className="mt-2 text-slate-500">Browse our catalog of {courses.length} courses from top providers</p>
      </div>

      {/* Search and sort bar */}
      <div className="mb-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search courses, skills, providers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-10"
          />
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="input-field sm:w-48"
        >
          {sortOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
        </select>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="btn-secondary sm:hidden"
        >
          <Filter className="h-4 w-4" />
          Filters
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Filters sidebar */}
        <div className={`lg:col-span-1 ${showFilters ? 'block' : 'hidden lg:block'}`}>
          <div className="card p-5 sticky top-20">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Filters</h3>
              {(activeCategories.length > 0 || activeDifficulties.length > 0 || priceFilter !== 'all') && (
                <button onClick={clearFilters} className="text-xs text-violet-600 hover:text-violet-700 flex items-center gap-1">
                  <X className="h-3 w-3" /> Clear
                </button>
              )}
            </div>

            <div className="mb-5">
              <p className="mb-2 text-sm font-medium text-slate-700">Category</p>
              <div className="space-y-2">
                {categories.map(cat => (
                  <label key={cat} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeCategories.includes(cat)}
                      onChange={() => toggleCategory(cat)}
                      className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                    />
                    <span className="text-sm text-slate-600">{cat}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="mb-5">
              <p className="mb-2 text-sm font-medium text-slate-700">Difficulty</p>
              <div className="space-y-2">
                {difficulties.map(diff => (
                  <label key={diff} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeDifficulties.includes(diff)}
                      onChange={() => toggleDifficulty(diff)}
                      className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                    />
                    <span className="text-sm text-slate-600">{diff}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">Price</p>
              <div className="space-y-2">
                {priceOptions.map(opt => (
                  <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="price"
                      checked={priceFilter === opt.value}
                      onChange={() => setPriceFilter(opt.value)}
                      className="border-slate-300 text-violet-600 focus:ring-violet-500"
                    />
                    <span className="text-sm text-slate-600">{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Course grid */}
        <div className="lg:col-span-3">
          <p className="mb-4 text-sm text-slate-500">{filtered.length} course{filtered.length !== 1 ? 's' : ''} found</p>
          {filtered.length === 0 ? (
            <EmptyState message="No courses match your filters" />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map(course => <CourseCard key={course.id} course={course} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
