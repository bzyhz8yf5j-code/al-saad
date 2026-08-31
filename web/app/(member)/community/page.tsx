import type { Metadata } from 'next';
import { MemberStatusRail } from '@/components/member/member-status-rail';
import {
  CommunityWorkspace,
  type CommunityGroup,
  type CommunityInvitation,
} from '@/components/community/community-workspace';
import { authenticatedJson } from '@/lib/authenticated-api';
import { currentMember } from '@/lib/auth-proxy';
import './community.css';

export const metadata: Metadata = { title: 'مجتمع السعد' };
export const dynamic = 'force-dynamic';

export default async function CommunityPage() {
  const [member, groups, discover, invitations] = await Promise.all([
    currentMember(),
    authenticatedJson<CommunityGroup[]>('/groups'),
    authenticatedJson<CommunityGroup[]>('/groups/discover'),
    authenticatedJson<CommunityInvitation[]>('/group-invitations'),
  ]);

  const displayName =
    member?.profile?.displayName ??
    member?.profile?.fullName ??
    member?.email?.split('@')[0] ??
    'عضو السعد';

  return (
    <>
      <section className="community-hero">
        <div className="community-hero__copy">
          <span className="eyebrow">مجتمع السعد</span>
          <h1>صحبة هادئة تجمع الأثر والقرآن</h1>
          <p>
            شاهد حالات الأعضاء، أنشئ أو انضم إلى مجموعة قرآنية، وتابع الدعوات من
            مساحة واحدة تحافظ على الخصوصية والوضوح.
          </p>
          <div className="community-hero__chips" aria-label="خصائص مجتمع السعد">
            <span>حالات 24 ساعة</span>
            <span>مجموعات مفتوحة أو بالدعوة</span>
            <span>رجال ونساء كلٌ في مجموعته</span>
          </div>
        </div>
        <aside className="community-hero__summary" aria-label="ملخص مجتمع السعد">
          <span>مساحة العضو</span>
          <strong>{displayName}</strong>
          <div>
            <b>{groups?.length ?? 0}</b>
            <small>مجموعاتي</small>
          </div>
          <div>
            <b>{invitations?.length ?? 0}</b>
            <small>دعوات جديدة</small>
          </div>
        </aside>
      </section>

      {member ? (
        <MemberStatusRail
          viewer={{ publicId: member.publicId, displayName }}
        />
      ) : null}

      <CommunityWorkspace
        initialDiscover={discover ?? []}
        initialGroups={groups ?? []}
        initialInvitations={invitations ?? []}
      />
    </>
  );
}
