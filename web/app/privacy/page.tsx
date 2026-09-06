import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicInfoShell } from '@/components/public/public-info-shell';

export const metadata: Metadata = {
  title: 'الخصوصية',
  description: 'شرح واضح ومباشر لخصوصية الحساب والموقع والوسائط والرسائل في السعد.',
  alternates: { canonical: '/privacy' },
};

const privacyItems = [
  {
    title: 'حسابك',
    text: 'بيانات الدخول والجلسات محمية، ولا نعرض كلمة المرور أو رموز الأمان داخل صفحات المحتوى. يمكنك مراجعة الخصوصية والجلسات من إعدادات حسابك.',
  },
  {
    title: 'موقعك',
    text: 'لا نطلب الموقع إلا عندما تستخدم ميزة تحتاجه مثل القبلة أو المساجد القريبة، وبعد موافقتك. لا نحوله إلى سجل لحركتك.',
  },
  {
    title: 'صورك ووسائطك',
    text: 'الصور والوسائط تبقى مرتبطة بصاحبها وبصلاحيات العرض. لا تصبح متاحة للآخرين لمجرد رفعها إلى السعد.',
  },
  {
    title: 'الرسائل والمجتمع',
    text: 'الحظر والصلاحيات وأدوات الإبلاغ تعمل من جهة الخادم، ولا تمنح العضو الآخر وصولاً إلى بيانات حسابك الخاصة.',
  },
  {
    title: 'الإشعارات',
    text: 'تستطيع التحكم بالتنبيهات من الإعدادات. الإشعارات داخل السعد تعمل ضمن الحساب، أما إشعارات الجهاز الخارجية فتُفعّل فقط عندما يكتمل إعدادها واعتمادها.',
  },
  {
    title: 'الإعلانات والتتبع',
    text: 'السعد لا يبني تجربته على تتبعك لأغراض إعلانية، ولا يستخدم موقعك أو حالة جهازك لصنع ملف إعلاني عنك.',
  },
];

const rights = [
  {
    title: 'ما الذي يظهر للآخرين؟',
    text: 'أنت تتحكم في ظهور الاسم والموقع والنبذة وحالة الاتصال من إعدادات الخصوصية.',
  },
  {
    title: 'تعديل بياناتك',
    text: 'يمكنك تحديث بيانات الملف الشخصي وتفضيلاتك في أي وقت من صفحة الحساب.',
  },
  {
    title: 'حذف الحساب',
    text: 'يمكنك بدء حذف حسابك مباشرة من صفحة الحساب والخصوصية بعد تأكيد كلمة المرور. الحذف يلغي الجلسات والأجهزة ويزيل بيانات الاتصال والملف والملفات المرفوعة، مع الاحتفاظ فقط بما يلزم للأمان أو سلامة المجتمع بصورة منزوعة الهوية عند الحاجة.',
  },
];

export default function PrivacyPage() {
  return (
    <PublicInfoShell
      eyebrow="الخصوصية"
      title="خصوصيتك مفهومة من أول قراءة"
      description="نشرح لك ببساطة ما يحتاجه السعد، متى نستخدمه، وما الذي يبقى تحت سيطرتك."
    >
      <section className="public-info__notice" role="note">
        <strong>قاعدة ثابتة:</strong>
        <span>
          لا ترسل كلمة المرور أو رمز التحقق لأي شخص، حتى لو قال إنه من فريق السعد. إدخالها يكون فقط في شاشة الدخول المخصصة.
        </span>
      </section>

      <section className="public-info__section">
        <div className="public-info__grid">
          {privacyItems.map((item) => (
            <article className="public-info__card" key={item.title}>
              <h2>{item.title}</h2>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="public-info__section">
        <div className="public-info__section-heading">
          <span className="public-info__label">تحكمك بحسابك</span>
          <h2>الأشياء المهمة تكون أمامك، لا مخفية في نص طويل</h2>
        </div>
        <div className="public-info__grid">
          {rights.map((item) => (
            <article className="public-info__card" key={item.title}>
              <h2>{item.title}</h2>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="public-info__card public-info__card--featured">
        <span className="public-info__label">تحتاج مساعدة؟</span>
        <h2>أي سؤال خصوصية يبدأ من الدعم</h2>
        <p>إذا واجهت مشكلة في الحساب أو أردت معرفة ما يظهر للآخرين، ابدأ من مركز الدعم أو راجع إعدادات الحساب بعد تسجيل الدخول.</p>
        <div className="public-info__actions">
          <Link className="button button--primary" href="/support">مركز الدعم</Link>
          <Link className="button button--ghost" href="/terms">شروط الاستخدام</Link>
          <Link className="button button--ghost" href="/login">تسجيل الدخول</Link>
        </div>
      </section>
    </PublicInfoShell>
  );
}
