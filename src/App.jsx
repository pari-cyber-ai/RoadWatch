import { Route, Routes } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import ProtectedRoute from './components/layout/ProtectedRoute';
import { USER_ROLES } from './lib/constants';
import AuthorityDashboardPage from './pages/AuthorityDashboardPage';
import HomeMapPage from './pages/HomeMapPage';
import LoginPage from './pages/LoginPage';
import MyReportsPage from './pages/MyReportsPage';
import NotFoundPage from './pages/NotFoundPage';
import ReportIssuePage from './pages/ReportIssuePage';
import StatsPage from './pages/StatsPage';
import WorkerPanelPage from './pages/WorkerPanelPage';

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />
      <main>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<HomeMapPage />} />
          <Route path="/stats" element={<StatsPage />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Citizen protected routes */}
          <Route
            path="/report"
            element={
              <ProtectedRoute allowedRoles={[USER_ROLES.CITIZEN]}>
                <ReportIssuePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-reports"
            element={
              <ProtectedRoute allowedRoles={[USER_ROLES.CITIZEN]}>
                <MyReportsPage />
              </ProtectedRoute>
            }
          />

          {/* Authority protected route */}
          <Route
            path="/authority"
            element={
              <ProtectedRoute allowedRoles={[USER_ROLES.AUTHORITY]}>
                <AuthorityDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Worker protected route */}
          <Route
            path="/worker"
            element={
              <ProtectedRoute allowedRoles={[USER_ROLES.WORKER]}>
                <WorkerPanelPage />
              </ProtectedRoute>
            }
          />

          {/* 404 fallback */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </div>
  );
}

