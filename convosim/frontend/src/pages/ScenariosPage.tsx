import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { scenariosApi } from '../api/scenarios';
import { sessionsApi } from '../api/sessions';
import { useToast } from '../components/ToastProvider';
import { Scenario, Persona } from '../types';

export default function ScenariosPage() {
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [selectedScenario, setSelectedScenario] = useState<Scenario | null>(null);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [selectedPersona, setSelectedPersona] = useState<Persona | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    scenariosApi.list()
      .then((res) => setScenarios(res.data))
      .catch(() => setError('Failed to load scenarios'))
      .finally(() => setLoading(false));
  }, []);

  async function handleSelectScenario(scenario: Scenario) {
    try {
      setError('');
      setSelectedScenario(scenario);
      setSelectedPersona(null);
      setPersonas([]);
      const res = await scenariosApi.getPersonas(scenario.id);
      setPersonas(res.data);
    } catch {
      setError('Failed to load personas for the selected scenario');
    }
  }

  async function handleStartSession() {
    if (!selectedScenario || !selectedPersona) return;
    setStarting(true);
    setError('');
    try {
      const res = await sessionsApi.create(selectedScenario.id, selectedPersona.id);
      showToast(`Session started with ${selectedPersona.name}.`, 'success');
      navigate(`/sessions/${res.data.session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start session');
      setStarting(false);
    }
  }

  if (loading) return <div style={{ padding: 32, color: 'var(--text-muted)' }}>Loading scenarios…</div>;

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '32px 24px' }}>
      <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>Choose a scenario</h1>
      <p className="muted" style={{ marginBottom: 28 }}>Select the type of conversation you want to practice, then pick a persona.</p>

      {error && <p className="error-msg" style={{ marginBottom: 16 }}>{error}</p>}

      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', marginBottom: 32 }}>
        {scenarios.map((s) => (
          <button
            key={s.id}
            className="card"
            type="button"
            onClick={() => void handleSelectScenario(s)}
            aria-pressed={selectedScenario?.id === s.id}
            style={{
              cursor: 'pointer',
              borderColor: selectedScenario?.id === s.id ? 'var(--accent)' : 'var(--border)',
              transition: 'border-color 0.15s',
              textAlign: 'left',
              width: '100%',
            }}
          >
            <div style={{ fontWeight: 600, marginBottom: 8 }}>{s.title}</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>{s.description}</div>
          </button>
        ))}
      </div>

      {selectedScenario && personas.length > 0 && (
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>Select a persona</h2>
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', marginBottom: 24 }}>
            {personas.map((p) => (
              <button
                key={p.id}
                className="card"
                type="button"
                onClick={() => setSelectedPersona(p)}
                style={{
                  cursor: 'pointer',
                  borderColor: selectedPersona?.id === p.id ? 'var(--accent)' : 'var(--border)',
                  textAlign: 'left',
                  width: '100%',
                }}
                aria-pressed={selectedPersona?.id === p.id}
              >
                <div style={{ fontWeight: 600 }}>{p.name}</div>
                <div style={{ fontSize: 13, color: 'var(--accent)', marginBottom: 8 }}>{p.role}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  {p.backstory.slice(0, 120)}…
                </div>
                <div style={{ marginTop: 10, display: 'flex', gap: 6 }}>
                  <span style={{
                    fontSize: 11, padding: '2px 8px', borderRadius: 999,
                    background: 'var(--surface2)', color: 'var(--text-muted)',
                  }}>
                    {p.mood}
                  </span>
                </div>
              </button>
            ))}
          </div>

          {selectedPersona && (
            <button
              className="btn-primary"
              onClick={handleStartSession}
              disabled={starting}
              style={{ padding: '12px 32px', fontSize: 15 }}
            >
              {starting ? 'Starting session…' : `Start session with ${selectedPersona.name}`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
