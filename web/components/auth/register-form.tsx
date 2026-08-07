'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';

interface ApiResult {
  authenticated?: boolean;
  message?: string;
}

async function parseResult(response: Response): Promise<ApiResult> {
  try {
    return (await response.json()) as ApiResult;
  } catch {
    return { message: 'تعذر قراءة استجابة الخادم' };
  }
}

export function RegisterForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    const data = new FormData(event.currentTarget);
    const password = String(data.get('password') ?? '');
    const passwordConfirmation = String(data.get('passwordConfirmation') ?? '');
    if (password !== passwordConfirmation) {
      setError('كلمتا المرور غير متطابقتين');
      setBusy(false);
      return;
    }

    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        fullName: String(data.get('fullName') ?? '').trim(),
        email: String(data.get('email') ?? '').trim(),
        password,
        gender: String(data.get('gender') ?? ''),
        birthDate: String(data.get('birthDate') ?? ''),
        countryCode: String(data.get('countryCode') ?? 'IQ').trim().toUpperCase(),
        city: String(data.get('city') ?? '').trim() || undefined,
      }),
    });
    const result = await parseResult(response);

    if (!response.ok) {
      setError(result.message ?? 'تعذر إنشاء الحساب');
      setBusy(false);
      return;
    }

    router.replace('/noor');
    router.refresh();
  }

  return (
    <>
      <form className="form-grid" onSubmit={submit}>
        <div className="field field--full">
          <label htmlFor="fullName">الاسم الكامل</label>
          <input
            id="fullName"
            name="fullName"
            autoComplete="name"
            minLength={2}
            maxLength={255}
            required
            placeholder="اكتب اسمك الكامل"
          />
        </div>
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
        <div className="field">
          <label htmlFor="gender">الجنس</label>
          <select id="gender" name="gender" required defaultValue="">
            <option value="" disabled>اختر</option>
            <option value="MALE">ذكر</option>
            <option value="FEMALE">أنثى</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="birthDate">تاريخ الميلاد</label>
          <input id="birthDate" name="birthDate" type="date" required />
        </div>
        <div className="field">
          <label htmlFor="countryCode">رمز الدولة</label>
          <input
            id="countryCode"
            name="countryCode"
            defaultValue="IQ"
            minLength={2}
            maxLength={2}
            required
            autoCapitalize="characters"
          />
        </div>
        <div className="field">
          <label htmlFor="city">المدينة</label>
          <input id="city" name="city" maxLength={100} placeholder="الرمادي مثلاً" />
        </div>
        <div className="field">
          <label htmlFor="password">كلمة المرور</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            maxLength={128}
            required
          />
          <span className="field__hint">عشرة أحرف على الأقل.</span>
        </div>
        <div className="field">
          <label htmlFor="passwordConfirmation">تأكيد كلمة المرور</label>
          <input
            id="passwordConfirmation"
            name="passwordConfirmation"
            type="password"
            autoComplete="new-password"
            minLength={10}
            maxLength={128}
            required
          />
        </div>
        {error && <div className="form-message form-message--error" role="alert">{error}</div>}
        <div className="form-actions">
          <button className="button button--primary" disabled={busy} type="submit">
            {busy ? 'جارٍ إنشاء الحساب…' : 'إنشاء حساب السعد'}
          </button>
        </div>
      </form>
      <p className="auth-switch">
        لديك حساب؟ <Link href="/login">سجّل الدخول</Link>
      </p>
    </>
  );
}
