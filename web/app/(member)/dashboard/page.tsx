import Link from 'next/link';
import { SaadIcon } from '@/components/brand/saad-icon';
import { MemberStatusRail } from '@/components/member/member-status-rail';
import { currentMember } from '@/lib/auth-proxy';
import { saadSections } from '@/lib/saad-sections';

export const metadata = { title: 'بيت السعد' };

const quickLinks = [
  {
    href: '/quran' as const,
    title: 'القرآن الكريم',
    description: 'ابدأ القراءة أو أكمل وردك.',
    icon: 'quran',
  },
  {
    href: '/mihrab' as const,
    title: 'محراب السعد',
    description: 'الصلاة القادمة والمواقيت.',
    icon: 'mihrab',
  },
  {
    href: '/rahmat' as const,
    title: 'رحمات السعد',
    description: 'الدعاء والذكرى في بوابة واحدة.',
    icon: 'rahmat',
  },
  {
    href: '/nearby' as const,
    title: 'قريب منك',
    description: 'المساجد والمجالس القريبة.',
    icon: 'nearby',
  },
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
          <span className="dashboard-hero__eyebrow">بداية يومك في السعد</span>
          <h1>بيت السعد</h1>
          <p>
            لا تحتاج أن تفتح كل شيء. اختر خطوة واحدة الآن، والباقي يبقى موجوداً عندما تحتاجه.
          </p>
          <div className="dashboard-hero__actions">
            <Link className="button button--gold" href="/today">
              <SaadIcon name="today" size={20} />
              نور اليوم
            </Link>
            <Link className="button button--glass" href="/quran">
              <SaadIcon name="quran" size={20} />
              قراءة القرآن
            </Link>
          </div>
        </div>
      </section>

      <section className="dashboard-first-visit" aria-label="دليل البداية السريعة">
        <span className="dashboard-first-visit__icon" aria-hidden="true">
          <SaadIcon name="noor" size={23} />
        </span>
        <div>
          <strong>أول مرة تدخل السعد؟</strong>
          <span>ابدأ من قاعة النور؛ ترتب لك أول خطوة خلال أقل من دقيقة.</span>
        </div>
        <Link href="/noor">ابدأ من قاعة النور ←</Link>
      </section>

      <section className="dashboard-focus" aria-labelledby="dashboard-focus-title">
        <div className="dashboard-focus__heading">
          <div>
            <span className="eyebrow">ابدأ الآن</span>
            <h2 id="dashboard-focus-title">أربع وجهات واضحة تكفي لليوم</h2>
          </div>
          <Link href="/sections">كل الأقسام ←</Link>
        </div>

        <div className="dashboard-quick dashboard-quick--focused">
          {quickLinks.map((item) => (
            <Link className="dashboard-quick__item" href={item.href} key={item.href}>
              <span className="dashboard-quick__icon">
                <SaadIcon name={item.icon} size={23} />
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

      <section className="dashboard-sections-cta" aria-label="دليل جميع أقسام السعد">
        <div className="dashboard-sections-cta__icon" aria-hidden="true">
          <SaadIcon name="dashboard" size={25} />
        </div>
        <div>
          <span>تبحث عن مساحة محددة؟</span>
          <strong>كل أقسام السعد في دليل واحد</strong>
          <p>{saadSections.length} مساحة مرتبة حسب الغرض، بعيداً عن ازدحام الصفحة الرئيسية.</p>
        </div>
        <Link href="/sections">فتح دليل الأقسام ←</Link>
      </section>
    </>
  );
}
