import type { Route } from 'next';
import Link from 'next/link';
import { SaadIcon } from '@/components/brand/saad-icon';
import { MemberStatusRail } from '@/components/member/member-status-rail';
import { currentMember } from '@/lib/auth-proxy';
import { authenticatedJson } from '@/lib/authenticated-api';
import type { QuranProgress } from '../quran/page';
import type { PrayerSchedule, PrayerName } from '@/components/prayer/prayer-settings-form';

export const metadata = { title: 'بيت السعد' };

const shortcuts = [
  { href: '/majalis' as const, title: 'المجالس', icon: 'majalis' },
  { href: '/rahmat' as const, title: 'رحمات', icon: 'rahmat' },
  { href: '/family' as const, title: 'الأسرة', icon: 'family' },
  { href: '/nearby' as const, title: 'قريب منك', icon: 'nearby' },
];

const prayerNames: Record<PrayerName, string> = {
  FAJR: 'الفجر', SUNRISE: 'الشروق', DHUHR: 'الظهر', ASR: 'العصر',
  MAGHRIB: 'المغرب', ISHA: 'العشاء', NIGHT_PRAYER: 'قيام الليل',
};

export default async function DashboardPage() {
  const [member, progress, schedule] = await Promise.all([
    currentMember(),
    authenticatedJson<QuranProgress>('/quran/me/progress'),
    authenticatedJson<PrayerSchedule>('/prayer-times/schedule?days=2'),
  ]);
  const displayName = member?.profile?.displayName ?? member?.profile?.fullName
    ?? member?.email?.split('@')[0] ?? 'عضو السعد';
  const page = progress?.pageNumber;
  const savedPage = typeof page === 'number' && Number.isInteger(page) && page >= 1 && page <= 604 ? page : null;
  // The backend calculates the next prayer at schedule generation time.
  // Use that fresh, authenticated response rather than reading the clock during render.
  const nextPrayer = schedule?.nextPrayer ?? null;
  const resumeHref = (savedPage ? `/quran/mushaf/${savedPage}` : '/quran') as Route;

  return (
    <section className="saad-home" aria-labelledby="saad-home-title">
      <header className="saad-home__intro">
        <h1 id="saad-home-title">بيت السعد</h1>
        <p>أهلاً بك، {displayName}</p>
      </header>
      <Link className="saad-home__resume" href={resumeHref}>
        <span className="saad-home__resume-icon"><SaadIcon name="quran" size={32} /></span>
        <span className="saad-home__copy">
          <strong>أكمل القرآن</strong>
          <small>{savedPage ? `تابع من الصفحة ${savedPage}` : 'ابدأ القراءة أو تابع من موضعك المحفوظ'}</small>
          <span className="saad-home__action">متابعة القراءة <SaadIcon name="chevron-left" size={16} /></span>
        </span>
      </Link>
      <div className="saad-home__daily">
        <Link className="saad-home__tile" href="/mihrab">
          <SaadIcon name="mihrab" size={24} />
          <strong>الصلاة القادمة</strong>
          <small>{nextPrayer ? `${prayerNames[nextPrayer.prayer]} · ${nextPrayer.local}` : 'عرض المواقيت'}</small>
        </Link>
        <Link className="saad-home__tile" href="/today">
          <SaadIcon name="wird" size={24} />
          <strong>خطوة اليوم</strong>
          <small>نور اليوم</small>
        </Link>
      </div>
      <nav className="saad-home__shortcuts" aria-label="اختصارات بيت السعد">
        {shortcuts.map((item) => (
          <Link href={item.href} key={item.href}>
            <SaadIcon name={item.icon} size={24} />
            <span>{item.title}</span>
          </Link>
        ))}
      </nav>
      {member?.publicId ? <MemberStatusRail viewer={{ publicId: member.publicId, displayName }} /> : null}
      <Link className="saad-home__more" href="/community">مجتمع السعد <SaadIcon name="chevron-left" size={16} /></Link>
    </section>
  );
}
