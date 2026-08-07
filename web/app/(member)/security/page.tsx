import type { Metadata } from 'next';
import { BrowserDeviceOnboarding } from '@/components/security/browser-device-onboarding';
import {
  SecurityWorkspace,
  type SecurityDevice,
  type SecurityOverview,
  type SecuritySession,
} from '@/components/security/security-workspace';
import { authenticatedJson } from '@/lib/authenticated-api';
import './security.css';

export const metadata: Metadata = { title: 'الأجهزة والجلسات' };
export const dynamic = 'force-dynamic';

const emptyOverview: SecurityOverview = {
  emailVerified: false,
  phoneVerified: false,
  twoFactorEnabled: false,
  lastLoginAt: null,
  passwordChangedAt: null,
  activeSessions: 0,
  activeDevices: 0,
  trustedDevices: 0,
};

export default async function SecurityPage() {
  const [overview, sessions, devices] = await Promise.all([
    authenticatedJson<SecurityOverview>('/security/overview'),
    authenticatedJson<SecuritySession[]>('/security/sessions'),
    authenticatedJson<SecurityDevice[]>('/security/devices'),
  ]);
  const deviceList = devices ?? [];

  return (
    <>
      <section className="member-heading">
        <span className="eyebrow">درع السعد</span>
        <h1>الأجهزة والجلسات</h1>
        <p>راجع جلسات دخولك، ألغِ الأجهزة القديمة، وحدد الأجهزة التي تثق بها.</p>
      </section>
      <BrowserDeviceOnboarding
        initialRegistered={deviceList.some((device) => device.isCurrent && device.isActive)}
      />
      <SecurityWorkspace
        overview={overview ?? emptyOverview}
        initialSessions={sessions ?? []}
        initialDevices={deviceList}
      />
    </>
  );
}
