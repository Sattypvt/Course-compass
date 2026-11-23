import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Home from '@/pages/Home';
import Courses from '@/pages/Courses';
import CourseDetail from '@/pages/CourseDetail';
import Careers from '@/pages/Careers';
import CareerDetail from '@/pages/CareerDetail';
import Jobs from '@/pages/Jobs';
import Internships from '@/pages/Internships';
import Dashboard from '@/pages/Dashboard';
import Mentors from '@/pages/Mentors';
import RoadmapGenerator from '@/pages/RoadmapGenerator';
import RoadmapDetail from '@/pages/RoadmapDetail';
import AIMentor from '@/pages/AIMentor';
import ResumeAnalyzer from '@/pages/ResumeAnalyzer';
import SkillGap from '@/pages/SkillGap';
import MockInterview from '@/pages/MockInterview';
import LearningAssistant from '@/pages/LearningAssistant';
import Pricing from '@/pages/Pricing';
import SourceCode from '@/pages/SourceCode';
import Login from '@/pages/Login';
import SignUp from '@/pages/SignUp';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-200 border-t-violet-600" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 w-full overflow-x-hidden">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/courses/:id" element={<CourseDetail />} />
          <Route path="/careers" element={<Careers />} />
          <Route path="/careers/:id" element={<CareerDetail />} />
          <Route path="/jobs" element={<Jobs />} />
          <Route path="/internships" element={<Internships />} />
          <Route path="/mentors" element={<Mentors />} />
          <Route path="/roadmap-generator" element={<RoadmapGenerator />} />
          <Route path="/roadmap/:id" element={<RoadmapDetail />} />
          <Route path="/ai-mentor" element={<AIMentor />} />
          <Route path="/skill-gap" element={<ProtectedRoute><SkillGap /></ProtectedRoute>} />
          <Route path="/mock-interview" element={<ProtectedRoute><MockInterview /></ProtectedRoute>} />
          <Route path="/learning-assistant" element={<ProtectedRoute><LearningAssistant /></ProtectedRoute>} />
          <Route path="/resume-analyzer" element={<ProtectedRoute><ResumeAnalyzer /></ProtectedRoute>} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/source-code" element={<SourceCode />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
