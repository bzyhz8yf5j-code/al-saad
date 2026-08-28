'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { csrfFetch } from '@/lib/csrf-fetch';

type DuaCategory =
  | 'GENERAL'
  | 'HEALTH'
  | 'RELIEF'
  | 'FAMILY'
  | 'GUIDANCE'
  | 'PROVISION'
  | 'OTHER';

type DuaStatus = 'OPEN' | 'ANSWERED';
type ViewMode = 'cloud' | 'saved';
type CategoryFilter = 'ALL' | DuaCategory;
type ReportReason =
  | 'SPAM'
  | 'HARASSMENT'
  | 'HATE_OR_ABUSE'
  | 'INAPPROPRIATE_CONTENT'
  | 'SCAM_OR_FRAUD'
  | 'PRIVACY_VIOLATION'
  | 'OTHER';

export type DuaCloudRequest = {
  publicId: string;
  ownedByViewer: boolean;
  category: DuaCategory;
  visibility: 'MEMBERS';
  body: string;
  isAnonymous: boolean;
  status: DuaStatus;
  author: { displayName: string; anonymous: boolean };
  prayed: boolean;
  saved: boolean;
  prayerCount: number;
  answeredAt: string | null;
  closedAt: null;
  createdAt: string;
  updatedAt: string;
};

type Props = {
  initialFeed: DuaCloudRequest[];
  initialSaved: DuaCloudRequest[];
};

const categories: readonly CategoryFilter[] = [
  'ALL',
  'GENERAL',
  'HEALTH',
  'RELIEF',
  'FAMILY',
  'GUIDANCE',
  'PROVISION',
  'OTHER',
];

const reportReasons: readonly ReportReason[] = [
  'SPAM',
  'HARASSMENT',
  'HATE_OR_ABUSE',
  'INAPPROPRIATE_CONTENT',
  'SCAM_OR_FRAUD',
  'PRIVACY_VIOLATION',
  'OTHER',
];

function unwrapData<T>(value: unknown): T | null {
  if (!value || typeof value !== 'object') return null;
  if (Object.prototype.hasOwnProperty.call(value, 'data')) {
    return (value as { data: T }).data;
  }
  return value as T;
}

function safeMessage(value: unknown): string {
  if (!value || typeof value !== 'object') return 'تعذر إكمال الطلب حالياً';
  const direct = (value as { message?: unknown }).message;
  const nested = (value as { error?: { message?: unknown } }).error?.message;
  const message = direct ?? nested;
  if (Array.isArray(message)) {
    return message.filter((item): item is string => typeof item === 'string').join('، ');
  }
  return typeof message === 'string' ? message : 'تعذر إكمال الطلب حالياً';
}

function categoryLabel(category: CategoryFilter): string {
  const labels: Record<CategoryFilter, string> = {
    ALL: 'كل الدعوات',
    GENERAL: 'دعاء عام',
    HEALTH: 'الصحة والعافية',
    RELIEF: 'الفرج والتيسير',
    FAMILY: 'الأسرة',
    GUIDANCE: 'الهداية والثبات',
    PROVISION: 'الرزق',
    OTHER: 'أمر آخر',
  };
  return labels[category];
}

function reportReasonLabel(reason: ReportReason): string {
  const labels: Record<ReportReason, string> = {
    SPAM: 'محتوى مزعج أو مكرر',
    HARASSMENT: 'إساءة أو مضايقة',
    HATE_OR_ABUSE: 'كراهية أو إساءة',
    INAPPROPRIATE_CONTENT: 'محتوى غير مناسب',
    SCAM_OR_FRAUD: 'احتيال أو تضليل',
    PRIVACY_VIOLATION: 'انتهاك خصوصية',
    OTHER: 'سبب آخر',
  };
  return labels[reason];
}

function dateLabel(value: string): string {
  return new Intl.DateTimeFormat('ar-IQ', {
    timeZone: 'Asia/Baghdad',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

function numberLabel(value: number): string {
  return new Intl.NumberFormat('ar-IQ').format(value);
}

export function DuaCloudDashboard({ initialFeed, initialSaved }: Readonly<Props>) {
  const [feed, setFeed] = useState(initialFeed);
  const [saved, setSaved] = useState(initialSaved);
  const [view, setView] = useState<ViewMode>('cloud');
  const [category, setCategory] = useState<CategoryFilter>('ALL');
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [reportTarget, setReportTarget] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason>('INAPPROPRIATE_CONTENT');
  const [reportDetails, setReportDetails] = useState('');

  const source = view === 'cloud' ? feed : saved;
  const visible = useMemo(
    () => source.filter((request) => category === 'ALL' || request.category === category),
    [source, category],
  );
  const prayerTotal = useMemo(
    () => feed.reduce((total, request) => total + request.prayerCount, 0),
    [feed],
  );

  function patchEverywhere(publicId: string, patch: Partial<DuaCloudRequest>) {
    setFeed((current) =>
      current.map((item) => (item.publicId === publicId ? { ...item, ...patch } : item)),
    );
    setSaved((current) =>
      current.map((item) => (item.publicId === publicId ? { ...item, ...patch } : item)),
    );
  }

  async function pray(request: DuaCloudRequest) {
    setBusy('pray-' + request.publicId);
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/dua-box/requests/' + request.publicId + '/prayers',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({}),
        },
      );
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));
      const result = unwrapData<{ prayerCount: number }>(payload);
      patchEverywhere(request.publicId, {
        prayed: true,
        prayerCount: result?.prayerCount ?? request.prayerCount,
      });
      setMessage('جعل الله دعاءك نوراً وخيراً.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تسجيل الدعاء');
    } finally {
      setBusy(null);
    }
  }

  async function toggleSave(request: DuaCloudRequest) {
    const nextSaved = !request.saved;
    setBusy('save-' + request.publicId);
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/dua-box/requests/' + request.publicId + '/saves',
        { method: nextSaved ? 'POST' : 'DELETE' },
      );
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));

      patchEverywhere(request.publicId, { saved: nextSaved });
      if (nextSaved) {
        setSaved((current) =>
          current.some((item) => item.publicId === request.publicId)
            ? current
            : [{ ...request, saved: true }, ...current],
        );
      } else {
        setSaved((current) => current.filter((item) => item.publicId !== request.publicId));
      }
      setMessage(nextSaved ? 'حُفظ طلب الدعاء للعودة إليه.' : 'أُزيل الطلب من المحفوظات.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تحديث المحفوظات');
    } finally {
      setBusy(null);
    }
  }

  async function report(request: DuaCloudRequest) {
    setBusy('report-' + request.publicId);
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/dua-box/requests/' + request.publicId + '/report',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            reason: reportReason,
            details: reportDetails.trim() || undefined,
          }),
        },
      );
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));
      setReportTarget(null);
      setReportDetails('');
      setMessage('وصل البلاغ إلى فريق الإشراف، شكراً لحرصك.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر إرسال البلاغ');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="dua-box-dashboard">
      <section className="dua-box-hero">
        <div>
          <span className="eyebrow">دعوات المجتمع بلا ضجيج</span>
          <h1>سحابة الدعاء</h1>
          <p>
            ادعُ لإخوانك، واحفظ الطلبات التي تريد الرجوع إليها. لا تعليقات ولا رسائل،
            والطلبات الخاصة لا تصل إلى هذه السحابة أبداً.
          </p>
          <Link className="button button--gold" href="/dua-box#new-dua">
            أضف طلب دعاء
          </Link>
        </div>
        <div className="dua-box-hero__seal" aria-hidden="true">
          <SaadIcon name="dua-cloud" size={50} />
          <span>دعوة بظهر الغيب</span>
        </div>
      </section>

      <section className="dua-box-stats" aria-label="ملخص سحابة الدعاء">
        <div><span>طلبات ظاهرة</span><strong>{numberLabel(feed.length)}</strong></div>
        <div><span>محفوظاتك</span><strong>{numberLabel(saved.length)}</strong></div>
        <div><span>دعوات المجتمع</span><strong>{numberLabel(prayerTotal)}</strong></div>
      </section>

      <section className="dua-feed">
        <div className="dua-box-heading">
          <div>
            <span className="eyebrow">اختر ما يناسبك</span>
            <h2>{view === 'cloud' ? 'طلبات الدعاء' : 'محفوظاتي'}</h2>
          </div>
          <span>{numberLabel(visible.length)} طلب</span>
        </div>

        <div className="my-duas-actions" aria-label="خيارات عرض سحابة الدعاء">
          <button
            className={view === 'cloud' ? '' : 'is-quiet'}
            onClick={() => setView('cloud')}
            type="button"
          >
            السحابة
          </button>
          <button
            className={view === 'saved' ? '' : 'is-quiet'}
            onClick={() => setView('saved')}
            type="button"
          >
            المحفوظات
          </button>
          <select
            aria-label="تصفية حسب نوع الدعاء"
            onChange={(event) => setCategory(event.target.value as CategoryFilter)}
            value={category}
          >
            {categories.map((value) => (
              <option key={value} value={value}>{categoryLabel(value)}</option>
            ))}
          </select>
        </div>

        {visible.length ? (
          <div className="dua-feed-grid">
            {visible.map((request) => (
              <article
                className={request.status === 'ANSWERED' ? 'dua-card is-answered' : 'dua-card'}
                key={request.publicId}
              >
                <div className="dua-card__meta">
                  <span>{categoryLabel(request.category)}</span>
                  <small>{dateLabel(request.createdAt)}</small>
                </div>
                <blockquote>{request.body}</blockquote>
                <div className="dua-card__author">
                  <strong>{request.author.displayName}</strong>
                  <span>{request.status === 'ANSWERED' ? 'استُجيب بحمد الله' : 'مفتوح للدعاء'}</span>
                </div>
                <div className="dua-card__actions">
                  {request.ownedByViewer ? (
                    <span className="dua-card__self">
                      هذا طلبك · {numberLabel(request.prayerCount)} دعوة
                    </span>
                  ) : (
                    <button
                      className={request.prayed ? 'is-prayed' : ''}
                      disabled={request.prayed || busy === 'pray-' + request.publicId}
                      onClick={() => pray(request)}
                      type="button"
                    >
                      {request.prayed ? 'دعوت له ✓' : 'دعوت له'}
                      <small>{numberLabel(request.prayerCount)}</small>
                    </button>
                  )}
                  <button
                    className={request.saved ? 'is-prayed' : ''}
                    disabled={busy === 'save-' + request.publicId}
                    onClick={() => toggleSave(request)}
                    type="button"
                  >
                    {request.saved ? 'محفوظ ✓' : 'حفظ'}
                  </button>
                  {!request.ownedByViewer ? (
                    <button
                      className="is-report"
                      onClick={() =>
                        setReportTarget((current) =>
                          current === request.publicId ? null : request.publicId,
                        )
                      }
                      type="button"
                    >
                      إبلاغ
                    </button>
                  ) : null}
                </div>

                {!request.ownedByViewer && reportTarget === request.publicId ? (
                  <div className="dua-report">
                    <label>
                      سبب البلاغ
                      <select
                        value={reportReason}
                        onChange={(event) => setReportReason(event.target.value as ReportReason)}
                      >
                        {reportReasons.map((reason) => (
                          <option key={reason} value={reason}>{reportReasonLabel(reason)}</option>
                        ))}
                      </select>
                    </label>
                    <textarea
                      maxLength={2000}
                      placeholder="تفاصيل اختيارية لفريق الإشراف"
                      rows={2}
                      value={reportDetails}
                      onChange={(event) => setReportDetails(event.target.value)}
                    />
                    <button
                      disabled={busy === 'report-' + request.publicId}
                      onClick={() => report(request)}
                      type="button"
                    >
                      إرسال البلاغ بأمان
                    </button>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        ) : (
          <div className="dua-box-empty">
            <SaadIcon name="dua-cloud" size={44} />
            <h3>{view === 'saved' ? 'لا توجد طلبات محفوظة' : 'لا توجد طلبات بهذا التصنيف'}</h3>
            <p>
              {view === 'saved'
                ? 'اضغط «حفظ» على أي طلب لتجده هنا لاحقاً.'
                : 'غيّر التصنيف أو عد لاحقاً لدعوات جديدة.'}
            </p>
          </div>
        )}
      </section>

      <section className="dua-box-safety">
        <SaadIcon name="security" size={25} />
        <div>
          <strong>السحابة تعرض الطلبات العامة فقط</strong>
          <p>
            الدعاء الخاص يبقى لصاحبه، والاسم المخفي لا يصل إلى المتصفحين،
            والحفظ خاص بحسابك ولا يظهر لصاحب الطلب.
          </p>
        </div>
      </section>

      <p className="dua-box-message" aria-live="polite">{message}</p>
    </div>
  );
}
