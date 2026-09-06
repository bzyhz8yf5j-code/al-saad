import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicInfoShell } from '@/components/public/public-info-shell';

export const metadata: Metadata = {
  title: 'شروط الاستخدام',
  description: 'شروط استخدام منصة السعد بصورة عربية واضحة ومختصرة.',
  alternates: { canonical: '/terms' },
};

const terms = [
  {
    title: 'حسابك مسؤوليتك',
    text: 'استخدم بيانات صحيحة، حافظ على كلمة المرور ورموز الأمان، ولا تمنح حسابك لشخص آخر. تستطيع مراجعة الجلسات والأجهزة من إعدادات الحساب.',
  },
  {
    title: 'المجتمع باحترام',
    text: 'يُمنع الإساءة والتهديد والتحرش وانتحال الآخرين ونشر المحتوى الضار أو المخالف. أدوات الحظر والإبلاغ والإشراف موجودة لحماية المجتمع.',
  },
  {
    title: 'المحتوى الذي تضيفه',
    text: 'أنت مسؤول عن الصور والنصوص والوسائط التي تنشرها، ويجب أن تملك حق استخدامها. قد نزيل المحتوى المخالف أو الذي يضر بسلامة المستخدمين.',
  },
  {
    title: 'الموقع والوسائط',
    text: 'الوصول إلى الموقع أو الميكروفون أو الصور يكون عند استخدام ميزة تحتاجه وبعد إذن الجهاز. تستطيع رفض الإذن أو سحبه من إعدادات جهازك.',
  },
  {
    title: 'الخدمة قد تتغير',
    text: 'قد نحدّث بعض الخصائص أو نوقفها مؤقتاً للصيانة أو الأمان. نحاول إبقاء الوظائف الأساسية مستقرة وواضحة وإبلاغ المستخدم عند التغيير المهم.',
  },
  {
    title: 'حذف الحساب',
    text: 'يمكنك بدء حذف حسابك من إعدادات الحساب. الحذف يلغي الجلسات والأجهزة ويزيل بيانات الاتصال والملف والملفات المرفوعة، مع بقاء السجلات الضرورية للأمان أو سلامة المجتمع بصورة منزوعة الهوية عند الحاجة.',
  },
];

export default function TermsPage() {
  return (
    <PublicInfoShell
      eyebrow="شروط الاستخدام"
      title="قواعد قليلة وواضحة لاستخدام السعد"
      description="الهدف من هذه الشروط حماية الحساب والمجتمع وشرح مسؤولية كل طرف بلا تعقيد."
    >
      <section className="public-info__notice" role="note">
        <strong>الخلاصة:</strong>
        <span>استخدم السعد باحترام، احمِ حسابك، ولا تنشر شيئاً لا تملك حق نشره أو يعرّض الآخرين للضرر.</span>
      </section>

      <section className="public-info__section">
        <div className="public-info__grid">
          {terms.map((item) => (
            <article className="public-info__card" key={item.title}>
              <h2>{item.title}</h2>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="public-info__card public-info__card--featured">
        <span className="public-info__label">خصوصيتك جزء من الشروط</span>
        <h2>اقرأ سياسة الخصوصية قبل إنشاء الحساب</h2>
        <p>سياسة الخصوصية تشرح بصورة أوضح بيانات الحساب والموقع والوسائط والرسائل وخيارات التحكم والحذف.</p>
        <div className="public-info__actions">
          <Link className="button button--primary" href="/privacy">سياسة الخصوصية</Link>
          <Link className="button button--ghost" href="/support">مركز الدعم</Link>
        </div>
      </section>
    </PublicInfoShell>
  );
}
