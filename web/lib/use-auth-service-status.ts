'use client';

import { useCallback, useEffect, useState } from 'react';

export type AuthServiceState = 'checking' | 'ready' | 'unavailable';

async function checkAuthService(): Promise<AuthServiceState> {
  try {
    const response = await fetch('/api/auth/status', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
    });
    return response.ok ? 'ready' : 'unavailable';
  } catch {
    return 'unavailable';
  }
}

export function useAuthServiceStatus() {
  const [state, setState] = useState<AuthServiceState>('checking');

  const retry = useCallback(async () => {
    setState('checking');
    setState(await checkAuthService());
  }, []);

  useEffect(() => {
    let active = true;
    void checkAuthService().then((nextState) => {
      if (active) setState(nextState);
    });
    return () => {
      active = false;
    };
  }, []);

  return { state, retry };
}
