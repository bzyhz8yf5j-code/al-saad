'use client';

import { useMemo, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { csrfFetch } from '@/lib/csrf-fetch';

export type DuaCategory =
  | 'GENERAL'
  | 'HEALTH'
  | 'RELIEF'
  | 'FAMILY'
  | 'GUIDANCE'
  | 'PROVISION'
  | 'OTHER';
export type DuaVisibility = 'MEMBERS' | 'PRIVATE';
export type DuaStatus = 'OPEN' | 'ANSWERED' | 'CLOSED' | 'REMOVED';

export type DuaRequest = {
  publicId: string;
  ownedByViewer: boolean;
  category: DuaCategory;
  visibility: DuaVisibility;
  body: string;
  isAnonymous: boolean;
  status: DuaStatus;
  author: {
    displayName: string;
    anonymous: boolean;
  };
  prayed: boolean;
  prayerCount: number;
  answeredAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

type ReportReason =
  | 'SPAM'
  | 'HARASSMENT'
  | 'HATE_OR_ABUSE'
  | 'INAPPROPRIATE_CONTENT'
  | 'SCAM_OR_FRAUD'
  | 'PRIVACY_VIOLATION'
  | 'OTHER';

type Props = {
  initialFeed: DuaRequest[];
  initialMine: DuaRequest[];
};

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
    return message
      .filter((item): item is string => typeof item === 'string')
      .join('، ');
  }
  return typeof message === 'string'
    ? message
    : 'تعذر إكمال الطلب حالياً';
}

function categoryLabel(category: DuaCategory): string {
  const labels: Record<DuaCategory, string> = {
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

function statusLabel(status: DuaStatus): string {
  if (status === 'ANSWERED') return 'استُجيب بحمد الله';
  if (status === 'CLOSED') return 'مغلق';
  if (status === 'REMOVED') return 'قيد الإشراف';
  return 'مفتوح للدعاء';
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

export function DuaBoxDashboard({
  initialFeed,
  initialMine,
}: Readonly<Props>) {
  const [feed, setFeed] = useState(initialFeed);
  const [mine, setMine] = useState(initialMine);
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<DuaCategory>('GENERAL');
  const [visibility, setVisibility] =
    useState<DuaVisibility>('MEMBERS');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [reportTarget, setReportTarget] = useState<string | null>(null);
  const [reportReason, setReportReason] =
    useState<ReportReason>('INAPPROPRIATE_CONTENT');
  const [reportDetails, setReportDetails] = useState('');

  const totalPrayers = useMemo(
    () => mine.reduce((total, request) => total + request.prayerCount, 0),
    [mine],
  );
  const privateCount = useMemo(
    () => mine.filter((request) => request.visibility === 'PRIVATE').length,
    [mine],
  );

  async function load(path: 'feed' | 'mine') {
    const response = await fetch('/api/dua-box/' + path, {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    const payload = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) throw new Error(safeMessage(payload));
    return unwrapData<DuaRequest[]>(payload) ?? [];
  }

  async function refresh() {
    const [nextFeed, nextMine] = await Promise.all([
      load('feed'),
      load('mine'),
    ]);
    setFeed(nextFeed);
    setMine(nextMine);
  }

  async function createRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanBody = body.trim();
    if (cleanBody.length < 5) {
      setMessage('اكتب طلباً واضحاً من خمس حروف على الأقل.');
      return;
    }

    setBusy('create');
    setMessage('');
    try {
      const response = await csrfFetch('/api/dua-box/requests', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          body: cleanBody,
          category,
          visibility,
          isAnonymous: visibility === 'MEMBERS' && isAnonymous,
        }),
      });
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));
      await refresh();
      setBody('');
      setMessage(
        visibility === 'PRIVATE'
          ? 'تم حفظ الدعاء بشكل خاص ولا يراه سواك.'
          : 'تم نشر طلب الدعاء لأعضاء السعد.',
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'تعذر إضافة طلب الدعاء',
      );
    } finally {
      setBusy(null);
    }
  }

  async function pray(request: DuaRequest) {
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
      setFeed((current) =>
        current.map((item) =>
          item.publicId === request.publicId
            ? {
                ...item,
                prayed: true,
                prayerCount: result?.prayerCount ?? item.prayerCount,
              }
            : item,
        ),
      );
      setMessage('جعل الله دعاءك نوراً وخيراً.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تسجيل الدعاء');
    } finally {
      setBusy(null);
    }
  }

  async function updateStatus(request: DuaRequest, status: DuaStatus) {
    setBusy('status-' + request.publicId);
    setMessage('');
    try {
      const response = await csrfFetch(
        '/api/dua-box/requests/' + request.publicId + '/status',
        {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ status }),
        },
      );
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(safeMessage(payload));
      await refresh();
      setMessage(
        status === 'ANSWERED'
          ? 'الحمد لله، تم تعليم الطلب بأنه مستجاب.'
          : status === 'CLOSED'
            ? 'تم إغلاق الطلب.'
            : 'أُعيد فتح الطلب للدعاء.',
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تحديث الطلب');
    } finally {
      setBusy(null);
    }
  }

  async function report(request: DuaRequest) {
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
          <span className="eyebrow">دعاء بخصوصية واختيار واضح</span>
          <h1>الدعاء</h1>
          <p>
            اكتب ما في قلبك، وقرّر إن كان يبقى لك وحدك أو يظهر للأعضاء.
            لا تعليقات ولا رسائل؛ دعاء هادئ فقط.
          </p>
          <nav className="dua-box-tabs" aria-label="أقسام الدعاء">
            <a className="button button--glass" href="#dua-feed">سحابة الدعاء</a>
            <a className="button button--gold" href="#new-dua">أضف دعاء</a>
            <a className="button button--glass" href="#my-duas">دعواتي</a>
          </nav>
        </div>
        <div className="dua-box-hero__seal" aria-hidden="true">
          <SaadIcon name="dua-box" size={46} />
          <span>اللهم آمين</span>
        </div>
      </section>

      <section className="dua-box-stats" aria-label="ملخص الدعاء">
        <div><span>طلباتك</span><strong>{numberLabel(mine.length)}</strong></div>
        <div><span>طلبات خاصة</span><strong>{numberLabel(privateCount)}</strong></div>
        <div><span>دعوات وصلت</span><strong>{numberLabel(totalPrayers)}</strong></div>
      </section>

      <section className="dua-box-create" id="new-dua">
        <div>
          <span className="eyebrow">طلب جديد</span>
          <h2>اختر مستوى الخصوصية قبل النشر</h2>
          <p>
            الخاص لا يظهر في السحابة أبداً. والعام لا يعرض اسمك إذا اخترت
            «فاعل خير».
          </p>
        </div>
        <form onSubmit={createRequest}>
          <label htmlFor="dua-body">طلب الدعاء</label>
          <textarea
            id="dua-body"
            maxLength={1000}
            minLength={5}
            placeholder="مثال: ادعوا لي بالتيسير والطمأنينة"
            rows={5}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
          <div className="dua-box-form-grid">
            <label>
              التصنيف
              <select
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as DuaCategory)
                }
              >
                {(
                  [
                    'GENERAL',
                    'HEALTH',
                    'RELIEF',
                    'FAMILY',
                    'GUIDANCE',
                    'PROVISION',
                    'OTHER',
                  ] as DuaCategory[]
                ).map((value) => (
                  <option key={value} value={value}>
                    {categoryLabel(value)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              الخصوصية
              <select
                value={visibility}
                onChange={(event) => {
                  const next = event.target.value as DuaVisibility;
                  setVisibility(next);
                  if (next === 'PRIVATE') setIsAnonymous(false);
                }}
              >
                <option value="MEMBERS">يظهر لأعضاء السعد</option>
                <option value="PRIVATE">خاص بي فقط</option>
              </select>
            </label>
          </div>
          <label className="dua-box-check">
            <input
              type="checkbox"
              checked={isAnonymous}
              disabled={visibility === 'PRIVATE'}
              onChange={(event) => setIsAnonymous(event.target.checked)}
            />
            <span>
              انشر باسم «فاعل خير»
              <small>لن يظهر اسم الحساب مع الطلب.</small>
            </span>
          </label>
          <button
            className="button button--primary"
            disabled={busy === 'create' || body.trim().length < 5}
            type="submit"
          >
            {busy === 'create'
              ? 'جارٍ حفظ الطلب…'
              : visibility === 'PRIVATE'
                ? 'احفظه بشكل خاص'
                : 'انشر طلب الدعاء'}
          </button>
        </form>
      </section>

      <section className="dua-feed" id="dua-feed">
        <div className="dua-box-heading">
          <div>
            <span className="eyebrow">دعوات المجتمع</span>
            <h2>سحابة الدعاء</h2>
          </div>
          <span>{numberLabel(feed.length)} طلب</span>
        </div>
        {feed.length ? (
          <div className="dua-feed-grid">
            {feed.map((request) => (
              <article
                className={
                  request.status === 'ANSWERED'
                    ? 'dua-card is-answered'
                    : 'dua-card'
                }
                key={request.publicId}
              >
                <div className="dua-card__meta">
                  <span>{categoryLabel(request.category)}</span>
                  <small>{dateLabel(request.createdAt)}</small>
                </div>
                <blockquote>{request.body}</blockquote>
                <div className="dua-card__author">
                  <strong>{request.author.displayName}</strong>
                  <span>{statusLabel(request.status)}</span>
                </div>
                <div className="dua-card__actions">
                  {request.ownedByViewer ? (
                    <span className="dua-card__self">
                      هذا طلبك · {numberLabel(request.prayerCount)} دعوة
                    </span>
                  ) : (
                    <>
                      <button
                        className={request.prayed ? 'is-prayed' : ''}
                        disabled={
                          request.prayed ||
                          busy === 'pray-' + request.publicId
                        }
                        onClick={() => pray(request)}
                        type="button"
                      >
                        {request.prayed ? 'دعوت له ✓' : 'دعوت له'}
                        <small>{numberLabel(request.prayerCount)}</small>
                      </button>
                      <button
                        className="is-report"
                        onClick={() =>
                          setReportTarget((current) =>
                            current === request.publicId
                              ? null
                              : request.publicId,
                          )
                        }
                        type="button"
                      >
                        إبلاغ
                      </button>
                    </>
                  )}
                </div>
                {!request.ownedByViewer &&
                reportTarget === request.publicId ? (
                  <div className="dua-report">
                    <label>
                      سبب البلاغ
                      <select
                        value={reportReason}
                        onChange={(event) =>
                          setReportReason(
                            event.target.value as ReportReason,
                          )
                        }
                      >
                        {(
                          [
                            'SPAM',
                            'HARASSMENT',
                            'HATE_OR_ABUSE',
                            'INAPPROPRIATE_CONTENT',
                            'SCAM_OR_FRAUD',
                            'PRIVACY_VIOLATION',
                            'OTHER',
                          ] as ReportReason[]
                        ).map((reason) => (
                          <option key={reason} value={reason}>
                            {reportReasonLabel(reason)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <textarea
                      maxLength={2000}
                      placeholder="تفاصيل اختيارية لفريق الإشراف"
                      rows={2}
                      value={reportDetails}
                      onChange={(event) =>
                        setReportDetails(event.target.value)
                      }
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
            <SaadIcon name="dua-box" size={42} />
            <h3>لا توجد طلبات عامة حالياً</h3>
            <p>كن أول من يفتح باب الدعاء بكلمات طيبة.</p>
          </div>
        )}
      </section>

      <section className="my-duas" id="my-duas">
        <div className="dua-box-heading">
          <div>
            <span className="eyebrow">تحت سيطرتك</span>
            <h2>دعواتي</h2>
          </div>
          <span>{numberLabel(mine.length)} طلب</span>
        </div>
        {mine.length ? (
          <div className="my-duas-list">
            {mine.map((request) => (
              <article key={request.publicId}>
                <div>
                  <span>
                    {request.visibility === 'PRIVATE'
                      ? 'خاص بي فقط'
                      : request.isAnonymous
                        ? 'عام باسم فاعل خير'
                        : 'عام باسمي'}
                  </span>
                  <small>{statusLabel(request.status)}</small>
                </div>
                <p>{request.body}</p>
                <div className="my-duas-actions">
                  {request.status !== 'REMOVED' &&
                  request.status !== 'ANSWERED' ? (
                    <button
                      disabled={
                        busy === 'status-' + request.publicId
                      }
                      onClick={() => updateStatus(request, 'ANSWERED')}
                      type="button"
                    >
                      استُجيب بحمد الله
                    </button>
                  ) : null}
                  {request.status === 'CLOSED' ||
                  request.status === 'ANSWERED' ? (
                    <button
                      disabled={
                        busy === 'status-' + request.publicId
                      }
                      onClick={() => updateStatus(request, 'OPEN')}
                      type="button"
                    >
                      إعادة الفتح
                    </button>
                  ) : null}
                  {request.status === 'OPEN' ? (
                    <button
                      className="is-quiet"
                      disabled={
                        busy === 'status-' + request.publicId
                      }
                      onClick={() => updateStatus(request, 'CLOSED')}
                      type="button"
                    >
                      إغلاق الطلب
                    </button>
                  ) : null}
                  <span>
                    {numberLabel(request.prayerCount)} دعوة
                  </span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="dua-box-empty dua-box-empty--compact">
            <strong>لم تضف طلب دعاء بعد</strong>
            <p>يمكنك البدء بطلب خاص لا يراه أحد.</p>
          </div>
        )}
      </section>

      <section className="dua-box-safety">
        <SaadIcon name="security" size={25} />
        <div>
          <strong>خصوصيتك تُفرض من الخادم</strong>
          <p>
            الطلب الخاص لا يصل إلى سحابة الدعاء، والاسم المخفي لا يُرسل
            للمتصفحين. البلاغات تذهب إلى فريق الإشراف فقط.
          </p>
        </div>
      </section>

      <p className="dua-box-message" aria-live="polite">{message}</p>
    </div>
  );
}
