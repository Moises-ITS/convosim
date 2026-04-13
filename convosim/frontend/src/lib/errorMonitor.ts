const monitorUrl = import.meta.env.VITE_ERROR_MONITOR_URL as string | undefined;

interface ErrorPayload {
  message: string;
  stack?: string;
  context?: Record<string, unknown>;
}

export function captureFrontendError(payload: ErrorPayload): void {
  if (!monitorUrl) return;
  const body = JSON.stringify({
    ...payload,
    timestamp: new Date().toISOString(),
    userAgent: navigator.userAgent,
    path: window.location.pathname,
  });

  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon(monitorUrl, blob);
      return;
    }
  } catch {
    // fall through to fetch
  }

  void fetch(monitorUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => {});
}
