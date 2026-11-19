// Only the Al-Saad Supabase production database; never log credential-bearing input.
const raw = process.env.AL_SAAD_BACKUP_DB_URL;
const projectRef = 'yaphnkknbbilppiwvfju';
function deny() {
  console.error('Backup source rejected: expected Al-Saad direct or SESSION pooler URL with TLS on port 5432.');
  process.exit(1);
}
if (!raw) deny();
let u;
try { u = new URL(raw); } catch { deny(); }
let username, password;
try {
  username = decodeURIComponent(u.username);
  password = decodeURIComponent(u.password);
} catch { deny(); }
const host = u.hostname.toLowerCase();
const direct = host === 'db.' + projectRef + '.supabase.co' && username === 'postgres';
const session = host.endsWith('.pooler.supabase.com') && username === 'postgres.' + projectRef;
const sslMode = u.searchParams.get('sslmode');
if (!['postgres:', 'postgresql:'].includes(u.protocol) ||
    !(direct || session) ||
    u.pathname !== '/postgres' ||
    (u.port && u.port !== '5432') ||
    !u.password ||
    (sslMode && !['require', 'verify-ca', 'verify-full'].includes(sslMode.toLowerCase())) ||
    /\[[^\]]+\]|YOUR-PASSWORD|password-here/i.test(password)) deny();
console.log('Al-Saad production backup source scope validated (credentials not printed).');
