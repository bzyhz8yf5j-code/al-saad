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
  "import './member-approved-ux-lock.css'",
  "import './member-mobile-start-fix.css'",
  '✦ منصة السعد',
  '<MemberNavigation showSupervision={showSupervision} />',
  '<MemberQuickActions',
  'unreadCount={unreadCount}',
]) {
  if (!memberLayout.includes(marker)) throw new Error(`Member shell UX marker missing: ${marker}`);
}

const navigation = await readFile('components/member/member-navigation.tsx', 'utf8');
for (const marker of ["const mobileItems", 'className="member-bottom-nav"', '{mobileItems.map((item) => {', "label: 'لوحة الإشراف'"]) {
  if (!navigation.includes(marker)) throw new Error(`Member navigation UX marker missing: ${marker}`);
}
for (const legacy of ['member-bottom-nav--supervision', 'mobileItems.slice(0, -1)', 'mobileNavigationItems']) {
  if (navigation.includes(legacy)) throw new Error(`Crowded mobile navigation returned: ${legacy}`);
}

const quickActions = await readFile('components/member/member-quick-actions.tsx', 'utf8');
for (const marker of ['member-quick-actions__trigger', 'aria-expanded={open}', 'if (!open) return;', 'triggerRef.current?.focus()', 'الأجهزة والأمان', 'href="/supervision"', '<SaadThemeToggle />']) {
  if (!quickActions.includes(marker)) throw new Error(`Compact member action marker missing: ${marker}`);
}

const noorPage = await readFile('app/(member)/noor/page.tsx', 'utf8');
for (const marker of ['ابدأ اليوم بصفحة واحدة', 'ابدأ ورد اليوم', 'خطوات اختيارية', 'noor-options__grid']) {
  if (!noorPage.includes(marker)) throw new Error(`Simplified Noor start marker missing: ${marker}`);
}
for (const legacy of ['أربع خطوات لبداية هادئة', 'noor-hero__chips', 'noor-hero__aside', 'noor-progress']) {
  if (noorPage.includes(legacy)) throw new Error(`Crowded Noor start returned: ${legacy}`);
}

const mobileStartStyles = await readFile('app/(member)/member-mobile-start-fix.css', 'utf8');
for (const marker of ['grid-template-columns: repeat(5, minmax(0, 1fr)) !important', 'calc(102px + env(safe-area-inset-bottom))', '.member-quick-actions.is-open', '.noor-option__copy > span']) {
  if (!mobileStartStyles.includes(marker)) throw new Error(`Mobile start-page safeguard missing: ${marker}`);
}

const dashboard = await readFile('app/(member)/dashboard/page.tsx', 'utf8');
const heroIndex = dashboard.indexOf('<header className="saad-home__intro');
const servicesIndex = dashboard.indexOf('shortcuts.map');
if (heroIndex < 0 || servicesIndex < 0 || heroIndex > servicesIndex) {
  throw new Error('Simplified dashboard must introduce the page before the main services.');
}
for (const marker of ['بيت السعد', 'أكمل القرآن', 'الصلاة القادمة', 'خطوة اليوم', 'المجالس', 'رحمات', 'الأسرة', 'قريب منك']) {
  if (!dashboard.includes(marker)) throw new Error(`Simplified dashboard destination missing: ${marker}`);
}
const statusIndex = dashboard.indexOf('<MemberStatusRail');
if (statusIndex < servicesIndex) {
  throw new Error('Member stories must stay below the daily actions and four shortcuts.');
}
for (const crowded of ['dashboard-first-visit', 'dashboard-sections-cta']) {
  if (dashboard.includes(crowded)) throw new Error(`Simplified dashboard contains a removed crowded surface: ${crowded}`);
}

const statusRail = await readFile('components/member/member-status-rail.tsx', 'utf8');
for (const marker of [
  'member-status-rail-v2.module.css',
  'className={styles.addTile}',
  'className={styles.showAll}',
  'styles.railExpanded',
  'displayName="حالتي"',
  'useBodyScrollLock',
  'onTouchStart',
  'onTouchEnd',
  'لحظات السعد',
  'إضافة حالة جديدة',
  'تختفي بعد 24 ساعة',
]) {
  if (!statusRail.includes(marker)) throw new Error(`Approved story UX marker missing: ${marker}`);
}
for (const legacy of ['className={styles.headerAdd}', 'className={styles.plus}']) {
  if (statusRail.includes(legacy)) throw new Error(`Legacy story control returned: ${legacy}`);
}

const approvedUx = await readFile('app/(member)/member-approved-ux-lock.css', 'utf8');
for (const marker of [
  'launch visibility locks only',
  'a[href="/saad-tree"]',
]) {
  if (!approvedUx.includes(marker)) throw new Error(`Approved UX lock marker missing: ${marker}`);
}
for (const legacy of ['member-status-rail-v2_headerAdd', 'member-status-rail-v2_plus']) {
  if (approvedUx.includes(legacy)) throw new Error(`Fragile story override returned: ${legacy}`);
}

const statusStyles = await readFile('components/member/member-status-rail-v2.module.css', 'utf8');
for (const marker of [
  '.addTile',
  '.addCircle',
  '.showAll',
  '.railExpanded',
  '.storyStage',
  ':global(html[data-theme=\'dark\']) .shell',
  '@media (max-width: 720px)',
]) {
  if (!statusStyles.includes(marker)) throw new Error(`Story styling marker missing: ${marker}`);
}
for (const legacy of ['.headerAdd', '.plus']) {
  if (statusStyles.includes(legacy)) throw new Error(`Legacy story styling returned: ${legacy}`);
}

console.log('Al-Saad approved naming, simplified mobile start, compact member actions, five-item navigation, story rail, Saad Tree visibility and theme compatibility gate passed.');
