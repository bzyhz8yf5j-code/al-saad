import type { Metadata } from 'next';
import Link from 'next/link';
import { SaadIcon } from '@/components/brand/saad-icon';
import { authenticatedJson } from '@/lib/authenticated-api';
import type { SaadImpactCard } from '@/lib/saad-impact';

export const metadata: Metadata = { title: 'إنجازات السعد' };
export const dynamic = 'force-dynamic';

function percent(progress: number, target: number): number {
  if (target <= 0) return 100;
  return Math.min(100, Math.max(0, Math.round((progress / target) * 100)));
}

export default async function AchievementsPage() {
  const card = await authenticatedJson<SaadImpactCard>('/saad-card/me');

  if (!card) {
    return (
      <section className="member-card member-card--wide impact-unavailable">
        <span className="eyebrow">إنجازات السعد</span>
        <h1>تعذّر تحميل الإنجازات حالياً</h1>
        <p>أعد المحاولة بعد لحظات، ولن يضيع تقدمك.</p>
        <Link className="button button--primary" href="/achievements">إعادة المحاولة</Link>
      </section>
    );
  }

  const unlocked = card.achievements.filter((item) => item.unlocked);
  const inProgress = card.achievements.filter((item) => !item.unlocked);

  return (
    <>
      <section className="impact-hero impact-hero--achievements">
        <div className="impact-hero__copy">
          <span className="eyebrow">تقدم بلا منافسة</span>
          <h1>إنجازات السعد</h1>
          <p>
            علامات شخصية تفتح مع استمرارك في القرآن والورد والحفظ والختمات. هي لتذكيرك
            برحلتك أنت، وليست لوحة ترتيب بين الأعضاء.
          </p>
          <div className="impact-hero__actions">
            <Link className="button button--gold" href="/saad-tree">شجرة السعد</Link>
            <Link className="button button--glass" href="/saad-card">بطاقة السعد</Link>
          </div>
        </div>
        <aside className="achievement-orbit" aria-label="ملخص الإنجازات">
          <span><SaadIcon name="saad-card" size={28} /></span>
          <strong>{card.unlockedAchievements}</strong>
          <small>إنجازات مفتوحة من {card.totalAchievements}</small>
          <div className="achievement-orbit__progress"><span style={{ width: `${percent(card.unlockedAchievements, card.totalAchievements)}%` }} /></div>
        </aside>
      </section>

      <section className="impact-summary-grid" aria-label="ملخص رحلة الإنجاز">
        <article><span>المستوى</span><strong>{card.card.level}</strong><small>بطاقة السعد</small></article>
        <article><span>نقاط الأثر</span><strong>{card.card.totalPoints}</strong><small>مجموعك الحالي</small></article>
        <article><span>المفتوح</span><strong>{unlocked.length}</strong><small>إنجاز مكتمل</small></article>
        <article><span>قيد التقدم</span><strong>{inProgress.length}</strong><small>خطوات قادمة</small></article>
      </section>

      <section className="member-card member-card--wide impact-achievements-section">
        <div className="member-card__heading">
          <div>
            <span className="eyebrow">تمت بفضل الاستمرار</span>
            <h2>الإنجازات المفتوحة</h2>
            <p>كل علامة هنا مأخوذة من بيانات نشاط حسابك الفعلية.</p>
          </div>
        </div>
        {unlocked.length ? (
          <div className="impact-achievement-grid">
            {unlocked.map((achievement) => (
              <article className="impact-achievement is-unlocked" key={achievement.code}>
                <span className="impact-achievement__seal" aria-hidden="true">✓</span>
                <div><strong>{achievement.titleAr}</strong><small>اكتمل الهدف</small></div>
                <b>{achievement.target}</b>
              </article>
            ))}
          </div>
        ) : (
          <div className="impact-empty"><strong>أول إنجاز قريب</strong><p>ابدأ بخطوة صغيرة مثل ورد اليوم أو علامة قرآنية محفوظة.</p></div>
        )}
      </section>

      <section className="member-card member-card--wide impact-achievements-section">
        <div className="member-card__heading">
          <div>
            <span className="eyebrow">القادم بهدوء</span>
            <h2>إنجازات قيد التقدم</h2>
            <p>لا يوجد عدّ تنازلي أو ضغط؛ تقدمك محفوظ ويتراكم مع الاستخدام الطبيعي.</p>
          </div>
        </div>
        <div className="impact-achievement-grid">
          {inProgress.map((achievement) => {
            const value = percent(achievement.progress, achievement.target);
            return (
              <article className="impact-achievement" key={achievement.code}>
                <span className="impact-achievement__seal" aria-hidden="true">✦</span>
                <div>
                  <strong>{achievement.titleAr}</strong>
                  <small>{achievement.progress} من {achievement.target}</small>
                  <div className="impact-progress impact-progress--small" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
                    <span style={{ width: `${value}%` }} />
                  </div>
                </div>
                <b>{value}%</b>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
