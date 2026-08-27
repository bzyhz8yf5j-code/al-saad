import { readFile } from 'node:fs/promises';

const livePrayer = await readFile('components/prayer/prayer-live-companion.tsx', 'utf8');
for (const required of [
  "addEventListener('online'",
  "addEventListener('offline'",
  'visibilitychange',
  'setInterval',
  'al_saad_prayer_schedule_v1',
  '/api/prayer/schedule?days=7',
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

console.log('Al-Saad live prayer, member card, reconnect refresh, and browser-device onboarding gate passed.');
