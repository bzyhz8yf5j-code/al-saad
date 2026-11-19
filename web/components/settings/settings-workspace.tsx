'use client';

import { useEffect, useState } from 'react';
import {
  saveSaadAccessibilityPreferences,
  type SaadFontSize,
} from '@/components/member/member-accessibility-preferences';
import { csrfFetch } from '@/lib/csrf-fetch';

export interface ProfileSettings {
  fullName: string;
  displayName: string;
  gender: 'MALE' | 'FEMALE' | '';
  birthDate: string;
  countryCode: string;
  city: string;
  biography: string;
}

export interface PrivacySettings {
  profileVisibility: 'PUBLIC' | 'MEMBERS' | 'PRIVATE';
  showFullName: boolean;
  showBirthDate: boolean;
  showGender: boolean;
  showCountry: boolean;
  showCity: boolean;
  showBiography: boolean;
  showOnlineStatus: boolean;
  allowDirectMessages: boolean;
  allowGroupInvites: boolean;
}

export interface ExperienceSettings {
  preferredLanguage: 'ar' | 'en';
  timezone: string;
  personalizationEnabled: boolean;
  nearbyMosqueSuggestions: boolean;
  lightModeEnabled: boolean;
  contentSuggestionsEnabled: boolean;
}

export interface NotificationSettings {
  pushEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  inAppEnabled: boolean;
  quranReminders: boolean;
  memorizationReminders: boolean;
  khatmahReminders: boolean;
  securityAlerts: boolean;
  announcements: boolean;
  marketingMessages: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
}

type Tab = 'profile' | 'privacy' | 'experience' | 'notifications';

interface Props {
  initialProfile: ProfileSettings;
  initialPrivacy: PrivacySettings;
  initialExperience: ExperienceSettings;
  initialNotifications: NotificationSettings;
}

function responseMessage(value: unknown): string {
  if (!value || typeof value !== 'object') return 'تعذر حفظ الإعدادات';
  const message = (value as { message?: unknown }).message;
  return typeof message === 'string' ? message : 'تعذر حفظ الإعدادات';
}

export function SettingsWorkspace({
  initialProfile,
  initialPrivacy,
  initialExperience,
  initialNotifications,
}: Props) {
  const [tab, setTab] = useState<Tab>('profile');
  const [profile, setProfile] = useState(initialProfile);
  const [privacy, setPrivacy] = useState(initialPrivacy);
  const [experience, setExperience] = useState({ ...initialExperience, preferredLanguage: 'ar' as const });
  const [notifications, setNotifications] = useState({
    ...initialNotifications,
    pushEnabled: false,
    emailEnabled: false,
    smsEnabled: false,
  });
  const [fontSize, setFontSize] = useState<SaadFontSize>('standard');
  const [reduceMotion, setReduceMotion] = useState(false);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const storedFont = window.localStorage.getItem('alSaadFontSize');
      const nextFont: SaadFontSize =
        storedFont === 'small' || storedFont === 'large' ? storedFont : 'standard';
      const nextMotion = window.localStorage.getItem('alSaadReduceMotion') === '1';
      setFontSize(nextFont);
      setReduceMotion(nextMotion);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function updateAccessibility(nextFont: SaadFontSize, nextMotion: boolean) {
    setFontSize(nextFont);
    setReduceMotion(nextMotion);
    saveSaadAccessibilityPreferences(nextFont, nextMotion);
  }

  async function save(path: string, body: unknown) {
    setSaving(true);
    setMessage('');
    try {
      const response = await csrfFetch(path, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) throw new Error(responseMessage(data));
      setMessage('تم حفظ التغييرات بنجاح');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر حفظ الإعدادات');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="member-card member-card--wide">
      <div className="settings-tabs" role="tablist" aria-label="إعدادات الحساب">
        {([
          ['profile', 'الملف الشخصي'],
          ['privacy', 'الخصوصية'],
          ['experience', 'تجربة السعد'],
          ['notifications', 'الإشعارات'],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => {
              setTab(value);
              setMessage('');
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <form
          className="settings-form"
          onSubmit={(event) => {
            event.preventDefault();
            void save('/api/settings/profile', {
              ...profile,
              displayName: profile.displayName || null,
              birthDate: profile.birthDate || null,
              countryCode: profile.countryCode || null,
              city: profile.city || null,
              biography: profile.biography || null,
            });
          }}
        >
          <div className="settings-form__intro">
            <strong>المعلومات الأساسية</strong>
            <p>خلّينا نبدأ فقط بالمعلومات التي تحتاجها يومياً، والباقي اختياري.</p>
          </div>
          <div className="field">
            <label htmlFor="fullName">الاسم الكامل</label>
            <input id="fullName" value={profile.fullName} minLength={2} maxLength={255} required onChange={(event) => setProfile({ ...profile, fullName: event.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="displayName">الاسم الظاهر</label>
            <input id="displayName" value={profile.displayName} maxLength={150} placeholder="الاسم الذي يراه الأعضاء" onChange={(event) => setProfile({ ...profile, displayName: event.target.value })} />
          </div>
          <div className="field field--wide">
            <label htmlFor="city">المدينة</label>
            <input id="city" value={profile.city} maxLength={100} placeholder="مثلاً: بغداد" onChange={(event) => setProfile({ ...profile, city: event.target.value })} />
          </div>

          <details className="settings-advanced">
            <summary>معلومات إضافية اختيارية</summary>
            <div className="settings-advanced__grid">
              <div className="field">
                <label htmlFor="gender">الجنس</label>
                <select id="gender" value={profile.gender} onChange={(event) => setProfile({ ...profile, gender: event.target.value as ProfileSettings['gender'] })}>
                  <option value="">غير محدد</option>
                  <option value="MALE">ذكر</option>
                  <option value="FEMALE">أنثى</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="birthDate">تاريخ الميلاد</label>
                <input id="birthDate" type="date" max={new Date().toISOString().slice(0, 10)} value={profile.birthDate} onChange={(event) => setProfile({ ...profile, birthDate: event.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="countryCode">رمز الدولة</label>
                <input id="countryCode" value={profile.countryCode} minLength={2} maxLength={2} placeholder="IQ" onChange={(event) => setProfile({ ...profile, countryCode: event.target.value.toUpperCase() })} />
              </div>
              <div className="field field--wide">
                <label htmlFor="biography">نبذة مختصرة</label>
                <textarea id="biography" value={profile.biography} maxLength={2000} onChange={(event) => setProfile({ ...profile, biography: event.target.value })} />
              </div>
            </div>
          </details>
          <SettingsFooter saving={saving} message={message} />
        </form>
      )}

      {tab === 'privacy' && (
        <form
          className="settings-form settings-form--privacy"
          onSubmit={(event) => {
            event.preventDefault();
            void save('/api/settings/privacy', privacy);
          }}
        >
          <div className="settings-form__intro">
            <strong>خصوصيتك بيدك</strong>
            <p>رتبنا الخيارات حسب معناها: من يشوفك، شنو يظهر، ومن يقدر يتواصل وياك.</p>
          </div>

          <section className="privacy-group privacy-group--visibility" aria-labelledby="privacy-visibility-title">
            <div className="privacy-group__head">
              <div>
                <span>01</span>
                <strong id="privacy-visibility-title">من يشوف ملفك؟</strong>
              </div>
              <p>هذا هو المفتاح الرئيسي لظهور حسابك داخل السعد.</p>
            </div>
            <div className="field field--wide privacy-group__visibility">
              <label htmlFor="visibility">نطاق ظهور الملف</label>
              <select id="visibility" value={privacy.profileVisibility} onChange={(event) => setPrivacy({ ...privacy, profileVisibility: event.target.value as PrivacySettings['profileVisibility'] })}>
                <option value="PUBLIC">الجميع</option>
                <option value="MEMBERS">أعضاء السعد فقط</option>
                <option value="PRIVATE">أنا فقط</option>
              </select>
              <small>حتى إذا كان الملف ظاهراً، التفاصيل أدناه تبقى تحت سيطرتك بشكل مستقل.</small>
            </div>
          </section>

          <section className="privacy-group" aria-labelledby="privacy-details-title">
            <div className="privacy-group__head">
              <div>
                <span>02</span>
                <strong id="privacy-details-title">شنو يظهر عنك؟</strong>
              </div>
              <p>فعّل فقط المعلومات اللي مرتاح تشاركها.</p>
            </div>
            <div className="privacy-group__grid">
              <Toggle label="الاسم الكامل" hint="الاسم الظاهر يبقى هو الخيار الأخف للمجتمع." checked={privacy.showFullName} onChange={(value) => setPrivacy({ ...privacy, showFullName: value })} />
              <Toggle label="تاريخ الميلاد" checked={privacy.showBirthDate} onChange={(value) => setPrivacy({ ...privacy, showBirthDate: value })} />
              <Toggle label="الجنس" checked={privacy.showGender} onChange={(value) => setPrivacy({ ...privacy, showGender: value })} />
              <Toggle label="الدولة" checked={privacy.showCountry} onChange={(value) => setPrivacy({ ...privacy, showCountry: value })} />
              <Toggle label="المدينة" checked={privacy.showCity} onChange={(value) => setPrivacy({ ...privacy, showCity: value })} />
              <Toggle label="النبذة" checked={privacy.showBiography} onChange={(value) => setPrivacy({ ...privacy, showBiography: value })} />
            </div>
          </section>

          <section className="privacy-group privacy-group--communication" aria-labelledby="privacy-contact-title">
            <div className="privacy-group__head">
              <div>
                <span>03</span>
                <strong id="privacy-contact-title">الحضور والتواصل</strong>
              </div>
              <p>تحكم بحالة الاتصال والرسائل والدعوات بدون ما تغيّر بقية ملفك.</p>
            </div>
            <div className="privacy-group__grid">
              <Toggle label="حالة الاتصال وآخر ظهور" hint="عند إيقافها ما تظهر حالة اتصالك للآخرين." checked={privacy.showOnlineStatus} onChange={(value) => setPrivacy({ ...privacy, showOnlineStatus: value })} />
              <Toggle label="الرسائل الخاصة" hint="إيقافها يمنع بدء محادثات خاصة جديدة معك." checked={privacy.allowDirectMessages} onChange={(value) => setPrivacy({ ...privacy, allowDirectMessages: value })} />
              <Toggle label="دعوات المجموعات" checked={privacy.allowGroupInvites} onChange={(value) => setPrivacy({ ...privacy, allowGroupInvites: value })} />
            </div>
          </section>

          <div className="privacy-assurance" role="note">
            <strong>قاعدة السعد:</strong>
            <span>المعرّفات الداخلية تبقى خلف الواجهة، وخيارات الخصوصية هنا هي اللي تتحكم بما يراه العضو.</span>
          </div>
          <SettingsFooter saving={saving} message={message} />
        </form>
      )}

      {tab === 'experience' && (
        <form
          className="settings-form"
          onSubmit={(event) => {
            event.preventDefault();
            void save('/api/settings/preferences', { ...experience, preferredLanguage: 'ar' });
          }}
        >
          <div className="settings-form__intro">
            <strong>تجربة مريحة على جهازك</strong>
            <p>الحجم والحركة يتغيران فوراً، وبقية الخيارات تُحفظ مع حسابك.</p>
          </div>

          <div className="settings-accessibility">
            <div className="settings-accessibility__head">
              <strong>سهولة الاستخدام</strong>
              <small>هذه الخيارات خاصة بهذا الجهاز ويمكن تغييرها فوراً.</small>
            </div>
            <button
              className="settings-simple-preset"
              type="button"
              onClick={() => updateAccessibility('large', true)}
              disabled={fontSize === 'large' && reduceMotion}
            >
              {fontSize === 'large' && reduceMotion ? 'واجهة أبسط مفعّلة' : 'تفعيل واجهة أبسط'}
            </button>
            <small className="settings-simple-preset__hint">خط أكبر وحركة أقل. يمكنك تعديل كل خيار بشكل مستقل أدناه.</small>
            <div>
              <span className="field-label">حجم الخط</span>
              <div className="settings-font-size" aria-label="حجم الخط">
                {([
                  ['small', 'صغير'],
                  ['standard', 'متوسط'],
                  ['large', 'كبير'],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={fontSize === value ? 'is-active' : ''}
                    aria-pressed={fontSize === value}
                    onClick={() => updateAccessibility(value, reduceMotion)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <Toggle
              label="تقليل الحركة والمؤثرات"
              checked={reduceMotion}
              onChange={(value) => updateAccessibility(fontSize, value)}
            />
          </div>

          <div className="settings-availability-note" role="note">
            <strong>لغة الإطلاق: العربية</strong>
            <span>واجهة English مخفية إلى أن تكتمل ترجمة السعد كاملة حتى ما يظهر خيار غير مكتمل.</span>
          </div>
          <div className="field">
            <label htmlFor="timezone">المنطقة الزمنية</label>
            <input id="timezone" value={experience.timezone} maxLength={100} placeholder="Asia/Baghdad" onChange={(event) => setExperience({ ...experience, timezone: event.target.value })} />
          </div>
          <Toggle label="تخصيص المحتوى" checked={experience.personalizationEnabled} onChange={(value) => setExperience({ ...experience, personalizationEnabled: value })} />
          <Toggle label="اقتراح المساجد القريبة" checked={experience.nearbyMosqueSuggestions} onChange={(value) => setExperience({ ...experience, nearbyMosqueSuggestions: value })} />
          <Toggle label="وضع السعد الخفيف" checked={experience.lightModeEnabled} onChange={(value) => setExperience({ ...experience, lightModeEnabled: value })} />
          <Toggle label="اقتراحات المحتوى" checked={experience.contentSuggestionsEnabled} onChange={(value) => setExperience({ ...experience, contentSuggestionsEnabled: value })} />
          <SettingsFooter saving={saving} message={message} />
        </form>
      )}

      {tab === 'notifications' && (
        <form
          className="settings-form"
          onSubmit={(event) => {
            event.preventDefault();
            void save('/api/settings/notifications', {
              ...notifications,
              pushEnabled: false,
              emailEnabled: false,
              smsEnabled: false,
            });
          }}
        >
          <div className="settings-form__intro">
            <strong>الإشعارات المهمة فقط</strong>
            <p>حالياً نعرض فقط القنوات التي تعمل فعلياً داخل السعد.</p>
          </div>
          <div className="settings-availability-note" role="note">
            <strong>إشعارات الجهاز والبريد وSMS</strong>
            <span>مؤجلة إلى مرحلة التفعيل الخارجي بعد اعتماد مزودات الإرسال. لن نعرض مفاتيح تشغيل وهمية قبل جاهزيتها.</span>
          </div>
          <Toggle label="الإشعارات داخل السعد" checked={notifications.inAppEnabled} onChange={(value) => setNotifications({ ...notifications, inAppEnabled: value })} />
          <Toggle label="تذكيرات القرآن" checked={notifications.quranReminders} onChange={(value) => setNotifications({ ...notifications, quranReminders: value })} />
          <Toggle label="تذكيرات الحفظ" checked={notifications.memorizationReminders} onChange={(value) => setNotifications({ ...notifications, memorizationReminders: value })} />
          <Toggle label="تذكيرات الختمة" checked={notifications.khatmahReminders} onChange={(value) => setNotifications({ ...notifications, khatmahReminders: value })} />
          <Toggle label="تنبيهات الأمان" checked={notifications.securityAlerts} onChange={(value) => setNotifications({ ...notifications, securityAlerts: value })} />
          <Toggle label="إعلانات السعد" checked={notifications.announcements} onChange={(value) => setNotifications({ ...notifications, announcements: value })} />
          <Toggle label="ساعات الهدوء" checked={notifications.quietHoursEnabled} onChange={(value) => setNotifications({ ...notifications, quietHoursEnabled: value })} />
          <div className="field">
            <label htmlFor="quietStart">بداية الهدوء</label>
            <input id="quietStart" type="time" value={notifications.quietHoursStart} disabled={!notifications.quietHoursEnabled} onChange={(event) => setNotifications({ ...notifications, quietHoursStart: event.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="quietEnd">نهاية الهدوء</label>
            <input id="quietEnd" type="time" value={notifications.quietHoursEnd} disabled={!notifications.quietHoursEnabled} onChange={(event) => setNotifications({ ...notifications, quietHoursEnd: event.target.value })} />
          </div>
          <SettingsFooter saving={saving} message={message} />
        </form>
      )}
    </section>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="toggle-row">
      <span className="toggle-row__copy">
        <strong>{label}</strong>
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}

function SettingsFooter({ saving, message }: { saving: boolean; message: string }) {
  return (
    <>
      {message && <p className="form-message" role="status">{message}</p>}
      <div className="settings-actions">
        <button className="button button--primary" type="submit" disabled={saving}>
          {saving ? 'جارٍ الحفظ…' : 'حفظ التغييرات'}
        </button>
      </div>
    </>
  );
}
