'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { AuthServiceNotice } from '@/components/auth/auth-service-notice';
import { csrfFetch } from '@/lib/csrf-fetch';
import { buildE164, looksLikeE164, PHONE_COUNTRIES, phoneCountry } from '@/lib/phone-countries';
import { useAuthServiceStatus } from '@/lib/use-auth-service-status';

interface ApiResult {
  authenticated?: boolean;
  requiresTwoFactor?: boolean;
  challengeToken?: string;
  message?: string;
}

type LoginMode = 'identity' | 'phone';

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
  if (busy) return 'جارٍ الدخول…';
  if (serviceState === 'checking') return 'جارٍ تجهيز الخدمة…';
  if (serviceState === 'unavailable') return 'الخدمة غير متاحة';
  return 'دخول إلى السعد';
}

export function LoginForm() {
  const router = useRouter();
  const { state: serviceState, retry } = useAuthServiceStatus();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [loginMode, setLoginMode] = useState<LoginMode>('identity');
  const [phoneIso, setPhoneIso] = useState('IQ');
  const selectedPhoneCountry = phoneCountry(phoneIso);

  async function submitCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (serviceState !== 'ready') {
      setError('انتظر حتى تجهز خدمة الدخول ثم أعد المحاولة');
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const data = new FormData(event.currentTarget);
      const identifier = loginMode === 'phone'
        ? buildE164(selectedPhoneCountry.dialCode, String(data.get('phoneLocal') ?? ''))
        : String(data.get('identifier') ?? '').trim();

      if (loginMode === 'phone' && !looksLikeE164(identifier)) {
        setError('تأكد من رقم الهاتف؛ اختر الدولة ثم اكتب الرقم بدون مفتاح الدولة');
        return;
      }

      const response = await csrfFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          identifier,
          password: String(data.get('password') ?? ''),
        }),
      });
      const result = await parseResult(response);

      if (!response.ok) {
        setError(result.message ?? 'تعذر تسجيل الدخول');
        return;
      }

      if (result.requiresTwoFactor && result.challengeToken) {
        setChallengeToken(result.challengeToken);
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

  async function submitTwoFactor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!challengeToken) return;
    setBusy(true);
    setError(null);

    try {
      const data = new FormData(event.currentTarget);
      const response = await csrfFetch('/api/auth/two-factor', {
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
            العودة إلى بيانات الدخول
          </button>
        </div>
      </form>
    );
  }

  return (
    <>
      <form className="form-grid" onSubmit={submitCredentials}>
        <div className="field field--full auth-contact-choice" aria-label="طريقة تسجيل الدخول">
          <span className="auth-contact-choice__label">طريقة الدخول</span>
          <div className="auth-contact-choice__buttons">
            <button type="button" className={loginMode === 'identity' ? 'is-active' : ''} onClick={() => setLoginMode('identity')} aria-pressed={loginMode === 'identity'}>
              اسم المستخدم / البريد
            </button>
            <button type="button" className={loginMode === 'phone' ? 'is-active' : ''} onClick={() => setLoginMode('phone')} aria-pressed={loginMode === 'phone'}>
              رقم الهاتف
            </button>
          </div>
        </div>

        {loginMode === 'phone' ? (
          <div className="field field--full">
            <label htmlFor="loginPhone">رقم الهاتف</label>
            <div className="phone-entry" dir="ltr">
              <select
                id="loginPhoneCountry"
                aria-label="الدولة ومفتاح الهاتف"
                value={phoneIso}
                onChange={(event) => setPhoneIso(event.target.value)}
              >
                {PHONE_COUNTRIES.map((country) => (
                  <option value={country.iso2} key={country.iso2}>
                    {country.flag} {country.nameAr} {country.dialCode}
                  </option>
                ))}
              </select>
              <span className="phone-entry__prefix" aria-hidden="true">{selectedPhoneCountry.flag} {selectedPhoneCountry.dialCode}</span>
              <input
                id="loginPhone"
                name="phoneLocal"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                required
                maxLength={20}
                placeholder="7XXXXXXXXX"
              />
            </div>
          </div>
        ) : (
          <div className="field field--full">
            <label htmlFor="identifier">اسم المستخدم أو البريد الإلكتروني</label>
            <input
              id="identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              maxLength={255}
              placeholder="اسم المستخدم أو name@example.com"
            />
          </div>
        )}

        <div className="field field--full">
          <label htmlFor="password">كلمة المرور</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required maxLength={128} placeholder="أدخل كلمة المرور" />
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
        ليس لديك حساب؟ <Link href="/register">أنشئ حساب السعد</Link>
      </p>
    </>
  );
}
