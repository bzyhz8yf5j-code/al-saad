'use client';

import Link from 'next/link';
import { FormEvent, useMemo, useState } from 'react';
import { csrfFetch } from '@/lib/csrf-fetch';
import { buildE164, looksLikeE164, PHONE_COUNTRIES, phoneCountry } from '@/lib/phone-countries';

type Mode = 'identity' | 'phone';
type Step = 'request' | 'reset' | 'done';

type ApiResult = { message?: string; sent?: boolean; reset?: boolean };

async function parse(response: Response): Promise<ApiResult> {
  return (await response.json().catch(() => ({}))) as ApiResult;
}

export function PasswordRecoveryForm() {
  const [mode, setMode] = useState<Mode>('identity');
  const [step, setStep] = useState<Step>('request');
  const [identity, setIdentity] = useState('');
  const [phoneIso, setPhoneIso] = useState('IQ');
  const [phoneLocal, setPhoneLocal] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const selectedCountry = phoneCountry(phoneIso);
  const phone = useMemo(
    () => buildE164(selectedCountry.dialCode, phoneLocal),
    [phoneLocal, selectedCountry.dialCode],
  );
  const identifier = mode === 'phone' ? phone : identity.trim();

  async function requestCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setMessage('');
    if (mode === 'phone' && !looksLikeE164(phone)) {
      setMessage('تأكد من رقم الهاتف بعد اختيار الدولة.');
      return;
    }
    if (mode === 'identity' && identifier.length < 3) {
      setMessage('اكتب اسم المستخدم أو البريد الإلكتروني المرتبط بالحساب.');
      return;
    }

    setBusy(true);
    try {
      const response = await csrfFetch('/api/auth/password/request', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier }),
      });
      const result = await parse(response);
      if (!response.ok) {
        setMessage(result.message ?? 'تعذر إرسال رمز الاستعادة.');
        return;
      }
      setStep('reset');
      setMessage('إذا كان الحساب موجوداً وقابلاً للاستعادة، أرسلنا رمزاً إلى وسيلة الاتصال المرتبطة به.');
    } catch {
      setMessage('تعذر الاتصال بخدمة الاستعادة. تحقق من الإنترنت وحاول مرة أخرى.');
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setMessage('');
    if (!/^\d{6}$/.test(code)) {
      setMessage('رمز الاستعادة يتكون من 6 أرقام.');
      return;
    }
    if (password.length < 10) {
      setMessage('كلمة المرور الجديدة يجب أن تكون 10 أحرف على الأقل.');
      return;
    }
    if (password !== confirmation) {
      setMessage('كلمتا المرور غير متطابقتين.');
      return;
    }

    setBusy(true);
    try {
      const response = await csrfFetch('/api/auth/password/reset', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier, code, newPassword: password }),
      });
      const result = await parse(response);
      if (!response.ok) {
        setMessage(result.message ?? 'تعذر تغيير كلمة المرور.');
        return;
      }
      setStep('done');
      setMessage('تم تغيير كلمة المرور وإغلاق الجلسات القديمة لحماية حسابك.');
    } catch {
      setMessage('تعذر الاتصال بخدمة الاستعادة. تحقق من الإنترنت وحاول مرة أخرى.');
    } finally {
      setBusy(false);
    }
  }

  if (step === 'done') {
    return (
      <div className="form-grid auth-form-refined">
        <div className="auth-form-heading field--full">
          <strong>حسابك جاهز للدخول</strong>
          <span>{message}</span>
        </div>
        <div className="form-actions field--full">
          <Link className="button button--primary" href="/login">العودة إلى تسجيل الدخول</Link>
        </div>
      </div>
    );
  }

  if (step === 'reset') {
    return (
      <form className="form-grid auth-form-refined" onSubmit={resetPassword}>
        <div className="auth-form-heading field--full">
          <strong>أدخل رمز الاستعادة</strong>
          <span>اكتب الرمز ثم اختر كلمة مرور جديدة. الرمز صالح لمدة 10 دقائق.</span>
        </div>
        <div className="field field--full">
          <label htmlFor="recoveryCode">رمز الاستعادة</label>
          <input id="recoveryCode" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" minLength={6} maxLength={6} required placeholder="000000" />
        </div>
        <div className="field">
          <label htmlFor="newPassword">كلمة المرور الجديدة</label>
          <input id="newPassword" value={password} onChange={(event) => setPassword(event.target.value)} type="password" autoComplete="new-password" minLength={10} maxLength={128} required />
        </div>
        <div className="field">
          <label htmlFor="confirmPassword">تأكيد كلمة المرور</label>
          <input id="confirmPassword" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} type="password" autoComplete="new-password" minLength={10} maxLength={128} required />
        </div>
        {message && <div className="form-message" role="status">{message}</div>}
        <div className="form-actions field--full">
          <button className="button button--ghost" type="button" disabled={busy} onClick={() => { setStep('request'); setCode(''); setMessage(''); }}>تغيير الحساب</button>
          <button className="button button--primary" disabled={busy} type="submit">{busy ? 'جارٍ التغيير…' : 'تغيير كلمة المرور'}</button>
        </div>
      </form>
    );
  }

  return (
    <form className="form-grid auth-form-refined" onSubmit={requestCode}>
      <div className="auth-form-heading field--full">
        <strong>استعادة حساب السعد</strong>
        <span>استخدم اسم المستخدم أو البريد، أو اختر الهاتف إذا كان هو وسيلة حسابك.</span>
      </div>
      <div className="field field--full auth-contact-choice" aria-label="طريقة الاستعادة">
        <span className="auth-contact-choice__label">استعادة بواسطة</span>
        <div className="auth-contact-choice__buttons">
          <button type="button" className={mode === 'identity' ? 'is-active' : ''} onClick={() => { setMode('identity'); setMessage(''); }} aria-pressed={mode === 'identity'}>اسم المستخدم / البريد</button>
          <button type="button" className={mode === 'phone' ? 'is-active' : ''} onClick={() => { setMode('phone'); setMessage(''); }} aria-pressed={mode === 'phone'}>رقم الهاتف</button>
        </div>
      </div>
      {mode === 'phone' ? (
        <div className="field field--full">
          <label htmlFor="recoveryPhone">رقم الهاتف</label>
          <div className="phone-entry" dir="ltr">
            <select id="recoveryPhoneCountry" aria-label="الدولة ومفتاح الهاتف" value={phoneIso} onChange={(event) => setPhoneIso(event.target.value)}>
              {PHONE_COUNTRIES.map((country) => <option value={country.iso2} key={country.iso2}>{country.flag} {country.nameAr} {country.dialCode}</option>)}
            </select>
            <span className="phone-entry__prefix" aria-hidden="true">{selectedCountry.flag} {selectedCountry.dialCode}</span>
            <input id="recoveryPhone" value={phoneLocal} onChange={(event) => setPhoneLocal(event.target.value)} type="tel" inputMode="tel" autoComplete="tel-national" required maxLength={20} placeholder="7XXXXXXXXX" />
          </div>
        </div>
      ) : (
        <div className="field field--full">
          <label htmlFor="recoveryIdentity">اسم المستخدم أو البريد الإلكتروني</label>
          <input id="recoveryIdentity" value={identity} onChange={(event) => setIdentity(event.target.value)} autoCapitalize="none" spellCheck={false} required maxLength={255} placeholder="اسم المستخدم أو name@example.com" />
        </div>
      )}
      <div className="register-privacy-note field--full">
        <strong>حماية الخصوصية</strong>
        <span>لن نخبر أي شخص ما إذا كان الحساب موجوداً. إذا كانت البيانات صحيحة، سيصل الرمز إلى وسيلة الاتصال المرتبطة بالحساب.</span>
      </div>
      {message && <div className="form-message" role="status">{message}</div>}
      <div className="form-actions field--full">
        <button className="button button--primary" disabled={busy} type="submit">{busy ? 'جارٍ الإرسال…' : 'إرسال رمز الاستعادة'}</button>
      </div>
      <p className="auth-switch field--full">تذكرت كلمة المرور؟ <Link href="/login">العودة إلى الدخول</Link></p>
    </form>
  );
}
