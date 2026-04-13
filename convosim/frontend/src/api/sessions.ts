import { api } from './client';
import { getApiBaseUrl, refreshAuthTokens, SessionExpiredError } from './client';
import { useAuthStore } from '../store/authStore';
import { Session, Message, Report } from '../types';

interface CreateSessionResponse {
  success: boolean;
  data: { session: Session; openingMessage: string };
}

interface SessionsListResponse {
  success: boolean;
  data: Session[];
  nextCursor: string | null;
  hasMore: boolean;
}

interface MessagesResponse {
  success: boolean;
  data: Message[];
}

interface ReportResponse {
  success: boolean;
  data?: Report;
  status?: string;
}

export const sessionsApi = {
  create: (scenarioId: string, personaId: string) =>
    api.post<CreateSessionResponse>('/sessions', { scenarioId, personaId }),

  list: (limit = 20, cursor?: string) =>
    api.get<SessionsListResponse>(`/sessions?limit=${limit}${cursor ? `&cursor=${cursor}` : ''}`),

  get: (id: string) =>
    api.get<{ success: boolean; data: Session }>(`/sessions/${id}`),

  end: (id: string) =>
    api.post<{ success: boolean; data: Session }>(`/sessions/${id}/end`),

  delete: (id: string) => api.delete<void>(`/sessions/${id}`),

  getMessages: (id: string, limit = 50, offset = 0) =>
    api.get<MessagesResponse>(`/sessions/${id}/messages?limit=${limit}&offset=${offset}`),

  getReport: (id: string) =>
    api.get<ReportResponse>(`/sessions/${id}/report`),
};

export async function* streamMessage(
  sessionId: string,
  content: string,
  accessToken: string,
  signal?: AbortSignal
): AsyncGenerator<string> {
  const baseUrl = getApiBaseUrl();
  let token = accessToken;
  let res = await fetch(`${baseUrl}/sessions/${sessionId}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ content }),
    signal,
  });

  if (res.status === 401) {
    token = await refreshAuthTokens();
    useAuthStore.getState().setTokens({ accessToken: token });
    res = await fetch(`${baseUrl}/sessions/${sessionId}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ content }),
      signal,
    });
  }

  if (res.status === 401) {
    throw new SessionExpiredError();
  }

  if (!res.ok || !res.body) {
    throw new Error(`Failed to send message: ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue;
      const data = line.slice(6).trim();
      if (data === '[DONE]') return;
      let parsed: { delta?: string; done?: boolean; error?: string } | null = null;
      try {
        parsed = JSON.parse(data) as { delta?: string; done?: boolean; error?: string };
      } catch {
        parsed = null;
      }
      if (!parsed) continue;
      if (parsed.error) throw new Error(parsed.error);
      if (parsed.delta) yield parsed.delta;
      if (parsed.done) return;
    }
  }
}
