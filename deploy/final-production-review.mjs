const webRaw = process.env.AL_SAAD_LIVE_WEB_URL;
const canonicalOrigin = process.env.AL_SAAD_EXPECTED_CANONICAL_ORIGIN ?? 'https://alsaad.app';

function fail(message) {
  throw new Error(`Final Production review failed: ${message}`);
}

function publicHttps(raw, label) {
  if (!raw) fail(`${label} is required.`);
  let url;
  try {
    url = new URL(raw);
  } catch {
    fail(`${label} is not a valid URL.`);
  }
  if (url.protocol !== 'https:' || url.username || url.password) {
    fail(`${label} must be credential-free HTTPS.`);
  }
  const host = url.hostname.toLowerCase();
  if (
    !host ||
    ['localhost', '127.0.0.1', '0.0.0.0', '::1'].includes(host) ||
    host.endsWith('.local') ||
    host.endsWith('.test')
  ) {
    fail(`${label} must use a public hostname.`);
  }
  return url;
}

const web = publicHttps(webRaw, 'Web URL');
const canonical = publicHttps(canonicalOrigin, 'Canonical origin');

async function get(path, label, expectedType) {
  const response = await fetch(new URL(path, web.origin), {
    redirect: 'follow',
    headers: { 'User-Agent': 'Al-Saad-Final-Production-Review/1.1' },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) fail(`${label} returned HTTP ${response.status}.`);
  const final = publicHttps(response.url, `${label} final URL`);
  if (final.origin !== web.origin) fail(`${label} redirected to another origin.`);
  const type = (response.headers.get('content-type') ?? '').toLowerCase();
  if (expectedType && !type.includes(expectedType)) {
    fail(`${label} has unexpected Content-Type ${type}.`);
  }
  for (const header of ['strict-transport-security', 'x-content-type-options']) {
    if (!response.headers.get(header)) fail(`${label} is missing ${header}.`);
  }
  if (response.headers.get('x-powered-by')) fail(`${label} exposes X-Powered-By.`);
  return response;
}

async function html(path, label) {
  return (await get(path, label, 'text/html')).text();
}

function forbid(page, label, fragments) {
  for (const fragment of fragments) {
    if (page.includes(fragment)) {
      fail(`${label} contains retired launch copy: ${fragment}.`);
    }
  }
}

const home = await html('/', 'Home');
for (const marker of ['السعد', '/about', '/privacy', '/support', 'تسجيل الدخول', 'إنشاء حساب']) {
  if (!home.includes(marker)) fail(`Home is missing launch marker ${marker}.`);
}
if (
  !home.includes(`rel="canonical" href="${canonical.origin}/"`) &&
  !home.includes(`href="${canonical.origin}/" rel="canonical"`)
) {
  fail(`Home canonical URL is not ${canonical.origin}/.`);
}
forbid(home, 'Home', ['Production فعلية', 'نسخة تجريبية', 'واجهة تجريبية']);

for (const [path, marker] of [
  ['/about', 'ميثاق السعد'],
  ['/privacy', 'التتبع والإعلانات'],
  ['/support', 'مساعدة واضحة'],
]) {
  const page = await html(path, path);
  if (!page.includes(marker)) fail(`${path} is missing expected Arabic content.`);
}

const login = await html('/login', '/login');
const register = await html('/register', '/register');
for (const [path, page] of [
  ['/login', login],
  ['/register', register],
]) {
  if (!page.toLowerCase().includes('noindex')) fail(`${path} is missing noindex metadata.`);
  forbid(page, path, [
    'الخدمة التجريبية',
    'جارٍ تجهيز الخدمة',
    'جارٍ تجهيز خدمة الدخول التجريبية',
  ]);
}

const robots = await (await get('/robots.txt', 'robots.txt', 'text/plain')).text();
for (const path of ['/api/', '/login', '/register', '/messages', '/supervision']) {
  if (!robots.includes(path)) fail(`robots.txt does not protect ${path}.`);
}
if (!robots.includes(`${canonical.origin}/sitemap.xml`)) {
  fail('robots.txt points at the wrong sitemap origin.');
}

const sitemap = await (await get('/sitemap.xml', 'sitemap.xml', 'xml')).text();
for (const path of ['/', '/about', '/privacy', '/support']) {
  const expected = path === '/' ? `${canonical.origin}/` : `${canonical.origin}${path}`;
  if (!sitemap.includes(expected)) fail(`sitemap.xml is missing ${expected}.`);
}
for (const privatePath of ['/login', '/register', '/messages', '/settings']) {
  if (sitemap.includes(`${canonical.origin}${privatePath}`)) {
    fail(`sitemap.xml leaks private route ${privatePath}.`);
  }
}

const manifestResponse = await get('/manifest.webmanifest', 'Web app manifest', 'json');
const manifest = await manifestResponse.json();
for (const [key, expected] of [
  ['name', 'السعد'],
  ['short_name', 'السعد'],
  ['display', 'standalone'],
  ['lang', 'ar'],
  ['dir', 'rtl'],
]) {
  if (manifest?.[key] !== expected) fail(`Manifest ${key} is not ${expected}.`);
}

const logo = await get('/brand/al-saad-promotional-lockup.webp', 'Approved promotional logo', 'image/webp');
const logoLength = Number(logo.headers.get('content-length') ?? 0);
if (logoLength > 0 && logoLength < 1000) {
  fail('Approved promotional logo response is unexpectedly small.');
}

console.log(
  'Al-Saad Final Production review passed: canonical/public pages, clear auth copy, mobile entry links, noindex boundaries, robots, sitemap, manifest, approved logo and security headers are healthy.',
);
