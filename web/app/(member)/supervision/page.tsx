import { redirect } from 'next/navigation';
import { SupervisionDashboard } from '@/components/supervision/supervision-dashboard';
import { authenticatedJson } from '@/lib/authenticated-api';

export const dynamic = 'force-dynamic';

export type SupervisionSummary = {
  users: number;
  activeUsers: number;
  suspendedUsers: number;
  activeSessions: number;
  auditLogs: number;
};

export type SupervisionUser = {
  id: string;
  publicId: string;
  email: string | null;
  phone: string | null;
  status: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'BLOCKED' | 'DEACTIVATED';
  createdAt: string;
  lastLoginAt: string | null;
  profile: {
    fullName: string;
    displayName: string | null;
    gender: 'MALE' | 'FEMALE' | 'UNSPECIFIED';
    countryCode: string | null;
    city: string | null;
  } | null;
  roles: Array<{ code: string; nameAr: string }>;
};

export type SupervisionUsersPage = {
  items: SupervisionUser[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
};

export type SupervisionAudit = {
  id: string;
  publicId: string;
  module: string;
  action: string;
  entityType: string;
  entityId: string | null;
  actorId: string | null;
  occurredAt: string;
  metadata: unknown;
  actor: {
    publicId: string;
    email: string | null;
    profile: { fullName: string } | null;
  } | null;
};

export default async function SupervisionPage() {
  const summary = await authenticatedJson<SupervisionSummary>('/admin/dashboard');
  if (!summary) redirect('/dashboard');

  const [users, audits] = await Promise.all([
    authenticatedJson<SupervisionUsersPage>('/admin/users?page=1&limit=20'),
    authenticatedJson<SupervisionAudit[]>('/admin/audit-logs?limit=40'),
  ]);

  return (
    <SupervisionDashboard
      initialAudits={audits ?? []}
      initialSummary={summary}
      initialUsers={users ?? {
        items: [],
        pagination: { page: 1, limit: 20, total: 0, pages: 0 },
      }}
    />
  );
}
