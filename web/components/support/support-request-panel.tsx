'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { csrfFetch } from '@/lib/csrf-fetch';

type SupportTopic =
  | 'ACCOUNT'
  | 'MESSAGING'
  | 'PRIVACY'
  | 'LOCATION'
  | 'PERFORMANCE'
  | 'CONTENT'
  | 'OTHER';

interface SupportRequestRecord {
  publicId: string;
  topic: SupportTopic;
  subject: string;
  details: string;
  status: string;
  response: string | null;
  createdAt: string;
  updatedAt: string;
}

const topics: Array<{ value: SupportTopic; label: string }> = [
  { value: 'ACCOUNT', label: 'الحساب وتسجيل الدخول' },
  { value: 'MESSAGING', label: 'الرسائل والتواصل' },
  { value: 'PRIVACY', label: 'الخصوصية والأمان' },
  { value: 'LOCATION', label: 'الموقع والقبلة والمساجد' },
  { value: 'PERFORMANCE', label: 'البطء أو مشكلة تقنية' },
  { value: 'CONTENT', label: 'محتوى أو تواصل غير مناسب' },
  { value: 'OTHER', label: 'شيء آخر' },
];

function errorMessage(value: unknown) {
  if (!value || typeof value !== 'object') return 'تعذر إرسال الطلب الآن';
  const message = (value as { message?: unknown }).message;
  if (typeof message === 'string') return message;
  if (Array.isArray(message) && typeof message[0] === 'string') return message[0];
  return 'تعذر إرسال الطلب الآن';
}

function statusLabel(status: string) {
  if (status === 'APPROVED') return 'تمت المعالجة';
  if (status === 'REJECTED') return 'أُغلق الطلب';
  return 'قيد المراجعة';
}

function topicLabel(topic: SupportTopic) {
  return topics.find((item) => item.value === topic)?.label ?? 'طلب دعم';
}

function shortDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('ar-IQ', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function SupportRequestPanel() {
  const [requests, setRequests] = useState<SupportRequestRecord[]>([]);
  const [mode, setMode] = useState<'loading' | 'guest' | 'ready'>('loading');
  const [topic, setTopic] = useState<SupportTopic>('ACCOUNT');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch('/api/support/requests', {
          cache: 'no-store',
          credentials: 'same-origin',
        });
        if (cancelled) return;
        if (response.status === 401) {
          setMode('guest');
          return;
        }
        if (!response.ok) {
          setMode('ready');
          setMessage('تعذر تحميل سجل الدعم، لكن تقدر ترسل طلباً جديداً.');
          return;
        }
        const data = (await response.json()) as SupportRequestRecord[];
        setRequests(Array.isArray(data) ? data : []);
        setMode('ready');
      } catch {
        if (!cancelled) {
          setMode('ready');
          setMessage('تعذر تحميل سجل الدعم، لكن تقدر ترسل طلباً جديداً.');
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage('');

    try {
      const response = await csrfFetch('/api/support/requests', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ topic, subject, details }),
      });
      const data = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) {
        if (response.status === 401) {
          setMode('guest');
          return;
        }
        throw new Error(errorMessage(data));
      }

      const created = data as SupportRequestRecord;
      setRequests((current) => [created, ...current].slice(0, 20));
      setSubject('');
      setDetails('');
      setMessage('وصل طلبك إلى الدعم. تقدر تتابع حالته من نفس الصفحة.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر إرسال الطلب الآن');
    } finally {
      setSubmitting(false);
    }
  }

  if (mode === 'loading') {
    return (
      <section className="support-request" aria-busy="true">
        <div className="support-request__head">
          <span className="public-info__label">دعم مباشر</span>
          <h2>جاري تجهيز قناة الدعم…</h2>
        </div>
      </section>
    );
  }

  if (mode === 'guest') {
    return (
      <section className="support-request support-request--guest">
        <div className="support-request__head">
          <span className="public-info__label">دعم مباشر</span>
          <h2>أرسل طلباً من حسابك</h2>
          <p>
            بعد تسجيل الدخول يظهر لك نموذج الدعم وسجل طلباتك في مكان واحد، من دون عرض أي معرفات داخلية.
          </p>
          <p>إذا فقدت الوصول إلى حسابك، استخدم مسار المساعدة بدون تسجيل الدخول أعلاه.</p>
        </div>
        <div className="public-info__actions">
          <Link className="button button--primary" href="/login">تسجيل الدخول</Link>
          <Link className="button button--ghost" href="/register">إنشاء حساب</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="support-request">
      <div className="support-request__head">
        <span className="public-info__label">دعم مباشر</span>
        <h2>احچي لنا عن المشكلة نفسها</h2>
        <p>
          اختر النوع واكتب ما حدث باختصار. لا ترسل كلمة المرور، رمز التحقق، أو أي معلومة سرية.
        </p>
      </div>

      <form className="support-request__form" onSubmit={submit}>
        <label>
          <span>نوع المشكلة</span>
          <select value={topic} onChange={(event) => setTopic(event.target.value as SupportTopic)}>
            {topics.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </label>

        <label>
          <span>عنوان مختصر</span>
          <input
            value={subject}
            minLength={4}
            maxLength={120}
            required
            placeholder="مثلاً: الرسائل لا تصل"
            onChange={(event) => setSubject(event.target.value)}
          />
        </label>

        <label className="support-request__details">
          <span>شنو صار؟</span>
          <textarea
            value={details}
            minLength={12}
            maxLength={1000}
            required
            rows={5}
            placeholder="اكتب الخطوات التي سويتها والنتيجة التي ظهرت لك، من دون بيانات سرية."
            onChange={(event) => setDetails(event.target.value)}
          />
          <small>{details.length}/1000</small>
        </label>

        <div className="support-request__submit">
          <button className="button button--primary" type="submit" disabled={submitting}>
            {submitting ? 'جارٍ الإرسال…' : 'إرسال طلب الدعم'}
          </button>
          <span>الطلب يبقى خاصاً بينك وبين فريق الإشراف.</span>
        </div>
      </form>

      {message && <p className="support-request__message" role="status">{message}</p>}

      <div className="support-request__history">
        <div className="support-request__history-head">
          <div>
            <span className="public-info__label">متابعة</span>
            <h3>طلباتك الأخيرة</h3>
          </div>
          <span>{requests.length ? `${requests.length} طلب` : 'لا توجد طلبات بعد'}</span>
        </div>

        {requests.length > 0 && (
          <div className="support-request__list">
            {requests.slice(0, 6).map((item) => (
              <article key={item.publicId} className="support-request__item">
                <div className="support-request__item-head">
                  <div>
                    <small>{topicLabel(item.topic)}</small>
                    <strong>{item.subject}</strong>
                  </div>
                  <span data-status={item.status}>{statusLabel(item.status)}</span>
                </div>
                <p>{item.details}</p>
                <div className="support-request__meta">
                  <time dateTime={item.createdAt}>{shortDate(item.createdAt)}</time>
                  {item.response && <strong>رد الدعم: {item.response}</strong>}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
