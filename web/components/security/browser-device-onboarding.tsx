'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { csrfFetch } from '@/lib/csrf-fetch';

const DEVICE_ID_KEY = 'al_saad_browser_device_id_v1';
const DEVICE_REGISTERED_KEY = 'al_saad_browser_device_registered_v1';

type BrowserPermission = NotificationPermission | 'unsupported' | 'unknown';

type BrowserDetails = {
  deviceName: string;
  operatingSystem: string;
  osVersion?: string;
};

function randomDeviceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `web_${crypto.randomUUID()}`;
  }
  return `web_${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;
}

function deviceId(): string {
  const current = window.localStorage.getItem(DEVICE_ID_KEY);
  if (current) return current;
  const created = randomDeviceId();
  window.localStorage.setItem(DEVICE_ID_KEY, created);
  return created;
}

function browserDetails(): BrowserDetails {
  const userAgent = navigator.userAgent;
  let operatingSystem = 'نظام غير معروف';
  let osVersion: string | undefined;

  const ios = /(?:iPhone OS|CPU (?:iPhone )?OS) ([\d_]+)/.exec(userAgent);
  const android = /Android ([\d.]+)/.exec(userAgent);
  const windows = /Windows NT ([\d.]+)/.exec(userAgent);
  const mac = /Mac OS X ([\d_]+)/.exec(userAgent);

  if (ios) {
    operatingSystem = 'iOS';
    osVersion = ios[1]?.replaceAll('_', '.');
  } else if (android) {
    operatingSystem = 'Android';
    osVersion = android[1];
  } else if (windows) {
    operatingSystem = 'Windows';
    osVersion = windows[1];
  } else if (mac) {
    operatingSystem = 'macOS';
    osVersion = mac[1]?.replaceAll('_', '.');
  } else if (/Linux/.test(userAgent)) {
    operatingSystem = 'Linux';
  }

  let browser = 'المتصفح';
  if (/Edg\//.test(userAgent)) browser = 'Edge';
  else if (/CriOS\//.test(userAgent) || /Chrome\//.test(userAgent)) browser = 'Chrome';
  else if (/FxiOS\//.test(userAgent) || /Firefox\//.test(userAgent)) browser = 'Firefox';
  else if (/Safari\//.test(userAgent)) browser = 'Safari';

  return {
    deviceName: `${browser} على ${operatingSystem}`,
    operatingSystem,
    osVersion,
  };
}

async function responseMessage(response: Response): Promise<string> {
  const body = (await response.json().catch(() => null)) as { message?: unknown } | null;
  return typeof body?.message === 'string' ? body.message : 'تعذر تنفيذ العملية';
}

export function BrowserDeviceOnboarding() {
  const router = useRouter();
  const [permission, setPermission] = useState<BrowserPermission>('unknown');
  const [registered, setRegistered] = useState(false);
  const [busy, setBusy] = useState<'device' | 'notifications' | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setRegistered(window.localStorage.getItem(DEVICE_REGISTERED_KEY) === 'true');
    setPermission('Notification' in window ? Notification.permission : 'unsupported');
  }, []);

  async function registerBrowser(showSuccess = true): Promise<boolean> {
    setBusy('device');
    setMessage('');
    const details = browserDetails();
    const response = await csrfFetch('/api/security/devices', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        platform: 'WEB',
        deviceName: details.deviceName,
        operatingSystem: details.operatingSystem,
        osVersion: details.osVersion,
        appVersion: 'web-0.5.0',
        deviceFingerprint: deviceId(),
        isTrusted: false,
      }),
    });
    setBusy(null);

    if (!response.ok) {
      setMessage(await responseMessage(response));
      return false;
    }

    window.localStorage.setItem(DEVICE_REGISTERED_KEY, 'true');
    setRegistered(true);
    if (showSuccess) {
      setMessage('تم ربط هذا المتصفح بحسابك. يمكنك مراجعته أو إلغاؤه من قائمة الأجهزة.');
    }
    router.refresh();
    return true;
  }

  async function requestNotifications() {
    setMessage('');
    if (!('Notification' in window)) {
      setPermission('unsupported');
      setMessage('هذا المتصفح لا يوفّر إذن الإشعارات في وضعه الحالي.');
      return;
    }

    setBusy('notifications');
    const next = await Notification.requestPermission();
    setPermission(next);

    if (next === 'granted') {
      const linked = registered || (await registerBrowser(false));
      setMessage(
        linked
          ? 'تم منح إذن الإشعارات وربط المتصفح. تفعيل Push البعيد سيكتمل بعد إعداد مزوّد Web Push ومفاتيحه.'
          : 'تم منح الإذن، لكن تعذر ربط المتصفح بالحساب.',
      );
    } else if (next === 'denied') {
      setMessage('تم رفض الإذن. يمكنك تغييره لاحقاً من إعدادات المتصفح.');
    } else {
      setMessage('لم يتم حسم إذن الإشعارات بعد.');
    }
    setBusy(null);
  }

  const permissionLabel =
    permission === 'granted'
      ? 'مسموح'
      : permission === 'denied'
        ? 'مرفوض'
        : permission === 'unsupported'
          ? 'غير مدعوم حالياً'
          : permission === 'default'
            ? 'لم يُطلب بعد'
            : 'جارٍ التحقق';

  return (
    <section className="member-card member-card--wide browser-onboarding">
      <div>
        <span className="eyebrow">تهيئة هذا الجهاز</span>
        <h2>المتصفح والإشعارات</h2>
        <p>
          اربط هذا المتصفح بحسابك أولاً، ثم اختر هل تسمح له بعرض الإشعارات. الربط
          يستخدم معرّفاً عشوائياً محفوظاً على جهازك، وليس بصمة تتبع خفية.
        </p>
      </div>

      <div className="browser-onboarding__status">
        <div>
          <span>حالة الربط</span>
          <strong>{registered ? 'مرتبط بالحساب' : 'غير مرتبط'}</strong>
        </div>
        <div>
          <span>إذن الإشعارات</span>
          <strong>{permissionLabel}</strong>
        </div>
      </div>

      {message && <p className="form-message" role="status">{message}</p>}

      <div className="settings-actions">
        <button
          className="button button--ghost"
          type="button"
          disabled={busy !== null || registered}
          onClick={() => void registerBrowser()}
        >
          {busy === 'device' ? 'جارٍ الربط…' : registered ? 'المتصفح مرتبط' : 'ربط هذا المتصفح'}
        </button>
        <button
          className="button button--primary"
          type="button"
          disabled={busy !== null || permission === 'unsupported' || permission === 'granted'}
          onClick={() => void requestNotifications()}
        >
          {busy === 'notifications'
            ? 'جارٍ طلب الإذن…'
            : permission === 'granted'
              ? 'الإشعارات مسموحة'
              : 'السماح بالإشعارات'}
        </button>
      </div>
    </section>
  );
}
