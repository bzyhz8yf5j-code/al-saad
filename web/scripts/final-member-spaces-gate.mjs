import { access, readFile } from 'node:fs/promises';

const pages = [
  {
    path: 'app/(member)/pause/page.tsx',
    required: ['وقفة السعد', 'getDailyPause', 'PauseShareButton', 'href="/quran"', 'href="/today"'],
  },
  {
    path: 'app/(member)/rahmat/page.tsx',
    required: ['رحمات السعد', 'RAHMAT_LINKS', 'الخصوصية لا تتغير', 'final-space-link-grid'],
  },
  {
    path: 'app/(member)/dar/page.tsx',
    required: ['دار السعد', 'DAR_LINKS', 'href="/quran"', 'href="/library"'],
  },
  {
    path: 'app/(member)/library/page.tsx',
    required: ['مكتبة السعد', 'LibraryExplorer', 'SAAD_LIBRARY_LINKS', 'المكتبة لا تنسخ القرآن'],
  },
];

for (const page of pages) {
  const content = await readFile(page.path, 'utf8');
  for (const marker of page.required) {
    if (!content.includes(marker)) {
      throw new Error(`Final member space ${page.path} is missing: ${marker}`);
    }
  }
}

const model = await readFile('lib/final-member-spaces.ts', 'utf8');
for (const marker of [
  'DAILY_PAUSES',
  'SAAD_LIBRARY_LINKS',
  'RAHMAT_LINKS',
  'DAR_LINKS',
  "href: '/quran'",
  "href: '/nearby'",
  "href: '/impact-report'",
  'getDailyPause',
]) {
  if (!model.includes(marker)) {
    throw new Error(`Final member spaces content model is missing: ${marker}`);
  }
}

const client = await readFile('components/member/final-member-spaces-client.tsx', 'utf8');
for (const marker of [
  "'use client'",
  'LibraryExplorer',
  'normalizeArabic',
  'navigator.share',
  'navigator.clipboard.writeText',
  'aria-live="polite"',
]) {
  if (!client.includes(marker)) {
    throw new Error(`Final member spaces client behavior is missing: ${marker}`);
  }
}

const sections = await readFile('lib/saad-sections.ts', 'utf8');
for (const slug of ['pause', 'rahmat', 'library']) {
  const blockStart = sections.indexOf(`slug: '${slug}'`);
  if (blockStart < 0) throw new Error(`Section registry is missing ${slug}`);
  const nextBlock = sections.indexOf('\n      {', blockStart + 10);
  const block = sections.slice(blockStart, nextBlock > 0 ? nextBlock : sections.length);
  if (!block.includes("status: 'متاح الآن'")) {
    throw new Error(`Final member section is not marked available: ${slug}`);
  }
}

if (sections.includes("slug: 'dar'")) {
  throw new Error('Dar Al-Saad must stay a menu gateway, not a duplicated section card');
}
if (sections.includes("slug: 'dua-box'") || sections.includes("slug: 'dua-cloud'") || sections.includes("slug: 'lasting-light'")) {
  throw new Error('Rahmat child services must not be duplicated as top-level section cards');
}

const sectionSlugs = [...sections.matchAll(/slug: '([^']+)'/g)].map((match) => match[1]);
for (const slug of sectionSlugs) {
  try {
    await access(`app/(member)/${slug}/page.tsx`);
  } catch {
    throw new Error(`Live section is missing its dedicated route: ${slug}`);
  }
}
try {
  await access('app/(member)/[section]/page.tsx');
  throw new Error('Generic disabled preview route must not return to the review-ready build');
} catch (error) {
  if (error instanceof Error && error.message.includes('Generic disabled preview route')) throw error;
}

const proxy = await readFile('proxy.ts', 'utf8');
for (const slug of ['pause', 'rahmat', 'dar', 'library']) {
  if (!proxy.includes(`'/${slug}/:path*'`)) {
    throw new Error(`Final member section is missing refresh protection: ${slug}`);
  }
}

const layout = await readFile('app/(member)/layout.tsx', 'utf8');
if (!layout.includes("import './member-final-spaces-batch.css';")) {
  throw new Error('Final member spaces stylesheet is not loaded by member layout');
}

const avatarComponent = await readFile('components/member/member-avatar.tsx', 'utf8');
for (const marker of [
  '/brand/al-saad-app-icon-192.png',
  '/api/members/',
  'onError={() => setFailed(true)}',
]) {
  if (!avatarComponent.includes(marker)) {
    throw new Error(`Member avatar fallback contract is missing: ${marker}`);
  }
}

for (const path of [
  'app/(member)/layout.tsx',
  'app/(member)/saad-card/page.tsx',
  'app/(member)/settings/page.tsx',
  'components/settings/avatar-manager.tsx',
  'components/member/member-status-rail.tsx',
  'components/family/family-dashboard.tsx',
  'components/messaging/messages-workspace.tsx',
]) {
  const content = await readFile(path, 'utf8');
  for (const legacy of ['charAt(0)', 'slice(0, 1)', 'function initial(']) {
    if (content.includes(legacy)) {
      throw new Error(`Legacy first-letter avatar returned in ${path}: ${legacy}`);
    }
  }
}

const styles = await readFile('app/(member)/member-final-spaces-batch.css', 'utf8');
for (const marker of [
  '.final-space-hero',
  '.final-pause-card',
  '.final-space-library__tools',
  '@media (max-width: 760px)',
  '@media (prefers-reduced-motion: reduce)',
]) {
  if (!styles.includes(marker)) {
    throw new Error(`Final member spaces responsive styling is missing: ${marker}`);
  }
}

console.log('Final Al-Saad member spaces gate passed: every listed section has a dedicated real route and no disabled preview fallback remains.');
