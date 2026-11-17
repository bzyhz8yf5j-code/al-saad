import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicInfoShell } from '@/components/public/public-info-shell';
import { SupportRequestPanel } from '@/components/support/support-request-panel';

export const metadata: Metadata = {
  title: 'دعم السعد',
  description: 'مركز مساعدة واضح للحساب والخصوصية والرسائل والموقع والمشكلات الشائعة في السعد.',
  alternates: { canonical: '/support' },
};

const quickHelp = [
  {
    title: 'ما أقدر أدخل',
    text: 'جرّب اسم المستخدم أو رقم الهاتف أو البريد المرتبط بالحساب، وتأكد من كلمة المرور. إذا كان الاتصال بطيئاً أعد المحاولة بعد لحظة من دون إنشاء حساب جديد.',
  },
  {
    title: 'الرسائل ما تشتغل',
    text: 'تأكد أن الحسابين يسمحان بالمراسلة وأنه لا يوجد حظر بين الطرفين. إذا كانت المشكلة بالصوت، راجع إذن الميكروفون في الجهاز أو المتصفح.',
  },
  {
    title: 'أريد أغيّر معلوماتي',
    text: 'من حسابي افتح تعديل الملف لتغيير الاسم والمدينة والنبذة، ومن الخصوصية اختر ما الذي يظهر للأعضاء.',
  },
  {
    title: 'الموقع أو القبلة',
    text: 'السعد يطلب موقعك فقط عندما تستخدم ميزة تحتاجه. تستطيع رفض الإذن واستخدام المدينة أو الخيارات اليدوية المتاحة.',
  },
  {
    title: 'الاتصال ضعيف',
    text: 'فعّل وضع السعد الخفيف من تجربة السعد، وقلل المؤثرات إذا أردت. العمليات الحساسة لا يعاد إرسالها تلقائياً حتى لا تتكرر بالخطأ.',
  },
  {
    title: 'محتوى أو تواصل غير مناسب',
    text: 'استخدم الحظر أو الإبلاغ من داخل السعد. لا تدخل في نقاش طويل ولا ترسل أي كلمة مرور أو رمز أمان ضمن البلاغ.',
  },
];

export default function SupportPage() {
  return (
    <PublicInfoShell
      eyebrow="المساعدة والدعم"
      title="حل المشكلة بأقصر طريق"
      description="ابدأ بالحل السريع، وإذا بقيت المشكلة أرسل طلب دعم خاص وتابع حالته من نفس الصفحة."
    >
      <section className="public-info__notice" role="note">
        <strong>قبل أي شيء:</strong>
        <span>لا أحد من فريق السعد يحتاج كلمة مرورك أو رمز التحقق لحل مشكلة في حسابك.</span>
      </section>

      <section className="public-info__section">
        <div className="public-info__section-heading">
          <span className="public-info__label">حل سريع</span>
          <h2>المشكلات الأكثر شيوعاً</h2>
        </div>
        <div className="public-info__grid">
          {quickHelp.map((item) => (
            <article className="public-info__card" key={item.title}>
              <h2>{item.title}</h2>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="public-info__card public-info__card--featured" aria-labelledby="account-access-help">
        <span className="public-info__label">مساعدة بدون تسجيل الدخول</span>
        <h2 id="account-access-help">ما تقدر تدخل لحسابك؟</h2>
        <p>
          ابدأ باستعادة الحساب باستخدام اسم المستخدم أو البريد أو الهاتف المرتبط به.
          لا تحتاج إلى تسجيل الدخول لطلب رمز الاستعادة.
        </p>
        <div className="public-info__actions">
          <Link className="button button--primary" href="/forgot-password">استعادة حسابي</Link>
        </div>
      </section>

      <SupportRequestPanel />

      <section className="public-info__card public-info__card--featured">
        <span className="public-info__label">مسارات مباشرة</span>
        <h2>لا تضيع بين الصفحات</h2>
        <p>إذا فقدت الوصول لحسابك ابدأ باستعادة الحساب. وإذا كانت مشكلتك مرتبطة بما يظهر للآخرين، راجع الخصوصية أولاً.</p>
        <div className="public-info__actions">
          <Link className="button button--primary" href="/forgot-password">استعادة الحساب</Link>
          <Link className="button button--ghost" href="/privacy">الخصوصية</Link>
          <Link className="button button--ghost" href="/about">عن السعد</Link>
        </div>
      </section>
    </PublicInfoShell>
  );
}
