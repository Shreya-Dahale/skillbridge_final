import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import CandidateDashboard from './pages/CandidateDashboard';
import EmployerDashboard from './pages/EmployerDashboard';
import CandidateProfile from './pages/CandidateProfile';
import EmployerProfile from './pages/EmployerProfile';
import SkillGap from './pages/SkillGap';
import Assessments from './pages/Assessments';
import EvidenceProfile from './pages/EvidenceProfile';
import SharedProfile from './pages/SharedProfile';
import CandidateSearch from './pages/CandidateSearch';
import EmployerShortlist from './pages/EmployerShortlist';
import EmployerCandidateView from './pages/EmployerCandidateView';
import CandidateInbox from './pages/CandidateInbox';
import Programs from './pages/Programs';
import Mentors from './pages/Mentors';
import GapDocumentation from './pages/GapDocumentation';
import OnboardingPlanner from './pages/OnboardingPlanner';
import EvidencePdfReport from './pages/EvidencePdfReport';

const RoleDashboardRedirect: React.FC = () => {
  const { user, session, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
      </div>
    );
  }

  if (!user && !session) {
    return <Navigate to="/login" replace />;
  }

  const activeRole = role || user?.role;
  if (activeRole === 'employer') {
    return <Navigate to="/employer/dashboard" replace />;
  }
  return <Navigate to="/candidate/dashboard" replace />;
};

const PublicAuthRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, session, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
      </div>
    );
  }

  if (user || session) {
    const activeRole = role || user?.role;
    return (
      <Navigate
        to={activeRole === 'employer' ? '/employer/dashboard' : '/candidate/dashboard'}
        replace
      />
    );
  }

  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              borderRadius: '0.75rem',
              background: '#111827',
              color: '#F9FAFB',
              fontSize: '0.875rem',
            },
          }}
        />
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Landing />} />
          <Route
            path="/login"
            element={
              <PublicAuthRoute>
                <Login />
              </PublicAuthRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicAuthRoute>
                <Register />
              </PublicAuthRoute>
            }
          />

          {/* Role-based dashboard redirect */}
          <Route path="/dashboard" element={<RoleDashboardRedirect />} />

          {/* Protected Routes under Layout */}
          <Route element={<Layout />}>
            {/* Candidate Routes */}
            <Route element={<ProtectedRoute allowedRole="candidate" />}>
              <Route path="/candidate/dashboard" element={<CandidateDashboard />} />
              <Route path="/candidate/profile" element={<CandidateProfile />} />
              <Route path="/candidate/skill-gap" element={<SkillGap />} />
              <Route path="/candidate/assessments" element={<Assessments />} />
              <Route path="/candidate/evidence" element={<EvidenceProfile />} />
              <Route path="/candidate/evidence/pdf" element={<EvidencePdfReport />} />
              <Route path="/candidate/programs" element={<Programs />} />
              <Route path="/candidate/mentors" element={<Mentors />} />
              <Route path="/candidate/gap-docs" element={<GapDocumentation />} />
              <Route path="/candidate/onboarding-planner" element={<OnboardingPlanner />} />
              <Route path="/candidate/inbox" element={<CandidateInbox />} />
            </Route>

            {/* Employer Routes */}
            <Route element={<ProtectedRoute allowedRole="employer" />}>
              <Route path="/employer/dashboard" element={<EmployerDashboard />} />
              <Route path="/employer/profile" element={<EmployerProfile />} />
              <Route path="/employer/candidates/search" element={<CandidateSearch />} />
              <Route path="/employer/shortlist" element={<EmployerShortlist />} />
              <Route path="/employer/candidates/:candidateId/evidence" element={<EmployerCandidateView />} />
              <Route path="/employer/programs" element={<Programs />} />
            </Route>
          </Route>

          {/* Public Shared Evidence Profile */}
          <Route path="/shared/:token" element={<SharedProfile />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
