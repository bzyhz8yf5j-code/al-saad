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

async function grantRole(userId, roleCode) {
  assert(databaseUrl, 'DATABASE_URL is required for moderation appeal smoke test');
  const pool = new Pool({ connectionString: databaseUrl });
  try {
    await pool.query(
      `INSERT INTO user_roles (user_id, role_id, assigned_by)
       SELECT $1, id, $1 FROM roles WHERE code = $2
       ON CONFLICT (user_id, role_id) DO NOTHING`,
      [userId, roleCode],
    );
    if (roleCode === 'PLATFORM_ADMIN') {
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
          'ci-moderation-two-factor-enabled',
        ],
      );
    }
  } finally {
    await pool.end();
  }
}

const suffix = randomUUID().replaceAll('-', '').slice(0, 10);
const admin = await register('appeal-admin', suffix);
const reviewer = await register('appeal-reviewer', suffix);
const reporter = await register('appeal-reporter', suffix);
const subject = await register('appeal-subject', suffix);
await grantRole(admin.id, 'PLATFORM_ADMIN');
await grantRole(reviewer.id, 'MODERATION_REVIEWER');

const conversation = await request(`/conversations/direct/${reporter.publicId}`, {
  method: 'POST',
  headers: bearer(subject.accessToken),
});
assert(conversation.response.status === 201, 'Appeal conversation creation failed', conversation);
const conversationPublicId = conversation.body?.data?.publicId;

const originalBody = `رسالة ستعود بعد قبول الاعتراض ${suffix}`;
const message = await request(`/conversations/${conversationPublicId}/messages`, {
  method: 'POST',
  headers: bearer(subject.accessToken),
  body: JSON.stringify({ body: originalBody }),
});
assert(message.response.status === 201, 'Appeal message creation failed', message);
const messagePublicId = message.body?.data?.publicId;

const report = await request(`/reports/messages/${messagePublicId}`, {
  method: 'POST',
  headers: bearer(reporter.accessToken),
  body: JSON.stringify({
    reason: 'INAPPROPRIATE_CONTENT',
    details: 'بلاغ لاختبار الاعتراض والتراجع الآمن.',
  }),
});
assert(report.response.status === 201, 'Appealable report creation failed', report);
const reportPublicId = report.body?.data?.publicId;

const assigned = await request(
  `/admin/moderation/reports/${reportPublicId}/assignment`,
  {
    method: 'PATCH',
    headers: bearer(admin.accessToken),
    body: JSON.stringify({ reviewerPublicId: reviewer.publicId }),
  },
);
assert(assigned.response.status === 200, 'Report assignment failed', assigned);
assert(
  assigned.body?.data?.reviewer?.publicId === reviewer.publicId,
  'Report was assigned to the wrong reviewer',
  assigned.body,
);

const workload = await request('/admin/moderation/workload', {
  headers: bearer(admin.accessToken),
});
assert(workload.response.status === 200, 'Moderation workload failed', workload);
assert(
  (workload.body?.data?.reviewers ?? []).some(
    (item) => item.publicId === reviewer.publicId && item.open >= 1,
  ),
  'Assigned report is missing from reviewer workload',
  workload.body,
);

const started = await request(`/admin/moderation/reports/${reportPublicId}`, {
  method: 'PATCH',
  headers: bearer(reviewer.accessToken),
  body: JSON.stringify({ status: 'IN_REVIEW', priority: 'HIGH' }),
});
assert(started.response.status === 200, 'Reviewer could not start report review', started);

const resolved = await request(`/admin/moderation/reports/${reportPublicId}`, {
  method: 'PATCH',
  headers: bearer(reviewer.accessToken),
  body: JSON.stringify({
    status: 'RESOLVED',
    priority: 'HIGH',
    resolutionAction: 'CONTENT_REMOVED',
    moderatorNote: 'إزالة مؤقتة لاختبار الاعتراض.',
  }),
});
assert(resolved.response.status === 200, 'Reviewer could not resolve report', resolved);

const removedHistory = await request(`/conversations/${conversationPublicId}/messages`, {
  headers: bearer(subject.accessToken),
});
assert(removedHistory.response.status === 200, 'Removed message history lookup failed', removedHistory);
const removedMessage = removedHistory.body?.data?.messages?.find(
  (item) => item.publicId === messagePublicId,
);
assert(
  removedMessage?.isDeleted === true && removedMessage?.body === null,
  'Moderated message remained visible before appeal',
  removedMessage,
);

const initialRisk = await request('/admin/moderation/risk-profiles', {
  headers: bearer(reviewer.accessToken),
});
assert(initialRisk.response.status === 200, 'Initial risk profile lookup failed', initialRisk);
const initialSubjectRisk = (initialRisk.body?.data?.items ?? []).find(
  (item) => item.user?.publicId === subject.publicId,
);
assert(
  initialSubjectRisk?.strikeScore === 2 &&
    initialSubjectRisk?.contentRemovals === 1,
  'Content-removal strike was not recorded',
  initialSubjectRisk,
);

const decisionsBeforeAppeal = await request('/reports/decisions/me', {
  headers: bearer(subject.accessToken),
});
assert(
  decisionsBeforeAppeal.response.status === 200,
  'Member moderation decision listing failed',
  decisionsBeforeAppeal,
);
const ownDecision = (decisionsBeforeAppeal.body?.data ?? []).find(
  (item) => item.publicId === reportPublicId,
);
assert(
  ownDecision?.resolutionAction === 'CONTENT_REMOVED' &&
    ownDecision?.appealEligible === true &&
    ownDecision?.appealDeadline &&
    !Object.hasOwn(ownDecision, 'reporter') &&
    !Object.hasOwn(ownDecision, 'reviewer') &&
    !Object.hasOwn(ownDecision, 'moderatorNote'),
  'Safe appeal-eligible decision was not exposed correctly',
  ownDecision,
);

const appeal = await request(`/reports/decisions/${reportPublicId}/appeal`, {
  method: 'POST',
  headers: bearer(subject.accessToken),
  body: JSON.stringify({
    reason: 'الرسالة أزيلت بالخطأ وأطلب مراجعة الدليل وإعادة المحتوى.',
  }),
});
assert(appeal.response.status === 201, 'Appeal submission failed', appeal);
const appealPublicId = appeal.body?.data?.publicId;

const decisionsAfterAppeal = await request('/reports/decisions/me', {
  headers: bearer(subject.accessToken),
});
assert(
  decisionsAfterAppeal.response.status === 200,
  'Member decision refresh after appeal failed',
  decisionsAfterAppeal,
);
const decisionAfterAppeal = (decisionsAfterAppeal.body?.data ?? []).find(
  (item) => item.publicId === reportPublicId,
);
assert(
  decisionAfterAppeal?.appealEligible === false &&
    decisionAfterAppeal?.appeal?.publicId === appealPublicId,
  'Decision remained appeal-eligible after appeal submission',
  decisionAfterAppeal,
);

const appealQueue = await request('/admin/moderation/appeals?status=OPEN', {
  headers: bearer(reviewer.accessToken),
});
assert(appealQueue.response.status === 200, 'Appeal queue lookup failed', appealQueue);
assert(
  (appealQueue.body?.data?.items ?? []).some(
    (item) => item.publicId === appealPublicId,
  ),
  'Submitted appeal is missing from queue',
  appealQueue.body,
);

const startAppeal = await request(`/admin/moderation/appeals/${appealPublicId}`, {
  method: 'PATCH',
  headers: bearer(reviewer.accessToken),
  body: JSON.stringify({
    status: 'IN_REVIEW',
    reviewerNote: 'بدأت مراجعة الاعتراض.',
  }),
});
assert(startAppeal.response.status === 200, 'Appeal review start failed', startAppeal);

const overturned = await request(`/admin/moderation/appeals/${appealPublicId}`, {
  method: 'PATCH',
  headers: bearer(reviewer.accessToken),
  body: JSON.stringify({
    status: 'OVERTURNED',
    reviewerNote: 'قُبل الاعتراض وأعيد المحتوى بعد مراجعة القرار.',
  }),
});
assert(overturned.response.status === 200, 'Appeal overturn failed', overturned);

const restoredHistory = await request(`/conversations/${conversationPublicId}/messages`, {
  headers: bearer(subject.accessToken),
});
assert(restoredHistory.response.status === 200, 'Restored message history lookup failed', restoredHistory);
const restoredMessage = restoredHistory.body?.data?.messages?.find(
  (item) => item.publicId === messagePublicId,
);
assert(
  restoredMessage?.isDeleted === false && restoredMessage?.body === originalBody,
  'Appeal did not restore the original message safely',
  restoredMessage,
);

const ownAppeals = await request('/reports/appeals/me', {
  headers: bearer(subject.accessToken),
});
assert(ownAppeals.response.status === 200, 'Member appeal history failed', ownAppeals);
const ownAppeal = (ownAppeals.body?.data ?? []).find(
  (item) => item.publicId === appealPublicId,
);
assert(ownAppeal?.status === 'OVERTURNED', 'Appeal outcome is not visible to member', ownAppeal);

const finalRisk = await request('/admin/moderation/risk-profiles', {
  headers: bearer(reviewer.accessToken),
});
assert(finalRisk.response.status === 200, 'Final risk profile lookup failed', finalRisk);
const finalSubjectRisk = (finalRisk.body?.data?.items ?? []).find(
  (item) => item.user?.publicId === subject.publicId,
);
assert(
  finalSubjectRisk?.strikeScore === 0 &&
    finalSubjectRisk?.contentRemovals === 0 &&
    finalSubjectRisk?.overturnedActions === 1,
  'Overturned decision was not removed from repeated-offender score',
  finalSubjectRisk,
);

console.log('Al-Saad moderation assignment, member decision, appeal, reversal, and risk smoke test passed.');