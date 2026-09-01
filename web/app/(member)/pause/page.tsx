import type { Metadata } from 'next';
import Link from 'next/link';
import { PauseShareButton } from '@/components/member/final-member-spaces-client';
import { SaadIcon } from '@/components/brand/saad-icon';
import { getDailyPause } from '@/lib/final-member-spaces';

export const metadata: Metadata = {
  title: 'وقفة السعد',
};

export default function PausePage() {
  const pause = getDailyPause();

  return (
    <div className="final-space-page final-space-page--pause">
      <section className="final-space-hero">
        <div className="final-space-hero__icon" aria-hidden="true">
          <SaadIcon name="pause" size={34} />
        </div>
        <div>
          <span className="eyebrow">وقفة قصيرة</span>
          <h1>وقفة السعد</h1>
          <p>دقيقة واحدة تعيدك إلى خطوة واضحة داخل السعد، من دون محتوى منسوب أو نصوص غير موثقة.</p>
        </div>
        <aside className="final-space-hero__badge">
          <small>تتجدد يومياً</small>
          <strong>وقفة واحدة</strong>
          <span>خفيفة وسريعة</span>
        </aside>
      </section>

      <section className="final-pause-card" aria-labelledby="daily-pause-title">
        <div className="final-pause-card__number" aria-hidden="true">✦</div>
        <div className="final-pause-card__content">
          <span>وقفة اليوم</span>
          <h2 id="daily-pause-title">{pause.title}</h2>
          <p>{pause.prompt}</p>
          <div className="final-pause-card__follow-up">{pause.followUp}</div>
          <div className="final-pause-card__actions">
            <Link className="button button--gold" href={pause.href}>{pause.action}</Link>
            <PauseShareButton pause={pause} />
          </div>
        </div>
      </section>

      <section className="final-space-shortcuts" aria-label="خطوات بعد الوقفة">
        <Link href="/quran">
          <SaadIcon name="quran" size={22} />
          <span><strong>القرآن الكريم</strong><small>أكمل من آخر موضع</small></span>
        </Link>
        <Link href="/today">
          <SaadIcon name="today" size={22} />
          <span><strong>نور اليوم</strong><small>خطوات يومك الهادئة</small></span>
        </Link>
        <Link href="/dua-box">
          <SaadIcon name="dua-box" size={22} />
          <span><strong>صندوق الدعاء</strong><small>دعاء خاص أو عام</small></span>
        </Link>
      </section>
    </div>
  );
}
