import Link from 'next/link';
import { SaadIcon } from '@/components/brand/saad-icon';
import { MemberStatusRail } from '@/components/member/member-status-rail';
import { currentMember } from '@/lib/auth-proxy';
import {
  getSaadSectionHref,
  saadSectionGroups,
  saadSections,
} from '@/lib/saad-sections';

export const metadata = { title: 'بيت السعد' };

const quickLinks = [
  {
    href: '/quran' as const,
    title: 'ابدأ القراءة',
    description: 'القرآن الكريم',
    icon: 'quran',
  },
  {
    href: '/mihrab' as const,
    title: 'الصلاة القادمة',
    description: 'محراب السعد',
    icon: 'mihrab',
  },
  {
    href: '/dua-box' as const,
    title: 'أضف دعاءً',
    description: 'صندوق الدعاء',
    icon: 'dua-box',
  },
  {
    href: '/nearby' as const,
    title: 'اكتشف القريب',
    description: 'المساجد والمجالس',
    icon: 'nearby',
  },
];

const dailyLinks = [
  {
    href: '/today' as const,
    eyebrow: 'نافذة اليوم',
    title: 'نور اليوم',
    description: 'ذكر قصير ووقفة هادئة لبداية متوازنة.',
    icon: 'today',
  },
  {
    href: '/wird' as const,
    eyebrow: 'وردك',
    title: 'ورد القرآن',
    description: 'تابع من موضعك المحفوظ بخطوة واحدة.',
    icon: 'wird',
  },
  {
    href: '/nearby' as const,
    eyebrow: 'قريب منك',
    title: 'مسجد أو مجلس',
    description: 'اكتشف ما يناسبك عند السماح بالموقع.',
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
      <section className="dashboard-hero">
        <div className="dashboard-hero__ornament" aria-hidden="true">
          ✦
        </div>
        <div className="dashboard-hero__content">
          <span className="dashboard-hero__eyebrow">بداية يومك في السعد</span>
          <h1>بيت السعد</h1>
          <p>
            إذا كانت هذه أول زيارة لك، لا تحتاج أن تعرف كل الأقسام. ابدأ من قاعة النور،
            وبعدها يقودك السعد إلى القرآن والصلاة والدعاء وبقية المساحات خطوة بخطوة.
          </p>
          <div className="dashboard-hero__actions">
            <Link className="button button--gold" href="/noor">
              <SaadIcon name="noor" size={20} />
              ابدأ من قاعة النور
            </Link>
            <Link className="button button--glass" href="/quran">
              <SaadIcon name="quran" size={20} />
              قراءة القرآن
            </Link>
          </div>
        </div>

        <aside className="dashboard-hero__summary" aria-label="ملخص أقسام السعد">
          <span className="dashboard-hero__summary-label">الإطلاق الأول</span>
          <strong>{saadSections.length}</strong>
          <span>قسماً مترابطاً</span>
          <div className="dashboard-hero__summary-line" />
          <small>كل مساحة لها هدف واضح، ولا تحتاج فتحها كلها من أول يوم</small>
        </aside>
      </section>

      <section className="dashboard-first-visit" aria-label="دليل البداية السريعة">
        <span className="dashboard-first-visit__icon" aria-hidden="true">
          <SaadIcon name="noor" size={23} />
        </span>
        <div>
          <strong>أول مرة تدخل السعد؟</strong>
          <span>قاعة النور ترتب لك أول خطوة خلال أقل من دقيقة.</span>
        </div>
        <Link href="/noor">ابدأ الآن ←</Link>
      </section>

      <section className="dashboard-daily" aria-label="مسارات اليوم المقترحة">
        <div className="dashboard-daily__heading">
          <div>
            <span className="eyebrow">اليوم في السعد</span>
            <h2>ثلاث خطوات سريعة تكفي لتبدأ</h2>
          </div>
          <Link href="/noor">فتح قاعة النور ←</Link>
        </div>
        <div className="dashboard-daily__grid">
          {dailyLinks.map((item) => (
            <Link className="dashboard-daily__card" href={item.href} key={item.href}>
              <span className="dashboard-daily__icon" aria-hidden="true">
                <SaadIcon name={item.icon} size={23} />
              </span>
              <span className="dashboard-daily__copy">
                <small>{item.eyebrow}</small>
                <strong>{item.title}</strong>
                <span>{item.description}</span>
              </span>
              <span className="dashboard-daily__arrow" aria-hidden="true">←</span>
            </Link>
          ))}
        </div>
      </section>

      {member?.publicId ? (
        <MemberStatusRail
          viewer={{ publicId: member.publicId, displayName }}
        />
      ) : null}

      <section className="dashboard-quick" aria-label="اختصارات اليوم">
        {quickLinks.map((item) => (
          <Link className="dashboard-quick__item" href={item.href} key={item.href}>
            <span className="dashboard-quick__icon">
              <SaadIcon name={item.icon} size={23} />
            </span>
            <span className="dashboard-quick__copy">
              <strong>{item.title}</strong>
              <small>{item.description}</small>
            </span>
            <span className="dashboard-quick__arrow" aria-hidden="true">
              ←
            </span>
          </Link>
        ))}
      </section>

      <div className="dashboard-sections">
        {saadSectionGroups.map((group, groupIndex) => (
          <section
            className="dashboard-section"
            data-group={group.id}
            key={group.id}
          >
            <div className="dashboard-section__heading">
              <div className="dashboard-section__title">
                <span>{String(groupIndex + 1).padStart(2, '0')}</span>
                <div>
                  <h2>{group.title}</h2>
                  <p>{group.description}</p>
                </div>
              </div>
              <span className="dashboard-section__count">
                {group.sections.length} أقسام
              </span>
            </div>

            <div className="dashboard-grid">
              {group.sections.map((section) => (
                <article className="member-card section-card" key={section.slug}>
                  <div className="section-card__top">
                    <div className="section-card__icon" aria-hidden="true">
                      <SaadIcon name={section.slug} size={27} />
                    </div>
                    <span
                      className={
                        section.status === 'متاح الآن'
                          ? 'status-chip status-chip--live'
                          : 'status-chip'
                      }
                    >
                      {section.status ?? 'الهيكل جاهز'}
                    </span>
                  </div>
                  <span className="section-card__kicker">{section.kicker}</span>
                  <h3>{section.title}</h3>
                  <p>{section.description}</p>
                  <Link
                    className="section-card__link"
                    href={getSaadSectionHref(section)}
                  >
                    <span>
                      {section.status === 'متاح الآن'
                        ? 'فتح القسم'
                        : 'معاينة القسم'}
                    </span>
                    <span aria-hidden="true">←</span>
                  </Link>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
