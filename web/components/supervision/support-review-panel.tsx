'use client';

import { useState } from 'react';
import { csrfFetch } from '@/lib/csrf-fetch';
import styles from './support-review-panel.module.css';

type SupportStatus = 'SUBMITTED' | 'APPROVED' | 'REJECTED';
type SupportTopic =
  | 'ACCOUNT'
  | 'MESSAGING'
  | 'PRIVACY'
  | 'LOCATION'
  | 'PERFORMANCE'
  | 'CONTENT'
  | 'OTHER';

export type SupervisionSupportRequest = {
  publicId: string;
  topic: SupportTopic;
  subject: string;
  details: string;
  status: SupportStatus;
  response: string | null;
  createdAt: string;
  updatedAt: string;
  reviewedAt: string | null;
  memberName: string;
};

type Props = Readonly<{ initialRequests: SupervisionSupportRequest[] }>;

const statusOptions: Array<{ value: SupportStatus; label: string }> = [
  { value: 'SUBMITTED', label: 'قيد المراجعة' },
  { value: 'APPROVED', label: 'تمت المعالجة' },
  { value: 'REJECTED', label: 'مغلقة' },
];

function topicLabel(topic: SupportTopic) {
  const labels: Record<SupportTopic, string> = {
    ACCOUNT: 'الحساب وتسجيل الدخول',
    MESSAGING: 'الرسائل والتواصل',
    PRIVACY: 'الخصوصية والأمان',
    LOCATION: 'الموقع والقبلة والمساجد',
    PERFORMANCE: 'البطء أو مشكلة تقنية',
    CONTENT: 'محتوى أو تواصل غير مناسب',
    OTHER: 'شيء آخر',
  };
  return labels[topic];
}

function statusLabel(status: SupportStatus) {
  return statusOptions.find((item) => item.value === status)?.label ?? status;
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat('ar-IQ', {
    timeZone: 'Asia/Baghdad',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function unwrap<T>(value: unknown): T | null {
  if (!value || typeof value !== 'object') return null;
  if (Object.prototype.hasOwnProperty.call(value, 'data')) {
    return (value as { data: T }).data;
  }
  return value as T;
}

function errorMessage(value: unknown) {
  if (!value || typeof value !== 'object') return 'تعذر إكمال الإجراء';
  const message = (value as { message?: unknown }).message;
  if (Array.isArray(message)) return message.filter((item): item is string => typeof item === 'string').join('، ');
  return typeof message === 'string' ? message : 'تعذر إكمال الإجراء';
}

export function SupportReviewPanel({ initialRequests }: Props) {
  const [requests, setRequests] = useState(initialRequests);
  const [status, setStatus] = useState<SupportStatus>('SUBMITTED');
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  async function load(nextStatus: SupportStatus) {
    setStatus(nextStatus);
    setBusy('load');
    setMessage('');
    try {
      const response = await fetch(`/api/supervision/support-requests?status=${nextStatus}&limit=40`, {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(errorMessage(payload));
      setRequests(unwrap<SupervisionSupportRequest[]>(payload) ?? []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تحميل طلبات الدعم');
    } finally {
      setBusy(null);
    }
  }

  async function review(item: SupervisionSupportRequest, nextStatus: 'APPROVED' | 'REJECTED') {
    const responseText = responses[item.publicId]?.trim() ?? '';
    if (responseText.length < 2) {
      setMessage('اكتب رداً واضحاً للعضو قبل إغلاق الطلب.');
      return;
    }

    setBusy(item.publicId);
    setMessage('');
    try {
      const response = await csrfFetch(`/api/supervision/support-requests/${item.publicId}/review`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, response: responseText }),
      });
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(errorMessage(payload));
      setRequests((current) => current.filter((request) => request.publicId !== item.publicId));
      setResponses((current) => ({ ...current, [item.publicId]: '' }));
      setMessage(nextStatus === 'APPROVED' ? 'تم الرد على العضو وتسجيل الطلب كمعالج.' : 'تم الرد على العضو وإغلاق الطلب.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تحديث طلب الدعم');
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className={styles.shell} aria-labelledby="support-review-title">
      <header className={styles.header}>
        <div className={styles.headerCopy}>
          <span>إدارة السعد · دعم خاص</span>
          <h1 id="support-review-title">طلبات الدعم</h1>
          <p>طلبات الأعضاء هنا منفصلة تماماً عن «بذرة السعد». الرد الذي تكتبه يظهر للعضو داخل سجل الدعم، وكل مراجعة تُحفظ في سجل العمليات.</p>
        </div>
        <div className={styles.filters} aria-label="حالة طلبات الدعم">
          {statusOptions.map((item) => (
            <button
              key={item.value}
              type="button"
              data-active={status === item.value}
              disabled={busy === 'load'}
              onClick={() => void load(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {message && <div className={styles.notice} role="status">{message}</div>}

      <div className={styles.list}>
        {requests.length === 0 ? (
          <p className={styles.empty}>لا توجد طلبات في هذه الحالة حالياً.</p>
        ) : requests.map((item) => (
          <article className={styles.card} key={item.publicId}>
            <div className={styles.cardHead}>
              <div className={styles.identity}>
                <small>{topicLabel(item.topic)}</small>
                <strong>{item.subject}</strong>
                <span>{item.memberName} · {dateLabel(item.createdAt)}</span>
              </div>
              <span className={styles.status}>{statusLabel(item.status)}</span>
            </div>

            <p className={styles.details}>{item.details}</p>

            {item.status === 'SUBMITTED' ? (
              <div className={styles.response}>
                <label htmlFor={`support-response-${item.publicId}`}>رد فريق الدعم</label>
                <textarea
                  id={`support-response-${item.publicId}`}
                  value={responses[item.publicId] ?? ''}
                  maxLength={500}
                  placeholder="اكتب حلاً واضحاً ومختصراً يظهر للعضو داخل سجل طلباته."
                  onChange={(event) => setResponses((current) => ({ ...current, [item.publicId]: event.target.value }))}
                />
                <div className={styles.actions}>
                  <button className={styles.resolve} disabled={Boolean(busy)} type="button" onClick={() => void review(item, 'APPROVED')}>
                    {busy === item.publicId ? 'جارٍ الحفظ…' : 'تم الحل وإرسال الرد'}
                  </button>
                  <button className={styles.close} disabled={Boolean(busy)} type="button" onClick={() => void review(item, 'REJECTED')}>
                    إغلاق مع إرسال الرد
                  </button>
                </div>
              </div>
            ) : item.response ? (
              <div className={styles.response}>
                <label>الرد المرسل للعضو</label>
                <p className={styles.details}>{item.response}</p>
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}
