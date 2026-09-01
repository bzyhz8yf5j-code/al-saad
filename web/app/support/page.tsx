import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicInfoShell } from '@/components/public/public-info-shell';

export const metadata: Metadata = {
  title: 'دعم السعد',
  description: 'مركز مساعدة السعد للحساب والخصوصية والمحتوى والموقع والمشكلات التقنية الشائعة.',
  alternates: { canonical: '/support' },
};

const supportItems = [
  {
    title: 'الحساب وتسجيل الدخول',
    text: 'إذا تعذر الدخول، تأكد من اسم المستخدم أو البريد أو رقم الهاتف وكلمة المرور. لا ترسل كلمة المرور أو رموز الأمان داخل منشور أو رسالة لأي شخص.',
  },
  {
    title: 'الخصوصية والأجهزة',
    text: 'من إعدادات الحساب تستطيع مراجعة الجلسات والأجهزة والخصوصية والحظر. إذا شككت بوصول غير مصرح به، أنهِ الجلسات الأخرى وغيّر كلمة المرور.',
  },
  {
    title: 'المحتوى والإبلاغ',
    text: 'استخدم أدوات الإبلاغ والحظر الموجودة داخل السعد عند وجود محتوى أو تواصل غير مناسب؛ هذه الأدوات مرتبطة بطبقة الإشراف والصلاحيات في الخادم.',
  },
  {
    title: 'القبلة وقريب منك',
    text: 'خدمات الموقع تعمل بعد موافقتك. يمكنك رفض الصلاحية، والمحاولة لاحقاً، أو استخدام البدائل اليدوية المتاحة من دون تحويل موقع الجهاز إلى سجل حركة.',
  },
  {
    title: 'اتصال ضعيف أو منقطع',
    text: 'السعد يعرض حالة الاتصال ولا يعيد إرسال العمليات الحساسة تلقائياً بعد رجوع الشبكة، لتقليل احتمال تكرار النشر أو الإرسال.',
  },
  {
    title: 'نسخة iPhone التجريبية',
    text: 'في TestFlight سجّل نوع الجهاز وإصدار iOS والخطوة التي سبقت المشكلة من دون نسخ كلمات المرور أو التوكنات أو بيانات خاصة إلى البلاغ.',
  },
];

export default function SupportPage() {
  return (
    <PublicInfoShell
      eyebrow="المساعدة والدعم"
      title="مساعدة واضحة من دون مشاركة أسرارك"
      description="ابدأ من المشكلة التي تواجهك، وحافظ دائماً على كلمة المرور ورموز الأمان والبيانات الخاصة خارج أي بلاغ أو رسالة."
    >
      <section className="public-info__notice" role="note">
        <strong>قاعدة أمان:</strong>
        <span>إدارة السعد لا تحتاج كلمة مرورك لحل مشكلة في الحساب، ولا تطلب منك إرسالها في رسالة أو صورة.</span>
      </section>

      <section className="public-info__section">
        <div className="public-info__grid">
          {supportItems.map((item) => (
            <article className="public-info__card" key={item.title}>
              <h2>{item.title}</h2>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="public-info__card public-info__card--featured">
        <span className="public-info__label">روابط مفيدة</span>
        <h2>الخصوصية ورسالة المشروع</h2>
        <p>راجع سياسة الخصوصية وحدود الموقع والإشعارات، أو تعرف على ميثاق السعد والوقف الرقمي.</p>
        <div className="public-info__actions">
          <Link className="button button--primary" href="/privacy">الخصوصية</Link>
          <Link className="button button--ghost" href="/about">عن السعد</Link>
        </div>
      </section>
    </PublicInfoShell>
  );
}
