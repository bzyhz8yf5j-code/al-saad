import { readFile } from 'node:fs/promises';

const livePrayer = await readFile('components/prayer/prayer-live-companion.tsx', 'utf8');
for (const required of [
  "addEventListener('online'",
  "addEventListener('offline'",
  'visibilitychange',
  'setInterval',
  'al_saad_prayer_schedule_v1',
  '/api/prayer/schedule?days=7',
  'requestRef.current?.abort()',
  'signal: controller.signal',
  'if (requestRef.current || document.visibilityState',
  'lastRefreshRef.current',
]) {
  if (!livePrayer.includes(required)) {
    throw new Error(`Live prayer companion is missing: ${required}`);
  }
}

const mihrabPage = await readFile('app/(member)/mihrab/page.tsx', 'utf8');
if (!mihrabPage.includes('PrayerLiveCompanion')) {
  throw new Error('Mihrab does not render the live prayer companion');
}

const deviceOnboarding = await readFile(
  'components/security/browser-device-onboarding.tsx',
  'utf8',
);
for (const required of [
  'Notification.requestPermission()',
  "platform: 'WEB'",
  'deviceFingerprint: deviceId()',
  "csrfFetch('/api/security/devices'",
]) {
  if (!deviceOnboarding.includes(required)) {
    throw new Error(`Browser device onboarding is missing: ${required}`);
  }
}
if (deviceOnboarding.includes('pushToken:')) {
  throw new Error('Browser onboarding must not create a placeholder push token');
}

const securityRoute = await readFile('app/api/security/[...path]/route.ts', 'utf8');
if (!securityRoute.includes("value === 'devices'") || !securityRoute.includes('request.json()')) {
  throw new Error('Protected browser-device registration proxy is not enabled');
}

const securityPage = await readFile('app/(member)/security/page.tsx', 'utf8');
if (!securityPage.includes('BrowserDeviceOnboarding')) {
  throw new Error('Security page does not render browser-device onboarding');
}

const saadCardPage = await readFile('app/(member)/saad-card/page.tsx', 'utf8');
for (const required of [
  "authenticatedJson<SaadCard>('/saad-card/me')",
  'card.card.levelProgress',
  'card.achievements.map',
]) {
  if (!saadCardPage.includes(required)) {
    throw new Error(`Live Saad Card is missing: ${required}`);
  }
}


const quranPage = await readFile('app/(member)/quran/page.tsx', 'utf8');
for (const required of [
  "authenticatedJson<QuranSurah[]>('/quran/surahs')",
  "authenticatedJson<QuranProgress>('/quran/me/progress')",
  'https://tanzil.net',
  'QuranSurahDirectory',
]) {
  if (!quranPage.includes(required)) {
    throw new Error(`Live Quran directory is missing: ${required}`);
  }
}

const quranSurahPage = await readFile(
  'app/(member)/quran/[surahNumber]/page.tsx',
  'utf8',
);
if (!quranSurahPage.includes('QuranReader') || !quranSurahPage.includes('https://tanzil.net')) {
  throw new Error('Quran surah page is missing the verified reader or source attribution');
}

const quranReader = await readFile('components/quran/quran-reader.tsx', 'utf8');
for (const required of [
  "csrfFetch('/api/quran/progress'",
  "'/api/quran/bookmarks'",
  'uthmaniText',
  'textHash',
]) {
  if (!quranReader.includes(required)) {
    throw new Error(`Quran reader is missing: ${required}`);
  }
}

const quranRoute = await readFile('app/api/quran/[...path]/route.ts', 'utf8');
for (const required of ['requireCsrf', "path[0] === 'progress'", "path[0] === 'bookmarks'", 'UUID.test']) {
  if (!quranRoute.includes(required)) {
    throw new Error(`Protected Quran proxy is missing: ${required}`);
  }
}

const dailyWirdPage = await readFile('app/(member)/wird/page.tsx', 'utf8');
for (const required of [
  "authenticatedJson<DailyWird>('/quran/me/wird/today')",
  'DailyWirdCard',
  'force-dynamic',
]) {
  if (!dailyWirdPage.includes(required)) {
    throw new Error(`Live daily wird page is missing: ${required}`);
  }
}

const dailyWirdCard = await readFile(
  'components/quran/daily-wird-card.tsx',
  'utf8',
);
for (const required of [
  "csrfFetch('/api/quran/wird/today/complete'",
  'ابدأ التلاوة',
  'أكملت ورد اليوم',
  'شارك إنجازك',
  'Asia/Baghdad',
]) {
  if (!dailyWirdCard.includes(required)) {
    throw new Error(`Daily wird interaction is missing: ${required}`);
  }
}

for (const required of ["path[0] === 'wird'", "path[2] === 'complete'"]) {
  if (!quranRoute.includes(required)) {
    throw new Error(`Protected daily wird proxy is missing: ${required}`);
  }
}

const khatmahPage = await readFile('app/(member)/khatma/page.tsx', 'utf8');
for (const required of [
  "authenticatedJson<MemberKhatmah[]>('/quran/me/khatmahs')",
  'KhatmahDashboard',
  'force-dynamic',
]) {
  if (!khatmahPage.includes(required)) {
    throw new Error(`Live Khatmah Al-Saad page is missing: ${required}`);
  }
}

const khatmahDashboard = await readFile(
  'components/quran/khatmah-dashboard.tsx',
  'utf8',
);
for (const required of [
  "csrfFetch('/api/quran/khatmahs'",
  "/api/quran/khatmahs/${khatmah.id}/status",
  'إنشاء الختمة',
  'إيقاف مؤقت',
  'استئناف',
  "href={activeKhatmah ? '/wird'",
]) {
  if (!khatmahDashboard.includes(required)) {
    throw new Error(`Khatmah Al-Saad interaction is missing: ${required}`);
  }
}

for (const required of [
  "path[0] === 'khatmahs'",
  "path[2] === 'status'",
  "path[2] === 'progress'",
]) {
  if (!quranRoute.includes(required)) {
    throw new Error(`Protected khatmah proxy is missing: ${required}`);
  }
}

const savedVersesPage = await readFile('app/(member)/verse/page.tsx', 'utf8');
for (const required of [
  "authenticatedJson<SavedVerse[]>('/quran/me/bookmarks')",
  'SavedVersesLibrary',
  'force-dynamic',
]) {
  if (!savedVersesPage.includes(required)) {
    throw new Error(`Live Ayah Rafiqatni page is missing: ${required}`);
  }
}

const savedVersesLibrary = await readFile(
  'components/quran/saved-verses-library.tsx',
  'utf8',
);
for (const required of [
  "/api/quran/bookmarks/${verse.id}",
  "method: 'PUT'",
  "method: 'DELETE'",
  'ملاحظتي الخاصة',
  'فتح في المصحف',
  'navigator.share',
]) {
  if (!savedVersesLibrary.includes(required)) {
    throw new Error(`Ayah Rafiqatni interaction is missing: ${required}`);
  }
}

if (
  !quranRoute.includes("path[0] === 'bookmarks'") ||
  !quranRoute.includes("method === 'PUT'") ||
  !quranRoute.includes('UUID.test(path[1])')
) {
  throw new Error('Protected saved-verse note proxy is missing');
}

const noorTodayPage = await readFile('app/(member)/today/page.tsx', 'utf8');
for (const required of [
  "authenticatedJson<PrayerSchedule>('/prayer-times/schedule?days=2')",
  "authenticatedJson<DailyWird>('/quran/me/wird/today')",
  "authenticatedJson<SavedVerse[]>('/quran/me/bookmarks')",
  'NoorTodayExperience',
  'force-dynamic',
]) {
  if (!noorTodayPage.includes(required)) {
    throw new Error(`Live Noor Al-Youm page is missing: ${required}`);
  }
}

const noorTodayExperience = await readFile(
  'components/today/noor-today-experience.tsx',
  'utf8',
);
for (const required of [
  'fajr-al-saad',
  'al_saad_noor_today_v1:',
  'Asia/Baghdad',
  'موعد الفجر القادم',
  'نية اليوم',
  'عمل خير بسيط',
  'morningVerse.ayah.uthmaniText',
  'تبقى محفوظة على هذا الجهاز فقط',
]) {
  if (!noorTodayExperience.includes(required)) {
    throw new Error(`Noor Al-Youm interaction is missing: ${required}`);
  }
}

const saadSections = await readFile('lib/saad-sections.ts', 'utf8');
if (
  !noorTodayExperience.includes('fajr-al-saad') ||
  !saadSections.includes("title: 'نور اليوم'") ||
  saadSections.includes("slug: 'fajr'") ||
  saadSections.includes("slug: 'place'")
) {
  throw new Error('Fajr and Place must stay inside Noor Al-Youm and Nearby instead of duplicating top-level routes');
}

const majalisPage = await readFile('app/(member)/majalis/page.tsx', 'utf8');
for (const required of [
  "authenticatedJson<MemberGroupSummary[]>('/groups')",
  "authenticatedJson<GroupInvitation[]>('/group-invitations')",
  "authenticatedJson<DiscoverableGroup[]>('/groups/discover')",
  "authenticatedJson<MajalisProfile>('/users/me/profile')",
  'initialGender=',
  'MajalisDashboard',
  'force-dynamic',
]) {
  if (!majalisPage.includes(required)) {
    throw new Error(`Live Majalis page is missing: ${required}`);
  }
}

const majalisDashboard = await readFile(
  'components/majalis/majalis-dashboard.tsx',
  'utf8',
);
for (const required of [
  "csrfFetch('/api/majalis/groups'",
  "csrfFetch('/api/settings/profile'",
  'genderForAudience',
  "'/api/majalis/invitations/'",
  "'accept'",
  "'decline'",
  'إنشاء مجلس قرآن',
  'المجالس المتاحة',
  "useState<GroupKind>('QURAN_MEMORIZATION')",
  "useState<GroupJoinMode>('INVITE_ONLY')",
  "'/api/majalis/groups/' + group.publicId + '/join'",
  "'MIXED'",
  'مختلط',
]) {
  if (!majalisDashboard.includes(required)) {
    throw new Error(`Majalis dashboard interaction is missing: ${required}`);
  }
}

const majlisDetailPage = await readFile(
  'app/(member)/majalis/[groupPublicId]/page.tsx',
  'utf8',
);
if (
  !majlisDetailPage.includes("authenticatedJson<MemberGroupDetail>(") ||
  !majlisDetailPage.includes("'/groups/' + encodeURIComponent(groupPublicId)")
) {
  throw new Error('Private Majlis detail is not loaded from the protected group endpoint');
}

const majlisDetail = await readFile('components/majalis/majlis-detail.tsx', 'utf8');
for (const required of [
  "'/api/majalis/members/search?q='",
  "'/invitations/'",
  'canInviteToGroup',
  'csrfFetch(',
  'MajlisLiveAudioRoom',
  'MajlisResourceReader',
  'تعيين مشرف',
  "'/members/'",
  "method: 'DELETE'",
  'حذف المجلس',
]) {
  if (!majlisDetail.includes(required)) {
    throw new Error(`Majlis membership interaction is missing: ${required}`);
  }
}
for (const forbidden of ['type="file"', 'audioFile', 'إرسال التسميع', 'رفع أول تسجيل']) {
  if (majlisDetail.includes(forbidden)) {
    throw new Error(`Majlis must not expose recording uploads: ${forbidden}`);
  }
}

const majlisLiveRoom = await readFile(
  'components/majalis/majlis-live-audio-room.tsx',
  'utf8',
);
for (const required of [
  'navigator.mediaDevices.getUserMedia',
  'RTCPeerConnection',
  'stun:stun.cloudflare.com:3478',
  "'/live-session/start'",
  "'/live-session/join'",
  "'/live-session/leave'",
  "'/live-session/end'",
  "'/live-session/signals'",
  'الصوت مباشر ولا يتم تسجيله',
]) {
  if (!majlisLiveRoom.includes(required)) {
    throw new Error(`Live Majlis audio room is missing: ${required}`);
  }
}

const majlisResourceReader = await readFile(
  'components/majalis/majlis-resource-reader.tsx',
  'utf8',
);
for (const required of [
  "export type MajlisResourceKind = 'QURAN' | 'BOOK'",
  "'/api/quran/surahs/'",
  'uthmaniText',
  'القرآن الكريم',
  'كتب المجلس',
]) {
  if (!majlisResourceReader.includes(required)) {
    throw new Error(`In-course Majlis reader is missing: ${required}`);
  }
}

const majalisRoute = await readFile('app/api/majalis/[...path]/route.ts', 'utf8');
for (const required of [
  'requireCsrf',
  'GROUP_ID.test',
  'INVITATION_ID.test',
  'MEMBER_ID.test',
  'RECITATION_ID.test',
  "path[2] === 'live-session'",
  "path[3] === 'signals'",
  "path[2] === 'members'",
  "path[2] === 'join'",
  "method === 'PATCH'",
  "method === 'DELETE'",
  'encodeURIComponent',
  "'/group-invitations'",
  "'/members/search?q='",
]) {
  if (!majalisRoute.includes(required)) {
    throw new Error(`Protected Majalis proxy is missing: ${required}`);
  }
}

const duaBoxPage = await readFile('app/(member)/dua-box/page.tsx', 'utf8');
for (const required of [
  "authenticatedJson<DuaRequest[]>('/dua-requests/feed')",
  "authenticatedJson<DuaRequest[]>('/dua-requests/me')",
  'DuaBoxDashboard',
  'force-dynamic',
]) {
  if (!duaBoxPage.includes(required)) {
    throw new Error(`Live Dua Box page is missing: ${required}`);
  }
}

const duaBoxDashboard = await readFile(
  'components/dua/dua-box-dashboard.tsx',
  'utf8',
);
for (const required of [
  "csrfFetch('/api/dua-box/requests'",
  "'/prayers'",
  "'/status'",
  "'/report'",
  'فاعل خير',
  'دعوت له',
  'استُجيب بحمد الله',
  'PRIVATE',
]) {
  if (!duaBoxDashboard.includes(required)) {
    throw new Error(`Dua Box interaction is missing: ${required}`);
  }
}

const duaBoxRoute = await readFile('app/api/dua-box/[...path]/route.ts', 'utf8');
for (const required of [
  'requireCsrf',
  'REQUEST_ID.test',
  "path[2] === 'prayers'",
  "path[2] === 'status'",
  "path[2] === 'report'",
  'encodeURIComponent',
]) {
  if (!duaBoxRoute.includes(required)) {
    throw new Error(`Protected Dua Box proxy is missing: ${required}`);
  }
}

if (
  !saadSections.includes("slug: 'rahmat'") ||
  saadSections.includes("slug: 'dua-box'") ||
  saadSections.includes("slug: 'dua-cloud'") ||
  saadSections.includes("slug: 'lasting-light'")
) {
  throw new Error('Dua and Lasting Light must be reachable through the non-duplicated Rahmat gateway');
}
for (const required of ['سحابة الدعاء', 'أضف دعاء', 'دعواتي', 'id="dua-feed"', 'id="my-duas"']) {
  if (!duaBoxDashboard.includes(required)) {
    throw new Error(`Unified Dua experience is missing: ${required}`);
  }
}

console.log('Al-Saad Dua Box, live-audio Quran Majalis with in-course reading, Noor Al-Youm, saved verses, khatmah, daily wird, Quran, prayer, member card, reconnect refresh, and browser-device onboarding gate passed.');
