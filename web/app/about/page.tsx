import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { PublicInfoShell } from '@/components/public/public-info-shell';

export const metadata: Metadata = {
  title: 'عن السعد',
  description: 'تعرف على رسالة السعد كوقف رقمي إسلامي غير ربحي ومبادئه ومساحاته الأساسية.',
  alternates: { canonical: '/about' },
};

const principles = [
  {
    title: 'وقف لا ربحي',
    text: 'السعد مشروع ديني وخيري هدفه بناء أثر مستمر وخدمة الناس، وليس منصة قائمة على الربح أو زيادة الاستهلاك.',
  },
  {
    title: 'الخصوصية من البداية',
    text: 'الصلاحيات والملكية والحظر والجلسات والوسائط المحمية تُعالج من الخادم، والموقع الجغرافي لا يتحول إلى سجل تتبع شخصي.',
  },
  {
    title: 'خفيف وواضح',
    text: 'التجربة مصممة لتبقى قابلة للاستخدام على الهاتف ومع اتصال أضعف، مع تقليل التشتيت وإبقاء الخطوات اليومية قصيرة.',
  },
  {
    title: 'أثر شخصي بلا منافسة',
    text: 'بطاقة السعد والإنجازات وتقرير الأثر تساعد العضو على متابعة أثره الشخصي من دون تحويل العبادة إلى ترتيب أو منافسة عامة.',
  },
];

export default function AboutPage() {
  return (
    <PublicInfoShell
      eyebrow="عن المشروع"
      title="السعد: وقف رقمي وأثرٌ يبقى"
      description="مساحة إسلامية عربية تجمع القرآن والصلاة والذكر والدعاء والصحبة النافعة وخدمة المجتمع في تجربة واحدة هادئة."
    >
      <section className="public-info__card public-info__card--featured public-info__waqf-card">
        <div className="public-info__waqf-copy">
          <span className="public-info__label">الوقف</span>
          <h2>وقف على روح الشهيد الدكتور سعدي أحمد زيدان الفهداوي</h2>
          <p>
            بُني السعد ليكون عملاً مستمراً ينتفع به الناس، وتبقى هويته الأساسية مختصرة وواضحة، بينما تُذكر صيغة الوقف في مواضعها الرسمية مثل هذه الصفحة والوثائق الخاصة بالمشروع.
          </p>
        </div>
        <Image
          alt="النسخة الوقفية الرسمية لشعار السعد"
          className="public-info__waqf-artwork"
          height={1200}
          sizes="(max-width: 780px) 88vw, 420px"
          src="/brand/al-saad-waqf-lockup.webp"
          width={1200}
        />
      </section>

      <section className="public-info__section">
        <div className="public-info__heading">
          <span className="eyebrow">ميثاق السعد</span>
          <h2>أربع قواعد لا تتغير مع توسع المشروع</h2>
        </div>
        <div className="public-info__grid">
          {principles.map((principle) => (
            <article className="public-info__card" key={principle.title}>
              <h3>{principle.title}</h3>
              <p>{principle.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="public-info__card">
        <span className="public-info__label">الإطلاق الأول</span>
        <h2>من العبادة اليومية إلى خدمة المجتمع</h2>
        <p>
          يشمل الإصدار الأساسي المصحف والورد ومحراب السعد ومواقيت الصلاة والقبلة، قاعة النور، المجالس، الدعاء، نور باقٍ، سعد الأسرة، قريب منك، بذرة السعد، الرسائل والإشعارات، ورحلة الأثر الشخصية.
        </p>
        <div className="public-info__actions">
          <Link className="button button--primary" href="/register">
            إنشاء حساب السعد
          </Link>
          <Link className="button button--ghost" href="/privacy">
            كيف نحمي الخصوصية؟
          </Link>
        </div>
      </section>
    </PublicInfoShell>
  );
}
