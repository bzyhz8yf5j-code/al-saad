import type { Metadata } from 'next';
import { PublicInfoShell } from '@/components/public/public-info-shell';

export const metadata: Metadata = {
  title: 'الخصوصية',
  description: 'ملخص واضح لحدود الخصوصية والتتبع والموقع والوسائط والجلسات في السعد.',
  alternates: { canonical: '/privacy' },
};

const privacyItems = [
  {
    title: 'الحساب والجلسات',
    text: 'بيانات الدخول والجلسات والصلاحيات تُدار عبر طبقة الخادم. الويب يستخدم Cookies محمية من نوع HttpOnly، وتخزين أسرار الدخول على iPhone يبقى في Keychain.',
  },
  {
    title: 'الموقع الجغرافي',
    text: 'الموقع يُطلب عند الحاجة فقط لحساب القبلة أو الخدمات القريبة بعد موافقتك. لا يبني السعد سجل حركة أو تاريخ مواقع شخصياً للمستخدم.',
  },
  {
    title: 'الصور والوسائط',
    text: 'وسائط نور باقٍ وحالات الأعضاء تبقى ضمن نطاق PROTECTED، وتخضع للملكية والخصوصية والحظر قبل إتاحتها.',
  },
  {
    title: 'الرسائل والمجتمع',
    text: 'الحظر والصلاحيات وملكية المحتوى تُفرض من الخادم. أدوات الإبلاغ والمراجعة لا تعطي العضو الآخر وصولاً إلى بيانات حسابك الخاصة.',
  },
  {
    title: 'الإشعارات',
    text: 'تنبيهات الصلاة المحلية على iPhone يمكن جدولتها على الجهاز. لا يُفترض وجود تنبيه Remote أو SMS إلا بعد تشغيل مزود حقيقي واختباره في Production.',
  },
  {
    title: 'التتبع والإعلانات',
    text: 'لا تعتمد بنية التطبيق على معرفات الإعلانات أو تتبع الجهاز لأغراض إعلانية، ولا نستخدم حالة الشبكة لبناء سجل عن المستخدم.',
  },
];

export default function PrivacyPage() {
  return (
    <PublicInfoShell
      eyebrow="الخصوصية"
      title="خصوصية واضحة من دون عبارات مبهمة"
      description="هذه الصفحة تلخص الحدود التقنية المعتمدة في الإصدار الحالي حتى يعرف العضو ما الذي يحتاجه السعد وما الذي لا يحتاجه."
    >
      <section className="public-info__notice" role="note">
        <strong>قاعدة بسيطة:</strong>
        <span>
          السعد لا يطلب كلمة المرور أو رمز التحقق داخل منشور أو رسالة أو شاشة محتوى. بيانات الدخول تُكتب فقط في مسارات المصادقة المخصصة لها.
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

      <section className="public-info__card public-info__card--featured">
        <span className="public-info__label">مهم</span>
        <h2>الخصوصية لا تعني إخفاء كل شيء عن الخادم</h2>
        <p>
          بعض البيانات ضرورية لتشغيل الحساب والمراسلات والمجالس والإشراف ومنع الإساءة. المبدأ المعتمد هو جمع ما يلزم للخدمة، وتقييد الوصول إليه، وعدم تحويل الموقع أو معرفات الجهاز إلى أدوات تتبع إعلاني.
        </p>
      </section>
    </PublicInfoShell>
  );
}
