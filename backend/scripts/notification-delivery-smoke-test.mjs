import { randomUUID } from 'node:crypto';

const baseUrl = process.env.API_BASE_URL ?? 'http://127.0.0.1:3000/api/v1';
const workerSecret = process.env.NOTIFICATION_WORKER_SECRET;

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

assert(workerSecret, 'NOTIFICATION_WORKER_SECRET is required');

const suffix = randomUUID().replaceAll('-', '').slice(0, 12);
const email = `delivery-${suffix}@example.com`;
const password = `Saad-${suffix}-Secure!`;

const registration = await request('/auth/register', {
  method: 'POST',
  body: JSON.stringify({
    email,
    password,
    fullName: 'مستخدم فحص الإشعارات',
    gender: 'MALE',
    birthDate: '1990-01-01',
    countryCode: 'IQ',
    city: 'Baghdad',
  }),
});
assert(registration.response.status === 201, 'Notification test registration failed', registration);
const accessToken = registration.body?.data?.accessToken;
assert(accessToken, 'Registration access token is missing', registration.body);

const profile = await request('/auth/me', { headers: bearer(accessToken) });
assert(profile.response.status === 200, 'Profile lookup failed', profile);
const userId = profile.body?.data?.id;
assert(userId, 'User id is missing', profile.body);

const preferences = await request('/notifications/preferences/me', {
  method: 'PATCH',
  headers: bearer(accessToken),
  body: JSON.stringify({
    inAppEnabled: true,
    emailEnabled: true,
    smsEnabled: false,
    pushEnabled: true,
    announcements: true,
    quietHoursEnabled: false,
  }),
});
assert(preferences.response.status === 200, 'Notification preference update failed', preferences);

const device = await request('/security/devices', {
  method: 'POST',
  headers: bearer(accessToken),
  body: JSON.stringify({
    platform: 'WEB',
    deviceName: 'GitHub Actions Browser',
    operatingSystem: 'Linux',
    appVersion: '1.6.0',
    deviceFingerprint: `delivery-${suffix}`,
    pushToken: `push-${suffix}`,
    isTrusted: true,
  }),
});
assert(device.response.status === 201, 'Push device registration failed', device);

const denied = await request('/internal/notifications/process', {
  method: 'POST',
  body: JSON.stringify({ limit: 10 }),
});
assert(denied.response.status === 401, 'Worker endpoint accepted a missing secret', denied);

const workerHeaders = { 'x-worker-secret': workerSecret };
const enqueue = await request('/internal/notifications/enqueue', {
  method: 'POST',
  headers: workerHeaders,
  body: JSON.stringify({
    userId,
    type: 'ANNOUNCEMENT',
    priority: 'HIGH',
    title: 'اختبار إشعارات السعد',
    body: 'رسالة اختبار لقنوات التطبيق والبريد والتنبيه الفوري.',
    actionUrl: '/notifications',
    actionData: { source: 'github-actions', version: '1.6.0' },
  }),
});
assert(enqueue.response.status === 201, 'Notification enqueue failed', enqueue);
assert(enqueue.body?.data?.suppressed === false, 'Notification was unexpectedly suppressed', enqueue.body);
const notificationId = enqueue.body?.data?.notificationId;
assert(notificationId, 'Notification id is missing', enqueue.body);

const beforeProcess = await request(`/internal/notifications/${notificationId}/deliveries`, {
  headers: workerHeaders,
});
assert(beforeProcess.response.status === 200, 'Delivery lookup failed', beforeProcess);
const initialDeliveries = beforeProcess.body?.data ?? [];
assert(initialDeliveries.some((item) => item.channel === 'IN_APP' && item.status === 'DELIVERED'), 'In-app delivery was not immediate', initialDeliveries);
assert(initialDeliveries.some((item) => item.channel === 'EMAIL' && item.status === 'PENDING'), 'Email delivery was not queued', initialDeliveries);
assert(initialDeliveries.some((item) => item.channel === 'PUSH' && item.status === 'PENDING'), 'Push delivery was not queued', initialDeliveries);

const processed = await request('/internal/notifications/process', {
  method: 'POST',
  headers: workerHeaders,
  body: JSON.stringify({ limit: 20 }),
});
assert(processed.response.status === 201, 'Notification worker processing failed', processed);
assert(processed.body?.data?.sent === 2, 'Expected email and push deliveries to be sent', processed.body);

const afterProcess = await request(`/internal/notifications/${notificationId}/deliveries`, {
  headers: workerHeaders,
});
const finalDeliveries = afterProcess.body?.data ?? [];
assert(finalDeliveries.filter((item) => item.status === 'DELIVERED').length === 3, 'Not all notification channels were delivered', finalDeliveries);
assert(finalDeliveries.some((item) => item.provider === 'smtp'), 'Email provider result is missing', finalDeliveries);
assert(finalDeliveries.some((item) => item.provider === 'push-webhook'), 'Push provider result is missing', finalDeliveries);

const inbox = await request('/notifications', { headers: bearer(accessToken) });
assert(inbox.response.status === 200, 'Notification inbox failed', inbox);
assert(inbox.body?.data?.some((item) => item.id === notificationId), 'Notification is missing from the user inbox', inbox.body);

const disableQuran = await request('/notifications/preferences/me', {
  method: 'PATCH',
  headers: bearer(accessToken),
  body: JSON.stringify({ quranReminders: false }),
});
assert(disableQuran.response.status === 200, 'Quran preference update failed', disableQuran);

const suppressed = await request('/internal/notifications/enqueue', {
  method: 'POST',
  headers: workerHeaders,
  body: JSON.stringify({
    userId,
    type: 'QURAN',
    title: 'ورد القرآن',
    body: 'حان وقت الورد اليومي.',
  }),
});
assert(suppressed.response.status === 201, 'Suppressed notification request failed', suppressed);
assert(suppressed.body?.data?.suppressed === true, 'Disabled notification category was not suppressed', suppressed.body);
assert(suppressed.body?.data?.reason === 'CATEGORY_DISABLED', 'Unexpected suppression reason', suppressed.body);

const enableQuietHours = await request('/notifications/preferences/me', {
  method: 'PATCH',
  headers: bearer(accessToken),
  body: JSON.stringify({
    quranReminders: true,
    quietHoursEnabled: true,
    quietHoursStart: '00:00',
    quietHoursEnd: '00:00',
  }),
});
assert(enableQuietHours.response.status === 200, 'Quiet-hour preference update failed', enableQuietHours);

const quietEnqueue = await request('/internal/notifications/enqueue', {
  method: 'POST',
  headers: workerHeaders,
  body: JSON.stringify({
    userId,
    type: 'REMINDER',
    title: 'تذكير مؤجل',
    body: 'يجب تأجيل القنوات الخارجية أثناء ساعات الهدوء.',
  }),
});
assert(quietEnqueue.response.status === 201, 'Quiet-hour notification enqueue failed', quietEnqueue);
const quietNotificationId = quietEnqueue.body?.data?.notificationId;
assert(quietNotificationId, 'Quiet-hour notification id is missing', quietEnqueue.body);

const deferredProcess = await request('/internal/notifications/process', {
  method: 'POST',
  headers: workerHeaders,
  body: JSON.stringify({ limit: 20 }),
});
assert(deferredProcess.response.status === 201, 'Quiet-hour worker run failed', deferredProcess);
assert(deferredProcess.body?.data?.deferred === 2, 'Email and push were not deferred during quiet hours', deferredProcess.body);
assert(deferredProcess.body?.data?.sent === 0, 'External delivery occurred during quiet hours', deferredProcess.body);

const quietDeliveries = await request(`/internal/notifications/${quietNotificationId}/deliveries`, {
  headers: workerHeaders,
});
const pendingQuietDeliveries = quietDeliveries.body?.data ?? [];
assert(pendingQuietDeliveries.filter((item) => item.status === 'PENDING').length === 2, 'Deferred deliveries did not remain pending', pendingQuietDeliveries);

const disableQuietHours = await request('/notifications/preferences/me', {
  method: 'PATCH',
  headers: bearer(accessToken),
  body: JSON.stringify({ quietHoursEnabled: false }),
});
assert(disableQuietHours.response.status === 200, 'Quiet hours could not be disabled', disableQuietHours);

const resumedProcess = await request('/internal/notifications/process', {
  method: 'POST',
  headers: workerHeaders,
  body: JSON.stringify({ limit: 20 }),
});
assert(resumedProcess.response.status === 201, 'Resumed worker run failed', resumedProcess);
assert(resumedProcess.body?.data?.sent === 2, 'Deferred deliveries were not sent after quiet hours', resumedProcess.body);

console.log('Al-Saad multi-channel notification delivery smoke test passed.');
