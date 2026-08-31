'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { AuthServiceNotice } from '@/components/auth/auth-service-notice';
import { csrfFetch } from '@/lib/csrf-fetch';
import { useAuthServiceStatus } from '@/lib/use-auth-service-status';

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

function submitLabel(
  busy: boolean,
  serviceState: 'checking' | 'ready' | 'unavailable',
): string {
  if (busy) return 'جارٍ إنشاء الحساب…';
  if (serviceState === 'checking') return 'جارٍ تجهيز الخدمة…';
  if (serviceState === 'unavailable') return 'الخدمة غير متاحة';
  return 'إنشاء حساب السعد';
}

export function RegisterForm() {
  const router = useRouter();
  const { state: serviceState, retry } = useAuthServiceStatus();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (serviceState !== 'ready') {
      setError('انتظر حتى تجهز خدمة الدخول ثم أعد المحاولة');
      return;
    }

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

    try {
      const response = await csrfFetch('/api/auth/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          fullName: String(data.get('fullName') ?? '').trim(),
          username: String(data.get('username') ?? '').trim(),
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
        return;
      }

      router.replace('/noor');
      router.refresh();
    } catch {
      setError('تعذر الاتصال بالخادم، تحقق من الإنترنت ثم أعد المحاولة');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form className="form-grid" onSubmit={submit}>
        <div className="field field--full">
          <label htmlFor="fullName">الاسم الكامل</label>
          <input id="fullName" name="fullName" autoComplete="name" minLength={2} maxLength={255} required placeholder="اكتب اسمك الكامل" />
        </div>
        <div className="field field--full">
          <label htmlFor="username">اسم المستخدم</label>
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            minLength={3}
            maxLength={30}
            required
            placeholder="مثال: saad_iraq"
          />
          <span className="field__hint">من 3 إلى 30 حرفًا أو رقمًا، ويمكن استخدام النقطة والشرطة والشرطة السفلية.</span>
        </div>
        <div className="field field--full">
          <label htmlFor="email">البريد الإلكتروني</label>
          <input id="email" name="email" type="email" autoComplete="email" required placeholder="name@example.com" />
          <span className="field__hint">يبقى البريد للاسترجاع والأمان، ويمكنك الدخول به أيضًا.</span>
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
          <input id="countryCode" name="countryCode" defaultValue="IQ" minLength={2} maxLength={2} required autoCapitalize="characters" />
        </div>
        <div className="field">
          <label htmlFor="city">المدينة</label>
          <input id="city" name="city" maxLength={100} placeholder="الرمادي مثلاً" />
        </div>
        <div className="field">
          <label htmlFor="password">كلمة المرور</label>
          <input id="password" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={128} required />
          <span className="field__hint">عشرة أحرف على الأقل.</span>
        </div>
        <div className="field">
          <label htmlFor="passwordConfirmation">تأكيد كلمة المرور</label>
          <input id="passwordConfirmation" name="passwordConfirmation" type="password" autoComplete="new-password" minLength={10} maxLength={128} required />
        </div>
        <AuthServiceNotice
          state={serviceState}
          onRetry={async () => {
            setError(null);
            await retry();
          }}
        />
        {error && <div className="form-message form-message--error" role="alert">{error}</div>}
        <div className="form-actions">
          <button
            className="button button--primary"
            disabled={busy || serviceState !== 'ready'}
            type="submit"
          >
            {submitLabel(busy, serviceState)}
          </button>
        </div>
      </form>
      <p className="auth-switch">
        لديك حساب؟ <Link href="/login">سجّل الدخول</Link>
      </p>
    </>
  );
}
