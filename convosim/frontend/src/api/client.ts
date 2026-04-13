import { useAuthStore } from '../store/authStore';

const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

export class SessionExpiredError extends Error {
  constructor(message = 'Your session has expired. Please sign in again.') {
    super(message);
    this.name = 'SessionExpiredError';
  }
}

interface RequestOptions extends RequestInit {
  skipAuth?: boolean;
}

export function getApiBaseUrl(): string {
  return BASE_URL;
}

export async function refreshAuthTokens(): Promise<string> {
  const { refreshToken, setTokens, clearAuth, markSessionExpired } = useAuthStore.getState();
  if (!refreshToken) {
    clearAuth();
    markSessionExpired();
    throw new SessionExpiredError();
  }

  const refreshRes = await fetch(`${BASE_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });

  if (!refreshRes.ok) {
    clearAuth();
    markSessionExpired();
    throw new SessionExpiredError();
  }

  const data = await refreshRes.json() as {
    data: { accessToken: string; refreshToken?: string };
  };
  setTokens({
    accessToken: data.data.accessToken,
    refreshToken: data.data.refreshToken,
  });
  return data.data.accessToken;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { skipAuth, ...init } = options;
  const { accessToken } = useAuthStore.getState();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string>),
  };

  if (!skipAuth && accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  let res = await fetch(`${BASE_URL}${path}`, { ...init, headers });

  // Token refresh on 401
  if (res.status === 401 && !skipAuth) {
    const newAccessToken = await refreshAuthTokens();
    headers['Authorization'] = `Bearer ${newAccessToken}`;
    res = await fetch(`${BASE_URL}${path}`, { ...init, headers });
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' })) as { error: string };
    throw new Error(err.error ?? `HTTP ${res.status}`);
  }

  if (res.status === 204) return undefined as unknown as T;
  return res.json() as Promise<T>;
}

export const api = {
  get: <T>(path: string) => request<T>(path, { method: 'GET' }),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body !== undefined ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};
