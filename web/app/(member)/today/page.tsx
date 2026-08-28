import type { Metadata } from 'next';
import {
  NoorTodayExperience,
} from '@/components/today/noor-today-experience';
import type { PrayerSchedule } from '@/components/prayer/prayer-settings-form';
import type { DailyWird } from '@/components/quran/daily-wird-card';
import type { SavedVerse } from '@/components/quran/saved-verses-library';
import { authenticatedJson } from '@/lib/authenticated-api';

export const metadata: Metadata = { title: 'نور اليوم' };
export const dynamic = 'force-dynamic';

export default async function NoorTodayPage() {
  const [schedule, dailyWird, savedVerses] = await Promise.all([
    authenticatedJson<PrayerSchedule>('/prayer-times/schedule?days=2'),
    authenticatedJson<DailyWird>('/quran/me/wird/today'),
    authenticatedJson<SavedVerse[]>('/quran/me/bookmarks'),
  ]);

  return (
    <NoorTodayExperience
      initialSchedule={schedule}
      initialWird={dailyWird}
      morningVerse={savedVerses?.[0] ?? null}
    />
  );
}
