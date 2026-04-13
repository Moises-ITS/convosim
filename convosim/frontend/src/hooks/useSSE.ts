import { useRef, useCallback, useState } from 'react';
import { streamMessage } from '../api/sessions';
import { SessionExpiredError } from '../api/client';
import { useAuthStore } from '../store/authStore';
import { useSessionStore } from '../store/sessionStore';

export function useSSE(sessionId: string) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const markSessionExpired = useAuthStore((s) => s.markSessionExpired);
  const { addMessage, addPendingAssistantMessage, appendToLastAssistantMessage, setIsStreaming } =
    useSessionStore();
  const abortRef = useRef<AbortController | null>(null);
  const [streamStatus, setStreamStatus] = useState<'idle' | 'streaming' | 'reconnecting'>('idle');

  function isAbortError(err: unknown): boolean {
    return err instanceof DOMException && err.name === 'AbortError';
  }

  const send = useCallback(
    async (content: string) => {
      if (!accessToken) return;
      const controller = new AbortController();
      abortRef.current = controller;

      // Add user message immediately
      addMessage({
        id: `user-${Date.now()}`,
        session_id: sessionId,
        role: 'user',
        content,
        token_count: null,
        created_at: new Date().toISOString(),
      });

      // Add blank assistant message for streaming
      addPendingAssistantMessage();
      setIsStreaming(true);
      setStreamStatus('streaming');

      try {
        for (let attempt = 0; attempt < 2; attempt += 1) {
          try {
            for await (const delta of streamMessage(sessionId, content, accessToken, controller.signal)) {
              appendToLastAssistantMessage(delta);
            }
            break;
          } catch (err) {
            if (isAbortError(err)) return;
            if (err instanceof SessionExpiredError) {
              clearAuth();
              markSessionExpired();
              throw err;
            }
            if (attempt === 0) {
              setStreamStatus('reconnecting');
              await new Promise((resolve) => setTimeout(resolve, 700));
              continue;
            }
            throw err;
          }
        }
      } catch (err) {
        appendToLastAssistantMessage('\n\n[Error: connection lost. Please try again.]');
      } finally {
        setIsStreaming(false);
        setStreamStatus('idle');
        abortRef.current = null;
      }
    },
    [
      sessionId,
      accessToken,
      addMessage,
      addPendingAssistantMessage,
      appendToLastAssistantMessage,
      setIsStreaming,
      clearAuth,
      markSessionExpired,
    ]
  );

  const abort = useCallback(() => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setStreamStatus('idle');
  }, [setIsStreaming]);

  return { send, abort, streamStatus };
}
