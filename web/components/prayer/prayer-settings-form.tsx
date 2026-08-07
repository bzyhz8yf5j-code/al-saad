'use client';

import { useState } from 'react';

export type PrayerName =
  | 'FAJR'
  | 'SUNRISE'
  | 'DHUHR'
  | 'ASR'
  | 'MAGHRIB'
  | 'ISHA'
  | 'NIGHT_PRAYER';

export interface PrayerSettings {
  locationMode: 'CITY' | 'DEVICE';
  city: string | null;
  countryCode: string;
  latitude: number | null;
  longitude: number | null;
  timezone: string;
  locationConsent: boolean;
  calculationMethod:
    | 'IRAQ_DEFAULT'
    | 'MUSLIM_WORLD_LEAGUE'
    | 'UMM_AL_QURA'
    | 'EGYPTIAN'
    | 'KARACHI'
    | 'DUBAI'
    | 'QATAR'
    | 'KUWAIT'
    | 'SINGAPORE'
    | 'TURKEY'
    | 'MOONSIGHTING_COMMITTEE';
  madhab: 'STANDARD' | 'HANAFI';
  alertMode: 'AT_TIME' | 'BEFORE' | 'BOTH';
  minutesBefore: number;
  soundMode: 'GENTLE' | 'ADHAN';
  respectQuietHours: boolean;
  fajrEnabled: boolean;
  dhuhrEnabled: boolean;
  asrEnabled: boolean;
  maghribEnabled: boolean;
  ishaEnabled: boolean;
  sunriseEnabled: boolean;
  nightPrayerEnabled: boolean;
  calculationVersion: string;
}

interface ScheduleTime {
  iso: string;
  local: string;
}

interface PrayerDay {
  date: string;
  timezone: string;
  calculationMethod: PrayerSettings['calculationMethod'];
  calculationVersion: string;
  times: Record<PrayerName, ScheduleTime>;
}

export interface PrayerSchedule {
  generatedAt: string;
  offlineCacheUntil: string;
  nextPrayer: ({ prayer: PrayerName; date: string } & ScheduleTime) | null;
  days: PrayerDay[];
}

interface Props {
  initialSettings: PrayerSettings;
  initialSchedule: PrayerSchedule | null;
}

const OFFLINE_CACHE_KEY = 'al_saad_prayer_schedule_v1';

const prayerLabels: Record<PrayerName, string> = {
  FAJR: 'الفجر',
  SUNRISE: 'الشروق',
  DHUHR: 'الظهر',
  ASR: 'العصر',
  MAGHRIB: 'المغرب',
  ISHA: 'العشاء',
  NIGHT_PRAYER: 'قيام الليل',
};

const alertPrayerFields = [
  ['fajrEnabled', 'الفجر'],
  ['dhuhrEnabled', 'الظهر'],
  ['asrEnabled', 'العصر'],
  ['maghribEnabled', 'المغرب'],
  ['ishaEnabled', 'العشاء'],
] as const;

const displayOrder: PrayerName[] = [
  'FAJR',
  'SUNRISE',
  'DHUHR',
  'ASR',
  'MAGHRIB',
  'ISHA',
];

const cities = [
  'بغداد',
  'الرمادي',
  'الفلوجة',
  'الموصل',
  'أربيل',
  'كركوك',
  'النجف',
  'كربلاء',
  'البصرة',
  'السليمانية',
  'الناصرية',
  'الحلة',
];

function unwrapData<T>(value: unknown): T | null {
  if (!value || typeof value !== 'object') return null;
  if (Object.prototype.hasOwnProperty.call(value, 'data')) {
    return (value as { data: T }).data;
  }
  return value as T;
}

function responseMessage(value: unknown): string {
  if (!value || typeof value !== 'object') return 'تعذر إكمال الطلب';
  const message = (value as { message?: unknown }).message;
  if (Array.isArray(message)) {
    return message.filter((item): item is string => typeof item === 'string').join('، ');
  }
  return typeof message === 'string' ? message : 'تعذر إكمال الطلب';
}

export function PrayerSettingsForm({
  initialSettings,
  initialSchedule,
}: Props) {
  const [settings, setSettings] = useState(initialSettings);
  const [schedule, setSchedule] = useState(initialSchedule);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);

  async function refreshSchedule(): Promise<PrayerSchedule | null> {
    const response = await fetch('/api/prayer/schedule?days=7', {
      cache: 'no-store',
    });
    const json = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) throw new Error(responseMessage(json));
    const next = unwrapData<PrayerSchedule>(json);
    if (next) {
      setSchedule(next);
      window.localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(next));
    }
    return next;
  }

  async function save() {
    setSaving(true);
    setMessage('');
    try {
      const response = await fetch('/api/prayer/settings', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...settings,
          city: settings.city || null,
          locationConsent:
            settings.locationMode === 'DEVICE' ? settings.locationConsent : false,
        }),
      });
      const json = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(responseMessage(json));
      const saved = unwrapData<PrayerSettings>(json);
      if (saved) setSettings(saved);
      await refreshSchedule();
      setMessage('تم حفظ الإعدادات وتحديث مواقيت الأيام السبعة القادمة');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر حفظ إعدادات الصلاة');
    } finally {
      setSaving(false);
    }
  }

  function requestLocation() {
    setMessage('');
    if (!navigator.geolocation) {
      setMessage('خدمة الموقع غير متاحة في هذا المتصفح');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setSettings((current) => ({
          ...current,
          locationMode: 'DEVICE',
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
          locationConsent: true,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || current.timezone,
        }));
        setLocating(false);
        setMessage('تم استلام الموقع بعد موافقتك. اضغط حفظ لتحديث المواقيت.');
      },
      () => {
        setLocating(false);
        setMessage('لم يتم السماح بالموقع؛ يمكنك الاستمرار بالمدينة اليدوية.');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60 * 60 * 1000 },
    );
  }

  const firstDay = schedule?.days[0] ?? null;

  return (
    <div className="prayer-workspace">
      <form
        className="settings-form"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <div className="field">
          <label htmlFor="locationMode">تحديد المكان</label>
          <select
            id="locationMode"
            value={settings.locationMode}
            onChange={(event) =>
              setSettings({
                ...settings,
                locationMode: event.target.value as PrayerSettings['locationMode'],
                locationConsent:
                  event.target.value === 'DEVICE' ? settings.locationConsent : false,
              })
            }
          >
            <option value="CITY">مدينة أختارها يدوياً</option>
            <option value="DEVICE">موقع الجهاز بعد الإذن</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="city">المدينة الاحتياطية</label>
          <select
            id="city"
            value={settings.city ?? 'بغداد'}
            onChange={(event) => setSettings({ ...settings, city: event.target.value })}
          >
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="calculationMethod">طريقة حساب المواقيت</label>
          <select
            id="calculationMethod"
            value={settings.calculationMethod}
            onChange={(event) =>
              setSettings({
                ...settings,
                calculationMethod:
                  event.target.value as PrayerSettings['calculationMethod'],
              })
            }
          >
            <option value="IRAQ_DEFAULT">إعداد السعد للعراق</option>
            <option value="MUSLIM_WORLD_LEAGUE">رابطة العالم الإسلامي</option>
            <option value="UMM_AL_QURA">أم القرى</option>
            <option value="EGYPTIAN">الهيئة المصرية</option>
            <option value="KARACHI">جامعة العلوم الإسلامية بكراتشي</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="madhab">حساب صلاة العصر</label>
          <select
            id="madhab"
            value={settings.madhab}
            onChange={(event) =>
              setSettings({
                ...settings,
                madhab: event.target.value as PrayerSettings['madhab'],
              })
            }
          >
            <option value="STANDARD">الطريقة القياسية</option>
            <option value="HANAFI">الطريقة الحنفية</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="alertMode">موعد التنبيه</label>
          <select
            id="alertMode"
            value={settings.alertMode}
            onChange={(event) =>
              setSettings({
                ...settings,
                alertMode: event.target.value as PrayerSettings['alertMode'],
              })
            }
          >
            <option value="AT_TIME">عند دخول الوقت</option>
            <option value="BEFORE">قبل دخول الوقت</option>
            <option value="BOTH">قبل الوقت وعند دخوله</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="minutesBefore">الدقائق قبل الصلاة</label>
          <input
            id="minutesBefore"
            type="number"
            min={1}
            max={60}
            value={settings.minutesBefore}
            onChange={(event) =>
              setSettings({ ...settings, minutesBefore: Number(event.target.value) })
            }
          />
        </div>

        <div className="field field--wide">
          <label htmlFor="soundMode">نوع التنبيه</label>
          <select
            id="soundMode"
            value={settings.soundMode}
            onChange={(event) =>
              setSettings({
                ...settings,
                soundMode: event.target.value as PrayerSettings['soundMode'],
              })
            }
          >
            <option value="GENTLE">تنبيه هادئ</option>
            <option value="ADHAN">صوت أذان عند سماح النظام والحقوق</option>
          </select>
        </div>

        <div className="field field--wide">
          <span>الصلوات التي تريد تنبيهها</span>
          <div className="prayer-setting-list">
            {alertPrayerFields.map(([field, label]) => (
              <label className="toggle-row" key={field}>
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={settings[field]}
                  onChange={(event) =>
                    setSettings({ ...settings, [field]: event.target.checked })
                  }
                />
              </label>
            ))}
          </div>
        </div>

        <label className="toggle-row">
          <span>تنبيه الشروق</span>
          <input
            type="checkbox"
            checked={settings.sunriseEnabled}
            onChange={(event) =>
              setSettings({ ...settings, sunriseEnabled: event.target.checked })
            }
          />
        </label>

        <label className="toggle-row">
          <span>تنبيه قيام الليل</span>
          <input
            type="checkbox"
            checked={settings.nightPrayerEnabled}
            onChange={(event) =>
              setSettings({ ...settings, nightPrayerEnabled: event.target.checked })
            }
          />
        </label>

        <label className="toggle-row field--wide">
          <span>احترام ساعات الهدوء لتنبيهات الصلاة</span>
          <input
            type="checkbox"
            checked={settings.respectQuietHours}
            onChange={(event) =>
              setSettings({ ...settings, respectQuietHours: event.target.checked })
            }
          />
        </label>

        {settings.locationMode === 'DEVICE' && (
          <div className="field field--wide">
            <div className="prayer-status">
              {settings.locationConsent && settings.latitude !== null
                ? `الموقع محفوظ بموافقتك بدقة تقريبية: ${settings.latitude.toFixed(3)}، ${settings.longitude?.toFixed(3)}`
                : 'اضغط السماح بالموقع قبل حفظ وضع موقع الجهاز.'}
            </div>
          </div>
        )}

        {message && (
          <p className="form-message" role="status">
            {message}
          </p>
        )}

        <div className="settings-actions">
          {settings.locationMode === 'DEVICE' && (
            <button
              className="button button--ghost"
              type="button"
              disabled={locating}
              onClick={requestLocation}
            >
              {locating ? 'جارٍ تحديد الموقع…' : 'السماح بالموقع'}
            </button>
          )}
          <button className="button button--primary" type="submit" disabled={saving}>
            {saving ? 'جارٍ الحفظ والحساب…' : 'حفظ وتحديث المواقيت'}
          </button>
        </div>
      </form>

      <section className="prayer-results" aria-label="مواقيت الصلاة المحسوبة">
        <div className="prayer-next-card">
          <span>الصلاة القادمة</span>
          <strong>
            {schedule?.nextPrayer
              ? prayerLabels[schedule.nextPrayer.prayer]
              : 'لا توجد صلاة قادمة ضمن الجدول'}
          </strong>
          <b>{schedule?.nextPrayer?.local ?? '—'}</b>
          <small>
            {schedule
              ? `محفوظ حتى ${schedule.offlineCacheUntil} · ${settings.timezone}`
              : 'احفظ الإعدادات لتنزيل مواقيت الأيام القادمة'}
          </small>
        </div>

        {firstDay && (
          <div className="prayer-day-card">
            <div className="prayer-day-card__heading">
              <h3>مواقيت {firstDay.date}</h3>
              <span>{firstDay.calculationVersion}</span>
            </div>
            <div className="prayer-times-grid">
              {displayOrder.map((prayer) => (
                <div key={prayer}>
                  <span>{prayerLabels[prayer]}</span>
                  <strong>{firstDay.times[prayer]?.local ?? '—'}</strong>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
