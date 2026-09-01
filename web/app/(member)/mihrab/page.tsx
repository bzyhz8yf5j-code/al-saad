import type { Metadata } from 'next';
import { SaadIcon } from '@/components/brand/saad-icon';
import { PrayerLiveCompanion } from '@/components/prayer/prayer-live-companion';
import { QiblaCompass } from '@/components/prayer/qibla-compass';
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
      <section className="mihrab-hero">
        <div className="mihrab-hero__copy">
          <span className="eyebrow">محراب السعد</span>
          <h1>صلاتك أمامك، بهدوء ووضوح</h1>
          <p>
            مواقيت محسوبة بحسب مدينتك أو موقعك بعد الإذن، ومحفوظة لعدة أيام مع
            تنبيه مستقل لكل صلاة ومنع إرسال التنبيه نفسه مرتين.
          </p>
          <div className="mihrab-hero__chips" aria-label="خصائص محراب السعد">
            <span>مواقيت العراق</span>
            <span>تنبيه لكل صلاة</span>
            <span>قبلة السعد</span>
            <span>اختيار المدينة يدوياً</span>
          </div>
        </div>
        <div className="mihrab-hero__mark" aria-hidden="true">
          <span><SaadIcon name="mihrab" size={34} /></span>
          <strong>محراب السعد</strong>
          <small>الصلاة • القبلة • التنبيه</small>
        </div>
      </section>

      <PrayerLiveCompanion initialSchedule={schedule} />

      <QiblaCompass />

      <section className="member-card member-card--wide mihrab-settings-card">
        <div className="member-card__heading">
          <div>
            <span className="eyebrow">إعدادك الشخصي</span>
            <h2>إعدادات المنبّه والمواقيت</h2>
            <p>
              يمكنك تغيير طريقة الحساب أو المدينة، ثم يعاد إنشاء الجدول والتنبيهات
              المستقبلية تلقائياً.
            </p>
          </div>
          <span className="mihrab-settings-card__icon" aria-hidden="true">
            <SaadIcon name="settings" size={23} />
          </span>
        </div>
        <PrayerSettingsForm
          initialSettings={settings ?? defaults}
          initialSchedule={schedule}
        />
      </section>
    </>
  );
}
