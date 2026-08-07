'use client';

import { useState } from 'react';

type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

interface PrayerSettings {
  locationMode: 'CITY' | 'DEVICE';
  city: string;
  calculationMethod: 'IRAQ_DEFAULT' | 'MUSLIM_WORLD_LEAGUE' | 'UMM_AL_QURA';
  asrMethod: 'STANDARD' | 'HANAFI';
  alertMode: 'AT_TIME' | 'BEFORE' | 'BOTH';
  minutesBefore: number;
  soundMode: 'GENTLE' | 'ADHAN';
  prayers: Record<PrayerKey, boolean>;
  sunriseAlert: boolean;
  nightPrayerAlert: boolean;
}

const STORAGE_KEY = 'al_saad_prayer_settings_v1';

const defaults: PrayerSettings = {
  locationMode: 'CITY',
  city: 'بغداد',
  calculationMethod: 'IRAQ_DEFAULT',
  asrMethod: 'STANDARD',
  alertMode: 'AT_TIME',
  minutesBefore: 10,
  soundMode: 'GENTLE',
  prayers: {
    fajr: true,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
  },
  sunriseAlert: false,
  nightPrayerAlert: false,
};

const prayerLabels: Record<PrayerKey, string> = {
  fajr: 'الفجر',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

function initialSettings(): PrayerSettings {
  if (typeof window === 'undefined') return defaults;
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) return defaults;
  try {
    const parsed = JSON.parse(saved) as Partial<PrayerSettings>;
    return {
      ...defaults,
      ...parsed,
      prayers: { ...defaults.prayers, ...parsed.prayers },
    };
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return defaults;
  }
}

export function PrayerSettingsForm() {
  const [settings, setSettings] = useState<PrayerSettings>(initialSettings);
  const [message, setMessage] = useState('');

  function save() {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    setMessage('تم حفظ إعدادات محراب السعد على هذا الجهاز');
  }

  function requestLocation() {
    setMessage('');
    if (!navigator.geolocation) {
      setMessage('خدمة الموقع غير متاحة في هذا المتصفح');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      () => {
        setSettings((current) => ({ ...current, locationMode: 'DEVICE' }));
        setMessage('تم السماح بالموقع. سيُستخدم بعد إضافة محرك حساب المواقيت.');
      },
      () => setMessage('لم يتم السماح بالموقع؛ يمكنك الاستمرار باختيار المدينة يدوياً.'),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60 * 60 * 1000 },
    );
  }

  return (
    <form
      className="settings-form"
      onSubmit={(event) => {
        event.preventDefault();
        save();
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
          value={settings.city}
          onChange={(event) => setSettings({ ...settings, city: event.target.value })}
        >
          {[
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
          ].map((city) => (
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
          <option value="IRAQ_DEFAULT">إعداد السعد المناسب للعراق</option>
          <option value="MUSLIM_WORLD_LEAGUE">رابطة العالم الإسلامي</option>
          <option value="UMM_AL_QURA">أم القرى</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="asrMethod">حساب صلاة العصر</label>
        <select
          id="asrMethod"
          value={settings.asrMethod}
          onChange={(event) =>
            setSettings({
              ...settings,
              asrMethod: event.target.value as PrayerSettings['asrMethod'],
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
          {(Object.keys(prayerLabels) as PrayerKey[]).map((prayer) => (
            <label className="toggle-row" key={prayer}>
              <span>{prayerLabels[prayer]}</span>
              <input
                type="checkbox"
                checked={settings.prayers[prayer]}
                onChange={(event) =>
                  setSettings({
                    ...settings,
                    prayers: {
                      ...settings.prayers,
                      [prayer]: event.target.checked,
                    },
                  })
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
          checked={settings.sunriseAlert}
          onChange={(event) =>
            setSettings({ ...settings, sunriseAlert: event.target.checked })
          }
        />
      </label>
      <label className="toggle-row">
        <span>تنبيه قيام الليل</span>
        <input
          type="checkbox"
          checked={settings.nightPrayerAlert}
          onChange={(event) =>
            setSettings({ ...settings, nightPrayerAlert: event.target.checked })
          }
        />
      </label>

      <div className="field field--wide">
        <div className="prayer-status">
          هذه الشاشة تحفظ الاختيارات فقط. لم نعرض مواقيت حتى يكتمل محرك الحساب
          واختبارات الموقع والمنطقة الزمنية ومنع التنبيهات المكررة.
        </div>
      </div>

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
            onClick={requestLocation}
          >
            السماح بالموقع
          </button>
        )}
        <button className="button button--primary" type="submit">
          حفظ إعدادات الصلاة
        </button>
      </div>
    </form>
  );
}
