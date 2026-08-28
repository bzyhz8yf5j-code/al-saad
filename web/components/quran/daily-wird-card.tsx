'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { csrfFetch } from '@/lib/csrf-fetch';

export type DailyWird = {
  publicId: string;
  targetDate: string;
  unit: 'PAGE';
  targetAmount: number;
  completedAmount: number;
  isCompleted: boolean;
  completedAt: string | null;
  pageNumber: number;
  juzNumber: number;
  from: {
    surahNumber: number;
    surahNameAr: string;
    ayahNumber: number;
  };
  to: {
    surahNumber: number;
    surahNameAr: string;
    ayahNumber: number;
  };
};

function arabicNumber(value: number): string {
  return new Intl.NumberFormat('ar-IQ', { useGrouping: false }).format(value);
}

function safeMessage(value: unknown): string {
  if (!value || typeof value !== 'object') return 'تعذر إكمال الطلب حالياً';
  const message = (value as { message?: unknown }).message;
  return typeof message === 'string' ? message : 'تعذر إكمال الطلب حالياً';
}

export function DailyWirdCard({ initialWird }: Readonly<{ initialWird: DailyWird }>) {
  const [wird, setWird] = useState(initialWird);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const progress = Math.min(100, Math.round((wird.completedAmount / wird.targetAmount) * 100));
  const readingHref = `/quran/${wird.from.surahNumber}?ayah=${wird.from.ayahNumber}#ayah-${wird.from.ayahNumber}` as Route;
  const dateLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('ar-IQ', {
        timeZone: 'Asia/Baghdad',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date(wird.targetDate)),
    [wird.targetDate],
  );
  const surahLabel =
    wird.from.surahNumber === wird.to.surahNumber
      ? `سورة ${wird.from.surahNameAr}`
      : `من سورة ${wird.from.surahNameAr} إلى سورة ${wird.to.surahNameAr}`;

  async function completeWird() {
    setBusy(true);
    setMessage('');
    try {
      const response = await csrfFetch('/api/quran/wird/today/complete', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      const payload = (await response.json()) as { data?: DailyWird; message?: string };
      if (!response.ok || !payload.data) throw new Error(safeMessage(payload));
      setWird(payload.data);
      setMessage('تقبّل الله؛ تم حفظ إنجاز ورد اليوم.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر حفظ إنجاز الورد');
    } finally {
      setBusy(false);
    }
  }

  async function shareAchievement() {
    const text = `أكملت ورد اليوم في السعد: ${surahLabel}، الصفحة ${arabicNumber(wird.pageNumber)}.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'ورد اليوم في السعد', text });
      } else {
        await navigator.clipboard.writeText(text);
        setMessage('نُسخ نص الإنجاز ويمكنك مشاركته الآن.');
      }
    } catch {
      setMessage('تعذرت المشاركة؛ جرّب مرة أخرى.');
    }
  }

  return (
    <>
      <section className="wird-hero">
        <div>
          <span className="eyebrow">وردك اليومي</span>
          <h1>خطوة واحدة بهدوء</h1>
          <p>{dateLabel}</p>
        </div>
        <div className={`wird-completion-badge${wird.isCompleted ? ' is-complete' : ''}`}>
          <SaadIcon name={wird.isCompleted ? 'achievements' : 'wird'} size={22} />
          {wird.isCompleted ? 'تم ورد اليوم' : 'ورد اليوم جاهز'}
        </div>
      </section>

      <section className="wird-card" aria-label="ورد القرآن لليوم">
        <div className="wird-card__heading">
          <div>
            <span className="eyebrow">ورد اليوم</span>
            <h2>{surahLabel}</h2>
            <p>
              من الآية {arabicNumber(wird.from.ayahNumber)} إلى الآية{' '}
              {arabicNumber(wird.to.ayahNumber)}
            </p>
          </div>
          <div className="wird-page-seal">
            <span>الصفحة</span>
            <strong>{arabicNumber(wird.pageNumber)}</strong>
            <small>الجزء {arabicNumber(wird.juzNumber)}</small>
          </div>
        </div>

        <div className="wird-progress">
          <div className="wird-progress__labels">
            <span>تقدّم اليوم</span>
            <strong>
              {arabicNumber(wird.completedAmount)} من {arabicNumber(wird.targetAmount)} صفحة
            </strong>
          </div>
          <div className="wird-progress__track" aria-label={`نسبة الإنجاز ${progress}%`}>
            <span style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="wird-card__primary-actions">
          <Link className="button button--primary" href={readingHref}>
            <SaadIcon name="quran" size={21} />
            {wird.isCompleted ? 'راجع ورد اليوم' : 'ابدأ التلاوة'}
          </Link>
          <button
            className="button button--secondary"
            type="button"
            disabled={busy || wird.isCompleted}
            onClick={completeWird}
          >
            <SaadIcon name="achievements" size={21} />
            {busy ? 'جارٍ الحفظ…' : wird.isCompleted ? 'تم الإنجاز' : 'أكملت ورد اليوم'}
          </button>
        </div>

        <div className="wird-actions" aria-label="خيارات ورد اليوم">
          <Link href={readingHref}>
            <SaadIcon name="quran" size={22} />
            <span>تلاوة</span>
          </Link>
          <button type="button" disabled title="يُفعّل بعد اعتماد مصدر صوت موثوق">
            <SaadIcon name="wird" size={22} />
            <span>استماع</span>
            <small>قريباً</small>
          </button>
          <Link href={readingHref}>
            <SaadIcon name="verse" size={22} />
            <span>حفظ</span>
          </Link>
          <button type="button" disabled={!wird.isCompleted} onClick={shareAchievement}>
            <SaadIcon name="seed" size={22} />
            <span>شارك إنجازك</span>
          </button>
        </div>

        <p className="wird-status" aria-live="polite">
          {message ||
            (wird.isCompleted
              ? 'حُفظ إنجازك، وسيظهر لك غداً الموضع التالي.'
              : 'عند إكمال الصفحة اضغط «أكملت ورد اليوم» لحفظ تقدّمك.')}
        </p>
      </section>
    </>
  );
}
