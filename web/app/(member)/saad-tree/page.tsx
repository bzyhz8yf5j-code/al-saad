import type { Metadata } from 'next';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { authenticatedJson } from '@/lib/authenticated-api';
import {
  growthStageForLevel,
  growthStageProgress,
  nextGrowthStage,
  SAAD_GROWTH_STAGES,
  type SaadImpactCard,
} from '@/lib/saad-impact';

export const metadata: Metadata = { title: 'شجرة السعد' };
export const dynamic = 'force-dynamic';

export default async function SaadTreePage() {
  const card = await authenticatedJson<SaadImpactCard>('/saad-card/me');

  if (!card) {
    return (
      <section className="member-card member-card--wide impact-unavailable">
        <span className="eyebrow">شجرة السعد</span>
        <h1>تعذّر تحميل شجرة الأثر حالياً</h1>
        <p>بياناتك محفوظة؛ أعد المحاولة بعد لحظات.</p>
        <Link className="button button--primary" href="/saad-tree">إعادة المحاولة</Link>
      </section>
    );
  }

  const stage = growthStageForLevel(card.card.level);
  const nextStage = nextGrowthStage(card.card.level);
  const stageProgress = growthStageProgress(card.card.level, card.card.levelProgress);
  const unlockedLeaves = Math.max(1, card.unlockedAchievements);

  return (
    <>
      <section className="impact-hero impact-hero--tree">
        <div className="impact-hero__copy">
          <span className="eyebrow">شجرة الأثر</span>
          <h1>شجرة السعد</h1>
          <p>
            صورة هادئة لرحلتك في السعد؛ تنمو من بيانات بطاقتك الفعلية مع الورد والقراءة
            والحفظ والختمات، من دون ترتيب بين الأعضاء أو منافسة مزعجة.
          </p>
          <div className="impact-hero__actions">
            <Link className="button button--gold" href="/saad-card">
              <SaadIcon name="saad-card" size={19} />
              بطاقة السعد
            </Link>
            <Link className="button button--glass" href="/achievements">الإنجازات</Link>
            <Link className="button button--glass" href="/impact-report">تقرير الأثر</Link>
          </div>
        </div>

        <div className="saad-tree-visual" data-stage={stage.code.toLowerCase()} aria-label={`مرحلة الشجرة: ${stage.title}`}>
          <div className="saad-tree-visual__halo" aria-hidden="true" />
          <div className="saad-tree-visual__crown" aria-hidden="true">
            {Array.from({ length: Math.min(unlockedLeaves + card.card.level, 16) }).map((_, index) => (
              <span
                key={index}
                style={{
                  '--leaf-x': `${18 + (index % 5) * 31}px`,
                  '--leaf-y': `${14 + (index % 4) * 29}px`,
                } as CSSProperties}
              >
                ✦
              </span>
            ))}
          </div>
          <div className="saad-tree-visual__trunk" aria-hidden="true" />
          <div className="saad-tree-visual__roots" aria-hidden="true"><span /><span /><span /></div>
          <strong>{stage.title}</strong>
          <small>المستوى {card.card.level}</small>
        </div>
      </section>

      <section className="impact-summary-grid" aria-label="ملخص نمو الشجرة">
        <article><span>نقاط الأثر</span><strong>{card.card.totalPoints}</strong><small>من نشاطك الفعلي</small></article>
        <article><span>إنجازات مفتوحة</span><strong>{card.unlockedAchievements}</strong><small>من {card.totalAchievements}</small></article>
        <article><span>أوراد مكتملة</span><strong>{card.quran.completedWirds}</strong><small>خطوات ثابتة</small></article>
        <article><span>ختمات مكتملة</span><strong>{card.quran.completedKhatmahs}</strong><small>أثر قرآني</small></article>
      </section>

      <section className="member-card member-card--wide growth-stage-card">
        <div className="member-card__heading">
          <div>
            <span className="eyebrow">مرحلتك الحالية</span>
            <h2>{stage.title}</h2>
            <p>{stage.description}</p>
          </div>
          <strong className="growth-stage-card__percent">{stageProgress}%</strong>
        </div>
        <div className="impact-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={stageProgress}>
          <span style={{ width: `${stageProgress}%` }} />
        </div>
        <p className="growth-stage-card__next">
          {nextStage ? `المرحلة التالية: ${nextStage.title} عند المستوى ${nextStage.minimumLevel}.` : 'وصلت إلى المرحلة الوارفة؛ استمر بهدوء ودون ضغط.'}
        </p>
      </section>

      <section className="member-card member-card--wide impact-stages">
        <div className="member-card__heading">
          <div>
            <span className="eyebrow">رحلة الشجرة</span>
            <h2>مراحل النمو</h2>
            <p>المراحل توضح التراكم البصري للأثر فقط، ولا تمنح أفضلية على أي عضو آخر.</p>
          </div>
        </div>
        <div className="impact-stage-list">
          {SAAD_GROWTH_STAGES.map((item) => {
            const reached = card.card.level >= item.minimumLevel;
            const current = item.code === stage.code;
            return (
              <article className={`${reached ? 'is-reached ' : ''}${current ? 'is-current' : ''}`.trim()} key={item.code}>
                <span className="impact-stage-list__mark" aria-hidden="true">{reached ? '✓' : '○'}</span>
                <div><strong>{item.title}</strong><p>{item.description}</p></div>
                <small>{item.maximumLevel === null ? `${item.minimumLevel}+` : `${item.minimumLevel}–${item.maximumLevel}`}</small>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
