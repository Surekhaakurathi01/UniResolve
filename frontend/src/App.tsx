import { Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Landing from './pages/landing/Landing';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import StaffGate from './pages/staff/StaffGate';
import AccessDenied from './pages/auth/AccessDenied';
import StudentLayout from './layouts/StudentLayout';

// Phase 1 pages
import Dashboard from './pages/student/Dashboard';
import NewConcern from './pages/student/NewConcern';
import MyCases from './pages/student/MyCases';
import CaseDetail from './pages/student/CaseDetail';
import Notifications from './pages/student/Notifications';
import Profile from './pages/student/Profile';
import Settings from './pages/student/Settings';

// Phase 2 pages
import AIConcern from './pages/student/AIConcern';
import AIAnalysis from './pages/student/AIAnalysis';
import AIRouting from './pages/student/AIRouting';
import AISubmitted from './pages/student/AISubmitted';
import ParentCases from './pages/student/ParentCases';
import ParentCaseDetail from './pages/student/ParentCaseDetail';

// Phase 3 — department officer portal
import DeptLayout from './layouts/DeptLayout';
import DeptDashboard from './pages/dept/DeptDashboard';
import DeptRequests from './pages/dept/DeptRequests';
import DeptRequestDetail from './pages/dept/DeptRequestDetail';
import DeptDeadlines from './pages/dept/DeptDeadlines';
import DeptNotifications from './pages/dept/DeptNotifications';
import DeptProfile from './pages/dept/DeptProfile';

// Phase 3 — administrator portal
import AdminLayout from './layouts/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import AdminAccounts from './pages/admin/AdminAccounts';
import AdminActivity from './pages/admin/AdminActivity';
import AdminRouting from './pages/admin/AdminRouting';

function RequireStudent({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex h-screen items-center justify-center bg-surface" />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'student') return <Navigate to="/access-denied" replace />;
  return <>{children}</>;
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex h-screen items-center justify-center bg-surface" />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RequireOfficer({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex h-screen items-center justify-center bg-surface" />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'officer') return <Navigate to="/access-denied" replace />;
  return <>{children}</>;
}

function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex h-screen items-center justify-center bg-surface" />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/access-denied" replace />;
  return <>{children}</>;
}

function RedirectIfAuthed({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex h-screen items-center justify-center bg-surface" />;
  if (user) return <Navigate to={user.role === 'student' ? '/dashboard' : user.role === 'officer' ? '/dept/dashboard' : '/admin/dashboard'} replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route
          path="/login"
          element={<RedirectIfAuthed><Login /></RedirectIfAuthed>}
        />
        <Route
          path="/register"
          element={<RedirectIfAuthed><Register /></RedirectIfAuthed>}
        />
        <Route
          path="/forgot-password"
          element={<RedirectIfAuthed><ForgotPassword /></RedirectIfAuthed>}
        />
        <Route
          path="/staff"
          element={<RequireAuth><StaffGate /></RequireAuth>}
        />
        <Route
          path="/access-denied"
          element={<RequireAuth><AccessDenied /></RequireAuth>}
        />

        {/* Student portal */}
        <Route
          element={
            <RequireStudent>
              <StudentLayout />
            </RequireStudent>
          }
        >
          {/* Phase 1 */}
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/new-concern" element={<NewConcern />} />
          <Route path="/cases" element={<MyCases />} />
          <Route path="/cases/:reference" element={<CaseDetail />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />

          {/* Phase 2 — AI flow */}
          <Route path="/new-concern-ai" element={<AIConcern />} />
          <Route path="/ai-analysis" element={<AIAnalysis />} />
          <Route path="/ai-routing" element={<AIRouting />} />
          <Route path="/ai-submitted" element={<AISubmitted />} />
          <Route path="/parent-cases" element={<ParentCases />} />
          <Route path="/parent-cases/:caseNumber" element={<ParentCaseDetail />} />
        </Route>

        {/* Department officer portal (Phase 3) */}
        <Route
          element={
            <RequireOfficer>
              <DeptLayout />
            </RequireOfficer>
          }
        >
          <Route path="/dept/dashboard" element={<DeptDashboard />} />
          <Route path="/dept/requests" element={<DeptRequests />} />
          <Route path="/dept/requests/:reqId" element={<DeptRequestDetail />} />
          <Route path="/dept/deadlines" element={<DeptDeadlines />} />
          <Route path="/dept/notifications" element={<DeptNotifications />} />
          <Route path="/dept/profile" element={<DeptProfile />} />
        </Route>

        {/* Administrator portal */}
        <Route
          element={
            <RequireAdmin>
              <AdminLayout />
            </RequireAdmin>
          }
        >
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/analytics" element={<AdminAnalytics />} />
          <Route path="/admin/accounts" element={<AdminAccounts />} />
          <Route path="/admin/activity" element={<AdminActivity />} />
          <Route path="/admin/routing" element={<AdminRouting />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
