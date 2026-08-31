import { readFile } from 'node:fs/promises';

const dashboard = await readFile('app/(member)/dashboard/page.tsx', 'utf8');
if (!dashboard.includes('MemberStatusRail') || !dashboard.includes('currentMember')) {
  throw new Error('Bayt Al-Saad must render the authenticated member status rail');
}

const rail = await readFile('components/member/member-status-rail.tsx', 'utf8');
for (const required of [
  "fetch('/api/statuses/mine'",
  "fetch('/api/statuses/feed'",
  "csrfFetch('/api/statuses'",
  "csrfFetch('/api/statuses/media'",
  "'/view'",
  "'/viewers'",
  "'/media'",
  "method: 'DELETE'",
  "kind === 'PRAYER'",
  'تختفي بعد 24 ساعة',
  'إضافة حالة جديدة',
  'حذف الحالة',
  'maxLength={600}',
  'type="file"',
  'video/mp4',
  '25 * 1024 * 1024',
  'مشاهدة',
  'المشاهدون',
]) {
  if (!rail.includes(required)) {
    throw new Error(`Member status experience is missing: ${required}`);
  }
}

const proxy = await readFile('app/api/statuses/[[...path]]/route.ts', 'utf8');
for (const required of [
  'requireCsrf',
  'authenticatedRawRequest',
  "return '/statuses/feed'",
  "return '/statuses/me'",
  "return '/statuses'",
  "return '/statuses/media'",
  "path[1] === 'view'",
  "path[1] === 'viewers'",
  "path[1] === 'media'",
  'STATUS_ID.test',
  'encodeURIComponent',
  'request.formData()',
]) {
  if (!proxy.includes(required)) {
    throw new Error(`Protected member status proxy is missing: ${required}`);
  }
}

console.log('Al-Saad member story Web text, prayer, photo/video, and viewer experience gate passed.');
