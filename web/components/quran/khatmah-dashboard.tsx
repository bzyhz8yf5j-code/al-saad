'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { csrfFetch } from '@/lib/csrf-fetch';

type KhatmahStatus = 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'CANCELLED';

type WirdPlan = {
  publicId: string;
  targetDate: string;
  isCompleted: boolean;
};

export type MemberKhatmah = {
  id: string;
  publicId: string;
  title: string | null;
  status: KhatmahStatus;
  startDate: string;
  targetEndDate: string | null;
  completedAt: string | null;
  currentSurah: number;
  currentAyah: number;
  currentPage: number;
  progressRate: number | string;
  wirdPlans: WirdPlan[];
};

const statusLabels: Record<KhatmahStatus, string> = {
  ACTIVE: 'نشطة',
  PAUSED: 'متوقفة',
  COMPLETED: 'مكتملة',
  CANCELLED: 'ملغاة',
};

function arabicNumber(value: number): string {
  return new Intl.NumberFormat('ar-IQ', { useGrouping: false }).format(value);
}

function dateLabel(value: string | null): string {
  if (!value) return 'من دون موعد محدد';
  return new Intl.DateTimeFormat('ar-IQ', {
    timeZone: 'Asia/Baghdad',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value));
}

function safeMessage(value: unknown): string {
  if (!value || typeof value !== 'object') return 'تعذر إكمال الطلب حالياً';
  const message = (value as { message?: unknown }).message;
  if (Array.isArray(message)) {
    return message.filter((item): item is string => typeof item === 'string').join('، ');
  }
  return typeof message === 'string' ? message : 'تعذر إكمال الطلب حالياً';
}

function normalized(khatmah: MemberKhatmah): MemberKhatmah {
  return { ...khatmah, wirdPlans: khatmah.wirdPlans ?? [] };
}

export function KhatmahDashboard({
  initialKhatmahs,
}: Readonly<{ initialKhatmahs: MemberKhatmah[] }>) {
  const [khatmahs, setKhatmahs] = useState(initialKhatmahs.map(normalized));
  const [title, setTitle] = useState('');
  const [targetEndDate, setTargetEndDate] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const activeKhatmah = useMemo(
    () => khatmahs.find((khatmah) => khatmah.status === 'ACTIVE') ?? null,
    [khatmahs],
  );
  const completedCount = khatmahs.filter((khatmah) => khatmah.status === 'COMPLETED').length;
  const activeProgress = activeKhatmah
    ? Math.min(100, Number(activeKhatmah.progressRate))
    : 0;
  const resumeHref = (activeKhatmah
    ? `/quran/${activeKhatmah.currentSurah}?ayah=${activeKhatmah.currentAyah}#ayah-${activeKhatmah.currentAyah}`
    : '/quran') as Route;

  async function createKhatmah(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy('create');
    setMessage('');
    try {
      const response = await csrfFetch('/api/quran/khatmahs', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...(title.trim() ? { title: title.trim() } : {}),
          ...(targetEndDate
            ? { targetEndDate: `${targetEndDate}T12:00:00.000Z` }
            : {}),
        }),
      });
      const payload = (await response.json()) as { data?: MemberKhatmah; message?: string };
      if (!response.ok || !payload.data) throw new Error(safeMessage(payload));
      const created = normalized(payload.data);
      setKhatmahs((current) => [
        created,
        ...current.map((item) =>
          item.status === 'ACTIVE' ? { ...item, status: 'PAUSED' as const } : item,
        ),
      ]);
      setTitle('');
      setTargetEndDate('');
      setMessage('تم إنشاء الختمة وربط ورد اليوم بها.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر إنشاء الختمة');
    } finally {
      setBusy(null);
    }
  }

  async function updateStatus(khatmah: MemberKhatmah, status: 'ACTIVE' | 'PAUSED' | 'CANCELLED') {
    if (
      status === 'CANCELLED' &&
      !window.confirm('هل تريد إلغاء هذه الختمة؟ لا يمكن استئنافها بعد الإلغاء.')
    ) {
      return;
    }

    setBusy(`status-${khatmah.id}`);
    setMessage('');
    try {
      const response = await csrfFetch(`/api/quran/khatmahs/${khatmah.id}/status`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const payload = (await response.json()) as { data?: MemberKhatmah; message?: string };
      if (!response.ok || !payload.data) throw new Error(safeMessage(payload));
      setKhatmahs((current) =>
        current.map((item) => {
          if (item.id === khatmah.id) return normalized(payload.data!);
          if (status === 'ACTIVE' && item.status === 'ACTIVE') {
            return { ...item, status: 'PAUSED' };
          }
          return item;
        }),
      );
      setMessage(
        status === 'ACTIVE'
          ? 'تم تفعيل الختمة وربط ورد اليوم بها.'
          : status === 'PAUSED'
            ? 'تم إيقاف الختمة مؤقتاً.'
            : 'تم إلغاء الختمة.',
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تحديث الختمة');
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <section className="khatmah-hero">
        <div>
          <span className="eyebrow">رحلتي مع القرآن</span>
          <h1>ختمة السعد</h1>
          <p>ختمة فردية هادئة تتقدم مع وردك اليومي وموضع قراءتك المحفوظ.</p>
          <div className="khatmah-hero__actions">
            <Link className="button button--primary" href={activeKhatmah ? '/wird' : '#new-khatmah'}>
              <SaadIcon name="wird" size={21} />
              {activeKhatmah ? 'افتح ورد اليوم' : 'ابدأ ختمة جديدة'}
            </Link>
            <Link className="button button--secondary" href={resumeHref}>
              <SaadIcon name="quran" size={21} />
              {activeKhatmah ? 'تابع من موضعك' : 'افتح المصحف'}
            </Link>
          </div>
        </div>

        <div className="khatmah-ring" style={{ '--khatmah-progress': `${activeProgress * 3.6}deg` } as CSSProperties}>
          <div>
            <strong>{arabicNumber(Math.round(activeProgress))}%</strong>
            <span>{activeKhatmah ? 'الختمة النشطة' : 'ابدأ رحلتك'}</span>
          </div>
        </div>
      </section>

      <section className="khatmah-summary" aria-label="ملخص الختمات">
        <article>
          <SaadIcon name="khatma" size={24} />
          <span>الختمات</span>
          <strong>{arabicNumber(khatmahs.length)}</strong>
        </article>
        <article>
          <SaadIcon name="achievements" size={24} />
          <span>المكتملة</span>
          <strong>{arabicNumber(completedCount)}</strong>
        </article>
        <article>
          <SaadIcon name="quran" size={24} />
          <span>الصفحة الحالية</span>
          <strong>{activeKhatmah ? arabicNumber(activeKhatmah.currentPage) : '—'}</strong>
        </article>
      </section>

      {activeKhatmah ? (
        <section className="khatmah-active" aria-label="الختمة النشطة">
          <div className="khatmah-active__heading">
            <div>
              <span className="khatmah-status is-active">الختمة النشطة</span>
              <h2>{activeKhatmah.title || 'ختمة القرآن'}</h2>
              <p>
                سورة رقم {arabicNumber(activeKhatmah.currentSurah)} · الآية{' '}
                {arabicNumber(activeKhatmah.currentAyah)} · الصفحة{' '}
                {arabicNumber(activeKhatmah.currentPage)}
              </p>
            </div>
            <span className="khatmah-target">
              الموعد المستهدف
              <strong>{dateLabel(activeKhatmah.targetEndDate)}</strong>
            </span>
          </div>
          <div className="khatmah-progress-bar">
            <span style={{ width: `${activeProgress}%` }} />
          </div>
          <div className="khatmah-active__footer">
            <span>{arabicNumber(Math.round(activeProgress))}% من المصحف</span>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => updateStatus(activeKhatmah, 'PAUSED')}
            >
              إيقاف مؤقت
            </button>
          </div>
        </section>
      ) : (
        <section className="khatmah-empty">
          <SaadIcon name="khatma" size={34} />
          <h2>لا توجد ختمة نشطة</h2>
          <p>أنشئ ختمتك الأولى أو استأنف إحدى الختمات المتوقفة.</p>
        </section>
      )}

      <section className="khatmah-grid">
        <form id="new-khatmah" className="khatmah-create" onSubmit={createKhatmah}>
          <span className="eyebrow">ختمة جديدة</span>
          <h2>ابدأ بنية طيبة</h2>
          <p>الختمة الجديدة تصبح نشطة، وتتوقف الختمة الحالية مؤقتاً من دون فقدان تقدمها.</p>

          <label>
            اسم الختمة
            <input
              maxLength={150}
              placeholder="مثال: ختمة هذا الشهر"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label>
            الموعد المستهدف (اختياري)
            <input
              type="date"
              value={targetEndDate}
              onChange={(event) => setTargetEndDate(event.target.value)}
            />
          </label>
          <button className="button button--primary" type="submit" disabled={busy !== null}>
            <SaadIcon name="khatma" size={21} />
            {busy === 'create' ? 'جارٍ الإنشاء…' : 'إنشاء الختمة'}
          </button>
        </form>

        <section className="khatmah-history" aria-label="سجل الختمات">
          <div className="khatmah-history__heading">
            <div>
              <span className="eyebrow">سجل الاستمرار</span>
              <h2>كل ختماتك</h2>
            </div>
            <span>{arabicNumber(khatmahs.length)} ختمة</span>
          </div>

          <div className="khatmah-list">
            {khatmahs.length ? (
              khatmahs.map((khatmah) => {
                const progress = Math.min(100, Number(khatmah.progressRate));
                const itemBusy = busy === `status-${khatmah.id}`;
                return (
                  <article className="khatmah-list-item" key={khatmah.id}>
                    <div className="khatmah-list-item__top">
                      <div>
                        <span className={`khatmah-status is-${khatmah.status.toLowerCase()}`}>
                          {statusLabels[khatmah.status]}
                        </span>
                        <h3>{khatmah.title || 'ختمة القرآن'}</h3>
                      </div>
                      <strong>{arabicNumber(Math.round(progress))}%</strong>
                    </div>
                    <div className="khatmah-mini-progress">
                      <span style={{ width: `${progress}%` }} />
                    </div>
                    <p>
                      الصفحة {arabicNumber(khatmah.currentPage)} · بدأت في{' '}
                      {dateLabel(khatmah.startDate)}
                    </p>
                    <div className="khatmah-list-item__actions">
                      {khatmah.status === 'PAUSED' ? (
                        <button
                          type="button"
                          disabled={busy !== null}
                          onClick={() => updateStatus(khatmah, 'ACTIVE')}
                        >
                          {itemBusy ? 'جارٍ التفعيل…' : 'استئناف'}
                        </button>
                      ) : null}
                      {khatmah.status === 'ACTIVE' ? (
                        <button
                          type="button"
                          disabled={busy !== null}
                          onClick={() => updateStatus(khatmah, 'PAUSED')}
                        >
                          {itemBusy ? 'جارٍ الإيقاف…' : 'إيقاف مؤقت'}
                        </button>
                      ) : null}
                      {khatmah.status === 'ACTIVE' || khatmah.status === 'PAUSED' ? (
                        <button
                          className="is-danger"
                          type="button"
                          disabled={busy !== null}
                          onClick={() => updateStatus(khatmah, 'CANCELLED')}
                        >
                          إلغاء
                        </button>
                      ) : null}
                    </div>
                  </article>
                );
              })
            ) : (
              <p className="khatmah-history__empty">تظهر ختماتك هنا بعد إنشاء أول ختمة.</p>
            )}
          </div>
        </section>
      </section>

      <p className="khatmah-message" aria-live="polite">{message}</p>
    </>
  );
}
