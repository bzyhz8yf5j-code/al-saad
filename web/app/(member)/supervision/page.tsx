import Link from 'next/link';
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
    <>
      <section className="member-card member-card--wide">
        <div className="settings-form__intro">
          <strong>دعم الأعضاء</strong>
          <p>طلبات الدعم منفصلة عن الأفكار والبلاغات، والرد يصل للعضو داخل سجل الدعم الخاص به.</p>
        </div>
        <div className="settings-actions">
          <Link className="button button--primary" href="/supervision/support">
            فتح طلبات الدعم
          </Link>
        </div>
      </section>

      <SupervisionDashboard
        initialAudits={audits ?? []}
        initialRoles={roles ?? []}
        initialSummary={summary}
        initialUsers={users ?? {
          items: [],
          pagination: { page: 1, limit: 20, total: 0, pages: 0 },
        }}
      />
    </>
  );
}
