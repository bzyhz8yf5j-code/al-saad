'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';

interface ApiResult {
  authenticated?: boolean;
  requiresTwoFactor?: boolean;
  challengeToken?: string;
  message?: string;
}

async function parseResult(response: Response): Promise<ApiResult> {
  try {
    return (await response.json()) as ApiResult;
  } catch {
    return { message: 'تعذر قراءة استجابة الخادم' };
  }
}

export function LoginForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [challengeToken, setChallengeToken] = useState<string | null>(null);

  async function submitCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    const data = new FormData(event.currentTarget);
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: String(data.get('email') ?? '').trim(),
        password: String(data.get('password') ?? ''),
      }),
    });
    const result = await parseResult(response);

    if (!response.ok) {
      setError(result.message ?? 'تعذر تسجيل الدخول');
      setBusy(false);
      return;
    }

    if (result.requiresTwoFactor && result.challengeToken) {
      setChallengeToken(result.challengeToken);
      setBusy(false);
      return;
    }

    router.replace('/noor');
    router.refresh();
  }

  async function submitTwoFactor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!challengeToken) return;
    setBusy(true);
    setError(null);

    const data = new FormData(event.currentTarget);
    const response = await fetch('/api/auth/two-factor', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        challengeToken,
        code: String(data.get('code') ?? '').trim(),
      }),
    });
    const result = await parseResult(response);

    if (!response.ok) {
      setError(result.message ?? 'رمز التحقق غير صحيح أو منتهي');
      setBusy(false);
      return;
    }

    router.replace('/noor');
    router.refresh();
  }

  if (challengeToken) {
    return (
      <form className="form-grid" onSubmit={submitTwoFactor}>
        <div className="field field--full">
          <label htmlFor="code">رمز التحقق بخطوتين</label>
          <input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            minLength={6}
            maxLength={12}
            required
            placeholder="أدخل الرمز أو رمز الاسترداد"
          />
          <span className="field__hint">أدخل الرمز من تطبيق المصادقة أو أحد رموز الاسترداد.</span>
        </div>
        {error && <div className="form-message form-message--error" role="alert">{error}</div>}
        <div className="form-actions">
          <button className="button button--primary" disabled={busy} type="submit">
            {busy ? 'جارٍ التحقق…' : 'تأكيد الدخول'}
          </button>
          <button
            className="button button--ghost"
            type="button"
            onClick={() => {
              setChallengeToken(null);
              setError(null);
            }}
          >
            العودة إلى البريد وكلمة المرور
          </button>
        </div>
      </form>
    );
  }

  return (
    <>
      <form className="form-grid" onSubmit={submitCredentials}>
        <div className="field field--full">
          <label htmlFor="email">البريد الإلكتروني</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="name@example.com"
          />
        </div>
        <div className="field field--full">
          <label htmlFor="password">كلمة المرور</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={128}
            placeholder="أدخل كلمة المرور"
          />
        </div>
        {error && <div className="form-message form-message--error" role="alert">{error}</div>}
        <div className="form-actions">
          <button className="button button--primary" disabled={busy} type="submit">
            {busy ? 'جارٍ الدخول…' : 'دخول إلى السعد'}
          </button>
        </div>
      </form>
      <p className="auth-switch">
        ليس لديك حساب؟ <Link href="/register">أنشئ حساب السعد</Link>
      </p>
    </>
  );
}
