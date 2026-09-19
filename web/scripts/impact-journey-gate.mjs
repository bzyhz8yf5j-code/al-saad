import { readFile } from 'node:fs/promises';

function requireAll(source, required, label) {
  for (const value of required) {
    if (!source.includes(value)) {
      throw new Error(`${label} is missing: ${value}`);
    }
  }
}

function forbidAny(source, forbidden, label) {
  for (const value of forbidden) {
    if (source.includes(value)) {
      throw new Error(`${label} contains a removed current-UI marker: ${value}`);
    }
  }
}

const achievementsPage = await readFile(
  'app/(member)/achievements/page.tsx',
  'utf8',
);
requireAll(
  achievementsPage,
  [
    "authenticatedJson<SaadImpactCard>('/saad-card/me')",
    'const inProgress =',
    'achievement.progress',
    'achievement.target',
    'وليست لوحة ترتيب بين الأعضاء',
    'href="/saad-card"',
  ],
  'Saad achievements journey',
);
forbidAny(
  achievementsPage,
  ['href="/saad-tree"', 'شجرة السعد'],
  'Saad achievements current UI',
);

const impactReportPage = await readFile(
  'app/(member)/impact-report/page.tsx',
  'utf8',
);
requireAll(
  impactReportPage,
  [
    "authenticatedJson<SaadImpactCard>('/saad-card/me')",
    'مستوى الأثر',
    'averageMemorizationGrade',
    'لا يُنشر تلقائياً',
    'خصوصيتك أولاً',
    'href="/saad-card"',
    'href="/achievements"',
  ],
  'Saad impact report',
);
forbidAny(
  impactReportPage,
  ['href="/saad-tree"', 'مرحلة الشجرة', 'شجرة السعد'],
  'Saad impact report current UI',
);

const cardPage = await readFile('app/(member)/saad-card/page.tsx', 'utf8');
requireAll(
  cardPage,
  [
    "authenticatedJson<SaadCard>('/saad-card/me')",
    'href="/achievements"',
    'href="/impact-report"',
  ],
  'Saad Card impact integration',
);
forbidAny(
  cardPage,
  ['href="/saad-tree"', 'شجرة السعد'],
  'Saad Card current UI',
);

const sections = await readFile('lib/saad-sections.ts', 'utf8');
requireAll(
  sections,
  [
    "slug: 'saad-card'",
    "title: 'بطاقة السعد'",
    "slug: 'achievements'",
    "title: 'لوحة الإنجازات'",
    "slug: 'impact-report'",
    "title: 'تقرير أثر السعد'",
    'مستوى الأثر',
  ],
  'Saad impact visible section registry',
);
forbidAny(
  sections,
  ["slug: 'saad-tree'", "title: 'شجرة السعد'"],
  'Saad impact visible section registry',
);

const visibleSpaces = await readFile('lib/final-member-spaces.ts', 'utf8');
forbidAny(
  visibleSpaces,
  ["href: '/saad-tree'", "title: 'شجرة السعد'", "action: 'شاهد شجرة السعد'"],
  'Saad visible library and daily prompts',
);

const impactStyles = await readFile(
  'app/(member)/member-impact-journey-batch.css',
  'utf8',
);
requireAll(
  impactStyles,
  [
    '.impact-achievement-grid',
    '.impact-report-grid',
    '@media (max-width: 640px)',
  ],
  'Saad impact responsive styling',
);

console.log('Saad current impact gate passed: card, achievements and private impact report are visible without Saad Tree duplication.');
