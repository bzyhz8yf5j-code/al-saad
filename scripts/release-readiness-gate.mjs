import { access, readFile } from 'node:fs/promises';

async function text(path) {
  return readFile(path, 'utf8');
}

async function requireFile(path) {
  await access(path);
}

function requireAll(source, values, label) {
  for (const value of values) {
    if (!source.includes(value)) {
      throw new Error(`${label} is missing required release marker: ${value}`);
    }
  }
}

for (const path of [
  '.github/workflows/web-check.yml',
  '.github/workflows/prisma-validate.yml',
  '.github/workflows/db-baseline.yml',
  '.github/workflows/post-merge-smoke.yml',
  '.github/workflows/ios-check.yml',
  'release/1.0-readiness.md',
  'web/scripts/release-readiness-gate.mjs',
  'backend/scripts/supervision-console-smoke-test.mjs',
]) {
  await requireFile(path);
}

const roadmap = await text('roadmap.md');
requireAll(
  roadmap,
  [
    '## الإصدار 1.0 — بوابة الإطلاق',
    'لوحة إشراف عربية',
    'Release 1.0 Readiness',
    'API إنتاجي HTTPS',
    'تفعيل حماية `main`',
  ],
  'Roadmap 1.0 gate',
);
if (roadmap.includes('## الإصدار 1.0\n- الإطلاق الرسمي')) {
  throw new Error('Roadmap must not represent 1.0 as an unconditional launch');
}

const readme = await text('README.md');
requireAll(
  readme,
  ['مرشح جاهزية الإصدار 1.0', 'لا يُعد هذا النص إعلانًا بأن الإصدار 1.0 نُشر رسميًا'],
  'README release status',
);
if (readme.includes('## النسخة الحالية\n\nSaad Platform 1.0')) {
  throw new Error('README must not claim released 1.0 before the release decision');
}

const status = await text('PROJECT_STATUS.md');
requireAll(
  status,
  [
    'Release 1.0 Readiness Candidate',
    'DB-2.5',
    'لوحة الإشراف',
    '2026-08-28',
    '114 سورة و6236 آية',
  ],
  'PROJECT_STATUS freshness',
);

const release = await text('release/1.0-readiness.md');
requireAll(
  release,
  [
    'مرشح جاهزية 1.0',
    'Web Application Check',
    'Prisma and Backend Check',
    'DB-1.0 Baseline and Recovery',
    'Post-Merge Staging Smoke',
    'iOS Application Check',
    'Release 1.0 Readiness',
    'نور باقٍ',
    'سعد الأسرة',
    'عنوان API إنتاجي',
    'HTTPS',
  ],
  'Release contract',
);

const webPackage = await text('web/package.json');
requireAll(
  webPackage,
  ['"version": "0.5.0"', '"test:release-readiness"', 'npm run test:release-readiness'],
  'Web release gate wiring',
);

const backendPackage = await text('backend/package.json');
requireAll(
  backendPackage,
  ['"test:supervision-console"'],
  'Backend supervision gate wiring',
);

const backendWorkflow = await text('.github/workflows/prisma-validate.yml');
requireAll(
  backendWorkflow,
  ['Run supervision permission and audit smoke test', 'npm run test:supervision-console'],
  'Backend CI supervision gate',
);

const iosReadme = await text('ios/README.md');
requireAll(iosReadme, ['Delivered through iOS v0.5.0'], 'iOS documented baseline');

console.log('Al-Saad repository Release 1.0 Readiness contract gate passed.');
