import { readFileSync } from 'node:fs';

function file(path) {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
}

const page = file('app/(member)/notifications/page.tsx');
const workspace = file('components/notifications/notifications-workspace.tsx');
const proxy = file('app/api/notifications/[...path]/route.ts');
const navigation = file('components/member/member-navigation.tsx');
const layout = file('app/(member)/layout.tsx');
const quickActions = file('components/member/member-quick-actions.tsx');
const styles = file('app/(member)/notifications/notifications.css');
const ios = readFileSync(new URL('../../ios/AlSaad/Notifications/NotificationCenterView.swift', import.meta.url), 'utf8');

for (const marker of [
  "authenticatedJson<SaadNotification[]>('/notifications')",
  "authenticatedJson<{ count: number }>('/notifications/unread-count')",
]) {
  if (!page.includes(marker)) throw new Error(`Notification server surface missing: ${marker}`);
}

for (const marker of [
  'safeActionHref',
  "csrfFetch('/api/notifications/read-all'",
  '/archive',
  'initialUnreadCount',
]) {
  if (!workspace.includes(marker)) throw new Error(`Notification client contract missing: ${marker}`);
}

for (const marker of ['requireCsrf', "path[0] === 'read-all'", "['read', 'archive']"]) {
  if (!proxy.includes(marker)) throw new Error(`Protected notification proxy missing: ${marker}`);
}

for (const marker of ["href: '/messages'", "href: '/notifications'"]) {
  if (!navigation.includes(marker)) throw new Error(`Member navigation missing: ${marker}`);
}

for (const marker of [
  "authenticatedJson<{ count: number }>('/notifications/unread-count')",
  '<MemberQuickActions',
  'unreadCount={unreadCount}',
]) {
  if (!layout.includes(marker)) throw new Error(`Member notification shell integration missing: ${marker}`);
}

for (const marker of [
  'topbar-action__badge',
  'member-quick-actions__trigger-badge',
  'href="/notifications"',
]) {
  if (!quickActions.includes(marker)) throw new Error(`Member notification menu integration missing: ${marker}`);
}

for (const marker of ['notifications-hero', 'notification-card', "html[data-theme='dark']"]) {
  if (!styles.includes(marker)) throw new Error(`Notification responsive styling missing: ${marker}`);
}

for (const marker of ['showUnreadOnly', 'alSaadHero()', 'قراءة الكل', 'NotificationCardView']) {
  if (!ios.includes(marker)) throw new Error(`Native notification design parity missing: ${marker}`);
}

console.log('Al-Saad social and notification prelaunch gate passed for Web and native iPhone surfaces.');
