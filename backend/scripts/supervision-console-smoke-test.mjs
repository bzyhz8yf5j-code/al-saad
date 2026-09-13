import pg from 'pg';
import { randomUUID } from 'node:crypto';

const { Client } = pg;
const baseUrl = process.env.API_BASE_URL ?? 'http://127.0.0.1:3000/api/v1';
const databaseUrl = process.env.DATABASE_URL;

function assert(condition, message, context) {
  if (condition) return;
  console.error(message);
  if (context !== undefined) console.error(context);
  process.exit(1);
}

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'content-type': 'application/json',
      ...(options.headers ?? {}),
    },
  });
  const text = await response.text();
  let body;
  try {
    body = text ? JSON.parse(text) : undefined;
  } catch {
    body = text;
  }
  return { response, body };
}

function bearer(token) {
  return { authorization: `Bearer ${token}` };
}

async function register(label, suffix) {
  const email = `supervision-${label}-${suffix}@example.com`;
  const registration = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email,
      password: `Saad-${suffix}-${label}-Secure!`,
      fullName: `اختبار الإشراف ${label}`,
      gender: 'MALE',
      birthDate: '1990-01-01',
      countryCode: 'IQ',
      city: 'Baghdad',
    }),
  });
  assert(registration.response.status === 201, `${label} registration failed`, registration);
  const accessToken = registration.body?.data?.accessToken;
  assert(accessToken, `${label} access token is missing`, registration.body);

  const me = await request('/auth/me', { headers: bearer(accessToken) });
  assert(me.response.status === 200, `${label} identity lookup failed`, me);
  return {
    accessToken,
    id: me.body?.data?.id,
    publicId: me.body?.data?.publicId,
    email,
  };
}

const suffix = randomUUID().replaceAll('-', '').slice(0, 10);
const supervisor = await register('supervisor', suffix);
const member = await register('member', suffix);
assert(supervisor.id && member.id, 'Internal test ids are missing');

const ordinaryDashboard = await request('/admin/dashboard', {
  headers: bearer(member.accessToken),
});
assert(
  ordinaryDashboard.response.status === 403,
  'Ordinary member unexpectedly accessed supervision dashboard',
  ordinaryDashboard,
);

const ordinaryRoles = await request('/admin/roles', {
  headers: bearer(member.accessToken),
});
assert(
  ordinaryRoles.response.status === 403,
  'Ordinary member unexpectedly accessed supervision role catalog',
  ordinaryRoles,
);

assert(databaseUrl, 'DATABASE_URL is required for supervision smoke test');
const database = new Client({ connectionString: databaseUrl });
await database.connect();
try {
  const role = await database.query(
    'SELECT id FROM roles WHERE code = $1 AND is_active = true LIMIT 1',
    ['PLATFORM_ADMIN'],
  );
  assert(role.rowCount === 1, 'PLATFORM_ADMIN seed role is missing', role.rows);
  await database.query(
    `INSERT INTO user_roles (user_id, role_id, assigned_by)
     VALUES ($1, $2, $1)
     ON CONFLICT (user_id, role_id) DO NOTHING`,
    [supervisor.id, role.rows[0].id],
  );

  const withoutTwoFactor = await request('/admin/dashboard', {
    headers: bearer(supervisor.accessToken),
  });
  assert(
    withoutTwoFactor.response.status === 403,
    'Platform administrator accessed supervision without mandatory two-factor authentication',
    withoutTwoFactor,
  );

  await database.query(
    `INSERT INTO two_factor_authentication
       (id, public_id, user_id, secret_encrypted, is_enabled, enabled_at, updated_at)
     VALUES ($1, $2, $3, $4, true, NOW(), NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       is_enabled = true,
       enabled_at = NOW(),
       disabled_at = NULL,
       updated_at = NOW()`,
    [randomUUID(), `tfa_${suffix}`, supervisor.id, 'ci-supervision-two-factor-enabled'],
  );
} finally {
  await database.end();
}

const dashboard = await request('/admin/dashboard', {
  headers: bearer(supervisor.accessToken),
});
assert(dashboard.response.status === 200, 'Supervisor dashboard access failed after 2FA enablement', dashboard);
assert(
  Number.isInteger(dashboard.body?.data?.users) &&
    dashboard.body.data.users >= 2 &&
    Number.isInteger(dashboard.body?.data?.platformAdmins),
  'Supervisor dashboard counters are invalid',
  dashboard.body,
);

const roles = await request('/admin/roles', {
  headers: bearer(supervisor.accessToken),
});
assert(roles.response.status === 200, 'Supervisor role catalog access failed', roles);
assert(
  roles.body?.data?.some((role) => role.code === 'PLATFORM_ADMIN') &&
    roles.body?.data?.some((role) => role.code === 'MODERATION_REVIEWER'),
  'Expected supervision roles are missing',
  roles.body,
);

const users = await request(
  `/admin/users?page=1&limit=20&search=${encodeURIComponent(member.email)}`,
  { headers: bearer(supervisor.accessToken) },
);
assert(users.response.status === 200, 'Supervisor user search failed', users);
const target = users.body?.data?.items?.find((item) => item.publicId === member.publicId);
assert(target?.id === member.id, 'Target member is missing from supervision search', users.body);

const assignReviewer = await request(`/admin/users/${member.id}/role`, {
  method: 'PATCH',
  headers: bearer(supervisor.accessToken),
  body: JSON.stringify({
    roleCode: 'MODERATION_REVIEWER',
    assigned: true,
    reason: 'supervision role assignment smoke test',
  }),
});
assert(assignReviewer.response.status === 200, 'Reviewer role assignment failed', assignReviewer);
assert(
  assignReviewer.body?.data?.roles?.some((role) => role.code === 'MODERATION_REVIEWER'),
  'Reviewer role was not returned after assignment',
  assignReviewer.body,
);

const removeReviewer = await request(`/admin/users/${member.id}/role`, {
  method: 'PATCH',
  headers: bearer(supervisor.accessToken),
  body: JSON.stringify({
    roleCode: 'MODERATION_REVIEWER',
    assigned: false,
    reason: 'supervision role removal smoke test',
  }),
});
assert(removeReviewer.response.status === 200, 'Reviewer role removal failed', removeReviewer);
assert(
  !removeReviewer.body?.data?.roles?.some((role) => role.code === 'MODERATION_REVIEWER'),
  'Reviewer role remained after removal',
  removeReviewer.body,
);

const selfAdminRemoval = await request(`/admin/users/${supervisor.id}/role`, {
  method: 'PATCH',
  headers: bearer(supervisor.accessToken),
  body: JSON.stringify({
    roleCode: 'PLATFORM_ADMIN',
    assigned: false,
    reason: 'self admin removal regression test',
  }),
});
assert(
  selfAdminRemoval.response.status === 400,
  'Platform administrator was able to remove their own primary access',
  selfAdminRemoval,
);

const selfLockout = await request(`/admin/users/${supervisor.id}/status`, {
  method: 'PATCH',
  headers: bearer(supervisor.accessToken),
  body: JSON.stringify({
    status: 'SUSPENDED',
    reason: 'self lockout regression test',
  }),
});
assert(
  selfLockout.response.status === 400,
  'Supervisor was able to disable its own supervision account',
  selfLockout,
);

const suspend = await request(`/admin/users/${member.id}/status`, {
  method: 'PATCH',
  headers: bearer(supervisor.accessToken),
  body: JSON.stringify({
    status: 'SUSPENDED',
    reason: 'release readiness smoke test',
  }),
});
assert(suspend.response.status === 200, 'Supervisor member suspension failed', suspend);
assert(suspend.body?.data?.status === 'SUSPENDED', 'Suspended status was not persisted', suspend.body);

const audit = await request('/admin/audit-logs?limit=100', {
  headers: bearer(supervisor.accessToken),
});
assert(audit.response.status === 200, 'Supervisor audit log access failed', audit);
assert(
  audit.body?.data?.some(
    (entry) =>
      entry.action === 'status.update' &&
      entry.entityId === member.id &&
      entry.actorId === supervisor.id,
  ),
  'User status update audit trail is missing',
  audit.body,
);
assert(
  audit.body?.data?.some(
    (entry) =>
      entry.action === 'role.assign' &&
      entry.entityId === member.id &&
      entry.actorId === supervisor.id,
  ) &&
    audit.body?.data?.some(
      (entry) =>
        entry.action === 'role.remove' &&
        entry.entityId === member.id &&
        entry.actorId === supervisor.id,
    ),
  'Supervision role audit trail is missing',
  audit.body,
);

console.log(
  'Al-Saad supervision dashboard, mandatory admin 2FA, guarded role assignment, self-protection, user status, and audit smoke test passed.',
);
