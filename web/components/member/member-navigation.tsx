'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SaadIcon } from '@/components/brand/saad-icon';

type NavigationItem = {
  href: string;
  label: string;
  icon: string;
};

const primaryItems: readonly NavigationItem[] = [
  { href: '/dashboard', label: 'الرئيسية', icon: 'home' },
  { href: '/today', label: 'نور اليوم', icon: 'today' },
  { href: '/quran', label: 'القرآن الكريم', icon: 'quran' },
  { href: '/mihrab', label: 'محراب السعد', icon: 'mihrab' },
  { href: '/majalis', label: 'مجالس السعد', icon: 'majalis' },
  { href: '/messages', label: 'الرسائل', icon: 'community' },
  { href: '/sections', label: 'كل الأقسام', icon: 'dashboard' },
];

const secondaryItems: readonly NavigationItem[] = [
  { href: '/notifications', label: 'الإشعارات', icon: 'noor' },
  { href: '/community', label: 'مجتمع السعد', icon: 'community' },
  { href: '/dua-box', label: 'صندوق الدعاء', icon: 'dua-box' },
  { href: '/lasting-light', label: 'نور باقٍ', icon: 'lasting-light' },
  { href: '/family', label: 'سعد الأسرة', icon: 'family' },
  { href: '/nearby', label: 'قريب منك', icon: 'nearby' },
  { href: '/saad-card', label: 'بطاقة السعد', icon: 'saad-card' },
  { href: '/noor', label: 'قاعة النور', icon: 'noor' },
];

const accountItems: readonly NavigationItem[] = [
  { href: '/settings', label: 'الحساب والخصوصية', icon: 'settings' },
  { href: '/security', label: 'الأجهزة والأمان', icon: 'security' },
];

const mobileItems: readonly NavigationItem[] = [
  { href: '/dashboard', label: 'الرئيسية', icon: 'home' },
  { href: '/today', label: 'اليوم', icon: 'today' },
  { href: '/quran', label: 'القرآن', icon: 'quran' },
  { href: '/messages', label: 'الرسائل', icon: 'community' },
  { href: '/settings', label: 'حسابي', icon: 'settings' },
];

function matchesPath(pathname: string, href: string) {
  return pathname === href || (href !== '/dashboard' && pathname.startsWith(`${href}/`));
}

function NavigationLink({
  item,
  pathname,
}: {
  item: NavigationItem;
  pathname: string;
}) {
  const active = matchesPath(pathname, item.href);

  return (
    <Link
      aria-current={active ? 'page' : undefined}
      className={active ? 'is-active' : undefined}
      data-supervision={item.href === '/supervision' ? 'true' : undefined}
      href={item.href as Route}
    >
      <SaadIcon name={item.icon} size={21} />
      <span>{item.label}</span>
    </Link>
  );
}

export function MemberNavigation({
  showSupervision = false,
}: Readonly<{ showSupervision?: boolean }>) {
  const pathname = usePathname();
  const secondaryActive = secondaryItems.some((item) => matchesPath(pathname, item.href));

  return (
    <>
      <nav className="member-nav" aria-label="أقسام السعد">
        <span className="member-nav__label">خطوتك التالية</span>
        {primaryItems.map((item) => (
          <NavigationLink item={item} key={item.href} pathname={pathname} />
        ))}

        <details className="member-nav-more" open={secondaryActive || undefined}>
          <summary>
            <SaadIcon name="menu" size={20} />
            <span>مساحات أخرى</span>
          </summary>
          <div className="member-nav-more__items">
            {secondaryItems.map((item) => (
              <NavigationLink item={item} key={item.href} pathname={pathname} />
            ))}
          </div>
        </details>

        <span className="member-nav__label">حسابي</span>
        {accountItems.map((item) => (
          <NavigationLink item={item} key={item.href} pathname={pathname} />
        ))}

        {showSupervision ? (
          <>
            <span className="member-nav__label">الإشراف</span>
            <NavigationLink
              item={{ href: '/supervision', label: 'لوحة الإشراف', icon: 'supervision' }}
              pathname={pathname}
            />
          </>
        ) : null}
      </nav>

      <nav className="member-bottom-nav" aria-label="التنقل السريع">
        {mobileItems.map((item) => {
          const active = matchesPath(pathname, item.href);

          return (
            <Link
              aria-current={active ? 'page' : undefined}
              className={active ? 'is-active' : undefined}
              data-supervision={item.href === '/supervision' ? 'true' : undefined}
              href={item.href as Route}
              key={item.href}
            >
              <SaadIcon name={item.icon} size={22} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
