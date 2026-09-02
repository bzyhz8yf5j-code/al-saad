import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SaadIcon } from '@/components/brand/saad-icon';
import { SaadMark } from '@/components/brand/saad-mark';
import { SignOutButton } from '@/components/auth/sign-out-button';
import { MemberNavigation } from '@/components/member/member-navigation';
import { SaadThemeToggle } from '@/components/theme/saad-theme-toggle';
import { authenticatedJson } from '@/lib/authenticated-api';
import { currentMember } from '@/lib/auth-proxy';
import './member.css';
import './member-final.css';
import './member-premium-batch.css';
import './member-quran-sections-batch.css';
import './member-service-spaces-batch.css';
import './member-account-continuity-batch.css';
import './member-mushaf-batch.css';
import './member-qibla-batch.css';
import './member-impact-journey-batch.css';
import './member-impact-journey-integrations.css';
import './member-final-spaces-batch.css';
import './member-design-batch-two.css';
import './member-design-mega-batch.css';
import './member-prelaunch-batch.css';
import './member-ux-polish-batch.css';
import './member-approved-ux-lock.css';
import './member-majalis-live.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default async function MemberLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const member = await currentMember();
  if (!member) redirect('/login');

  const unread = await authenticatedJson<{ count: number }>('/notifications/unread-count');
  const unreadCount = Math.max(0, unread?.count ?? 0);

  const name =
    member.profile?.displayName ??
    member.profile?.fullName ??
    member.email?.split('@')[0] ??
    'عضو السعد';
  const initial = name.trim().charAt(0) || 'س';
  const showSupervision =
    member.roles?.some((role) => role.code === 'PLATFORM_ADMIN') ?? false;

  return (
    <div className="member-body">
      <div className="member-ambient member-ambient--one" aria-hidden="true" />
      <div className="member-ambient member-ambient--two" aria-hidden="true" />

      <div className="member-shell">
        <aside className="member-sidebar" aria-label="التنقل الداخلي">
          <div className="member-sidebar__brand">
            <SaadMark />
            <span>منصة السعد</span>
          </div>

          <MemberNavigation showSupervision={showSupervision} />

          <div className="member-sidebar__footer">
            <div className="member-profile">
              <span className="member-profile__avatar" aria-hidden="true">
                {initial}
              </span>
              <div>
                <strong>{name}</strong>
                <small>عضو السعد</small>
              </div>
            </div>
            <SignOutButton />
          </div>
        </aside>

        <main className="member-main" id="main-content">
          <div className="member-content">
            <header className="member-topbar">
              <div className="member-topbar__greeting">
                <div className="member-topbar__eyebrow-row">
                  <span>✦ منصة السعد</span>
                  <span className="member-topbar__pulse">
                    <SaadIcon name="noor" size={15} />
                    يومك في السعد
                  </span>
                </div>
                <strong>السلام عليكم، {name}</strong>
                <p>هنا تبدأ خطواتك الهادئة نحو أثرٍ يبقى</p>
              </div>
              <div className="member-topbar__actions">
                <Link aria-label="نور اليوم" className="topbar-action" href="/today">
                  <SaadIcon name="today" size={20} />
                  <span>نور اليوم</span>
                </Link>
                <Link aria-label="رسائل السعد" className="topbar-action" href="/messages">
                  <SaadIcon name="community" size={20} />
                  <span>الرسائل</span>
                </Link>
                <Link aria-label="إشعارات السعد" className="topbar-action" href="/notifications">
                  <SaadIcon name="noor" size={20} />
                  <span>الإشعارات</span>
                  {unreadCount > 0 ? (
                    <span className="topbar-action__badge" aria-label={`${unreadCount} إشعار غير مقروء`}>
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  ) : null}
                </Link>
                {showSupervision ? (
                  <Link aria-label="لوحة الإشراف" className="topbar-action topbar-action--supervision" href="/supervision">
                    <SaadIcon name="supervision" size={20} />
                    <span>الإشراف</span>
                  </Link>
                ) : null}
                <SaadThemeToggle compact />
                <SignOutButton className="topbar-action" compact />
                <Link aria-label="إعدادات الحساب" className="topbar-action topbar-action--icon" href="/settings">
                  <SaadIcon name="settings" size={21} />
                </Link>
              </div>
            </header>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
