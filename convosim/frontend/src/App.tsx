import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import { useToast } from './components/ToastProvider';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ScenariosPage from './pages/ScenariosPage';
import ConversationPage from './pages/ConversationPage';
import ReportPage from './pages/ReportPage';
import HistoryPage from './pages/HistoryPage';
import Layout from './components/Layout';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const accessToken = useAuthStore((s) => s.accessToken);
  if (!accessToken) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  const sessionExpired = useAuthStore((s) => s.sessionExpired);
  const clearSessionExpired = useAuthStore((s) => s.clearSessionExpired);
  const { showToast } = useToast();

  useEffect(() => {
    if (!sessionExpired) return;
    showToast('Session expired. Please sign in again.', 'error');
    clearSessionExpired();
  }, [sessionExpired, clearSessionExpired, showToast]);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="/scenarios" replace />} />
        <Route path="scenarios" element={<ScenariosPage />} />
        <Route path="sessions/:sessionId" element={<ConversationPage />} />
        <Route path="sessions/:sessionId/report" element={<ReportPage />} />
        <Route path="history" element={<HistoryPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
