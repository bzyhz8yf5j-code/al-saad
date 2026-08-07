'use client';

import { useState } from 'react';
import { csrfFetch } from '@/lib/csrf-fetch';

export interface SecurityOverview {
  emailVerified: boolean;
  phoneVerified: boolean;
  twoFactorEnabled: boolean;
  lastLoginAt: string | null;
  passwordChangedAt: string | null;
  activeSessions: number;
  activeDevices: number;
  trustedDevices: number;
}

export interface SecuritySession {
  id: string;
  publicId: string;
  status: 'ACTIVE' | 'REVOKED' | 'EXPIRED';
  ipAddress: string | null;
  userAgent: string | null;
  issuedAt: string;
  lastActivityAt: string;
  revokedAt: string | null;
  isCurrent: boolean;
  device: {
    deviceName: string | null;
    deviceModel: string | null;
    platform: string;
    isTrusted: boolean;
  } | null;
}

export interface SecurityDevice {
  id: string;
  publicId: string;
  platform: string;
  deviceName: string | null;
  deviceModel: string | null;
  operatingSystem: string | null;
  osVersion: string | null;
  isTrusted: boolean;
  isActive: boolean;
  lastIpAddress: string | null;
  lastSeenAt: string | null;
  isCurrent: boolean;
}

interface Props {
  overview: SecurityOverview;
  initialSessions: SecuritySession[];
  initialDevices: SecurityDevice[];
}

function date(value: string | null): string {
  if (!value) return 'غير متوفر';
  return new Intl.DateTimeFormat('ar-IQ', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

async function errorMessage(response: Response): Promise<string> {
  const body = (await response.json().catch(() => null)) as { message?: unknown } | null;
  return typeof body?.message === 'string' ? body.message : 'تعذر تنفيذ العملية';
}

export function SecurityWorkspace({ overview, initialSessions, initialDevices }: Props) {
  const [sessions, setSessions] = useState(initialSessions);
  const [devices, setDevices] = useState(initialDevices);
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState('');

  async function mutate(path: string, method: 'POST' | 'PATCH', body?: unknown) {
    setBusy(path);
    setStatus('');
    const response = await csrfFetch(`/api/security/${path}`, {
      method,
      ...(body === undefined
        ? {}
        : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
    });
    setBusy(null);
    if (!response.ok) {
      setStatus(await errorMessage(response));
      return false;
    }
    setStatus('تم تحديث إعدادات الأمان');
    return true;
  }

  async function revokeSession(id: string) {
    if (await mutate(`sessions/${id}/revoke`, 'POST')) {
      setSessions((current) =>
        current.map((item) =>
          item.id === id ? { ...item, status: 'REVOKED', revokedAt: new Date().toISOString() } : item,
        ),
      );
    }
  }

  async function revokeOthers() {
    if (await mutate('sessions/revoke-others', 'POST')) {
      setSessions((current) =>
        current.map((item) =>
          item.isCurrent || item.status !== 'ACTIVE'
            ? item
            : { ...item, status: 'REVOKED', revokedAt: new Date().toISOString() },
        ),
      );
    }
  }

  async function toggleTrust(device: SecurityDevice) {
    if (await mutate(`devices/${device.id}/trust`, 'PATCH', { isTrusted: !device.isTrusted })) {
      setDevices((current) =>
        current.map((item) =>
          item.id === device.id ? { ...item, isTrusted: !item.isTrusted } : item,
        ),
      );
    }
  }

  async function revokeDevice(device: SecurityDevice) {
    if (await mutate(`devices/${device.id}/revoke`, 'POST')) {
      setDevices((current) =>
        current.map((item) =>
          item.id === device.id ? { ...item, isActive: false, isTrusted: false } : item,
        ),
      );
    }
  }

  return (
    <div className="security-workspace">
      <section className="security-summary" aria-label="ملخص الأمان">
        <article className="member-card"><strong>{overview.activeSessions}</strong><span>جلسات فعالة</span></article>
        <article className="member-card"><strong>{overview.activeDevices}</strong><span>أجهزة فعالة</span></article>
        <article className="member-card"><strong>{overview.trustedDevices}</strong><span>أجهزة موثوقة</span></article>
        <article className="member-card"><strong>{overview.twoFactorEnabled ? 'مفعّل' : 'غير مفعّل'}</strong><span>التحقق بخطوتين</span></article>
      </section>

      {status && <p className="form-message" role="status">{status}</p>}

      <section className="member-card member-card--wide">
        <div className="security-section-heading">
          <div><h2>جلسات تسجيل الدخول</h2><p>آخر دخول: {date(overview.lastLoginAt)}</p></div>
          <button className="button button--ghost" type="button" disabled={Boolean(busy)} onClick={revokeOthers}>
            إلغاء جميع الجلسات الأخرى
          </button>
        </div>
        <div className="security-list">
          {sessions.map((session) => (
            <article className="security-row" key={session.id}>
              <div>
                <strong>{session.device?.deviceName ?? session.device?.deviceModel ?? 'متصفح غير مسمى'}</strong>
                {session.isCurrent && <span className="security-badge">الجلسة الحالية</span>}
                <p>{session.device?.platform ?? 'WEB'} · {session.ipAddress ?? 'عنوان غير متوفر'}</p>
                <small>آخر نشاط: {date(session.lastActivityAt)}</small>
              </div>
              <div className="security-row__actions">
                <span>{session.status === 'ACTIVE' ? 'فعالة' : 'ملغاة'}</span>
                {!session.isCurrent && session.status === 'ACTIVE' && (
                  <button className="button button--ghost" type="button" disabled={busy === `sessions/${session.id}/revoke`} onClick={() => revokeSession(session.id)}>
                    إلغاء الجلسة
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="member-card member-card--wide">
        <h2>الأجهزة المرتبطة</h2>
        <div className="security-list">
          {devices.map((device) => (
            <article className="security-row" key={device.id}>
              <div>
                <strong>{device.deviceName ?? device.deviceModel ?? 'جهاز غير مسمى'}</strong>
                {device.isCurrent && <span className="security-badge">هذا الجهاز</span>}
                <p>{device.platform} · {device.operatingSystem ?? 'نظام غير معروف'} {device.osVersion ?? ''}</p>
                <small>آخر ظهور: {date(device.lastSeenAt)}</small>
              </div>
              <div className="security-row__actions">
                <button className="button button--ghost" type="button" disabled={!device.isActive || Boolean(busy)} onClick={() => toggleTrust(device)}>
                  {device.isTrusted ? 'إلغاء الثقة' : 'اعتبار الجهاز موثوقاً'}
                </button>
                {!device.isCurrent && device.isActive && (
                  <button className="button button--ghost" type="button" disabled={Boolean(busy)} onClick={() => revokeDevice(device)}>
                    إلغاء الجهاز
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
