import { readFile } from 'node:fs/promises';

const treePage = await readFile('app/(member)/saad-tree/page.tsx', 'utf8');
for (const required of [
  "authenticatedJson<SaadImpactCard>('/saad-card/me')",
  'growthStageForLevel',
  'growthStageProgress',
  "href=\"/achievements\"",
  "href=\"/impact-report\"",
  'من دون ترتيب بين الأعضاء أو منافسة مزعجة',
]) {
  if (!treePage.includes(required)) {
    throw new Error(`Saad Tree journey is missing: ${required}`);
  }
}

const achievementsPage = await readFile(
  'app/(member)/achievements/page.tsx',
  'utf8',
);
for (const required of [
  "authenticatedJson<SaadImpactCard>('/saad-card/me')",
  'const inProgress =',
  'achievement.progress',
  'achievement.target',
  'وليست لوحة ترتيب بين الأعضاء',
]) {
  if (!achievementsPage.includes(required)) {
    throw new Error(`Saad achievements journey is missing: ${required}`);
  }
}

const impactReportPage = await readFile(
  'app/(member)/impact-report/page.tsx',
  'utf8',
);
for (const required of [
  "authenticatedJson<SaadImpactCard>('/saad-card/me')",
  'growthStageForLevel',
  'averageMemorizationGrade',
  'لا يُنشر تلقائياً',
  'خصوصيتك أولاً',
]) {
  if (!impactReportPage.includes(required)) {
    throw new Error(`Saad impact report is missing: ${required}`);
  }
}

const cardPage = await readFile('app/(member)/saad-card/page.tsx', 'utf8');
for (const required of [
  "authenticatedJson<SaadCard>('/saad-card/me')",
  "href=\"/saad-tree\"",
  "href=\"/achievements\"",
  "href=\"/impact-report\"",
]) {
  if (!cardPage.includes(required)) {
    throw new Error(`Saad Card impact integration is missing: ${required}`);
  }
}

const sections = await readFile('lib/saad-sections.ts', 'utf8');
for (const required of [
  "slug: 'saad-tree'",
  "title: 'شجرة السعد'",
  "slug: 'achievements'",
  "title: 'لوحة الإنجازات'",
  "slug: 'impact-report'",
  "title: 'تقرير أثر السعد'",
]) {
  if (!sections.includes(required)) {
    throw new Error(`Saad impact section registry is missing: ${required}`);
  }
}

const impactStyles = await readFile(
  'app/(member)/member-impact-journey-batch.css',
  'utf8',
);
for (const required of [
  '.saad-tree-visual',
  '.impact-achievement-grid',
  '.impact-report-grid',
  '@media (max-width: 640px)',
]) {
  if (!impactStyles.includes(required)) {
    throw new Error(`Saad impact responsive styling is missing: ${required}`);
  }
}

console.log('Saad impact journey gate passed: card, tree, achievements, private impact report, and responsive release surfaces are wired to the live card contract.');
