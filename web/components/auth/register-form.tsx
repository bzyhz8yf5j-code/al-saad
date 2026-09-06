'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useMemo, useState } from 'react';
import { AuthServiceNotice } from '@/components/auth/auth-service-notice';
import { csrfFetch } from '@/lib/csrf-fetch';
import { buildE164, looksLikeE164, PHONE_COUNTRIES, phoneCountry } from '@/lib/phone-countries';
import { useAuthServiceStatus } from '@/lib/use-auth-service-status';

interface ApiResult {
  authenticated?: boolean;
  message?: string;
}

type ContactMode = 'email' | 'phone';
type RegisterStep = 'account' | 'profile';

async function parseResult(response: Response): Promise<ApiResult> {
  try {
    return (await response.json()) as ApiResult;
  } catch {
    return { message: 'تعذر قراءة استجابة الخادم' };
  }
}

export function RegisterForm() {
  const router = useRouter();
  const { state: serviceState, retry } = useAuthServiceStatus();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<RegisterStep>('account');
  const [contactMode, setContactMode] = useState<ContactMode>('phone');
  const [phoneIso, setPhoneIso] = useState('IQ');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [phoneLocal, setPhoneLocal] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [gender, setGender] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [countryCode, setCountryCode] = useState('IQ');
  const [city, setCity] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const selectedPhoneCountry = phoneCountry(phoneIso);
  const phone = useMemo(
    () => buildE164(selectedPhoneCountry.dialCode, phoneLocal),
    [phoneLocal, selectedPhoneCountry.dialCode],
  );

  function validateAccountStep(): boolean {
    setError(null);
    if (fullName.trim().length < 2) {
      setError('اكتب اسمك الكامل حتى نكمل الحساب.');
      return false;
    }
    if (username.trim().length < 3) {
      setError('اسم المستخدم يجب أن يكون 3 أحرف على الأقل.');
      return false;
    }
    if (contactMode === 'phone' && !looksLikeE164(phone)) {
      setError('تأكد من رقم الهاتف بعد اختيار الدولة.');
      return false;
    }
    if (contactMode === 'email' && !email.trim().includes('@')) {
      setError('اكتب بريداً إلكترونياً صالحاً.');
      return false;
    }
    if (password.length < 10) {
      setError('كلمة المرور يجب أن تكون 10 أحرف على الأقل.');
      return false;
    }
    if (password !== passwordConfirmation) {
      setError('كلمتا المرور غير متطابقتين.');
      return false;
    }
    return true;
  }

  function continueToProfile() {
    if (!validateAccountStep()) return;
    if (contactMode === 'phone') setCountryCode(phoneIso);
    setStep('profile');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!validateAccountStep()) {
      setStep('account');
      return;
    }
    if (!gender || !birthDate || !countryCode) {
      setError('أكمل الجنس وتاريخ الميلاد والدولة حتى نخصص تجربة السعد لك.');
      return;
    }
    if (!agreedToTerms) {
      setError('اقرأ شروط الاستخدام وسياسة الخصوصية ووافق عليهما لإكمال إنشاء الحساب.');
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const response = await csrfFetch('/api/auth/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          username: username.trim(),
          email: contactMode === 'email' ? email.trim() : undefined,
          phone: contactMode === 'phone' ? phone : undefined,
          password,
          gender,
          birthDate,
          countryCode: countryCode.toUpperCase(),
          city: city.trim() || undefined,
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
      setError('تعذر الاتصال بالخادم. تحقق من الإنترنت ثم أعد المحاولة.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form className="form-grid auth-form-refined register-flow" onSubmit={submit}>
        <div className="register-progress field--full" aria-label="خطوات إنشاء الحساب">
          <button
            type="button"
            className={step === 'account' ? 'is-active' : 'is-complete'}
            onClick={() => {
              setStep('account');
              setError(null);
            }}
          >
            <span>1</span>
            <strong>الحساب</strong>
          </button>
          <span className="register-progress__line" aria-hidden="true" />
          <button type="button" className={step === 'profile' ? 'is-active' : ''} disabled={step === 'account'}>
            <span>2</span>
            <strong>التخصيص</strong>
          </button>
        </div>

        {step === 'account' ? (
          <div className="register-step field--full">
            <div className="auth-form-heading">
              <strong>حسابك أولاً</strong>
              <span>أقل قدر من المعلومات حتى يكون دخولك سريعاً وواضحاً.</span>
            </div>

            <div className="field">
              <label htmlFor="fullName">الاسم الكامل</label>
              <input id="fullName" value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" minLength={2} maxLength={255} required placeholder="اكتب اسمك الكامل" />
            </div>

            <div className="field">
              <label htmlFor="username">اسم المستخدم</label>
              <input
                id="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                minLength={3}
                maxLength={30}
                required
                placeholder="مثال: saad_iraq"
              />
              <span className="field__hint">سيكون هذا أسهل اسم للدخول والبحث عنك داخل السعد.</span>
            </div>

            <div className="field field--full auth-contact-choice" aria-label="طريقة إنشاء الحساب">
              <span className="auth-contact-choice__label">أنشئ الحساب بواسطة</span>
              <div className="auth-contact-choice__buttons">
                <button type="button" className={contactMode === 'phone' ? 'is-active' : ''} onClick={() => setContactMode('phone')} aria-pressed={contactMode === 'phone'}>
                  رقم الهاتف
                </button>
                <button type="button" className={contactMode === 'email' ? 'is-active' : ''} onClick={() => setContactMode('email')} aria-pressed={contactMode === 'email'}>
                  البريد الإلكتروني
                </button>
              </div>
            </div>

            {contactMode === 'phone' ? (
              <div className="field field--full">
                <label htmlFor="phoneLocal">رقم الهاتف</label>
                <div className="phone-entry" dir="ltr">
                  <select
                    id="phoneCountry"
                    aria-label="الدولة ومفتاح الهاتف"
                    value={phoneIso}
                    onChange={(event) => {
                      setPhoneIso(event.target.value);
                      setCountryCode(event.target.value);
                    }}
                  >
                    {PHONE_COUNTRIES.map((country) => (
                      <option value={country.iso2} key={country.iso2}>
                        {country.flag} {country.nameAr} {country.dialCode}
                      </option>
                    ))}
                  </select>
                  <span className="phone-entry__prefix" aria-hidden="true">{selectedPhoneCountry.flag} {selectedPhoneCountry.dialCode}</span>
                  <input
                    id="phoneLocal"
                    value={phoneLocal}
                    onChange={(event) => setPhoneLocal(event.target.value)}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    required
                    maxLength={20}
                    placeholder="7XXXXXXXXX"
                  />
                </div>
                <span className="field__hint">اختر الدولة مرة واحدة؛ سنستخدمها أيضاً في تخصيص الحساب.</span>
              </div>
            ) : (
              <div className="field field--full">
                <label htmlFor="email">البريد الإلكتروني</label>
                <input id="email" value={email} onChange={(event) => setEmail(event.target.value)} type="email" autoComplete="email" required placeholder="name@example.com" />
              </div>
            )}

            <div className="field">
              <label htmlFor="password">كلمة المرور</label>
              <input id="password" value={password} onChange={(event) => setPassword(event.target.value)} type="password" autoComplete="new-password" minLength={10} maxLength={128} required placeholder="10 أحرف على الأقل" />
            </div>
            <div className="field">
              <label htmlFor="passwordConfirmation">تأكيد كلمة المرور</label>
              <input id="passwordConfirmation" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} type="password" autoComplete="new-password" minLength={10} maxLength={128} required placeholder="أعد كتابة كلمة المرور" />
            </div>

            {error && <div className="form-message form-message--error" role="alert">{error}</div>}
            <div className="form-actions field--full">
              <button className="button button--primary" type="button" onClick={continueToProfile}>
                متابعة التخصيص
              </button>
            </div>
          </div>
        ) : (
          <div className="register-step field--full">
            <div className="auth-form-heading">
              <strong>نخصص السعد لك</strong>
              <span>ثلاث معلومات فقط تساعدنا على تقديم تجربة أنسب من البداية.</span>
            </div>

            <div className="field">
              <label htmlFor="gender">الجنس</label>
              <select id="gender" value={gender} onChange={(event) => setGender(event.target.value)} required>
                <option value="" disabled>اختر</option>
                <option value="MALE">ذكر</option>
                <option value="FEMALE">أنثى</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="birthDate">تاريخ الميلاد</label>
              <input id="birthDate" value={birthDate} onChange={(event) => setBirthDate(event.target.value)} type="date" max={new Date().toISOString().slice(0, 10)} required />
            </div>
            <div className="field">
              <label htmlFor="countryCode">الدولة</label>
              <select id="countryCode" value={countryCode} onChange={(event) => setCountryCode(event.target.value)} required>
                {PHONE_COUNTRIES.map((country) => (
                  <option value={country.iso2} key={country.iso2}>{country.flag} {country.nameAr}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="city">المدينة <span className="field__optional">اختياري</span></label>
              <input id="city" value={city} onChange={(event) => setCity(event.target.value)} maxLength={100} placeholder="مثلاً: الرمادي" />
            </div>

            <div className="register-privacy-note field--full">
              <strong>خصوصيتك من البداية</strong>
              <span>يمكنك لاحقاً اختيار ما يظهر للآخرين من الاسم والموقع والحالة من إعدادات الخصوصية.</span>
            </div>

            <label className="register-consent field--full">
              <input
                type="checkbox"
                checked={agreedToTerms}
                onChange={(event) => setAgreedToTerms(event.target.checked)}
                required
              />
              <span>
                قرأت وأوافق على <Link href="/terms" target="_blank">شروط الاستخدام</Link> و<Link href="/privacy" target="_blank">سياسة الخصوصية</Link>.
              </span>
            </label>

            <AuthServiceNotice
              state={serviceState}
              onRetry={async () => {
                setError(null);
                await retry();
              }}
            />
            {error && <div className="form-message form-message--error" role="alert">{error}</div>}

            <div className="form-actions register-final-actions field--full">
              <button className="button button--ghost" type="button" disabled={busy} onClick={() => { setStep('account'); setError(null); }}>
                رجوع
              </button>
              <button className="button button--primary" disabled={busy || !agreedToTerms} type="submit">
                {busy ? 'جارٍ إنشاء الحساب…' : 'إنشاء حساب السعد'}
              </button>
            </div>
          </div>
        )}
      </form>

      <p className="auth-switch">
        لديك حساب؟ <Link href="/login">سجّل الدخول</Link>
      </p>
    </>
  );
}
