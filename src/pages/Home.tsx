import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles, Compass, Brain, Map, Briefcase, Target, TrendingUp, ArrowRight,
  PlayCircle, CheckCircle2, Users, BookOpen, Award, Zap, GraduationCap, Rocket,
  FileText,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Course, Career, Job, Internship } from '@/types';
import CourseCard from '@/components/CourseCard';
import CareerCard from '@/components/CareerCard';
import JobCard from '@/components/JobCard';
import CourseFinder from '@/components/CourseFinder';
import LoadingSpinner from '@/components/LoadingSpinner';

export default function Home() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [careers, setCareers] = useState<Career[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [internships, setInternships] = useState<Internship[]>([]);
  const [loading, setLoading] = useState(true);
  const demoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      const [coursesRes, careersRes, jobsRes, internshipsRes] = await Promise.all([
        supabase.from('courses').select('*').order('students_count', { ascending: false }).limit(8),
        supabase.from('careers').select('*'),
        supabase.from('jobs').select('*').limit(4),
        supabase.from('internships').select('*').limit(4),
      ]);
      setCourses(coursesRes.data as Course[] ?? []);
      setCareers(careersRes.data as Career[] ?? []);
      setJobs(jobsRes.data as Job[] ?? []);
      setInternships(internshipsRes.data as Internship[] ?? []);
      setLoading(false);
    })();
  }, []);

  const scrollToDemo = () => demoRef.current?.scrollIntoView({ behavior: 'smooth' });

  const features = [
    { icon: Brain, title: 'AI-Powered Course Recommendations', desc: 'Get personalized course suggestions based on your interests, skills, and career goals using hybrid AI scoring.' },
    { icon: Compass, title: 'AI Career Guidance Assistant', desc: 'Chat with an AI mentor that understands your background and suggests suitable career paths and next steps.' },
    { icon: Map, title: 'Personalized AI Career Roadmaps', desc: 'Generate step-by-step roadmaps that adapt to your existing skills and guide you from beginner to job-ready.' },
    { icon: Target, title: 'AI Skill Gap Analyzer', desc: 'Compare your skills against career requirements with a visual proficiency map and targeted course recommendations.' },
    { icon: Briefcase, title: 'AI Mock Interviews', desc: 'Practice with role-specific interview questions, get instant AI feedback, scores, and improved answer suggestions.' },
    { icon: BookOpen, title: 'AI Learning Assistant', desc: 'Get adaptive explanations of technical concepts at your level, plus AI-generated quizzes to test understanding.' },
    { icon: FileText, title: 'AI Resume Analyzer', desc: 'Upload your resume for AI-powered evaluation against a target role, with missing keywords and improvement tips.' },
    { icon: TrendingUp, title: 'Progress Tracking Dashboard', desc: 'Track roadmap progress, interview scores, skill gaps, and learning goals all in one intelligent dashboard.' },
  ];

  const stats = [
    { label: 'Courses Listed', value: '18+' },
    { label: 'Career Paths', value: '6' },
    { label: 'AI Features', value: '7' },
    { label: 'Job Listings', value: '10+' },
  ];

  const testimonials = [
    { name: 'Alex Chen', role: 'Computer Science Student', text: 'Course Compass helped me find the perfect ML specialization. The roadmap feature kept me on track and I landed my first internship in AI!', isDemo: true },
    { name: 'Maya Rodriguez', role: 'Career Switcher', text: 'I was lost trying to transition into tech. The course finder recommended exactly what I needed, and now I am working as a junior web developer.', isDemo: true },
    { name: 'Jordan Park', role: 'Bootcamp Graduate', text: 'The skill gap analysis was eye-opening. It showed me exactly what I was missing for a cloud engineering role and which courses would help.', isDemo: true },
  ];

  if (loading) return <LoadingSpinner message="Loading Course Compass..." />;

  return (
    <div className="w-full overflow-x-hidden">
      {/* Hero Section */}
      <section className="relative gradient-bg overflow-hidden">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-fuchsia-300/20 blur-3xl" />
        </div>
        <div className="container-max relative px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-32">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <div className="text-center lg:text-left animate-slide-up">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-white backdrop-blur-sm">
                <Sparkles className="h-4 w-4" />
                AI-Powered Learning Platform
              </div>
              <h1 className="text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
                Navigate Your Future with AI
              </h1>
              <p className="mt-6 text-lg text-violet-100 sm:text-xl max-w-xl mx-auto lg:mx-0">
                Discover personalized courses, explore career paths, and find jobs that match your skills and goals. Your AI-guided journey to a successful career starts here.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                <a href="#course-finder" className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-violet-700 shadow-lg transition-all hover:shadow-xl hover:scale-105 active:scale-95">
                  <Sparkles className="h-4 w-4" />
                  Find My Perfect Course
                </a>
                <Link to="/careers" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/20">
                  Explore Careers
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <button
                onClick={scrollToDemo}
                className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-violet-100 hover:text-white transition-colors"
              >
                <PlayCircle className="h-5 w-5" />
                Watch Demo
              </button>
            </div>
            <div className="hidden lg:flex justify-center animate-fade-in">
              <div className="relative">
                <div className="flex h-80 w-80 items-center justify-center rounded-3xl bg-white/10 backdrop-blur-sm border border-white/20 shadow-2xl">
                  <Compass className="h-40 w-40 text-white/80" />
                </div>
                <div className="absolute -top-6 -right-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-white shadow-xl">
                  <Brain className="h-10 w-10 text-violet-600" />
                </div>
                <div className="absolute -bottom-6 -left-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-white shadow-xl">
                  <Rocket className="h-10 w-10 text-fuchsia-600" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Watch Demo Section */}
      <section ref={demoRef} className="section-padding bg-white">
        <div className="container-max">
          <div className="mb-10 text-center">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-violet-100 px-4 py-1.5 text-sm font-medium text-violet-700">
              <PlayCircle className="h-4 w-4" />
              Watch Demo
            </div>
            <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">See Course Compass in Action</h2>
            <p className="mt-3 text-slate-500 max-w-2xl mx-auto">
              Watch a walkthrough of the key features: from finding courses to tracking your career roadmap progress.
            </p>
          </div>
          <div className="mx-auto max-w-4xl">
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-xl">
              <video
                controls
                poster=""
                className="h-full w-full"
                aria-label="Course Compass demo video"
              >
                <source src="" type="video/mp4" />
                <track kind="captions" srcLang="en" label="English captions" />
              </video>
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-violet-600/90 to-purple-700/90 text-white">
                <PlayCircle className="h-16 w-16" />
                <p className="text-lg font-semibold">Demo Video Coming Soon</p>
                <p className="max-w-md text-center text-sm text-violet-100">
                  A screen-recorded walkthrough of Course Compass will be added here once the app is deployed.
                  The video will demonstrate the course finder, career roadmaps, dashboard, and job listings.
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
              <div>
                <p className="text-sm font-medium text-slate-700">Course Compass Platform Demo</p>
                <p className="text-xs text-slate-500">Duration: ~5 minutes | Shows all major features</p>
              </div>
              <span className="badge bg-amber-100 text-amber-700">Video placeholder — recording pending</span>
            </div>
          </div>
        </div>
      </section>

      {/* AI Course Finder */}
      <section id="course-finder" className="section-padding gradient-bg-light">
        <div className="container-max">
          <div className="mb-10 text-center">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-violet-100 px-4 py-1.5 text-sm font-medium text-violet-700">
              <Sparkles className="h-4 w-4" />
              AI Course Finder
            </div>
            <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">Find Your Perfect Course</h2>
            <p className="mt-3 text-slate-500 max-w-2xl mx-auto">
              Answer a few questions about your background and goals, and we'll recommend the best courses for you.
            </p>
          </div>
          <div className="mx-auto max-w-4xl rounded-3xl bg-white p-6 shadow-xl sm:p-8">
            <CourseFinder courses={courses} />
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="section-padding bg-white">
        <div className="container-max">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">Everything You Need to Succeed</h2>
            <p className="mt-3 text-slate-500 max-w-2xl mx-auto">
              Course Compass provides all the tools you need to discover, plan, and track your learning journey.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="card p-6 hover:border-violet-300 group">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-violet-500/20 group-hover:scale-110 transition-transform">
                    <Icon className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="mb-2 text-base font-semibold text-slate-900">{feature.title}</h3>
                  <p className="text-sm text-slate-500">{feature.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Trending Courses */}
      <section className="section-padding bg-slate-50">
        <div className="container-max">
          <div className="mb-8 flex items-end justify-between flex-wrap gap-4">
            <div>
              <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">Trending Courses</h2>
              <p className="mt-2 text-slate-500">Popular courses chosen by thousands of learners</p>
            </div>
            <Link to="/courses" className="btn-secondary">
              View All Courses
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {courses.slice(0, 8).map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </div>
      </section>

      {/* Career Roadmaps */}
      <section className="section-padding bg-white">
        <div className="container-max">
          <div className="mb-8 flex items-end justify-between flex-wrap gap-4">
            <div>
              <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">Career Roadmaps</h2>
              <p className="mt-2 text-slate-500">Step-by-step learning paths to reach your dream career</p>
            </div>
            <Link to="/careers" className="btn-secondary">
              All Careers
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {careers.map((career) => (
              <CareerCard key={career.id} career={career} />
            ))}
          </div>
        </div>
      </section>

      {/* Jobs and Internships */}
      <section className="section-padding bg-slate-50">
        <div className="container-max">
          <div className="mb-8 text-center">
            <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">Jobs & Internships</h2>
            <p className="mt-2 text-slate-500">Find opportunities that match your skills and career goals</p>
            <span className="mt-2 inline-block badge bg-blue-100 text-blue-700">Real companies — representative listings with genuine career page links</span>
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {jobs.slice(0, 3).map((job) => (
              <JobCard key={job.id} item={job} type="job" />
            ))}
            {internships.slice(0, 1).map((intern) => (
              <JobCard key={intern.id} item={intern} type="internship" />
            ))}
          </div>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/jobs" className="btn-primary">Browse All Jobs</Link>
            <Link to="/internships" className="btn-secondary">View Internships</Link>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="gradient-bg">
        <div className="container-max px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-3xl font-bold text-white sm:text-4xl">{stat.value}</p>
                <p className="mt-1 text-sm text-violet-100">{stat.label}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-violet-200">
            Platform statistics are approximate and based on current demo content.
          </p>
        </div>
      </section>

      {/* Testimonials */}
      <section className="section-padding bg-white">
        <div className="container-max">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">What Learners Say</h2>
            <p className="mt-2 text-slate-500">Stories from students who found their path with Course Compass</p>
            <span className="mt-2 inline-block badge bg-amber-100 text-amber-700">Demo testimonials — fictional content</span>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {testimonials.map((t) => (
              <div key={t.name} className="card p-6">
                <div className="mb-4 flex gap-1">
                  {[...Array(5)].map((_, i) => (
                    <span key={i} className="text-amber-400">★</span>
                  ))}
                </div>
                <p className="mb-4 text-sm text-slate-600 italic">"{t.text}"</p>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-purple-600 text-sm font-semibold text-white">
                    {t.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{t.name}</p>
                    <p className="text-xs text-slate-500">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="gradient-bg">
        <div className="container-max px-4 py-20 sm:px-6 sm:py-24 lg:px-8 text-center">
          <GraduationCap className="mx-auto h-16 w-16 text-white/80 mb-6" />
          <h2 className="text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
            Start Your Learning Journey Today
          </h2>
          <p className="mt-4 text-lg text-violet-100 max-w-2xl mx-auto">
            Join Course Compass and discover the perfect courses, career paths, and opportunities tailored just for you.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <a href="#course-finder" className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-violet-700 shadow-lg transition-all hover:shadow-xl hover:scale-105 active:scale-95">
              <Sparkles className="h-4 w-4" />
              Find My Perfect Course
            </a>
            <Link to="/signup" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/20">
              Create Free Account
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
