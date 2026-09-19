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

function forbidAny(source, values, label) {
  for (const value of values) {
    if (source.includes(value)) {
      throw new Error(`${label} contains stale or unsafe release marker: ${value}`);
    }
  }
}

for (const path of [
  '.github/workflows/web-check.yml',
  '.github/workflows/prisma-validate.yml',
  '.github/workflows/db-baseline.yml',
  '.github/workflows/post-merge-smoke.yml',
  '.github/workflows/ios-check.yml',
  '.github/workflows/production-config-check.yml',
  'release/1.0-readiness.md',
  'release/1.0-final-checklist.md',
  'release/1.0-launch-decision.md',
  'deploy/PRODUCTION_READINESS.md',
  'deploy/MAIN_BRANCH_PROTECTION.md',
  'deploy/production-backend.env.example',
  'deploy/production-web.env.example',
  'web/scripts/release-readiness-gate.mjs',
  'web/scripts/production-env-contract-test.cjs',
  'backend/scripts/supervision-console-smoke-test.mjs',
  'backend/scripts/production-env-contract-test.ts',
  'ios/AlSaad/Networking/APIClient+ReleaseParity.swift',
  'ios/AlSaad/Networking/APIModels+ReleaseParity.swift',
  'ios/AlSaad/Family/FamilyView.swift',
  'ios/AlSaad/Family/FamilyDetailView.swift',
  'ios/AlSaad/LastingLight/LastingLightView.swift',
  'ios/AlSaadTests/ReleaseParityModelsTests.swift',
]) {
  await requireFile(path);
}

const roadmap = await text('roadmap.md');
requireAll(
  roadmap,
  [
    '## الإصدار 1.0 — بوابة الإطلاق',
    'رقم الهاتف',
    'مصحف كامل',
    'قبلة السعد',
    'رحلة الأثر',
    'وقفة السعد',
    'Production Live Smoke',
    'Protect main',
    'Production backup/restore drill',
    'release/1.0-launch-decision.md',
    'التوسعة المشروطة — مجالس السعد حتى 30 حاضراً',
    'Cloudflare Realtime SFU + TURN',
    'مايك مفتوح للطلاب',
    'طلب التحدث / رفع اليد',
    'منع إعادة فتح الميكروفون',
    'قبول أو رفض طلب الانضمام',
    'للرجال فقط',
    'للنساء فقط',
    'لا تسجيل ولا حفظ للصوت',
  ],
  'Roadmap 1.0 gate',
);
forbidAny(
  roadmap,
  [
    '- [ ] تشغيل `Production Live Smoke`',
    '- [ ] تفعيل حماية `main`',
    '- [ ] تجهيز **API إنتاجي HTTPS**',
  ],
  'Roadmap completed operational state',
);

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
    'Release 1.0 Production Readiness Candidate',
    'DB-2.5',
    'Actions runners restored',
    '114 سورة و6236 آية',
    'Protect main',
    'رحلة الأثر',
    'وقفة السعد',
    'مكتبة السعد',
    'release/1.0-launch-decision.md',
    '2026-08-29',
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
    'Production Configuration Check',
    'iOS Application Check',
    'Release 1.0 Readiness',
    'رقم الهاتف',
    'مصحف كامل',
    'قبلة السعد',
    'وقفة السعد',
    'تقرير أثر',
    'Protect main',
    'Production backup/restore drill',
    'release/1.0-launch-decision.md',
  ],
  'Release contract',
);

const productionDoc = await text('deploy/PRODUCTION_READINESS.md');
requireAll(
  productionDoc,
  [
    'الحالة الإنتاجية المتحققة',
    'DEPLOYMENT_ENV=production',
    'AL_SAAD_DEPLOYMENT_ENV=production',
    'Production Live Smoke',
    'Production backup/restore drill',
    'Protect main',
    'Verify release contract and required gates',
    'release/1.0-launch-decision.md',
    'No-Go',
  ],
  'Production deployment contract',
);
forbidAny(
  productionDoc,
  ['الحماية الفعلية ما زالت حاجزًا تشغيليًا', 'metadata الحالية لـ`main` ما زالت تعرض `protected: false`'],
  'Production protection state',
);

const branchProtection = await text('deploy/MAIN_BRANCH_PROTECTION.md');
requireAll(
  branchProtection,
  [
    'Ruleset ID: `21962866`',
    'Protect main',
    'الحالة: Active',
    'لا يوجد bypass روتيني',
    'Prevent force-push',
    'Issue #31',
    'Verify release contract and required gates',
    'integration ID',
    '15368',
    'path filters',
  ],
  'Main branch protection policy',
);
forbidAny(
  branchProtection,
  ['الحماية حاجزًا تشغيليًا قبل إعلان 1.0', '`main` غير المحمي'],
  'Main branch protection current state',
);

const finalChecklist = await text('release/1.0-final-checklist.md');
requireAll(
  finalChecklist,
  [
    'Protect main',
    'Production backup/restore drill',
    'APNs',
    'SMS OTP',
    'release/1.0-launch-decision.md',
    'v1.0.0',
  ],
  'Final release checklist',
);

const decision = await text('release/1.0-launch-decision.md');
requireAll(
  decision,
  [
    'Web scope',
    'iPhone scope',
    'Remote APNs',
    'SMS OTP',
    'Production backup/restore drill',
    'Final Production review',
    'Release commit',
    'Release tag',
  ],
  'Launch decision record',
);
const pendingDecision = decision.includes('> **Status: PENDING**');
const approvedDecision = decision.includes('> **Status: APPROVED**');
if (pendingDecision === approvedDecision) {
  throw new Error('Launch decision must contain exactly one supported status: PENDING or APPROVED');
}

const backendEnv = await text('backend/src/common/env.validation.ts');
requireAll(
  backendEnv,
  [
    "DEPLOYMENT_ENV = 'local'",
    "config.DEPLOYMENT_ENV !== 'production'",
    'DELIVERY_TEST_MODE must be false in production',
    'must not use a documented placeholder value',
    'CORS origin must be a public HTTPS origin without a path',
    'DATABASE_URL must not point to a loopback host in production',
    'LOCAL_STORAGE_PATH must be an absolute persistent-disk path',
  ],
  'Backend production fail-closed validation',
);

const webDeploymentEnv = await text('web/lib/deployment-env.ts');
requireAll(
  webDeploymentEnv,
  [
    'AL_SAAD_DEPLOYMENT_ENV',
    "deployment !== 'production'",
    'AL_SAAD_API_URL must point to the production /api/v1 endpoint',
    'NEXT_PUBLIC_SITE_URL must be a public HTTPS origin without a path',
    'AL_SAAD_CSRF_SECRET must contain at least 32 characters',
    'AL_SAAD_CSRF_SECRET must not use a documented placeholder value',
  ],
  'Web production fail-closed validation',
);

const stagingBlueprint = await text('render.yaml');
requireAll(
  stagingBlueprint,
  ['DEPLOYMENT_ENV', 'value: staging', 'AL_SAAD_DEPLOYMENT_ENV'],
  'Staging deployment identity',
);

const webPackage = await text('web/package.json');
requireAll(
  webPackage,
  [
    '"test:release-readiness"',
    'npm run test:release-readiness',
    '"test:production-env"',
    'npm run test:production-env',
  ],
  'Web release gate wiring',
);

const backendPackage = await text('backend/package.json');
requireAll(
  backendPackage,
  ['"test:supervision-console"', '"test:production-env"'],
  'Backend release gate wiring',
);

const backendWorkflow = await text('.github/workflows/prisma-validate.yml');
requireAll(
  backendWorkflow,
  ['Run supervision permission and audit smoke test', 'npm run test:supervision-console'],
  'Backend CI supervision gate',
);

const productionWorkflow = await text('.github/workflows/production-config-check.yml');
requireAll(
  productionWorkflow,
  [
    'Production Configuration Check',
    'Verify Backend and Web production environment contracts',
    'Run Backend production environment contract',
    'Run Web production environment contract',
    'npm run test:production-env',
  ],
  'Production configuration CI gate',
);

const iosReadme = await text('ios/README.md');
requireAll(
  iosReadme,
  [
    'Delivered through iOS v0.5.0',
    'Release 1.0 native parity candidate',
    'سعد الأسرة',
    'نور باقٍ',
    'PROTECTED',
  ],
  'iOS documented parity candidate',
);

const iosProject = await text('ios/project.yml');
const iosParityClient = await text('ios/AlSaad/Networking/APIClient+ReleaseParity.swift');
requireAll(
  iosParityClient,
  [
    'families/invitations',
    'wird/today',
    'dua-requests/feed',
    'dua-requests/me',
    'createDuaRequest',
    'prayForDua',
    'memorials/feed',
    'updateMemorial',
    'deleteMemorial',
    'memorials/photos',
    'PROTECTED',
  ],
  'iOS parity API contract',
);
if (iosParityClient.includes('.urlPathAllowed')) {
  throw new Error('Release parity identifiers must not use the broad URL path character set');
}

const iosHome = await text('ios/AlSaad/Member/NoorView.swift');
requireAll(iosHome, ['FamilyView()', 'RahmatView()'], 'iOS parity navigation from the simplified home');
const rahmatView = await text('ios/AlSaad/Rahmat/RahmatView.swift');
requireAll(rahmatView, ['DuaView()', 'LastingLightView()'], 'iOS Rahmat navigation');

const parityTests = await text('ios/AlSaadTests/ReleaseParityModelsTests.swift');
requireAll(
  parityTests,
  [
    'testFamilyDetailDecodesPrivateMembersAndDailyWird',
    'testMemorialProfileDecodesPrivacySafeFeedContract',
    'testFatihaResponseTracksIdempotency',
    'testDuaRequestDecodesUnifiedRahmatContract',
    'testMemorialDeleteResultDecodes',
  ],
  'iOS parity model tests',
);

if (pendingDecision) {
  requireAll(webPackage, ['"version": "0.5.0"'], 'Pending Web version');
  requireAll(iosProject, ['MARKETING_VERSION: "0.5.0"'], 'Pending iOS version');
  requireAll(decision, ['Release tag: `PENDING`'], 'Pending release tag');
} else {
  requireAll(webPackage, ['"version": "1.0.0"'], 'Approved Web version');
  requireAll(iosProject, ['MARKETING_VERSION: "1.0.0"'], 'Approved iOS version');
  requireAll(decision, ['Release tag: `v1.0.0`'], 'Approved release tag');
  forbidAny(
    decision,
    ['Release date: `PENDING`', 'Release scope: `PENDING`', 'Release commit: `PENDING`', '| PENDING |'],
    'Approved launch decision',
  );
}

console.log(`Al-Saad repository Release 1.0 Production Readiness contract gate passed with launch decision ${pendingDecision ? 'PENDING' : 'APPROVED'}.`);
