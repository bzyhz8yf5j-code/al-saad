import { readFile } from 'node:fs/promises';

function requireAll(source, markers, label) {
  for (const marker of markers) {
    if (!source.includes(marker)) throw new Error(`${label} is missing: ${marker}`);
  }
}

const layout = await readFile('app/(member)/layout.tsx', 'utf8');
requireAll(layout, [
  "import './member-shell-v2.css'",
  'اختر خطوتك التالية فقط',
  '<MemberNavigation showSupervision={showSupervision} />',
], 'Focused member shell');

const navigation = await readFile('components/member/member-navigation.tsx', 'utf8');
requireAll(navigation, [
  "{ href: '/dashboard', label: 'بيت السعد'",
  "{ href: '/majalis', label: 'المجالس'",
  "{ href: '/quran', label: 'القرآن الكريم'",
  "{ href: '/rahmat', label: 'رحمات السعد'",
  "{ href: '/family', label: 'سعد الأسرة'",
  "{ href: '/messages', label: 'الرسائل'",
  "{ href: '/community', label: 'مجتمع السعد'",
  "{ href: '/sections', label: 'خدمات أخرى'",
  'className="member-nav-more"',
  'خدمات أخرى',
], 'Simplified desktop navigation');
const mobileBlock = navigation.slice(
  navigation.indexOf('const mobileItems'),
  navigation.indexOf('function matchesPath'),
);
const mobileHrefCount = [...mobileBlock.matchAll(/href: '\/[^']+'/g)].length;
if (mobileHrefCount !== 5) {
  throw new Error(`Mobile navigation must stay at five items, found ${mobileHrefCount}`);
}
for (const href of ['/dashboard', '/majalis', '/quran', '/messages', '/settings']) {
  if (!mobileBlock.includes(`href: '${href}'`)) {
    throw new Error(`Mobile navigation is missing ${href}`);
  }
}

const dashboard = await readFile('app/(member)/dashboard/page.tsx', 'utf8');
requireAll(dashboard, [
  'saad-home__resume',
  'بيت السعد',
  'أكمل القرآن',
  'الصلاة القادمة',
  'خطوة اليوم',
  'shortcuts.map',
  '/rahmat',
  '/family',
  '/nearby',
  '<MemberStatusRail',
  'href="/mihrab"',
  'href="/today"',
  'href="/community"',
], 'Focused dashboard');
const servicesIndex = dashboard.indexOf('shortcuts.map');
const statusIndex = dashboard.indexOf('<MemberStatusRail');
if (servicesIndex < 0 || statusIndex < servicesIndex) {
  throw new Error('Member stories must remain below the simplified primary destinations.');
}
for (const crowdedMarker of ['saadSectionGroups.map', 'dashboard-sections">', 'dashboard-first-visit', 'dashboard-sections-cta', "href: '/messages'", "href: '/settings'"]) {
  if (dashboard.includes(crowdedMarker)) {
    throw new Error(`Dashboard became crowded again: ${crowdedMarker}`);
  }
}

const community = await readFile('app/(member)/community/page.tsx', 'utf8');
requireAll(community, [
  'الأعضاء والتواصل',
  'قريب منك',
  'بذرة السعد',
  'المجالس ورحمات السعد وسعد الأسرة',
], 'Unique Community landing');
for (const duplicate of ['CommunityWorkspace', '<MemberStatusRail', "href: '/majalis'", "href: '/family'", "href: '/rahmat'"]) {
  if (community.includes(duplicate)) {
    throw new Error(`Community duplicated another canonical service: ${duplicate}`);
  }
}

const quickActions = await readFile('components/member/member-quick-actions.tsx', 'utf8');
if (quickActions.includes('href="/community"')) {
  throw new Error('Community should have one navigation entry, not another quick-action duplicate.');
}
if (navigation.includes("href: '/nearby'") || quickActions.includes('href="/nearby"')) {
  throw new Error('Nearby must stay inside Community instead of appearing as a duplicate navigation path.');
}

const sectionRegistry = await readFile('lib/saad-sections.ts', 'utf8');
if (sectionRegistry.includes("slug: 'community'")) {
  throw new Error('Section registry must not publish a duplicate Community/councils card.');
}

const sections = await readFile('app/(member)/sections/page.tsx', 'utf8');
requireAll(sections, [
  'saadSectionGroups.map',
  'getSaadSectionHref',
  'sections-directory-nav',
  'كل الأقسام',
], 'Sections directory');

const proxy = await readFile('proxy.ts', 'utf8');
if (!proxy.includes("'/sections/:path*'")) {
  throw new Error('Sections directory is missing protected refresh routing');
}

const publicSite = await readFile('lib/public-site.ts', 'utf8');
if (!publicSite.includes("'/sections'")) {
  throw new Error('Sections directory is missing from private indexing boundary');
}

const brandStyles = await readFile('app/(member)/member-brand-navy-gold.css', 'utf8');
requireAll(brandStyles, ['#0a2342', '#06172d', '#d4a646', '.member-bottom-nav'], 'Approved member navy/gold identity');

const shellStyles = await readFile('app/(member)/member-shell-v2.css', 'utf8');
requireAll(shellStyles, [
  '.member-nav-more',
  '.dashboard-hero--focused',
  '.dashboard-quick--focused',
  'grid-template-columns: repeat(3, minmax(0, 1fr))',
  '.dashboard-sections-cta',
  '.sections-directory-nav',
  'grid-template-columns: repeat(5, minmax(0, 1fr)) !important',
], 'Member shell v2 styling');

console.log('Al-Saad focused member shell, five-item mobile navigation, compact dashboard and sections directory gate passed.');
