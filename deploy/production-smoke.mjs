const apiRaw = process.env.AL_SAAD_LIVE_API_URL;
const webRaw = process.env.AL_SAAD_LIVE_WEB_URL;

function fail(message) {
  throw new Error(`Production smoke failed: ${message}`);
}

function isPrivateIpv4(value) {
  const parts = value.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
    return false;
  }
  return (
    parts[0] === 10 ||
    parts[0] === 127 ||
    (parts[0] === 169 && parts[1] === 254) ||
    (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
    (parts[0] === 192 && parts[1] === 168)
  );
}

function publicHttps(raw, kind) {
  if (!raw) fail(`${kind} URL is required.`);
  let url;
  try {
    url = new URL(raw);
  } catch {
    fail(`${kind} URL is not a valid absolute URL.`);
  }

  const host = url.hostname.toLowerCase();
  const blocked = new Set(['localhost', '0.0.0.0', '127.0.0.1', '::1', 'example.com', 'www.example.com']);

  if (url.protocol !== 'https:') fail(`${kind} must use HTTPS.`);
  if (url.username || url.password) fail(`${kind} must not contain credentials.`);
  if (!host) fail(`${kind} must contain a hostname.`);
  if (
    blocked.has(host) ||
    host.endsWith('.local') ||
    host.endsWith('.test') ||
    host.endsWith('.example') ||
    host.endsWith('.example.com') ||
    host.endsWith('.invalid') ||
    isPrivateIpv4(host)
  ) {
    fail(`${kind} must use a public production hostname.`);
  }
  if (url.search || url.hash) fail(`${kind} must not contain query or fragment.`);
  return url;
}

const api = publicHttps(apiRaw, 'API');
const web = publicHttps(webRaw, 'Web');

if (api.pathname !== '/api/v1') {
  fail('API URL path must be exactly /api/v1.');
}
if (web.pathname !== '/' && web.pathname !== '') {
  fail('Web URL must be an origin without an application path.');
}

function requireHeaders(response, label) {
  const required = [
    ['strict-transport-security', 'HSTS'],
    ['x-content-type-options', 'X-Content-Type-Options'],
  ];
  for (const [header, friendly] of required) {
    if (!response.headers.get(header)) fail(`${label} is missing ${friendly}.`);
  }
  if (response.headers.get('x-powered-by')) {
    fail(`${label} exposes X-Powered-By.`);
  }
}

async function safeGet(url, label, expectedOrigin) {
  const response = await fetch(url, {
    method: 'GET',
    redirect: 'follow',
    headers: {
      Accept: 'application/json, text/html;q=0.9',
      'User-Agent': 'Al-Saad-Production-Smoke/1.0',
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) fail(`${label} returned HTTP ${response.status}.`);
  if (response.url) {
    const finalURL = publicHttps(response.url, `${label} final URL`);
    if (finalURL.origin !== expectedOrigin) {
      fail(`${label} redirected to an unexpected origin.`);
    }
  }
  requireHeaders(response, label);
  return response;
}

const healthURL = new URL(`${api.pathname}/health/ready`, api.origin);
const healthResponse = await safeGet(healthURL, 'API readiness', api.origin);
let health;
try {
  health = await healthResponse.json();
} catch {
  fail('API readiness did not return JSON.');
}
const readiness = health?.data ?? health;
if (readiness?.status !== 'ok' || readiness?.database !== 'ok') {
  fail('API readiness did not confirm status=ok and database=ok.');
}

const webResponse = await safeGet(web, 'Web root', web.origin);
const contentType = webResponse.headers.get('content-type') ?? '';
if (!contentType.toLowerCase().includes('text/html')) {
  fail('Web root did not return HTML.');
}

for (const header of ['x-frame-options', 'referrer-policy']) {
  if (!webResponse.headers.get(header)) {
    fail(`Web root is missing ${header}.`);
  }
}

console.log('Al-Saad live production smoke passed: HTTPS, API readiness/database, Web HTML, and security headers are healthy.');
