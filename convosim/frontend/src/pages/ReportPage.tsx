import { useParams, Link } from 'react-router-dom';
import { useReport } from '../hooks/useReport';

function ScoreRow({ label, score }: { label: string; score: number }) {
  const color = score >= 75 ? 'var(--success)' : score >= 50 ? 'var(--warning)' : 'var(--danger)';
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontWeight: 500 }}>{label}</span>
        <span style={{ fontWeight: 700, color }}>{score}/100</span>
      </div>
      <div className="score-bar">
        <div className="score-fill" style={{ width: `${score}%`, background: color }} />
      </div>
    </div>
  );
}

export default function ReportPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { report, processing, error } = useReport(sessionId!);

  if (error) {
    return (
      <div style={{ padding: 32 }}>
        <p className="error-msg">{error}</p>
        <Link to="/scenarios">Back to scenarios</Link>
      </div>
    );
  }

  if (processing || !report) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 16 }} aria-live="polite" aria-busy="true">
        <div style={{
          width: 40, height: 40, border: '3px solid var(--border)',
          borderTopColor: 'var(--accent)', borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        <p style={{ color: 'var(--text-muted)' }}>Generating your report…</p>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 320, textAlign: 'center' }}>
          The AI is scoring your conversation. This usually takes 5-10 seconds.
        </p>
      </div>
    );
  }

  const avg = Math.round((report.clarity_score + report.confidence_score + report.relevance_score) / 3);

  return (
    <div style={{ maxWidth: 700, margin: '0 auto', padding: '32px 24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 4 }}>Session Report</h1>
          <Link to="/scenarios" style={{ fontSize: 13, color: 'var(--text-muted)' }}>← Practice another scenario</Link>
        </div>
        <div style={{
          marginLeft: 'auto', textAlign: 'center',
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 12, padding: '12px 24px',
        }}>
          <div style={{ fontSize: 36, fontWeight: 800, color: avg >= 70 ? 'var(--success)' : avg >= 50 ? 'var(--warning)' : 'var(--danger)' }}>{avg}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Overall</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <h2 style={{ fontWeight: 600, marginBottom: 20 }}>Performance Scores</h2>
        <ScoreRow label="Clarity" score={report.clarity_score} />
        <ScoreRow label="Confidence" score={report.confidence_score} />
        <ScoreRow label="Relevance" score={report.relevance_score} />
        {report.filler_word_count > 0 && (
          <div style={{ marginTop: 16, padding: '10px 14px', background: 'var(--surface2)', borderRadius: 6, fontSize: 13 }}>
            Filler words detected: <strong>{report.filler_word_count}</strong>
            <span className="muted"> (um, uh, like, you know…)</span>
          </div>
        )}
      </div>

      {report.top_strength && (
        <div className="card" style={{ marginBottom: 20, borderColor: 'var(--success)' }}>
          <h3 style={{ fontWeight: 600, color: 'var(--success)', marginBottom: 8 }}>Top strength</h3>
          <p style={{ fontSize: 14, lineHeight: 1.6 }}>{report.top_strength}</p>
        </div>
      )}

      {report.top_improvement && (
        <div className="card" style={{ marginBottom: 20, borderColor: 'var(--warning)' }}>
          <h3 style={{ fontWeight: 600, color: 'var(--warning)', marginBottom: 8 }}>Key improvement</h3>
          <p style={{ fontSize: 14, lineHeight: 1.6 }}>{report.top_improvement}</p>
        </div>
      )}

      {report.full_feedback && (
        <div className="card">
          <h3 style={{ fontWeight: 600, marginBottom: 8 }}>Coach feedback</h3>
          <p style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--text-muted)' }}>{report.full_feedback}</p>
        </div>
      )}

      <div style={{ marginTop: 24, display: 'flex', gap: 12 }}>
        <Link to="/scenarios" className="btn-primary" style={{ padding: '11px 24px' }}>Practice again</Link>
        <Link to="/history" className="btn-secondary" style={{ padding: '11px 24px' }}>View history</Link>
      </div>
    </div>
  );
}
