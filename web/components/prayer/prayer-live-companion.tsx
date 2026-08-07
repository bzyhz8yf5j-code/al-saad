'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { PrayerName, PrayerSchedule } from '@/components/prayer/prayer-settings-form';

const OFFLINE_CACHE_KEY = 'al_saad_prayer_schedule_v1';
const REFRESH_INTERVAL_MS = 15 * 60 * 1000;

const prayerLabels: Record<PrayerName, string> = {
  FAJR: 'الفجر',
  SUNRISE: 'الشروق',
  DHUHR: 'الظهر',
  ASR: 'العصر',
  MAGHRIB: 'المغرب',
  ISHA: 'العشاء',
  NIGHT_PRAYER: 'قيام الليل',
};

function unwrapData<T>(value: unknown): T | null {
  if (!value || typeof value !== 'object') return null;
  if (Object.prototype.hasOwnProperty.call(value, 'data')) {
    return (value as { data: T }).data;
  }
  return value as T;
}

function cachedSchedule(): PrayerSchedule | null {
  try {
    const raw = window.localStorage.getItem(OFFLINE_CACHE_KEY);
    return raw ? (JSON.parse(raw) as PrayerSchedule) : null;
  } catch {
    return null;
  }
}

function twoDigits(value: number): string {
  return String(Math.max(0, value)).padStart(2, '0');
}

function countdown(target: string | undefined, now: number): string {
  if (!target) return '—';
  const remaining = Math.max(0, Date.parse(target) - now);
  const seconds = Math.floor(remaining / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  return `${twoDigits(hours)}:${twoDigits(minutes)}:${twoDigits(rest)}`;
}

function updateTime(value: string | undefined): string {
  if (!value) return 'غير متوفر';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'غير متوفر';
  return new Intl.DateTimeFormat('ar-IQ', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed);
}

interface Props {
  initialSchedule: PrayerSchedule | null;
}

export function PrayerLiveCompanion({ initialSchedule }: Props) {
  const [schedule, setSchedule] = useState(initialSchedule);
  const [now, setNow] = useState(() => Date.now());
  const [online, setOnline] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('');

  const refresh = useCallback(async (announce = false) => {
    if (!navigator.onLine) {
      setOnline(false);
      const cached = cachedSchedule();
      if (cached) setSchedule(cached);
      if (announce) setMessage('أنت غير متصل؛ تم عرض آخر جدول محفوظ على الجهاز.');
      return;
    }

    setRefreshing(true);
    try {
      const response = await fetch('/api/prayer/schedule?days=7', {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      const body = (await response.json().catch(() => null)) as unknown;
      const next = response.ok ? unwrapData<PrayerSchedule>(body) : null;
      if (!next) throw new Error('تعذر تحديث جدول الصلاة');
      setSchedule(next);
      window.localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(next));
      setOnline(true);
      if (announce) setMessage('تم تحديث المواقيت بعد عودة الاتصال.');
    } catch {
      const cached = cachedSchedule();
      if (cached) setSchedule(cached);
      if (announce) setMessage('تعذر الاتصال؛ استمر عرض آخر جدول محفوظ.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    setOnline(navigator.onLine);
    if (!initialSchedule) {
      const cached = cachedSchedule();
      if (cached) setSchedule(cached);
    }

    const clock = window.setInterval(() => setNow(Date.now()), 1000);
    const periodic = window.setInterval(() => void refresh(false), REFRESH_INTERVAL_MS);
    const handleOnline = () => {
      setOnline(true);
      void refresh(true);
    };
    const handleOffline = () => {
      setOnline(false);
      setMessage('انقطع الاتصال؛ المواقيت المعروضة من النسخة المحفوظة.');
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') void refresh(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(clock);
      window.clearInterval(periodic);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [initialSchedule, refresh]);

  useEffect(() => {
    const iso = schedule?.nextPrayer?.iso;
    if (!iso) return;
    const delay = Date.parse(iso) - Date.now() + 1500;
    if (delay <= 0 || delay > 24 * 60 * 60 * 1000) return;
    const timer = window.setTimeout(() => void refresh(false), delay);
    return () => window.clearTimeout(timer);
  }, [refresh, schedule?.nextPrayer?.iso]);

  const remaining = useMemo(
    () => countdown(schedule?.nextPrayer?.iso, now),
    [now, schedule?.nextPrayer?.iso],
  );

  const expired = Boolean(
    schedule?.nextPrayer?.iso && Date.parse(schedule.nextPrayer.iso) <= now,
  );

  return (
    <section className="prayer-live-card" aria-live="polite">
      <div className="prayer-live-card__heading">
        <div>
          <span className="eyebrow">نافذة اليوم</span>
          <h2>الصلاة القادمة</h2>
        </div>
        <span className={`connection-badge ${online ? 'is-online' : 'is-offline'}`}>
          {online ? 'متصل' : 'وضع خفيف'}
        </span>
      </div>

      <div className="prayer-live-card__content">
        <div>
          <strong>
            {schedule?.nextPrayer
              ? prayerLabels[schedule.nextPrayer.prayer]
              : 'لا توجد صلاة قادمة ضمن الجدول'}
          </strong>
          <span>{schedule?.nextPrayer?.local ?? '—'}</span>
        </div>
        <div className="prayer-countdown" aria-label="الوقت المتبقي">
          <small>{expired ? 'يتم الانتقال للصلاة التالية' : 'الوقت المتبقي'}</small>
          <b>{remaining}</b>
        </div>
      </div>

      <div className="prayer-live-card__footer">
        <small>
          آخر تحديث: {updateTime(schedule?.generatedAt)} · محفوظ حتى{' '}
          {schedule?.offlineCacheUntil ?? '—'}
        </small>
        <button
          className="button button--ghost"
          type="button"
          disabled={refreshing}
          onClick={() => void refresh(true)}
        >
          {refreshing ? 'جارٍ التحديث…' : 'تحديث الآن'}
        </button>
      </div>

      {message && <p className="form-message" role="status">{message}</p>}
    </section>
  );
}
