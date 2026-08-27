import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SaadMark } from '@/components/brand/saad-mark';
import { SignOutButton } from '@/components/auth/sign-out-button';
import { currentMember } from '@/lib/auth-proxy';
import './member.css';

export const dynamic = 'force-dynamic';

export default async function MemberLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const member = await currentMember();
  if (!member) redirect('/login');

  const name =
    member.profile?.displayName ??
    member.profile?.fullName ??
    member.email?.split('@')[0] ??
    'عضو السعد';

  return (
    <div className="member-body">
      <div className="member-shell">
        <aside className="member-sidebar" aria-label="التنقل الداخلي">
          <SaadMark />
          <nav className="member-nav">
            <span className="member-nav__label">هيكل التطبيق</span>
            <Link href="/dashboard">جميع الأقسام</Link>
            <Link href="/quran">القرآن الكريم</Link>
            <Link href="/mihrab">محراب السعد</Link>
            <Link href="/dua-box">صندوق الدعاء</Link>
            <Link href="/lasting-light">نور باقٍ</Link>
            <Link href="/community">مجتمع السعد</Link>
            <Link href="/nearby">قريب منك</Link>
            <Link href="/noor">قاعة النور</Link>

            <span className="member-nav__label">الحساب</span>
            <Link href="/settings">الحساب والخصوصية</Link>
            <Link href="/security">الأجهزة والجلسات</Link>
          </nav>
          <div className="member-sidebar__footer">
            <SignOutButton />
          </div>
        </aside>

        <main className="member-main" id="main-content">
          <div className="member-content">
            <header className="member-topbar">
              <div>
                <strong>السلام عليكم، {name}</strong>
                <p>مساحتك الشخصية في منصة السعد</p>
              </div>
              <Link className="button button--ghost" href="/dashboard">
                كل الأقسام
              </Link>
            </header>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
