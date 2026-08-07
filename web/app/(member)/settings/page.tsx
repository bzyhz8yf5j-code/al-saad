import type { Metadata } from 'next';
import {
  SettingsWorkspace,
  type ExperienceSettings,
  type NotificationSettings,
  type PrivacySettings,
  type ProfileSettings,
} from '@/components/settings/settings-workspace';
import { authenticatedJson } from '@/lib/authenticated-api';

export const metadata: Metadata = { title: 'الحساب والخصوصية' };
export const dynamic = 'force-dynamic';

interface ProfileResponse {
  profile?: {
    fullName?: string | null;
    displayName?: string | null;
    gender?: 'MALE' | 'FEMALE' | null;
    birthDate?: string | null;
    countryCode?: string | null;
    city?: string | null;
    biography?: string | null;
  } | null;
}

export default async function SettingsPage() {
  const [profileResponse, privacyResponse, experienceResponse, notificationsResponse] =
    await Promise.all([
      authenticatedJson<ProfileResponse>('/users/me/profile'),
      authenticatedJson<Partial<PrivacySettings>>('/users/me/privacy'),
      authenticatedJson<Partial<ExperienceSettings>>('/users/me/preferences'),
      authenticatedJson<Partial<NotificationSettings>>('/notifications/preferences/me'),
    ]);

  const profile = profileResponse?.profile;
  const initialProfile: ProfileSettings = {
    fullName: profile?.fullName ?? '',
    displayName: profile?.displayName ?? '',
    gender: profile?.gender ?? '',
    birthDate: profile?.birthDate?.slice(0, 10) ?? '',
    countryCode: profile?.countryCode ?? 'IQ',
    city: profile?.city ?? '',
    biography: profile?.biography ?? '',
  };

  const initialPrivacy: PrivacySettings = {
    profileVisibility: privacyResponse?.profileVisibility ?? 'MEMBERS',
    showFullName: privacyResponse?.showFullName ?? false,
    showBirthDate: privacyResponse?.showBirthDate ?? false,
    showGender: privacyResponse?.showGender ?? false,
    showCountry: privacyResponse?.showCountry ?? true,
    showCity: privacyResponse?.showCity ?? true,
    showBiography: privacyResponse?.showBiography ?? true,
    allowDirectMessages: privacyResponse?.allowDirectMessages ?? true,
    allowGroupInvites: privacyResponse?.allowGroupInvites ?? true,
  };

  const initialExperience: ExperienceSettings = {
    preferredLanguage: experienceResponse?.preferredLanguage ?? 'ar',
    timezone: experienceResponse?.timezone ?? 'Asia/Baghdad',
    personalizationEnabled: experienceResponse?.personalizationEnabled ?? true,
    nearbyMosqueSuggestions: experienceResponse?.nearbyMosqueSuggestions ?? true,
    lightModeEnabled: experienceResponse?.lightModeEnabled ?? false,
    contentSuggestionsEnabled: experienceResponse?.contentSuggestionsEnabled ?? true,
  };

  const initialNotifications: NotificationSettings = {
    pushEnabled: notificationsResponse?.pushEnabled ?? true,
    emailEnabled: notificationsResponse?.emailEnabled ?? true,
    smsEnabled: notificationsResponse?.smsEnabled ?? false,
    inAppEnabled: notificationsResponse?.inAppEnabled ?? true,
    quranReminders: notificationsResponse?.quranReminders ?? true,
    memorizationReminders: notificationsResponse?.memorizationReminders ?? true,
    khatmahReminders: notificationsResponse?.khatmahReminders ?? true,
    securityAlerts: notificationsResponse?.securityAlerts ?? true,
    announcements: notificationsResponse?.announcements ?? true,
    marketingMessages: notificationsResponse?.marketingMessages ?? false,
    quietHoursEnabled: notificationsResponse?.quietHoursEnabled ?? false,
    quietHoursStart: notificationsResponse?.quietHoursStart ?? '22:00',
    quietHoursEnd: notificationsResponse?.quietHoursEnd ?? '06:00',
  };

  return (
    <>
      <section className="member-heading">
        <span className="eyebrow">أمانة السعد</span>
        <h1>الحساب والخصوصية</h1>
        <p>إعدادات حقيقية مرتبطة بالـBackend ومحفوظة على حسابك.</p>
      </section>
      <SettingsWorkspace
        initialProfile={initialProfile}
        initialPrivacy={initialPrivacy}
        initialExperience={initialExperience}
        initialNotifications={initialNotifications}
      />
    </>
  );
}
