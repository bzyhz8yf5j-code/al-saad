const sourceRaw = process.env.AL_SAAD_PRODUCTION_DATABASE_URL;
const targetRaw = process.env.AL_SAAD_RESTORE_DATABASE_URL;
const confirmation = process.env.AL_SAAD_CONFIRM_RESTORE_TARGET;
const allowLocal = process.env.AL_SAAD_ALLOW_LOCAL_RESTORE_TARGET === 'true';

function fail(message) {
  throw new Error(`Recovery target validation failed: ${message}`);
}

function parse(raw, label) {
  if (!raw) fail(`${label} is required.`);
  let url;
  try {
    url = new URL(raw);
  } catch {
    fail(`${label} must be a valid PostgreSQL URL.`);
  }
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) {
    fail(`${label} must use postgres:// or postgresql://.`);
  }
  if (!url.hostname || !url.pathname || url.pathname === '/') {
    fail(`${label} must include a host and database name.`);
  }
  return url;
}

function isLocalHost(host) {
  const normalized = host.toLowerCase();
  if (['localhost', '127.0.0.1', '0.0.0.0', '::1'].includes(normalized)) return true;
  const match = normalized.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (!match) return normalized.endsWith('.local') || normalized.endsWith('.test');
  const [a, b] = match.slice(1).map(Number);
  return a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

const source = parse(sourceRaw, 'Production database URL');
const target = parse(targetRaw, 'Restore database URL');

if (isLocalHost(source.hostname)) {
  fail('Production source must not be loopback/private/local.');
}
if (isLocalHost(target.hostname) && !allowLocal) {
  fail('Local restore targets require AL_SAAD_ALLOW_LOCAL_RESTORE_TARGET=true.');
}

const sourceIdentity = `${source.hostname.toLowerCase()}:${source.port || '5432'}${source.pathname}`;
const targetIdentity = `${target.hostname.toLowerCase()}:${target.port || '5432'}${target.pathname}`;
if (sourceIdentity === targetIdentity) {
  fail('Restore target resolves to the same database identity as Production.');
}

if (confirmation !== 'RESTORE_TO_ISOLATED_DRILL_DATABASE') {
  fail('Set AL_SAAD_CONFIRM_RESTORE_TARGET=RESTORE_TO_ISOLATED_DRILL_DATABASE after verifying the target is disposable and isolated.');
}

for (const url of [source, target]) {
  if (url.searchParams.get('sslmode')?.toLowerCase() === 'disable' && !isLocalHost(url.hostname)) {
    fail('Remote PostgreSQL URLs must not disable TLS.');
  }
}

console.log('Recovery source/target separation validated without printing database credentials or hosts.');
