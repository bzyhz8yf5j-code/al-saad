import type { Metadata } from 'next';
import Link from 'next/link';
import {
  FamilyDashboard,
  type FamilyDetail,
  type FamilyInvitation,
  type FamilySummary,
} from '@/components/family/family-dashboard';
import { authenticatedJson } from '@/lib/authenticated-api';

export const metadata: Metadata = { title: 'سعد الأسرة' };
export const dynamic = 'force-dynamic';

export default async function FamilyPage() {
  const [families, invitations] = await Promise.all([
    authenticatedJson<FamilySummary[]>('/families'),
    authenticatedJson<FamilyInvitation[]>('/families/invitations'),
  ]);

  if (!families && !invitations) {
    return (
      <section className="majalis-unavailable">
        <span className="eyebrow">سعد الأسرة</span>
        <h1>تعذر تحميل مساحة الأسرة حالياً</h1>
        <p>بيانات الأسرة محفوظة. أعد المحاولة بعد لحظات.</p>
        <Link className="button button--primary" href="/family">
          إعادة المحاولة
        </Link>
      </section>
    );
  }

  const initialDetail = families?.[0]
    ? await authenticatedJson<FamilyDetail>(
        '/families/' + encodeURIComponent(families[0].publicId),
      )
    : null;

  return (
    <FamilyDashboard
      initialFamilies={families ?? []}
      initialInvitations={invitations ?? []}
      initialDetail={initialDetail}
    />
  );
}
