import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  MajlisDetail,
  type GroupRecitation,
  type MemberGroupDetail,
} from '@/components/majalis/majlis-detail';
import { authenticatedJson } from '@/lib/authenticated-api';

export const metadata: Metadata = { title: 'تفاصيل المجلس' };
export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ groupPublicId: string }>;
};

const GROUP_ID = /^grp_[0-9a-f]{16}$/i;

export default async function MajlisDetailPage({ params }: Props) {
  const { groupPublicId } = await params;
  if (!GROUP_ID.test(groupPublicId)) notFound();

  const [group, recitations] = await Promise.all([
    authenticatedJson<MemberGroupDetail>(
      '/groups/' + encodeURIComponent(groupPublicId),
    ),
    authenticatedJson<GroupRecitation[]>(
      '/groups/' + encodeURIComponent(groupPublicId) + '/recitations',
    ),
  ]);

  if (!group) {
    return (
      <section className="majalis-unavailable">
        <span className="eyebrow">مجالس السعد</span>
        <h1>هذا المجلس غير متاح</h1>
        <p>قد لا تكون عضواً فيه، أو تعذر تحميله مؤقتاً.</p>
        <Link className="button button--primary" href="/majalis">
          العودة إلى مجالسي
        </Link>
      </section>
    );
  }

  return (
    <MajlisDetail
      initialGroup={group}
      initialRecitations={recitations ?? []}
    />
  );
}
