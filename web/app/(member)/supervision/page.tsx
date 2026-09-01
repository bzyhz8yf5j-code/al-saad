import { redirect } from 'next/navigation';
import { SupervisionDashboard } from '@/components/supervision/supervision-dashboard';
import type {
  SupervisionAudit,
  SupervisionRole,
  SupervisionSummary,
  SupervisionUsersPage,
} from '@/components/supervision/types';
import { authenticatedJson } from '@/lib/authenticated-api';

export const dynamic = 'force-dynamic';

export default async function SupervisionPage() {
  const summary = await authenticatedJson<SupervisionSummary>('/admin/dashboard');
  if (!summary) redirect('/dashboard');

  const [users, audits, roles] = await Promise.all([
    authenticatedJson<SupervisionUsersPage>('/admin/users?page=1&limit=20'),
    authenticatedJson<SupervisionAudit[]>('/admin/audit-logs?limit=40'),
    authenticatedJson<SupervisionRole[]>('/admin/roles'),
  ]);

  return (
    <SupervisionDashboard
      initialAudits={audits ?? []}
      initialRoles={roles ?? []}
      initialSummary={summary}
      initialUsers={users ?? {
        items: [],
        pagination: { page: 1, limit: 20, total: 0, pages: 0 },
      }}
    />
  );
}
