import { readFile } from 'node:fs/promises';

async function text(path) { return readFile(path, 'utf8'); }
function requireAll(source, required, label) {
  for (const value of required) if (!source.includes(value)) throw new Error(`${label} is missing launch marker: ${value}`);
}

const rootLayout = await text('app/layout.tsx');
requireAll(rootLayout, ['metadataBase: new URL(AL_SAAD_SITE_URL)', "manifest: '/manifest.webmanifest'", "const promotionalLogo = '/brand/al-saad-promotional-lockup.webp';", "const appIcon192 = '/brand/al-saad-app-icon-192.png';", "const appIcon512 = '/brand/al-saad-app-icon-512.png';", "const appIcon1024 = '/brand/al-saad-app-icon-1024.png';", 'images: [{ url: promotionalLogo', 'images: [promotionalLogo]', "import './launch-quality.css';", "viewportFit: 'cover'"], 'Canonical root metadata');

const manifest = await text('app/manifest.ts');
requireAll(manifest, ["display: 'standalone'", "lang: 'ar'", "dir: 'rtl'", "src: '/brand/al-saad-app-icon-192.png'", "src: '/brand/al-saad-app-icon-512.png'", "purpose: 'maskable'"], 'Web app manifest');

const robots = await text('app/robots.ts');
requireAll(robots, ['AL_SAAD_PRIVATE_ROUTES', 'sitemap:', 'host: AL_SAAD_SITE_URL'], 'Robots indexing boundary');

const publicSite = await text('lib/public-site.ts');
for (const route of ['/api/', '/login', '/register', '/messages', '/supervision']) if (!publicSite.includes(`'${route}'`)) throw new Error(`Private route is missing from robots boundary: ${route}`);
for (const route of ['/', '/about', '/privacy', '/terms', '/support']) if (!publicSite.includes(`'${route}'`)) throw new Error(`Public route is missing from sitemap boundary: ${route}`);

const sitemap = await text('app/sitemap.ts');
requireAll(sitemap, ['AL_SAAD_PUBLIC_ROUTES', "route === '/' ? 'weekly' : 'monthly'"], 'Public sitemap');

const login = await text('app/login/page.tsx');
const register = await text('app/register/page.tsx');
const member = await text('app/(member)/layout.tsx');
for (const [label, source] of [['Login metadata', login], ['Register metadata', register], ['Member metadata', member]]) requireAll(source, ['robots:', 'index: false', 'follow: false', 'nocache: true'], label);

const home = await text('app/page.tsx');
requireAll(home, ['href="/about"', 'href="/privacy"', 'href="/terms"', 'href="/support"', 'footer__launch', '/brand/al-saad-primary-lockup.webp'], 'Public home navigation');

const about = await text('app/about/page.tsx');
requireAll(about, ['ميثاق السعد', 'وقف على روح الشهيد الدكتور سعدي أحمد زيدان الفهداوي', "canonical: '/about'", '/brand/al-saad-waqf-lockup.webp'], 'About Al-Saad page');

const privacy = await text('app/privacy/page.tsx');
requireAll(privacy, ['حسابك', 'موقعك', 'صورك ووسائطك', 'الإعلانات والتتبع', 'حذف الحساب', 'يمكنك بدء حذف حسابك مباشرة', "canonical: '/privacy'"], 'Public privacy summary');

const terms = await text('app/terms/page.tsx');
requireAll(terms, ['شروط الاستخدام', 'حسابك مسؤوليتك', 'حذف الحساب', "canonical: '/terms'"], 'Public terms');

const registerForm = await text('components/auth/register-form.tsx');
requireAll(registerForm, ['agreedToTerms', 'href="/terms"', 'href="/privacy"', 'قرأت وأوافق'], 'Registration consent');

const deletion = await text('components/settings/account-danger-zone.tsx');
requireAll(deletion, ["csrfFetch('/api/settings/account'", "method: 'DELETE'", 'حذف حسابي نهائياً'], 'Web account deletion');

const deletionProxy = await text('app/api/settings/account/route.ts');
requireAll(deletionProxy, ['requireCsrf', "authenticatedRequest('/users/me'", "method: 'DELETE'", 'clearAuthCookies'], 'Account deletion proxy');

const support = await text('app/support/page.tsx');
requireAll(support, ['حل المشكلة بأقصر طريق', 'كلمة المرور', 'المشكلات الأكثر شيوعاً', 'الرسائل ما تشتغل', "canonical: '/support'"], 'Public support page');

const launchCss = await text('app/launch-quality.css');
requireAll(launchCss, [':focus-visible', '@media (forced-colors: active)', '@media (prefers-reduced-motion: reduce)', 'min-block-size: 44px'], 'Launch accessibility CSS');

console.log('Al-Saad public metadata, indexing, consent, deletion, privacy, support, and accessibility launch-surface gate passed.');
