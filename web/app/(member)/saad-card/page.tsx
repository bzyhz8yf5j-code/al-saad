import type { Metadata } from 'next';
import Link from 'next/link';
import { SaadIcon } from '@/components/brand/saad-icon';
import { MemberAvatar } from '@/components/member/member-avatar';
import { authenticatedJson } from '@/lib/authenticated-api';
import type { SaadImpactCard } from '@/lib/saad-impact';

export const metadata: Metadata = { title: 'بطاقة السعد' };
export const dynamic = 'force-dynamic';

type SaadCard = SaadImpactCard;

const frameLabels: Record<string, string> = {
  CLASSIC: 'الإطار الكلاسيكي',
  BRONZE: 'الإطار البرونزي',
  SILVER: 'الإطار الفضي',
  GOLD: 'الإطار الذهبي',
};

export default async function SaadCardPage() {
  const card = await authenticatedJson<SaadCard>('/saad-card/me');

  if (!card) {
    return (
      <section className="member-card member-card--wide saad-card-unavailable">
        <span className="eyebrow">بطاقة السعد</span>
        <h1>تعذّر تحميل البطاقة حالياً</h1>
        <p>جرّب مرة أخرى بعد لحظات، وستبقى بيانات حسابك محفوظة.</p>
        <Link className="button button--primary" href="/saad-card">إعادة المحاولة</Link>
      </section>
    );
  }

  const memberSince = new Intl.DateTimeFormat('ar-IQ', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(card.identity.memberSince));
  const stats = [
    { label: 'العلامات المحفوظة', value: card.quran.bookmarks, icon: 'verse' },
    { label: 'الأوراد المكتملة', value: card.quran.completedWirds, icon: 'wird' },
    { label: 'الختمات المكتملة', value: card.quran.completedKhatmahs, icon: 'khatma' },
    { label: 'جلسات الحفظ', value: card.quran.completedMemorizationSessions, icon: 'quran' },
  ];

  return (
    <>
      <section className="saad-card-hero">
        <div className="saad-card-hero__ornament" aria-hidden="true">✦</div>
        <div className="saad-card-identity">
          <MemberAvatar
            className="saad-card-identity__avatar"
            displayName={card.identity.displayName}
            publicId={card.identity.publicId}
            size={72}
          />
          <div>
            <span className="saad-card-identity__kicker">منصة السعد</span>
            <h1>بطاقة السعد</h1>
            <strong>{card.identity.displayName}</strong>
            <p>عضو منذ {memberSince}</p>
          </div>
        </div>

        <div className="saad-card-pass" data-frame={card.card.frame.toLowerCase()}>
          <div className="saad-card-pass__top">
            <span>{frameLabels[card.card.frame] ?? 'الإطار الكلاسيكي'}</span>
            <SaadIcon name="saad-card" size={27} />
          </div>
          <div className="saad-card-pass__level"><small>المستوى</small><strong>{card.card.level}</strong></div>
          <div className="saad-card-pass__progress">
            <div><span>أثر المستوى الحالي</span><strong>{card.card.levelProgress}%</strong></div>
            <div
              aria-label={`تقدم المستوى ${card.card.levelProgress} بالمئة`}
              aria-valuemax={100}
              aria-valuemin={0}
              aria-valuenow={card.card.levelProgress}
              className="saad-progress"
              role="progressbar"
            >
              <span style={{ width: `${card.card.levelProgress}%` }} />
            </div>
          </div>
          <div className="saad-card-pass__footer"><span>{card.card.totalPoints} نقطة أثر</span><small>{card.identity.publicId}</small></div>
        </div>
      </section>

      <nav className="impact-journey-shortcuts" aria-label="رحلة الأثر">
        <Link href="/saad-tree"><span>♜</span><strong>شجرة السعد</strong><small>شاهد مرحلة نمو الأثر</small></Link>
        <Link href="/achievements"><span>★</span><strong>الإنجازات</strong><small>تقدمك الشخصي الهادئ</small></Link>
        <Link href="/impact-report"><span>◈</span><strong>تقرير الأثر</strong><small>ملخص خاص من بياناتك</small></Link>
      </nav>

      <section className="saad-card-stats" aria-label="ملخص أثر العضو">
        {stats.map((stat) => (
          <article className="saad-stat" key={stat.label}>
            <span className="saad-stat__icon" aria-hidden="true"><SaadIcon name={stat.icon} size={22} /></span>
            <strong>{stat.value}</strong><span>{stat.label}</span>
          </article>
        ))}
      </section>

      <section className="member-card member-card--wide saad-achievements">
        <div className="member-card__heading saad-achievements__heading">
          <div><span className="eyebrow">أثرٌ يتدرّج بهدوء</span><h2>إنجازاتك في السعد</h2><p>تُفتح تلقائياً مع استمرارك في القراءة والورد والحفظ والختمات.</p></div>
          <strong>{card.unlockedAchievements} من {card.totalAchievements}</strong>
        </div>

        <div className="saad-achievement-grid">
          {card.achievements.map((achievement) => {
            const progress = achievement.target <= 0
              ? 100
              : Math.min(100, Math.round((achievement.progress / achievement.target) * 100));
            return (
              <article className={achievement.unlocked ? 'saad-achievement is-unlocked' : 'saad-achievement'} key={achievement.code}>
                <span className="saad-achievement__mark" aria-hidden="true">{achievement.unlocked ? '✓' : '✦'}</span>
                <div><strong>{achievement.titleAr}</strong><span>{achievement.progress} / {achievement.target}</span></div>
                <div className="saad-progress saad-progress--small" aria-hidden="true"><span style={{ width: `${progress}%` }} /></div>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
