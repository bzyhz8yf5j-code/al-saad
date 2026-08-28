'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import type { PrayerSchedule } from '@/components/prayer/prayer-settings-form';
import type { DailyWird } from '@/components/quran/daily-wird-card';
import type { SavedVerse } from '@/components/quran/saved-verses-library';

type NoorTodayState = {
  dhikrDone: boolean;
  intention: string;
  goodDeedDone: boolean;
};

type Props = {
  initialSchedule: PrayerSchedule | null;
  initialWird: DailyWird | null;
  morningVerse: SavedVerse | null;
};

const EMPTY_STATE: NoorTodayState = {
  dhikrDone: false,
  intention: '',
  goodDeedDone: false,
};

function arabicNumber(value: number): string {
  return new Intl.NumberFormat('ar-IQ', { useGrouping: false }).format(value);
}

function baghdadDayKey(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Baghdad',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function readSavedState(key: string): NoorTodayState {
  try {
    const saved = window.localStorage.getItem(key);
    if (!saved) return EMPTY_STATE;
    const parsed = JSON.parse(saved) as Partial<NoorTodayState>;
    return {
      dhikrDone: parsed.dhikrDone === true,
      intention: typeof parsed.intention === 'string' ? parsed.intention.slice(0, 180) : '',
      goodDeedDone: parsed.goodDeedDone === true,
    };
  } catch {
    return EMPTY_STATE;
  }
}

function countdownLabel(iso: string, now: number | null): string {
  if (now === null) return 'جارٍ حساب الوقت المتبقي…';
  const remaining = new Date(iso).getTime() - now;
  if (remaining <= 0) return 'دخل وقت الفجر';
  const totalMinutes = Math.ceil(remaining / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (!hours) return 'باقٍ ' + arabicNumber(minutes) + ' دقيقة';
  return 'باقٍ ' + arabicNumber(hours) + ' س و' + arabicNumber(minutes) + ' د';
}

export function NoorTodayExperience({
  initialSchedule,
  initialWird,
  morningVerse,
}: Readonly<Props>) {
  const [now, setNow] = useState<number | null>(null);
  const [storageKey, setStorageKey] = useState('');
  const [dailyState, setDailyState] = useState<NoorTodayState>(EMPTY_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const hydrateTimer = window.setTimeout(() => {
      const key = 'al_saad_noor_today_v1:' + baghdadDayKey();
      setStorageKey(key);
      setDailyState(readSavedState(key));
      setNow(Date.now());
      setHydrated(true);
    }, 0);
    const clockTimer = window.setInterval(() => setNow(Date.now()), 30000);

    return () => {
      window.clearTimeout(hydrateTimer);
      window.clearInterval(clockTimer);
    };
  }, []);

  const nextFajr = useMemo(() => {
    const candidates =
      initialSchedule?.days
        .map((day) => ({
          date: day.date,
          timezone: day.timezone,
          time: day.times.FAJR,
        }))
        .filter((candidate) => candidate.time?.iso) ?? [];
    if (!candidates.length) return null;
    if (now === null) return candidates[0];
    return (
      candidates.find((candidate) => new Date(candidate.time.iso).getTime() > now) ??
      candidates[candidates.length - 1]
    );
  }, [initialSchedule, now]);

  const completedSteps = [
    dailyState.dhikrDone,
    dailyState.intention.trim().length > 0,
    initialWird?.isCompleted === true,
    dailyState.goodDeedDone,
  ].filter(Boolean).length;
  const progress = completedSteps * 25;

  function updateDailyState(patch: Partial<NoorTodayState>) {
    setDailyState((current) => {
      const next = { ...current, ...patch };
      if (storageKey) {
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // The experience remains usable when private browsing blocks storage.
        }
      }
      return next;
    });
  }

  const verseHref = morningVerse
    ? ('/quran/' +
        morningVerse.surahNumber +
        '?ayah=' +
        morningVerse.ayahNumber +
        '#ayah-' +
        morningVerse.ayahNumber) as Route
    : ('/verse' as Route);

  return (
    <div className="noor-today">
      <section className="noor-hero">
        <div>
          <span className="eyebrow">نافذة اليوم</span>
          <h1>نور اليوم</h1>
          <p>
            بداية هادئة تجمع الفجر والذكر والنية وورد القرآن، من دون ضغط أو
            منافسة.
          </p>
        </div>
        <div className="noor-progress-seal" aria-label={'إنجاز ' + completedSteps + ' من 4'}>
          <strong>{arabicNumber(completedSteps)}</strong>
          <span>من ٤ خطوات</span>
        </div>
      </section>

      <div className="noor-progress" aria-label={'تقدم نور اليوم ' + progress + '%'}>
        <div>
          <span>خطواتك الهادئة</span>
          <strong>{arabicNumber(progress)}٪</strong>
        </div>
        <div className="noor-progress__track">
          <span style={{ width: progress + '%' }} />
        </div>
      </div>

      <section className="fajr-experience" id="fajr-al-saad">
        <div className="fajr-experience__heading">
          <div>
            <span className="eyebrow">داخل نور اليوم</span>
            <h2>فجر السعد</h2>
            <p>افتح صباحك بوقتٍ واضح وخطوات قليلة تبقى لك وحدك.</p>
          </div>
          <SaadIcon name="fajr" size={38} />
        </div>

        <div className="fajr-time-card">
          <div>
            <span>موعد الفجر القادم</span>
            <strong>{nextFajr?.time.local ?? 'لم تُضبط المواقيت بعد'}</strong>
            <p>
              {nextFajr
                ? countdownLabel(nextFajr.time.iso, now)
                : 'اختر مدينتك ليظهر موعد الفجر بدقة.'}
            </p>
          </div>
          <div className="fajr-time-card__meta">
            <span>{nextFajr?.date ?? '—'}</span>
            <small>{nextFajr?.timezone ?? 'حسب إعدادات محراب السعد'}</small>
            <Link href="/mihrab">ضبط المدينة والمواقيت</Link>
          </div>
        </div>

        <div className="noor-grid">
          <article className={'noor-step' + (dailyState.dhikrDone ? ' is-complete' : '')}>
            <div className="noor-step__heading">
              <SaadIcon name="fajr" size={23} />
              <span>ذكر الصباح</span>
            </div>
            <h3>سبحان الله وبحمده</h3>
            <p>لحظة ذكر خفيفة تبدأ بها يومك بهدوء.</p>
            <button
              type="button"
              disabled={!hydrated}
              onClick={() => updateDailyState({ dhikrDone: !dailyState.dhikrDone })}
            >
              {dailyState.dhikrDone ? 'تم ذكر الصباح' : 'أتممت ذكر الصباح'}
            </button>
          </article>

          <article className="noor-step noor-step--intention">
            <div className="noor-step__heading">
              <SaadIcon name="today" size={23} />
              <span>نية اليوم</span>
            </div>
            <h3>ما النية التي تحملها اليوم؟</h3>
            <textarea
              aria-label="نية اليوم الخاصة"
              disabled={!hydrated}
              maxLength={180}
              rows={3}
              placeholder="مثال: أن أرفق بمن حولي وأحفظ وردي"
              value={dailyState.intention}
              onChange={(event) => updateDailyState({ intention: event.target.value })}
            />
            <small>خاصة بك وتبقى محفوظة على هذا الجهاز فقط.</small>
          </article>

          <article className={'noor-step' + (initialWird?.isCompleted ? ' is-complete' : '')}>
            <div className="noor-step__heading">
              <SaadIcon name="wird" size={23} />
              <span>ورد القرآن</span>
            </div>
            <h3>
              {initialWird
                ? 'صفحة ' + arabicNumber(initialWird.pageNumber) + ' تنتظرك'
                : 'ورد اليوم يحتاج إعادة تحميل'}
            </h3>
            <p>
              {initialWird
                ? 'من سورة ' +
                  initialWird.from.surahNameAr +
                  '، الآية ' +
                  arabicNumber(initialWird.from.ayahNumber)
                : 'بيانات حسابك محفوظة ويمكنك فتح صفحة الورد.'}
            </p>
            <Link href="/wird">
              {initialWird?.isCompleted ? 'راجع ورد اليوم' : 'اذهب إلى ورد اليوم'}
            </Link>
          </article>

          <article className={'noor-step' + (dailyState.goodDeedDone ? ' is-complete' : '')}>
            <div className="noor-step__heading">
              <SaadIcon name="seed" size={23} />
              <span>عمل خير بسيط</span>
            </div>
            <h3>أثر صغير يكفي</h3>
            <p>رسالة لصلة رحم، مساعدة خفيفة، أو كلمة طيبة لمن حولك.</p>
            <button
              type="button"
              disabled={!hydrated}
              onClick={() =>
                updateDailyState({ goodDeedDone: !dailyState.goodDeedDone })
              }
            >
              {dailyState.goodDeedDone ? 'تم عمل الخير' : 'أنجزت عملاً طيباً'}
            </button>
          </article>
        </div>
      </section>

      <section className="morning-verse">
        <div>
          <span className="eyebrow">آيتك القريبة هذا الصباح</span>
          {morningVerse ? (
            <>
              <blockquote>{morningVerse.ayah.uthmaniText}</blockquote>
              <p>
                سورة {morningVerse.ayah.surah.nameAr} · الآية{' '}
                {arabicNumber(morningVerse.ayahNumber)}
              </p>
            </>
          ) : (
            <>
              <h2>اختر آية ترافق صباحك</h2>
              <p>
                احفظ آية من المصحف، وستظهر هنا من محفوظاتك الموثقة من دون
                اختيار عشوائي للنص القرآني.
              </p>
            </>
          )}
        </div>
        <Link className="button button--secondary" href={verseHref}>
          {morningVerse ? 'فتح الآية في المصحف' : 'اختيار آية محفوظة'}
        </Link>
      </section>

      <section className="noor-calm-message">
        <SaadIcon name="pause" size={26} />
        <div>
          <span>رسالة هادئة</span>
          <strong>ليس المطلوب أن تنجز كل شيء؛ خطوة صادقة تكفي لهذا اليوم.</strong>
        </div>
      </section>
    </div>
  );
}
