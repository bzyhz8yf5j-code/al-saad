import { readFile } from 'node:fs/promises';

async function text(path) {
  return readFile(path, 'utf8');
}

function requireAll(source, required, label) {
  for (const value of required) {
    if (!source.includes(value)) {
      throw new Error(`${label} is missing required release marker: ${value}`);
    }
  }
}

const memberLayout = await text('app/(member)/layout.tsx');
requireAll(
  memberLayout,
  [
    "role.code === 'PLATFORM_ADMIN'",
    '<MemberNavigation showSupervision={showSupervision} />',
    '<MemberQuickActions',
    'unreadCount={unreadCount}',
  ],
  'Permission-aware member shell',
);

const quickActions = await text('components/member/member-quick-actions.tsx');
requireAll(
  quickActions,
  [
    'aria-expanded={open}',
    'href="/supervision"',
    '<SaadThemeToggle />',
    'className="member-quick-actions__signout"',
    'compact={false}',
  ],
  'Accessible compact member actions',
);

const signOutButton = await text('components/auth/sign-out-button.tsx');
requireAll(
  signOutButton,
  [
    "csrfFetch('/api/auth/logout', { method: 'POST' })",
    "router.replace('/login')",
    'finally {',
    'compact ? \'خروج\' : \'تسجيل الخروج\'',
  ],
  'Mobile-visible sign-out control',
);

const signOutRoute = await text('app/api/auth/logout/route.ts');
requireAll(
  signOutRoute,
  [
    'requireCsrf(request)',
    "backendApiUrl('/auth/logout')",
    'await clearAuthCookies()',
    'Local sign-out must still complete if the Backend is temporarily unavailable.',
  ],
  'Protected sign-out route',
);

const navigation = await text('components/member/member-navigation.tsx');
requireAll(
  navigation,
  [
    "href: '/rahmat'",
    "href: '/dar'",
    "href: '/majalis'",
    "href: '/family'",
    "href: '/supervision'",
    'showSupervision',
    'لوحة الإشراف',
  ],
  'Release navigation',
);

const supervisionPage = await text('app/(member)/supervision/page.tsx');
requireAll(
  supervisionPage,
  [
    "authenticatedJson<SupervisionSummary>('/admin/dashboard')",
    "authenticatedJson<SupervisionUsersPage>('/admin/users?page=1&limit=20')",
    "authenticatedJson<SupervisionAudit[]>('/admin/audit-logs?limit=40')",
    "authenticatedJson<SupervisionRole[]>('/admin/roles')",
    'initialRoles={roles ?? []}',
    "redirect('/dashboard')",
  ],
  'Supervision server page',
);

const supervisionProxy = await text('app/api/supervision/[...path]/route.ts');
requireAll(
  supervisionProxy,
  [
    'requireCsrf',
    'USER_ID.test',
    "path[0] === 'dashboard'",
    "path[0] === 'users'",
    "path[0] === 'roles'",
    "path[0] === 'audit-logs'",
    "method === 'PATCH'",
    "path[2] === 'status' || path[2] === 'role'",
    'ROLE_CODES',
    'authenticatedRequest',
  ],
  'Protected supervision proxy',
);

const supervisionDashboard = await text('components/supervision/supervision-dashboard.tsx');
requireAll(
  supervisionDashboard,
  [
    "csrfFetch(`/api/supervision/users/${user.id}/status`",
    "csrfFetch(`/api/supervision/users/${user.id}/role`",
    "fetch('/api/supervision/roles'",
    "user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'",
    'مركز إدارة السعد',
    'إدارة السعد الرئيسية',
    'سبب الإجراء — مطلوب للتعليق أو تغيير الصلاحيات',
    'هذه الحالة تتطلب مسار مراجعة متخصص',
    '/api/supervision/audit-logs?limit=40',
  ],
  'Supervision interaction',
);

const familyPage = await text('app/(member)/family/page.tsx');
requireAll(familyPage, ['FamilyDashboard', 'force-dynamic'], 'Saad Family live page');
const familyProxy = await text('app/api/family/[...path]/route.ts');
requireAll(familyProxy, ['requireCsrf', 'authenticatedRequest'], 'Saad Family protected proxy');

const lastingLightPage = await text('app/(member)/lasting-light/page.tsx');
requireAll(lastingLightPage, ['LastingLightDashboard', 'force-dynamic'], 'Lasting Light live page');
const lastingLightProxy = await text('app/api/lasting-light/[...path]/route.ts');
requireAll(lastingLightProxy, ['requireCsrf', 'authenticatedRequest'], 'Lasting Light protected proxy');

const sections = await text('lib/saad-sections.ts');
for (const slug of ['majalis', 'rahmat', 'family']) {
  if (!sections.includes(`slug: '${slug}'`)) {
    throw new Error(`Approved 0.5 release section is missing: ${slug}`);
  }
}

const finalSpaces = await text('lib/final-member-spaces.ts');
requireAll(
  finalSpaces,
  ["title: 'الدعاء'", "href: '/dua-box'", "title: 'نور باقٍ'", "href: '/lasting-light'", 'RAHMAT_LINKS'],
  'Rahmat gateway preserves Dua and Lasting Light',
);

const authProxy = await text('lib/auth-proxy.ts');
requireAll(authProxy, ['roles?: Array<{', 'code: string;'], 'Safe current-member role contract');

const rootLayout = await text('app/layout.tsx');
requireAll(
  rootLayout,
  [
    "import { ConnectivityStatus } from '@/components/system/connectivity-status';",
    '<ConnectivityStatus />',
  ],
  'Global connectivity surface',
);

const connectivityStatus = await text('components/system/connectivity-status.tsx');
requireAll(
  connectivityStatus,
  [
    'useSyncExternalStore',
    'window.navigator.onLine',
    'أنت الآن دون اتصال',
    'وضع الاتصال الضعيف',
  ],
  'Browser connectivity monitor',
);

const publicError = await text('app/error.tsx');
requireAll(publicError, ['RecoveryPanel', 'onRetry={reset}', 'تعذر فتح هذه المساحة الآن'], 'Public error boundary');

const memberError = await text('app/(member)/error.tsx');
requireAll(
  memberError,
  ['RecoveryPanel', 'onRetry={reset}', 'homeHref="/dashboard"', 'استمرارية حسابك'],
  'Member error boundary',
);

const globalError = await text('app/global-error.tsx');
requireAll(
  globalError,
  ['GlobalError', 'RecoveryPanel', '<html lang="ar" dir="rtl">', 'كلمة المرور'],
  'Global error boundary',
);

const notFound = await text('app/not-found.tsx');
requireAll(notFound, ['RecoveryPanel', 'الصفحة غير موجودة'], 'Not-found recovery');

const publicLoading = await text('app/loading.tsx');
const memberLoading = await text('app/(member)/loading.tsx');
requireAll(publicLoading, ['LoadingShell', 'نهيئ صفحة السعد'], 'Public loading state');
requireAll(memberLoading, ['LoadingShell', 'نهيئ مساحتك داخل السعد'], 'Member loading state');

await import('./launch-surface-gate.mjs');

console.log('Al-Saad Web 1.0 release-readiness gate passed.');
