'use client';

import { useCallback, useEffect, useState } from 'react';

export type AuthServiceState = 'checking' | 'ready' | 'unavailable';

export function useAuthServiceStatus() {
  const [state, setState] = useState<AuthServiceState>('checking');

  const retry = useCallback(async () => {
    setState('checking');
    try {
      const response = await fetch('/api/auth/status', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
      });
      setState(response.ok ? 'ready' : 'unavailable');
    } catch {
      setState('unavailable');
    }
  }, []);

  useEffect(() => {
    void retry();
  }, [retry]);

  return { state, retry };
}
