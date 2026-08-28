import type { Metadata } from 'next';
import Link from 'next/link';
import {
  MajalisDashboard,
  type DiscoverableGroup,
  type GroupInvitation,
  type MemberGroupSummary,
} from '@/components/majalis/majalis-dashboard';
import { authenticatedJson } from '@/lib/authenticated-api';

export const metadata: Metadata = { title: 'مجالس السعد' };
export const dynamic = 'force-dynamic';

export default async function MajalisPage() {
  const [groups, invitations, discoverable] = await Promise.all([
    authenticatedJson<MemberGroupSummary[]>('/groups'),
    authenticatedJson<GroupInvitation[]>('/group-invitations'),
    authenticatedJson<DiscoverableGroup[]>('/groups/discover'),
  ]);

  if (!groups && !invitations && !discoverable) {
    return (
      <section className="majalis-unavailable">
        <span className="eyebrow">مجالس السعد</span>
        <h1>تعذر تحميل المجالس حالياً</h1>
        <p>بيانات عضويتك محفوظة. انتظر لحظات ثم أعد المحاولة.</p>
        <Link className="button button--primary" href="/majalis">
          إعادة المحاولة
        </Link>
      </section>
    );
  }

  return (
    <MajalisDashboard
      initialGroups={groups ?? []}
      initialInvitations={invitations ?? []}
      initialDiscoverable={discoverable ?? []}
    />
  );
}
