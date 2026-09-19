import Link from 'next/link';
import { SaadIcon } from '@/components/brand/saad-icon';
import { MemberStatusRail } from '@/components/member/member-status-rail';
import { currentMember } from '@/lib/auth-proxy';

export const metadata = { title: 'الرئيسية' };

const mainDestinations = [
  { href: '/majalis' as const, title: 'المجالس', description: 'مجالس القرآن والصوت في مكان واحد.', icon: 'majalis' },
  { href: '/quran' as const, title: 'القرآن الكريم', description: 'اقرأ أو أكمل من موضعك المحفوظ.', icon: 'quran' },
  { href: '/rahmat' as const, title: 'رحمات السعد', description: 'الدعاء و«نور باقٍ» من بوابة واحدة.', icon: 'rahmat' },
  { href: '/family' as const, title: 'سعد الأسرة', description: 'مساحة الأسرة والورد المشترك.', icon: 'family' },
  { href: '/messages' as const, title: 'الرسائل', description: 'محادثاتك في مكان واضح.', icon: 'community' },
  { href: '/settings' as const, title: 'حسابي', description: 'ملفك وخصوصيتك وإعداداتك.', icon: 'settings' },
];

export default async function DashboardPage() {
  const member = await currentMember();
  const displayName =
    member?.profile?.displayName ??
    member?.profile?.fullName ??
    member?.email?.split('@')[0] ??
    'عضو السعد';

  return (
    <>
      <section className="dashboard-hero dashboard-hero--focused">
        <div className="dashboard-hero__ornament" aria-hidden="true">✦</div>
        <div className="dashboard-hero__content">
          <span className="dashboard-hero__eyebrow">السعد</span>
          <h1>أهلاً بك، {displayName}</h1>
          <p>كل خدمة في مكانها الصحيح، وبأبسط صورة ممكنة.</p>
        </div>
      </section>

      <section className="dashboard-focus" aria-labelledby="dashboard-focus-title">
        <div className="dashboard-focus__heading">
          <div>
            <span className="eyebrow">الخدمات الأساسية</span>
            <h2 id="dashboard-focus-title">اختر وجهتك</h2>
          </div>
        </div>

        <div className="dashboard-quick dashboard-quick--focused">
          {mainDestinations.map((item) => (
            <Link className="dashboard-quick__item" href={item.href} key={item.href}>
              <span className="dashboard-quick__icon">
                <SaadIcon name={item.icon} size={25} />
              </span>
              <span className="dashboard-quick__copy">
                <strong>{item.title}</strong>
                <small>{item.description}</small>
              </span>
              <span className="dashboard-quick__arrow" aria-hidden="true">←</span>
            </Link>
          ))}
        </div>
      </section>

      {member?.publicId ? (
        <MemberStatusRail
          viewer={{ publicId: member.publicId, displayName }}
        />
      ) : null}

      <nav className="dashboard-mobile-secondary" aria-label="خدمات إضافية">
        <Link href="/mihrab">
          <SaadIcon name="mihrab" size={20} />
          <span><strong>محراب السعد</strong><small>الصلاة والمواقيت</small></span>
        </Link>
        <Link href="/community">
          <SaadIcon name="community" size={20} />
          <span><strong>مجتمع السعد</strong><small>الأعضاء وقريب منك</small></span>
        </Link>
      </nav>
    </>
  );
}
