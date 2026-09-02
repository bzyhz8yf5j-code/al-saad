import { readFile } from 'node:fs/promises';

const rootLayout = await readFile('app/layout.tsx', 'utf8');
for (const marker of ['d.dataset.saadTheme=r', 'd.dataset.theme=r', 'd.dataset.saadThemeMode=m']) {
  if (!rootLayout.includes(marker)) throw new Error(`Theme bootstrap compatibility missing: ${marker}`);
}

const themeToggle = await readFile('components/theme/saad-theme-toggle.tsx', 'utf8');
for (const marker of ['root.dataset.saadTheme = resolved', 'root.dataset.theme = resolved']) {
  if (!themeToggle.includes(marker)) throw new Error(`Theme runtime compatibility missing: ${marker}`);
}

const memberLayout = await readFile('app/(member)/layout.tsx', 'utf8');
for (const marker of [
  "import './member-ux-polish-batch.css'",
  'topbar-action topbar-action--supervision',
  'href="/supervision"',
  '<MemberNavigation showSupervision={showSupervision} />',
]) {
  if (!memberLayout.includes(marker)) throw new Error(`Member shell UX marker missing: ${marker}`);
}

const navigation = await readFile('components/member/member-navigation.tsx', 'utf8');
for (const marker of ['member-bottom-nav--supervision', "data-supervision={item.href === '/supervision'", "label: 'الإشراف'"]) {
  if (!navigation.includes(marker)) throw new Error(`Supervision navigation UX marker missing: ${marker}`);
}

const dashboard = await readFile('app/(member)/dashboard/page.tsx', 'utf8');
const heroIndex = dashboard.indexOf('<section className="dashboard-hero">');
const statusIndex = dashboard.indexOf('<MemberStatusRail');
if (heroIndex < 0 || statusIndex < 0 || heroIndex > statusIndex) {
  throw new Error('Dashboard must explain the product before showing member stories.');
}
for (const marker of ['dashboard-first-visit', 'أول مرة تدخل السعد؟', 'ابدأ من قاعة النور']) {
  if (!dashboard.includes(marker)) throw new Error(`First-visit guidance missing: ${marker}`);
}

const statusRail = await readFile('components/member/member-status-rail.tsx', 'utf8');
for (const marker of [
  "member-status-rail-v2.module.css",
  'headerAdd',
  'useBodyScrollLock',
  'onTouchStart',
  'onTouchEnd',
  'إضافة حالة جديدة',
  'مشاركة أو دعاء',
]) {
  if (!statusRail.includes(marker)) throw new Error(`Story V2 UX marker missing: ${marker}`);
}

const statusStyles = await readFile('components/member/member-status-rail-v2.module.css', 'utf8');
for (const marker of [
  '.headerAdd',
  '.plus',
  '.storyStage',
  ':global(html[data-theme=\'dark\']) .shell',
  '@media (max-width: 720px)',
]) {
  if (!statusStyles.includes(marker)) throw new Error(`Story V2 styling marker missing: ${marker}`);
}

console.log('Al-Saad UX polish, story V2, supervision navigation and theme compatibility gate passed.');
