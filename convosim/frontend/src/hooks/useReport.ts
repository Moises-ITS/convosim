import { useEffect, useState, useRef } from 'react';
import { sessionsApi } from '../api/sessions';
import { Report } from '../types';

export function useReport(sessionId: string) {
  const [report, setReport] = useState<Report | null>(null);
  const [processing, setProcessing] = useState(true);
  const [error, setError] = useState('');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    async function poll() {
      try {
        const res = await sessionsApi.getReport(sessionId);
        if (res.data) {
          setReport(res.data);
          setProcessing(false);
          if (intervalRef.current) clearInterval(intervalRef.current);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load report');
        if (intervalRef.current) clearInterval(intervalRef.current);
        setProcessing(false);
      }
    }

    poll();
    intervalRef.current = setInterval(poll, 3000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [sessionId]);

  return { report, processing, error };
}
