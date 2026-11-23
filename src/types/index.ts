export interface Course {
  id: string;
  title: string;
  description: string | null;
  provider: string | null;
  category: string | null;
  difficulty: string | null;
  duration_hours: number | null;
  duration_text: string | null;
  price: number | null;
  is_free: boolean;
  skills: string[];
  course_url: string | null;
  rating: number | null;
  students_count: number | null;
  image_url: string | null;
}

export interface Career {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  icon_name: string | null;
  avg_salary: string | null;
  required_skills: string[];
  qualifications: string[];
  suggested_projects: string[];
  resources: string[];
}

export interface CareerRoadmap {
  id: string;
  career_id: string;
  stage_order: number;
  stage_title: string;
  description: string | null;
  skills: string[];
  projects: string[];
  resources: string[];
}

export interface Job {
  id: string;
  title: string;
  company: string | null;
  description: string | null;
  required_skills: string[];
  location: string | null;
  is_remote: boolean;
  experience_level: string | null;
  salary_range: string | null;
  job_type: string | null;
  application_url: string | null;
  posted_at: string;
}

export interface Internship {
  id: string;
  title: string;
  company: string | null;
  description: string | null;
  required_skills: string[];
  location: string | null;
  is_remote: boolean;
  duration_weeks: number | null;
  stipend: string | null;
  eligibility: string | null;
  application_url: string | null;
  posted_at: string;
}

export interface Mentor {
  id: string;
  name: string;
  title: string | null;
  company: string | null;
  expertise: string[];
  bio: string | null;
  experience_years: number | null;
  avatar_url: string | null;
  linkedin_url: string | null;
  is_demo: boolean;
}

export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  bio: string | null;
  education_level: string | null;
  field_of_interest: string[];
  skills: string[];
  career_goal: string | null;
}

export interface SavedCourse {
  id: string;
  user_id: string;
  course_id: string;
  created_at: string;
  course?: Course;
}

export interface Recommendation {
  id: string;
  user_id: string;
  course_id: string;
  reason: string | null;
  match_score: number | null;
  missing_skills: string[];
  source: string | null;
  created_at: string;
  course?: Course;
}

export interface RoadmapProgress {
  id: string;
  user_id: string;
  roadmap_stage_id: string;
  completed: boolean;
  completed_at: string | null;
}

export interface UserPreferences {
  education_level: string;
  academic_year: string;
  degree: string;
  field_of_interest: string[];
  existing_skills: string[];
  learning_style: string;
  career_goal: string;
  budget: string;
  available_time: string;
}

export interface RecommendationResult {
  course: Course;
  reason: string;
  match_score: number;
  missing_skills: string[];
  prerequisites: string[];
  source: 'rule-based' | 'ai';
}

export interface AIRecommendationResponse {
  recommendations: {
    course_id: string;
    match_score: number;
    reason: string;
    missing_skills: string[];
    prerequisites: string[];
  }[];
  skill_gaps: string[];
  alternatives: {
    course_id: string;
    reason: string;
  }[];
  source: 'ai' | 'rule-based';
}

export interface AIRoadmapMilestone {
  id?: string;
  stage_order: number;
  stage_title: string;
  description: string;
  skills: string[];
  projects: string[];
  resources: string[];
  certifications: string[];
  portfolio_suggestions: string[];
  estimated_duration: string;
  completed: boolean;
  completed_at: string | null;
}

export interface AIRoadmap {
  id: string;
  target_career: string;
  current_skills: string[];
  summary: string | null;
  estimated_timeline: string | null;
  created_at: string;
  milestones?: AIRoadmapMilestone[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface ChatConversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface ResumeAnalysis {
  id: string;
  file_path: string;
  file_name: string;
  target_role: string;
  extracted_skills: string[];
  education: string[];
  experience: string[];
  missing_skills: string[];
  suggestions: string[];
  recommended_courses: { title: string; reason: string }[];
  suitability_score: number | null;
  suitability_note: string | null;
  created_at: string;
}

export interface SkillAssessment {
  id: string;
  target_career: string;
  current_skills: string[];
  required_skills: string[];
  acquired_skills: string[];
  missing_skills: string[];
  priority_skills: string[];
  recommended_courses: { title: string; reason: string }[];
  proficiency_map: Record<string, string>;
  created_at: string;
}

export interface SkillGapResponse {
  assessment_id: string;
  target_career: string;
  current_skills: string[];
  required_skills: string[];
  acquired_skills: string[];
  missing_skills: string[];
  priority_skills: string[];
  recommended_courses: { title: string; reason: string }[];
  proficiency_map: Record<string, string>;
  source: 'ai';
}

export interface MockInterview {
  id: string;
  target_role: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  status: 'in_progress' | 'completed';
  overall_score: number | null;
  overall_feedback: string | null;
  created_at: string;
  completed_at: string | null;
  questions?: InterviewQuestion[];
}

export interface InterviewQuestion {
  id: string;
  interview_id: string;
  question_order: number;
  question_text: string;
  category: 'technical' | 'hr' | 'behavioral';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  created_at: string;
  answer?: InterviewAnswer;
}

export interface InterviewAnswer {
  id: string;
  question_id: string;
  answer_text: string;
  score: number | null;
  feedback: string | null;
  improved_answer: string | null;
  strengths: string[];
  improvements: string[];
  created_at: string;
}

export interface InterviewQuestionResponse {
  interview_id: string;
  questions: {
    question_text: string;
    category: 'technical' | 'hr' | 'behavioral';
    difficulty: 'beginner' | 'intermediate' | 'advanced';
  }[];
  source: 'ai';
}

export interface AnswerFeedbackResponse {
  answer_id: string;
  score: number;
  feedback: string;
  improved_answer: string;
  strengths: string[];
  improvements: string[];
  source: 'ai';
}

export interface InterviewSummaryResponse {
  interview_id: string;
  overall_score: number;
  overall_feedback: string;
  source: 'ai';
}

export interface LearningGoal {
  id: string;
  title: string;
  target_date: string | null;
  category: 'skill' | 'course' | 'project' | 'certification' | 'career';
  status: 'active' | 'completed' | 'abandoned';
  created_at: string;
  updated_at: string;
}

export interface LearningSession {
  id: string;
  topic: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  explanation: string;
  created_at: string;
  quizzes?: LearningQuiz[];
}

export interface LearningQuiz {
  id: string;
  session_id: string;
  question_text: string;
  options: string[];
  correct_index: number;
  explanation: string;
  created_at: string;
}

export interface LearningExplanationResponse {
  session_id: string;
  topic: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  explanation: string;
  source: 'ai';
}

export interface LearningQuizResponse {
  quizzes: {
    question_text: string;
    options: string[];
    correct_index: number;
    explanation: string;
  }[];
  source: 'ai';
}
