import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Loader2, Sparkles, Check, GraduationCap, Briefcase, Wrench, BookOpen, Target, DollarSign, Clock, CalendarDays, BookMarked } from 'lucide-react';
import { Course, UserPreferences, RecommendationResult } from '@/types';
import { generateRecommendations } from '@/lib/recommendations';
import { fetchAIRecommendations, saveRecommendations } from '@/lib/aiRecommendations';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';

interface Props {
  courses: Course[];
}

const educationLevels = ['High School', 'Some College', 'Diploma', "Bachelor's Degree", "Master's Degree", 'PhD', 'Self-Taught'];

const academicStagesByEducation: Record<string, string[]> = {
  'High School': ['Currently enrolled', 'Graduated'],
  'Some College': ['1st year', '2nd year', '3rd year', '4th year', 'Final year', 'Graduated', 'Not currently studying'],
  Diploma: ['1st year', '2nd year', 'Final year', 'Graduated', 'Not currently studying'],
  "Bachelor's Degree": ['1st year', '2nd year', '3rd year', '4th year', 'Final year', 'Graduated', 'Not currently studying'],
  "Master's Degree": ['Coursework', 'Research / thesis', 'Final stage', 'Graduated', 'Not currently studying'],
  PhD: ['Coursework', 'Comprehensive exams', 'Research / dissertation', 'Graduated', 'Not currently studying'],
  'Self-Taught': ['Learning independently', 'Building projects', 'Job-ready', 'Not currently learning'],
};

const degreeOptionsByEducation: Record<string, string[]> = {
  'High School': ['Science', 'Commerce', 'Arts / Humanities', 'Vocational / Technical', 'Other'],
  'Some College': ['BTech - Computer Engineering', 'BTech - Electrical Engineering', 'BTech - Mechanical Engineering', 'BTech - Civil Engineering', 'Bachelor of Science', 'Bachelor of Commerce', 'Arts / Humanities', 'Other'],
  Diploma: ['Diploma - Computer Engineering', 'Diploma - Electrical Engineering', 'Diploma - Mechanical Engineering', 'Diploma - Civil Engineering', 'Business / Commerce Diploma', 'Other Diploma'],
  "Bachelor's Degree": ['Computer Science / IT', 'Electrical / Electronics Engineering', 'Mechanical Engineering', 'Civil Engineering', 'Business / Commerce', 'Science / Mathematics', 'Arts / Humanities', 'Other'],
  "Master's Degree": ['Computer Science / IT', 'Electrical / Electronics Engineering', 'Mechanical Engineering', 'Civil Engineering', 'Data Science / AI', 'Business / Management', 'Science / Mathematics', 'Other'],
  PhD: ['Computer Science / IT', 'Electrical / Electronics Engineering', 'Mechanical Engineering', 'Civil Engineering', 'Data Science / AI', 'Science / Mathematics', 'Business / Management', 'Arts / Humanities', 'Other Research Area'],
  'Self-Taught': ['Software Development', 'Data / AI', 'Design', 'Business / Product', 'Other'],
};

const generalFieldsOfInterest = ['Web Development', 'AI & Machine Learning', 'Data Analytics', 'Cybersecurity', 'Cloud Computing', 'UI/UX Design', 'Mobile Development', 'Computer Science', 'Data Science'];

const fieldsOfInterestByDegree: Record<string, string[]> = {
  civil: ['CAD / AutoCAD', 'BIM / Revit', 'Structural Engineering', 'Construction Management', 'Surveying / Geomatics', 'Environmental Engineering', 'Project Planning'],
  mechanical: ['CAD / AutoCAD', 'SolidWorks / 3D Design', 'Mechanical Design', 'Manufacturing', 'Thermodynamics', 'Robotics / Automation', 'Materials Engineering'],
  electrical: ['Electrical CAD / Design', 'Circuit Design', 'Power Systems', 'Embedded Systems', 'Control Systems', 'MATLAB / Simulink', 'Renewable Energy'],
  electronics: ['Electrical CAD / Design', 'Circuit Design', 'Embedded Systems', 'VLSI / Digital Design', 'Robotics / Automation', 'Control Systems', 'Signal Processing'],
  computer: ['Software Development', 'Web Development', 'AI & Machine Learning', 'Data Analytics', 'Cybersecurity', 'Cloud Computing', 'Mobile Development'],
  software: ['Software Development', 'Web Development', 'AI & Machine Learning', 'Data Analytics', 'Cybersecurity', 'Cloud Computing', 'Mobile Development'],
  data: ['Data Analytics', 'Data Science', 'AI & Machine Learning', 'Statistics', 'SQL / Databases', 'Data Visualization', 'Python'],
  design: ['UI/UX Design', 'Visual Design', 'Design Systems', 'User Research', 'Prototyping', 'Product Design'],
  business: ['Business Analytics', 'Product Management', 'Project Management', 'Digital Marketing', 'Finance', 'Entrepreneurship'],
};

function getAcademicStages(educationLevel: string): string[] {
  return academicStagesByEducation[educationLevel] ?? academicStagesByEducation['Some College'];
}

function getDegreeOptions(educationLevel: string): string[] {
  return degreeOptionsByEducation[educationLevel] ?? degreeOptionsByEducation['Some College'];
}

function getFieldsOfInterest(degree: string, educationLevel: string): string[] {
  const degreeLower = degree.toLowerCase();
  const matchingEntry = Object.entries(fieldsOfInterestByDegree).find(([keyword]) => degreeLower.includes(keyword));
  if (matchingEntry) return matchingEntry[1];
  if (educationLevel === 'High School') return generalFieldsOfInterest;
  return generalFieldsOfInterest;
}

function getAcademicStageTitle(educationLevel: string): string {
  if (educationLevel === 'PhD') return 'Research Stage';
  if (educationLevel === 'High School' || educationLevel === 'Self-Taught') return 'Current Status';
  return 'Academic Stage';
}

function getDegreeStepTitle(educationLevel: string): string {
  if (educationLevel === 'High School') return 'Study Focus';
  if (educationLevel === 'PhD') return 'Research Area';
  if (educationLevel === 'Self-Taught') return 'Learning Focus';
  return 'Degree / Branch';
}
const skillsList = ['Python', 'JavaScript', 'HTML', 'CSS', 'React', 'Node.js', 'SQL', 'Java', 'C++', 'Git', 'Linux', 'Docker', 'AWS', 'Figma', 'Tableau', 'Machine Learning', 'Statistics', 'Networking'];
const learningStyles = ['Video-based learning', 'Hands-on projects', 'Reading documentation', 'Interactive exercises', 'Mixed approach'];
const careerGoals = ['AI/ML Engineer', 'Web Developer', 'Data Analyst', 'Cybersecurity Analyst', 'Cloud Engineer', 'UI/UX Designer', 'Data Scientist', 'Mobile Developer', 'Not sure yet'];
const budgets = ['Free only', 'Low budget (under $50)', 'Moderate budget ($50-$200)', 'Premium (any price)', 'Flexible / Any'];
const timeOptions = ['Few hours per week', 'Part-time (10-15 hrs/week)', 'Moderate (15-25 hrs/week)', 'Full-time (30+ hrs/week)', 'Flexible'];

const steps = [
  { title: 'Education Level', icon: GraduationCap, key: 'education_level' },
  { title: 'Academic Stage', icon: CalendarDays, key: 'academic_year' },
  { title: 'Degree / Branch', icon: BookMarked, key: 'degree' },
  { title: 'Field of Interest', icon: Briefcase, key: 'field_of_interest' },
  { title: 'Existing Skills', icon: Wrench, key: 'existing_skills' },
  { title: 'Learning Style', icon: BookOpen, key: 'learning_style' },
  { title: 'Career Goal', icon: Target, key: 'career_goal' },
  { title: 'Budget', icon: DollarSign, key: 'budget' },
  { title: 'Available Time', icon: Clock, key: 'available_time' },
];

export default function CourseFinder({ courses }: Props) {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<RecommendationResult[] | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  const [prefs, setPrefs] = useState<UserPreferences>({
    education_level: '',
    academic_year: '',
    degree: '',
    field_of_interest: [],
    existing_skills: [],
    learning_style: '',
    career_goal: '',
    budget: '',
    available_time: '',
  });
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const toggleArrayValue = (key: 'field_of_interest' | 'existing_skills', value: string) => {
    setPrefs((prev) => {
      const arr = prev[key];
      return {
        ...prev,
        [key]: arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value],
      };
    });
  };

  const selectEducationLevel = (educationLevel: string) => {
    setPrefs((prev) => ({
      ...prev,
      education_level: educationLevel,
      academic_year: '',
      degree: '',
      field_of_interest: [],
    }));
  };

  const selectDegree = (degree: string) => {
    setPrefs((prev) => ({
      ...prev,
      degree,
      field_of_interest: [],
    }));
  };

  const isStepValid = (): boolean => {
    const current = steps[step];
    const value = prefs[current.key as keyof UserPreferences];
    if (Array.isArray(value)) return value.length > 0;
    return Boolean(value);
  };

  const handleNext = () => {
    if (step < steps.length - 1) {
      setStep(step + 1);
    } else {
      handleFind();
    }
  };

  const handleFind = async () => {
    setLoading(true);
    setAiNotice(null);

    let finalResults: RecommendationResult[] = [];
    let notice: string | null = null;

    try {
      const ai = await fetchAIRecommendations(prefs);
      const byId = new Map(courses.map((c) => [c.id, c]));
      finalResults = ai.recommendations
        .map((r) => {
          const course = byId.get(r.course_id);
          if (!course) return null;
          const result: RecommendationResult = {
            course,
            reason: r.reason,
            match_score: r.match_score,
            missing_skills: r.missing_skills,
            prerequisites: r.prerequisites,
            source: 'ai',
          };
          return result;
        })
        .filter((r): r is RecommendationResult => r !== null);
      if (ai.skill_gaps.length > 0) {
        notice = `AI skill-gap focus: ${ai.skill_gaps.slice(0, 4).join(', ')}`;
      }
    } catch (aiErr) {
      const fb = aiErr as Error & { fallback?: boolean };
      if (fb.fallback) {
        notice = 'AI is unavailable right now — showing rule-based recommendations instead.';
      } else {
        notice = fb.message;
      }
    }

    if (finalResults.length === 0) {
      finalResults = generateRecommendations(courses, prefs);
    }

    setResults(finalResults);
    setAiNotice(notice);

    if (user) {
      await supabase.from('user_preferences').upsert({
        user_id: user.id,
        ...prefs,
      }, { onConflict: 'user_id' });

      await saveRecommendations(user.id, finalResults);
    }

    setLoading(false);
  };

  const handleReset = () => {
    setResults(null);
    setStep(0);
    setPrefs({
      education_level: '',
      academic_year: '',
      degree: '',
      field_of_interest: [],
      existing_skills: [],
      learning_style: '',
      career_goal: '',
      budget: '',
      available_time: '',
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="h-12 w-12 animate-spin text-violet-600" />
        <p className="mt-4 text-base font-medium text-slate-700">Finding your perfect courses...</p>
        <p className="mt-1 text-sm text-slate-500">Analyzing your preferences and matching with our course catalog</p>
      </div>
    );
  }

  if (results) {
    return (
      <div className="animate-fade-in">
        <div className="mb-6 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-violet-100 px-4 py-1.5 text-sm font-medium text-violet-700">
            <Sparkles className="h-4 w-4" />
            Personalized Recommendations
          </div>
          <h3 className="text-2xl font-bold text-slate-900">Your Course Recommendations</h3>
          <p className="mt-2 text-sm text-slate-500">
            Based on your preferences, here are the best-matched courses for you.
          </p>
          {aiNotice ? (
            <p className="mt-1 text-xs text-amber-600">{aiNotice}</p>
          ) : (
            <p className="mt-1 text-xs text-violet-600">
              Personalized with AI — explanations reference your profile and goals.
            </p>
          )}
        </div>

        {results.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center">
            <p className="text-slate-600">No matching courses found. Try adjusting your preferences.</p>
            <button onClick={handleReset} className="btn-primary mt-4">Start Over</button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {results.map((rec, idx) => (
                <div key={rec.course.id} className="card p-5 hover:border-violet-300">
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 text-sm font-bold text-white">
                      {idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-slate-900 text-sm leading-snug">{rec.course.title}</h4>
                      <p className="text-xs text-slate-500">{rec.course.provider}</p>
                    </div>
                    <span className="badge bg-violet-100 text-violet-700 flex-shrink-0">
                      {rec.match_score}% match
                    </span>
                  </div>

                  <div className="mb-3 rounded-lg bg-violet-50 p-3">
                    <p className="text-xs text-violet-900">
                      <span className="font-semibold">Why: </span>{rec.reason}
                    </p>
                  </div>

                  {rec.missing_skills.length > 0 && (
                    <div className="mb-3">
                      <p className="text-xs font-medium text-slate-500 mb-1">Skills you'll learn:</p>
                      <div className="flex flex-wrap gap-1">
                        {rec.missing_skills.slice(0, 4).map((s) => (
                          <span key={s} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{s}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-3 text-xs text-slate-500 border-t border-slate-100 pt-3">
                    {rec.course.is_free ? (
                      <span className="badge bg-emerald-100 text-emerald-700">Free</span>
                    ) : (
                      <span className="badge bg-slate-100 text-slate-700">${rec.course.price}</span>
                    )}
                    {rec.course.duration_text && <span>{rec.course.duration_text}</span>}
                    {rec.course.difficulty && <span>{rec.course.difficulty}</span>}
                  </div>

                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => navigate(`/courses/${rec.course.id}`)}
                      className="btn-primary flex-1 text-xs py-2"
                    >
                      View Details
                    </button>
                    {rec.course.course_url && (
                      <a
                        href={rec.course.course_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary text-xs py-2"
                      >
                        Visit Course
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button onClick={handleReset} className="btn-secondary">
                Start Over
              </button>
              {user && (
                <button onClick={() => navigate('/dashboard')} className="btn-primary">
                  View on Dashboard
                </button>
              )}
            </div>
          </>
        )}
      </div>
    );
  }

  const CurrentIcon = steps[step].icon;
  const currentKey = steps[step].key as keyof UserPreferences;
  const currentValue = prefs[currentKey];

  return (
    <div className="animate-fade-in">
      {/* Progress bar */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-slate-600">
            Step {step + 1} of {steps.length}
          </span>
          <span className="text-sm text-slate-500">{Math.round(((step + 1) / steps.length) * 100)}%</span>
        </div>
        <div className="h-2 w-full rounded-full bg-slate-200">
          <div
            className="h-2 rounded-full bg-gradient-to-r from-violet-500 to-purple-600 transition-all duration-300"
            style={{ width: `${((step + 1) / steps.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Step icons */}
      <div className="mb-6 hidden sm:flex items-center justify-between">
        {steps.map((s, i) => {
          const StepIcon = s.icon;
          const isDone = i < step;
          const isCurrent = i === step;
          return (
            <div key={i} className="flex items-center">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-full transition-all flex-shrink-0 ${
                  isDone
                    ? 'bg-violet-600 text-white'
                    : isCurrent
                    ? 'bg-gradient-to-br from-violet-500 to-purple-600 text-white ring-4 ring-violet-100'
                    : 'bg-slate-100 text-slate-400'
                }`}
              >
                {isDone ? <Check className="h-4 w-4" /> : <StepIcon className="h-4 w-4" />}
              </div>
              {i < steps.length - 1 && (
                <div className={`h-0.5 w-4 sm:w-8 ${i < step ? 'bg-violet-600' : 'bg-slate-200'}`} />
              )}
            </div>
          );
        })}
      </div>

      {/* Current step content */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-violet-500/20">
            <CurrentIcon className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-xl font-bold text-slate-900">
            {currentKey === 'academic_year'
              ? getAcademicStageTitle(prefs.education_level)
              : currentKey === 'degree'
              ? getDegreeStepTitle(prefs.education_level)
              : steps[step].title}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {step === 0 && 'What is your highest level of education?'}
            {step === 1 && `Which stage best describes your ${prefs.education_level === 'PhD' ? 'research journey' : 'current status'}?`}
            {step === 2 && 'Choose the degree, branch, or study focus that best matches you.'}
            {step === 3 && (prefs.degree.toLowerCase().includes('civil')
              ? 'Choose Civil Engineering interests. CAD / AutoCAD is included for this path.'
              : 'Select one or more fields that match your study path and interests.')}
            {step === 4 && 'Select skills you already have (if any)'}
            {step === 5 && 'How do you prefer to learn?'}
            {step === 6 && 'What career are you aiming for?'}
            {step === 7 && 'What is your budget for learning?'}
            {step === 8 && 'How much time can you dedicate to learning?'}
          </p>
        </div>

        {/* Single choice steps */}
        {currentKey === 'education_level' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {educationLevels.map((level) => (
              <button
                key={level}
                onClick={() => selectEducationLevel(level)}
                className={`rounded-xl border-2 px-4 py-3 text-sm font-medium transition-all ${
                  currentValue === level
                    ? 'border-violet-500 bg-violet-50 text-violet-700'
                    : 'border-slate-200 text-slate-700 hover:border-violet-300'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        )}

        {currentKey === 'academic_year' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {getAcademicStages(prefs.education_level).map((year) => (
              <button
                key={year}
                onClick={() => setPrefs({ ...prefs, academic_year: year })}
                className={`rounded-xl border-2 px-4 py-3 text-sm font-medium transition-all ${
                  currentValue === year
                    ? 'border-violet-500 bg-violet-50 text-violet-700'
                    : 'border-slate-200 text-slate-700 hover:border-violet-300'
                }`}
              >
                {year}
              </button>
            ))}
          </div>
        )}

        {currentKey === 'degree' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {getDegreeOptions(prefs.education_level).map((degree) => (
              <button
                key={degree}
                onClick={() => selectDegree(degree)}
                className={`rounded-xl border-2 px-4 py-3 text-sm font-medium transition-all ${
                  currentValue === degree
                    ? 'border-violet-500 bg-violet-50 text-violet-700'
                    : 'border-slate-200 text-slate-700 hover:border-violet-300'
                }`}
              >
                {degree}
              </button>
            ))}
          </div>
        )}

        {currentKey === 'learning_style' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {learningStyles.map((style) => (
              <button
                key={style}
                onClick={() => setPrefs({ ...prefs, learning_style: style })}
                className={`rounded-xl border-2 px-4 py-3 text-sm font-medium transition-all ${
                  currentValue === style
                    ? 'border-violet-500 bg-violet-50 text-violet-700'
                    : 'border-slate-200 text-slate-700 hover:border-violet-300'
                }`}
              >
                {style}
              </button>
            ))}
          </div>
        )}

        {currentKey === 'career_goal' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {careerGoals.map((goal) => (
              <button
                key={goal}
                onClick={() => setPrefs({ ...prefs, career_goal: goal })}
                className={`rounded-xl border-2 px-4 py-3 text-sm font-medium transition-all ${
                  currentValue === goal
                    ? 'border-violet-500 bg-violet-50 text-violet-700'
                    : 'border-slate-200 text-slate-700 hover:border-violet-300'
                }`}
              >
                {goal}
              </button>
            ))}
          </div>
        )}

        {currentKey === 'budget' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {budgets.map((budget) => (
              <button
                key={budget}
                onClick={() => setPrefs({ ...prefs, budget })}
                className={`rounded-xl border-2 px-4 py-3 text-sm font-medium transition-all ${
                  currentValue === budget
                    ? 'border-violet-500 bg-violet-50 text-violet-700'
                    : 'border-slate-200 text-slate-700 hover:border-violet-300'
                }`}
              >
                {budget}
              </button>
            ))}
          </div>
        )}

        {currentKey === 'available_time' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {timeOptions.map((time) => (
              <button
                key={time}
                onClick={() => setPrefs({ ...prefs, available_time: time })}
                className={`rounded-xl border-2 px-4 py-3 text-sm font-medium transition-all ${
                  currentValue === time
                    ? 'border-violet-500 bg-violet-50 text-violet-700'
                    : 'border-slate-200 text-slate-700 hover:border-violet-300'
                }`}
              >
                {time}
              </button>
            ))}
          </div>
        )}

        {/* Multi-select steps */}
        {currentKey === 'field_of_interest' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {getFieldsOfInterest(prefs.degree, prefs.education_level).map((field) => {
              const selected = (currentValue as string[]).includes(field);
              return (
                <button
                  key={field}
                  onClick={() => toggleArrayValue('field_of_interest', field)}
                  className={`rounded-xl border-2 px-4 py-3 text-sm font-medium transition-all flex items-center justify-between ${
                    selected
                      ? 'border-violet-500 bg-violet-50 text-violet-700'
                      : 'border-slate-200 text-slate-700 hover:border-violet-300'
                  }`}
                >
                  {field}
                  {selected && <Check className="h-4 w-4 text-violet-600" />}
                </button>
              );
            })}
          </div>
        )}

        {currentKey === 'existing_skills' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {skillsList.map((skill) => {
              const selected = (currentValue as string[]).includes(skill);
              return (
                <button
                  key={skill}
                  onClick={() => toggleArrayValue('existing_skills', skill)}
                  className={`rounded-xl border-2 px-3 py-2.5 text-sm font-medium transition-all flex items-center justify-between ${
                    selected
                      ? 'border-violet-500 bg-violet-50 text-violet-700'
                      : 'border-slate-200 text-slate-700 hover:border-violet-300'
                  }`}
                >
                  <span className="truncate">{skill}</span>
                  {selected && <Check className="h-4 w-4 text-violet-600 flex-shrink-0" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Navigation buttons */}
      <div className="mt-6 flex items-center justify-between gap-3">
        <button
          onClick={() => setStep(Math.max(0, step - 1))}
          disabled={step === 0}
          className="btn-secondary disabled:opacity-50 disabled:pointer-events-none"
        >
          <ChevronLeft className="h-4 w-4" />
          Back
        </button>

        <button
          onClick={handleNext}
          disabled={!isStepValid()}
          className="btn-primary"
        >
          {step === steps.length - 1 ? (
            <>
              <Sparkles className="h-4 w-4" />
              Find Recommendations
            </>
          ) : (
            <>
              Next
              <ChevronRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
