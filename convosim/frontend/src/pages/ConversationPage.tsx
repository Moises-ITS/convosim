import { useEffect, useState, useRef, FormEvent, KeyboardEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { sessionsApi } from '../api/sessions';
import { useSessionStore } from '../store/sessionStore';
import { useSSE } from '../hooks/useSSE';
import { useToast } from '../components/ToastProvider';
import { Message } from '../types';

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user';
  return (
    <div style={{
      display: 'flex',
      justifyContent: isUser ? 'flex-end' : 'flex-start',
      marginBottom: 12,
    }}>
      <div style={{
        background: isUser ? 'var(--accent)' : 'var(--surface)',
        border: isUser ? 'none' : '1px solid var(--border)',
        borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
        color: isUser ? '#fff' : 'var(--text)',
        maxWidth: '75%',
        padding: '10px 14px',
        fontSize: 14,
        lineHeight: 1.6,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      }}>
        {message.content || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Thinking…</span>}
      </div>
    </div>
  );
}

export default function ConversationPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { messages, isStreaming, setMessages, setActiveSession, clearSession } = useSessionStore();
  const { send, abort, streamStatus } = useSSE(sessionId!);
  const { showToast } = useToast();
  const [input, setInput] = useState('');
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState('');
  const errorRef = useRef<HTMLParagraphElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sessionId) return;
    sessionsApi.getMessages(sessionId)
      .then((res) => setMessages(res.data))
      .catch(() => setError('Failed to load messages'));

    sessionsApi.get(sessionId)
      .then((res) => setActiveSession(res.data))
      .catch(() => {});

    return () => clearSession();
  }, [sessionId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (errorRef.current && error) {
      errorRef.current.focus();
    }
  }, [error]);

  async function handleSend(e?: FormEvent) {
    e?.preventDefault();
    const content = input.trim();
    if (!content || isStreaming) return;
    setInput('');
    setError('');
    await send(content);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  async function handleEndSession() {
    if (!sessionId) return;
    setEnding(true);
    try {
      await sessionsApi.end(sessionId);
      showToast('Session ended. Generating report...', 'info');
      navigate(`/sessions/${sessionId}/report`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to end session');
      setEnding(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <div style={{
        background: 'var(--surface)',
        borderBottom: '1px solid var(--border)',
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0,
      }}>
        <div>
          <div style={{ fontWeight: 600 }}>Live session</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Press Shift+Enter for new line · Enter to send</div>
          {streamStatus === 'reconnecting' && (
            <div style={{ fontSize: 12, color: 'var(--warning)' }} role="status">
              Reconnecting stream...
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {isStreaming && (
            <button
              type="button"
              className="btn-secondary"
              onClick={abort}
              style={{ padding: '8px 20px' }}
            >
              Stop response
            </button>
          )}
          <button
            className="btn-danger"
            onClick={handleEndSession}
            disabled={ending || isStreaming}
            style={{ padding: '8px 20px' }}
          >
            {ending ? 'Ending…' : 'End session'}
          </button>
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflow: 'auto', padding: '24px' }} aria-live="polite" aria-busy={isStreaming}>
        {error && (
          <p
            className="error-msg"
            style={{ marginBottom: 16 }}
            ref={errorRef}
            role="alert"
            tabIndex={-1}
          >
            {error}
          </p>
        )}
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{
        background: 'var(--surface)',
        borderTop: '1px solid var(--border)',
        padding: '16px 24px',
        flexShrink: 0,
      }}>
        <form onSubmit={handleSend} style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
          <label htmlFor="message-input" className="sr-only">Message input</label>
          <textarea
            id="message-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message…"
            rows={2}
            disabled={isStreaming}
            style={{ resize: 'none', flex: 1 }}
            maxLength={2000}
          />
          <button
            type="submit"
            className="btn-primary"
            disabled={!input.trim() || isStreaming}
            style={{ padding: '10px 20px', flexShrink: 0, alignSelf: 'stretch' }}
          >
            {isStreaming ? '…' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
}
