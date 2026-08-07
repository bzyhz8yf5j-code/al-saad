'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { csrfFetch } from '@/lib/csrf-fetch';

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    await csrfFetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  }

  return (
    <button className="button button--ghost" disabled={busy} onClick={signOut} type="button">
      {busy ? 'جارٍ الخروج…' : 'تسجيل الخروج'}
    </button>
  );
}
