import { redirect } from 'next/navigation';
import { SupervisionDashboard } from '@/components/supervision/supervision-dashboard';
import type {
  SupervisionAudit,
  SupervisionSummary,
  SupervisionUsersPage,
} from '@/components/supervision/types';
import { authenticatedJson } from '@/lib/authenticated-api';

export const dynamic = 'force-dynamic';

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
