import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { authApi } from '../api/auth';
import { useToast } from './ToastProvider';

export default function Layout() {
  const { user, refreshToken, clearAuth } = useAuthStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  async function handleLogout() {
    if (refreshToken) {
      await authApi.logout(refreshToken).catch(() => {});
    }
    clearAuth();
    showToast('Signed out successfully.', 'info');
    navigate('/login');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <nav style={{
        background: 'var(--surface)',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 24px',
        height: 56,
        gap: 24,
        flexShrink: 0,
      }}>
        <span style={{ fontWeight: 700, fontSize: 18, color: 'var(--accent)' }}>ConvoSim</span>
        <NavLink
          to="/scenarios"
          style={({ isActive }) => ({
            color: isActive ? 'var(--accent)' : 'var(--text-muted)',
            fontWeight: 500,
          })}
        >
          Practice
        </NavLink>
        <NavLink
          to="/history"
          style={({ isActive }) => ({
            color: isActive ? 'var(--accent)' : 'var(--text-muted)',
            fontWeight: 500,
          })}
        >
          History
        </NavLink>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{user?.name}</span>
          <button className="btn-secondary" onClick={handleLogout} style={{ padding: '6px 12px' }}>
            Sign out
          </button>
        </div>
      </nav>
      <main style={{ flex: 1, overflow: 'auto' }}>
        <Outlet />
      </main>
    </div>
  );
}
