import type { Metadata } from 'next';
import Link from 'next/link';
import { authenticatedJson } from '@/lib/authenticated-api';
import { growthStageForLevel, type SaadImpactCard } from '@/lib/saad-impact';

export const metadata: Metadata = { title: 'تقرير أثر السعد' };
export const dynamic = 'force-dynamic';

export default async function ImpactReportPage() {
  const card = await authenticatedJson<SaadImpactCard>('/saad-card/me');

  if (!card) {
    return (
      <section className="member-card member-card--wide impact-unavailable">
        <span className="eyebrow">تقرير أثر السعد</span>
        <h1>تعذّر إنشاء التقرير حالياً</h1>
        <p>التقرير يُبنى من بيانات بطاقتك الحالية، ويمكن إعادة المحاولة دون فقدان أي تقدم.</p>
        <Link className="button button--primary" href="/impact-report">إعادة المحاولة</Link>
      </section>
    );
  }

  const stage = growthStageForLevel(card.card.level);
  const joined = new Intl.DateTimeFormat('ar-IQ', { month: 'long', year: 'numeric' }).format(new Date(card.identity.memberSince));
  const activities = [
    ['الأوراد المكتملة', card.quran.completedWirds],
    ['الختمات المكتملة', card.quran.completedKhatmahs],
    ['جلسات الحفظ المكتملة', card.quran.completedMemorizationSessions],
    ['خطط الحفظ المكتملة', card.quran.completedMemorizationPlans],
    ['العلامات القرآنية', card.quran.bookmarks],
  ] as const;

  return (
    <>
      <section className="impact-report-hero">
        <div>
          <span className="eyebrow">ملخص شخصي من بياناتك</span>
          <h1>تقرير أثر السعد</h1>
          <p>قراءة واضحة لمسيرتك داخل السعد حتى الآن، من دون مقارنة مع الآخرين أو نشر تلقائي.</p>
        </div>
        <aside>
          <span>عضو منذ</span><strong>{joined}</strong>
          <small>{card.identity.displayName}</small>
        </aside>
      </section>

      <section className="impact-report-grid">
        <article className="impact-report-card impact-report-card--primary">
          <span>مرحلة الشجرة</span><strong>{stage.title}</strong><p>{stage.description}</p>
        </article>
        <article className="impact-report-card"><span>المستوى</span><strong>{card.card.level}</strong><p>{card.card.totalPoints} نقطة أثر</p></article>
        <article className="impact-report-card"><span>الإنجازات</span><strong>{card.unlockedAchievements}/{card.totalAchievements}</strong><p>إنجازات شخصية مفتوحة</p></article>
        <article className="impact-report-card"><span>إطار البطاقة</span><strong>{card.card.frame}</strong><p>يتطور مع رحلتك</p></article>
      </section>

      <section className="member-card member-card--wide impact-report-activities">
        <div className="member-card__heading"><div><span className="eyebrow">أرقام الرحلة</span><h2>ملخص النشاط</h2><p>الأرقام مأخوذة من بيانات الحساب نفسها وليست تقديرات تسويقية.</p></div></div>
        <div className="impact-report-activity-list">
          {activities.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
          <div><span>متوسط تقييم الحفظ</span><strong>{card.quran.averageMemorizationGrade === null ? '—' : card.quran.averageMemorizationGrade.toFixed(1)}</strong></div>
        </div>
      </section>

      <section className="member-card member-card--wide impact-report-note">
        <strong>خصوصيتك أولاً</strong>
        <p>هذا التقرير خاص بحسابك داخل السعد ولا يُنشر تلقائياً. يمكن تطوير مشاركة اختيارية لاحقاً مع ضوابط واضحة.</p>
        <div><Link className="button button--primary" href="/saad-tree">شجرة السعد</Link><Link className="button button--ghost" href="/achievements">الإنجازات</Link></div>
      </section>
    </>
  );
}
