'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { csrfFetch } from '@/lib/csrf-fetch';

async function responseMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: unknown };
    if (Array.isArray(body.message)) {
      return body.message.filter((item) => typeof item === 'string').join('، ');
    }
    return typeof body.message === 'string'
      ? body.message
      : 'تعذر حذف الحساب حالياً';
  } catch {
    return 'تعذر حذف الحساب حالياً';
  }
}

export function AccountDangerZone() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || confirmation !== 'حذف حسابي' || password.length < 10) return;

    setBusy(true);
    setMessage('');
    try {
      const response = await csrfFetch('/api/settings/account', {
        method: 'DELETE',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ password, confirmation }),
      });

      if (!response.ok) {
        setMessage(await responseMessage(response));
        return;
      }

      router.replace('/?accountDeleted=1');
      router.refresh();
    } catch {
      setMessage('تعذر الاتصال بالخادم. تحقق من الإنترنت ثم أعد المحاولة.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="account-danger-zone" aria-labelledby="account-danger-title">
      <div className="account-danger-zone__head">
        <div>
          <span>إدارة الحساب</span>
          <h2 id="account-danger-title">حذف حساب السعد</h2>
          <p>
            الحذف يلغي جلساتك وأجهزتك، يزيل بيانات الاتصال والملف الشخصي وملفاتك المرفوعة،
            ولا يمكن التراجع عنه من داخل الحساب.
          </p>
        </div>
        {!open ? (
          <button type="button" className="account-danger-zone__open" onClick={() => setOpen(true)}>
            بدء حذف الحساب
          </button>
        ) : null}
      </div>

      {open ? (
        <form className="account-danger-zone__form" onSubmit={submit}>
          <div className="field">
            <label htmlFor="delete-password">كلمة المرور الحالية</label>
            <input
              id="delete-password"
              type="password"
              autoComplete="current-password"
              minLength={10}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="delete-confirmation">للتأكيد اكتب: حذف حسابي</label>
            <input
              id="delete-confirmation"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="off"
              required
            />
          </div>

          {message ? <p className="form-message form-message--error" role="alert">{message}</p> : null}

          <div className="account-danger-zone__actions">
            <button
              type="button"
              className="button button--ghost"
              disabled={busy}
              onClick={() => {
                setOpen(false);
                setPassword('');
                setConfirmation('');
                setMessage('');
              }}
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="account-danger-zone__delete"
              disabled={busy || confirmation !== 'حذف حسابي' || password.length < 10}
            >
              {busy ? 'جارٍ حذف الحساب…' : 'حذف حسابي نهائياً'}
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
