'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type AuthServiceState = 'checking' | 'ready' | 'unavailable';

const AUTOMATIC_RETRY_DELAYS_MS = [0, 4_000, 8_000, 12_000] as const;
const MANUAL_RETRY_DELAYS_MS = [0, 3_000, 6_000] as const;

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

async function checkAuthService(): Promise<AuthServiceState> {
  try {
    const response = await fetch('/api/auth/status', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      signal: AbortSignal.timeout(25_000),
    });
    return response.ok ? 'ready' : 'unavailable';
  } catch {
    return 'unavailable';
  }
}

export function useAuthServiceStatus() {
  const [state, setState] = useState<AuthServiceState>('checking');
  const runId = useRef(0);

  const checkWithRetries = useCallback(async (delays: readonly number[]) => {
    const currentRun = ++runId.current;

    for (const delay of delays) {
      if (delay > 0) await wait(delay);
      if (runId.current !== currentRun) return;

      const nextState = await checkAuthService();
      if (runId.current !== currentRun) return;
      if (nextState === 'ready') {
        setState('ready');
        return;
      }
    }

    if (runId.current === currentRun) setState('unavailable');
  }, []);

  const retry = useCallback(async () => {
    setState('checking');
    await checkWithRetries(MANUAL_RETRY_DELAYS_MS);
  }, [checkWithRetries]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void checkWithRetries(AUTOMATIC_RETRY_DELAYS_MS);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      runId.current += 1;
    };
  }, [checkWithRetries]);

  return { state, retry };
}
