import type { Metadata } from 'next';
import { PrayerLiveCompanion } from '@/components/prayer/prayer-live-companion';
import {
  PrayerSettingsForm,
  type PrayerSchedule,
  type PrayerSettings,
} from '@/components/prayer/prayer-settings-form';
import { authenticatedJson } from '@/lib/authenticated-api';

export const metadata: Metadata = { title: 'محراب السعد' };
export const dynamic = 'force-dynamic';

const defaults: PrayerSettings = {
  locationMode: 'CITY',
  city: 'بغداد',
  countryCode: 'IQ',
  latitude: 33.315241,
  longitude: 44.366067,
  timezone: 'Asia/Baghdad',
  locationConsent: false,
  calculationMethod: 'IRAQ_DEFAULT',
  madhab: 'STANDARD',
  alertMode: 'AT_TIME',
  minutesBefore: 10,
  soundMode: 'GENTLE',
  respectQuietHours: false,
  fajrEnabled: true,
  dhuhrEnabled: true,
  asrEnabled: true,
  maghribEnabled: true,
  ishaEnabled: true,
  sunriseEnabled: false,
  nightPrayerEnabled: false,
  calculationVersion: 'adhan-js@4.4.4/iraq-egyptian-v1',
};

export default async function MihrabPage() {
  const [settings, schedule] = await Promise.all([
    authenticatedJson<PrayerSettings>('/prayer-times/settings'),
    authenticatedJson<PrayerSchedule>('/prayer-times/schedule?days=7'),
  ]);

  return (
    <>
      <section className="member-heading">
        <span className="eyebrow">محراب السعد</span>
        <h1>مواقيت ومنبّه الصلاة</h1>
        <p>
          مواقيت محسوبة بحسب مدينتك أو موقعك بعد الإذن، ومحفوظة لعدة أيام مع تنبيه
          مستقل لكل صلاة ومنع إرسال التنبيه نفسه مرتين.
        </p>
      </section>

      <PrayerLiveCompanion initialSchedule={schedule} />

      <section className="member-card member-card--wide">
        <div className="member-card__heading">
          <div>
            <h2>إعدادات المنبّه والمواقيت</h2>
            <p>
              يمكنك تغيير طريقة الحساب أو المدينة، ثم يعاد إنشاء الجدول والتنبيهات
              المستقبلية تلقائياً.
            </p>
          </div>
        </div>
        <PrayerSettingsForm
          initialSettings={settings ?? defaults}
          initialSchedule={schedule}
        />
      </section>
    </>
  );
}
