'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { csrfFetch } from '@/lib/csrf-fetch';

export function SignOutButton({
  className = 'button button--ghost',
  compact = false,
}: Readonly<{
  className?: string;
  compact?: boolean;
}>) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    try {
      await csrfFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.replace('/login');
      router.refresh();
    }
  }

  return (
    <button
      aria-label="تسجيل الخروج"
      className={className}
      disabled={busy}
      onClick={signOut}
      type="button"
    >
      {busy ? 'جارٍ الخروج…' : compact ? 'خروج' : 'تسجيل الخروج'}
    </button>
  );
}
