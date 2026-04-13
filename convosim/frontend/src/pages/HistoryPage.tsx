import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { usersApi } from '../api/users';
import { Report } from '../types';

function ScoreBadge({ score }: { score: number }) {
  const color = score >= 75 ? 'var(--success)' : score >= 50 ? 'var(--warning)' : 'var(--danger)';
  return (
    <span style={{
      fontSize: 13, fontWeight: 700, color,
      background: 'var(--surface2)', borderRadius: 6,
      padding: '2px 8px',
    }}>
      {score}
    </span>
  );
}

export default function HistoryPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    usersApi.getReports()
      .then((res) => setReports(res.data))
      .catch(() => setError('Failed to load history'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ padding: 32, color: 'var(--text-muted)' }}>Loading history…</div>;

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '32px 24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700 }}>Practice history</h1>
        <Link to="/scenarios" className="btn-primary">New session</Link>
      </div>

      {error && <p className="error-msg" style={{ marginBottom: 16 }}>{error}</p>}

      {reports.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 64 }}>
          <p className="muted" style={{ marginBottom: 16 }}>No sessions yet.</p>
          <Link to="/scenarios" className="btn-primary">Start practicing</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {reports.map((r) => {
            const avg = Math.round((r.clarity_score + r.confidence_score + r.relevance_score) / 3);
            const date = new Date(r.generated_at).toLocaleDateString('en-US', {
              month: 'short', day: 'numeric', year: 'numeric',
            });
            return (
              <Link key={r.id} to={`/sessions/${r.session_id}/report`} style={{ textDecoration: 'none' }}>
                <div className="card" style={{
                  display: 'flex', alignItems: 'center', gap: 16,
                  cursor: 'pointer', transition: 'border-color 0.15s',
                }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--accent)')}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, marginBottom: 2 }}>{r.scenario_title ?? 'Session'}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{date}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>C</span>
                    <ScoreBadge score={r.clarity_score} />
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Cf</span>
                    <ScoreBadge score={r.confidence_score} />
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>R</span>
                    <ScoreBadge score={r.relevance_score} />
                    <div style={{
                      fontSize: 18, fontWeight: 800,
                      color: avg >= 70 ? 'var(--success)' : avg >= 50 ? 'var(--warning)' : 'var(--danger)',
                      marginLeft: 8, minWidth: 36, textAlign: 'right',
                    }}>
                      {avg}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
