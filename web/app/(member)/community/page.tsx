import type { Metadata } from 'next';
import Link from 'next/link';
import { SaadIcon } from '@/components/brand/saad-icon';

export const metadata: Metadata = { title: 'مجتمع السعد' };

const communityDestinations = [
  {
    href: '/messages' as const,
    title: 'الأعضاء والتواصل',
    description: 'ابحث عن عضو وابدأ محادثة آمنة من مكان واحد.',
    icon: 'community',
  },
  {
    href: '/nearby' as const,
    title: 'قريب منك',
    description: 'المساجد القريبة بعد موافقتك على استخدام الموقع.',
    icon: 'nearby',
  },
  {
    href: '/seed' as const,
    title: 'بذرة السعد',
    description: 'أرسل فكرتك النافعة وتابعها بدون خلطها بباقي الخدمات.',
    icon: 'seed',
  },
];

export default function CommunityPage() {
  return (
    <>
      <section className="member-heading member-heading--sections">
        <div>
          <span className="eyebrow">مجتمع السعد</span>
          <h1>المجتمع بدون تكرار</h1>
          <p>
            الأعضاء والتواصل والخدمات القريبة فقط. المجالس ورحمات السعد وسعد الأسرة
            تبقى في وجهاتها الأصلية.
          </p>
        </div>
      </section>

      <section className="dashboard-focus" aria-labelledby="community-destinations">
        <div className="dashboard-focus__heading">
          <div>
            <span className="eyebrow">وجهات المجتمع</span>
            <h2 id="community-destinations">ثلاثة مسارات واضحة</h2>
          </div>
        </div>

        <div className="dashboard-quick dashboard-quick--focused">
          {communityDestinations.map((item) => (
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
    </>
  );
}
