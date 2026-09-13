import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';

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
  const email = `${label}-${suffix}@example.com`;
  const password = `Saad-${suffix}-${label}-Secure!`;
  const registration = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email,
      password,
      fullName: `مستخدم ${label}`,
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
  assert(me.response.status === 200, `${label} profile lookup failed`, me);
  return {
    accessToken,
    id: me.body?.data?.id,
    publicId: me.body?.data?.publicId,
  };
}

async function grantPlatformAdmin(userId) {
  assert(databaseUrl, 'DATABASE_URL is required for moderation smoke test');
  const pool = new Pool({ connectionString: databaseUrl });
  try {
    await pool.query(
      `INSERT INTO user_roles (user_id, role_id, assigned_by)
       SELECT $1, id, $1 FROM roles WHERE code = 'PLATFORM_ADMIN'
       ON CONFLICT (user_id, role_id) DO NOTHING`,
      [userId],
    );
    await pool.query(
      `INSERT INTO two_factor_authentication
         (id, public_id, user_id, secret_encrypted, is_enabled, enabled_at, updated_at)
       VALUES ($1, $2, $3, $4, true, NOW(), NOW())
       ON CONFLICT (user_id) DO UPDATE SET
         is_enabled = true,
         enabled_at = NOW(),
         disabled_at = NULL,
         updated_at = NOW()`,
      [
        randomUUID(),
        `tfa_${randomUUID().replaceAll('-', '').slice(0, 10)}`,
        userId,
        'ci-moderation-rate-limit-two-factor-enabled',
      ],
    );
  } finally {
    await pool.end();
  }
}

const suffix = randomUUID().replaceAll('-', '').slice(0, 10);
const admin = await register('admin', suffix);
const reporter = await register('reporter', suffix);
const target = await register('target', suffix);
const rateTarget = await register('rate-target', suffix);
const invitee = await register('invitee', suffix);
await grantPlatformAdmin(admin.id);

const conversation = await request(`/conversations/direct/${reporter.publicId}`, {
  method: 'POST',
  headers: bearer(target.accessToken),
});
assert(conversation.response.status === 201, 'Target conversation creation failed', conversation);
const conversationPublicId = conversation.body?.data?.publicId;
assert(conversationPublicId, 'Conversation public id is missing', conversation.body);

const sent = await request(`/conversations/${conversationPublicId}/messages`, {
  method: 'POST',
  headers: bearer(target.accessToken),
  body: JSON.stringify({ body: `رسالة مخالفة للاختبار ${suffix}` }),
});
assert(sent.response.status === 201, 'Target message creation failed', sent);
const messagePublicId = sent.body?.data?.publicId;
assert(messagePublicId, 'Message public id is missing', sent.body);

const group = await request('/groups', {
  method: 'POST',
  headers: bearer(target.accessToken),
  body: JSON.stringify({
    name: `مجموعة الإشراف ${suffix}`,
    description: 'مجموعة خاصة لاختبار البلاغات.',
  }),
});
assert(group.response.status === 201, 'Target group creation failed', group);
const groupPublicId = group.body?.data?.publicId;

const inviteReporter = await request(
  `/groups/${groupPublicId}/invitations/${reporter.publicId}`,
  {
    method: 'POST',
    headers: bearer(target.accessToken),
    body: JSON.stringify({ message: 'دعوة اختبار البلاغ عن المجموعة' }),
  },
);
assert(inviteReporter.response.status === 201, 'Reporter group invitation failed', inviteReporter);
const invitationPublicId = inviteReporter.body?.data?.publicId;

const acceptReporter = await request(`/group-invitations/${invitationPublicId}/accept`, {
  method: 'POST',
  headers: bearer(reporter.accessToken),
});
assert(acceptReporter.response.status === 201, 'Reporter invitation acceptance failed', acceptReporter);

const userReport = await request(`/reports/users/${target.publicId}`, {
  method: 'POST',
  headers: bearer(reporter.accessToken),
  body: JSON.stringify({ reason: 'HARASSMENT', details: 'بلاغ اختبار عن الحساب.' }),
});
assert(userReport.response.status === 201, 'User report failed', userReport);
assert(userReport.body?.data?.duplicate === false, 'Initial user report was marked duplicate', userReport.body);

const duplicateUserReport = await request(`/reports/users/${target.publicId}`, {
  method: 'POST',
  headers: bearer(reporter.accessToken),
  body: JSON.stringify({ reason: 'SPAM', details: 'محاولة بلاغ مكرر.' }),
});
assert(duplicateUserReport.response.status === 201, 'Duplicate user report request failed', duplicateUserReport);
assert(duplicateUserReport.body?.data?.duplicate === true, 'Duplicate report was not deduplicated', duplicateUserReport.body);

const messageReport = await request(`/reports/messages/${messagePublicId}`, {
  method: 'POST',
  headers: bearer(reporter.accessToken),
  body: JSON.stringify({
    reason: 'INAPPROPRIATE_CONTENT',
    details: 'بلاغ اختبار عن الرسالة.',
  }),
});
assert(messageReport.response.status === 201, 'Message report failed', messageReport);

const groupReport = await request(`/reports/groups/${groupPublicId}`, {
  method: 'POST',
  headers: bearer(reporter.accessToken),
  body: JSON.stringify({ reason: 'SCAM_OR_FRAUD', details: 'بلاغ اختبار عن المجموعة.' }),
});
assert(groupReport.response.status === 201, 'Group report failed', groupReport);

const ownReports = await request('/reports/me', {
  headers: bearer(reporter.accessToken),
});
assert(ownReports.response.status === 200, 'Own reports lookup failed', ownReports);
assert((ownReports.body?.data ?? []).length === 3, 'Unexpected own report count', ownReports.body);

const queue = await request('/admin/moderation/reports?status=OPEN&limit=20', {
  headers: bearer(admin.accessToken),
});
assert(queue.response.status === 200, 'Moderation queue failed', queue);
const queueItems = queue.body?.data?.items ?? [];
const userQueueReport = queueItems.find((item) => item.publicId === userReport.body?.data?.publicId);
const messageQueueReport = queueItems.find((item) => item.publicId === messageReport.body?.data?.publicId);
const groupQueueReport = queueItems.find((item) => item.publicId === groupReport.body?.data?.publicId);
assert(userQueueReport && messageQueueReport && groupQueueReport, 'Reports are missing from moderation queue', queueItems);

const startReview = await request(`/admin/moderation/reports/${messageQueueReport.publicId}`, {
  method: 'PATCH',
  headers: bearer(admin.accessToken),
  body: JSON.stringify({ status: 'IN_REVIEW', priority: 'HIGH' }),
});
assert(startReview.response.status === 200, 'Starting report review failed', startReview);

const removeMessage = await request(`/admin/moderation/reports/${messageQueueReport.publicId}`, {
  method: 'PATCH',
  headers: bearer(admin.accessToken),
  body: JSON.stringify({
    status: 'RESOLVED',
    resolutionAction: 'CONTENT_REMOVED',
    moderatorNote: 'حذف المحتوى في اختبار الإشراف.',
  }),
});
assert(removeMessage.response.status === 200, 'Message moderation resolution failed', removeMessage);

const messagesAfterRemoval = await request(`/conversations/${conversationPublicId}/messages`, {
  headers: bearer(reporter.accessToken),
});
assert(messagesAfterRemoval.response.status === 200, 'Message history after removal failed', messagesAfterRemoval);
const removedMessage = messagesAfterRemoval.body?.data?.messages?.find(
  (item) => item.publicId === messagePublicId,
);
assert(removedMessage?.isDeleted === true && removedMessage?.body === null, 'Moderated message content remained visible', removedMessage);

const archiveGroup = await request(`/admin/moderation/reports/${groupQueueReport.publicId}`, {
  method: 'PATCH',
  headers: bearer(admin.accessToken),
  body: JSON.stringify({
    status: 'RESOLVED',
    resolutionAction: 'GROUP_ARCHIVED',
    moderatorNote: 'أرشفة المجموعة في اختبار الإشراف.',
  }),
});
assert(archiveGroup.response.status === 200, 'Group moderation resolution failed', archiveGroup);

const archivedGroup = await request(`/groups/${groupPublicId}`, {
  headers: bearer(reporter.accessToken),
});
assert(archivedGroup.response.status === 404, 'Archived group remained accessible', archivedGroup);

const suspendTarget = await request(`/admin/moderation/reports/${userQueueReport.publicId}`, {
  method: 'PATCH',
  headers: bearer(admin.accessToken),
  body: JSON.stringify({
    status: 'RESOLVED',
    resolutionAction: 'USER_SUSPENDED',
    moderatorNote: 'تعليق الحساب في اختبار الإشراف.',
  }),
});
assert(suspendTarget.response.status === 200, 'User moderation resolution failed', suspendTarget);

const verifyPool = new Pool({ connectionString: databaseUrl });
try {
  const userState = await verifyPool.query(
    'SELECT status FROM users WHERE id = $1',
    [target.id],
  );
  assert(userState.rows[0]?.status === 'SUSPENDED', 'Moderated user was not suspended', userState.rows);
  const activeSessions = await verifyPool.query(
    `SELECT count(*)::int AS count FROM user_sessions
     WHERE user_id = $1 AND status = 'ACTIVE'`,
    [target.id],
  );
  assert(activeSessions.rows[0]?.count === 0, 'Suspended user retained active sessions', activeSessions.rows);
} finally {
  await verifyPool.end();
}

const rateConversation = await request(`/conversations/direct/${rateTarget.publicId}`, {
  method: 'POST',
  headers: bearer(reporter.accessToken),
});
assert(rateConversation.response.status === 201, 'Rate-limit conversation creation failed', rateConversation);
const rateConversationPublicId = rateConversation.body?.data?.publicId;
for (let index = 0; index < 20; index += 1) {
  const response = await request(`/conversations/${rateConversationPublicId}/messages`, {
    method: 'POST',
    headers: bearer(reporter.accessToken),
    body: JSON.stringify({ body: `رسالة حد الإرسال ${index + 1}` }),
  });
  assert(response.response.status === 201, `Allowed message ${index + 1} was rejected`, response);
}
const blockedMessage = await request(`/conversations/${rateConversationPublicId}/messages`, {
  method: 'POST',
  headers: bearer(reporter.accessToken),
  body: JSON.stringify({ body: 'رسالة يجب أن يمنعها الحد' }),
});
assert(blockedMessage.response.status === 429, 'Message rate limit did not return 429', blockedMessage);

const rateGroup = await request('/groups', {
  method: 'POST',
  headers: bearer(admin.accessToken),
  body: JSON.stringify({ name: `مجموعة حد الدعوات ${suffix}` }),
});
assert(rateGroup.response.status === 201, 'Rate-limit group creation failed', rateGroup);
const rateGroupPublicId = rateGroup.body?.data?.publicId;
for (let index = 0; index < 10; index += 1) {
  const response = await request(
    `/groups/${rateGroupPublicId}/invitations/${invitee.publicId}`,
    {
      method: 'POST',
      headers: bearer(admin.accessToken),
      body: JSON.stringify({ message: `تحديث الدعوة ${index + 1}` }),
    },
  );
  assert(response.response.status === 201, `Allowed invitation ${index + 1} was rejected`, response);
}
const blockedInvitation = await request(
  `/groups/${rateGroupPublicId}/invitations/${invitee.publicId}`,
  {
    method: 'POST',
    headers: bearer(admin.accessToken),
    body: JSON.stringify({ message: 'دعوة يجب أن يمنعها الحد' }),
  },
);
assert(blockedInvitation.response.status === 429, 'Invitation rate limit did not return 429', blockedInvitation);

const summary = await request('/admin/moderation/summary', {
  headers: bearer(admin.accessToken),
});
assert(summary.response.status === 200, 'Moderation summary failed', summary);

console.log('Al-Saad moderation queue, mandatory admin 2FA, and interaction rate-limit smoke test passed.');
