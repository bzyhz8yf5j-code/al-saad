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
  { href: '/dashboard', label: 'جميع الأقسام', icon: 'dashboard' },
  { href: '/saad-card', label: 'بطاقة السعد', icon: 'saad-card' },
  { href: '/quran', label: 'القرآن الكريم', icon: 'quran' },
  { href: '/mihrab', label: 'محراب السعد', icon: 'mihrab' },
  { href: '/dua-box', label: 'صندوق الدعاء', icon: 'dua-box' },
  { href: '/lasting-light', label: 'نور باقٍ', icon: 'lasting-light' },
  { href: '/majalis', label: 'مجالس السعد', icon: 'majalis' },
  { href: '/family', label: 'سعد الأسرة', icon: 'family' },
  { href: '/community', label: 'مجتمع السعد', icon: 'community' },
  { href: '/messages', label: 'رسائل السعد', icon: 'community' },
  { href: '/notifications', label: 'إشعارات السعد', icon: 'noor' },
  { href: '/nearby', label: 'قريب منك', icon: 'nearby' },
  { href: '/noor', label: 'قاعة النور', icon: 'noor' },
];

const accountItems: readonly NavigationItem[] = [
  { href: '/settings', label: 'الحساب والخصوصية', icon: 'settings' },
  { href: '/security', label: 'الأجهزة والجلسات', icon: 'security' },
];

const mobileItems: readonly NavigationItem[] = [
  { href: '/dashboard', label: 'الرئيسية', icon: 'home' },
  { href: '/quran', label: 'القرآن', icon: 'quran' },
  { href: '/saad-card', label: 'بطاقتي', icon: 'saad-card' },
  { href: '/community', label: 'المجتمع', icon: 'community' },
  { href: '/settings', label: 'حسابي', icon: 'settings' },
];

const supervisionItem: NavigationItem = {
  href: '/supervision',
  label: 'الإشراف',
  icon: 'supervision',
};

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
  const mobileNavigationItems = showSupervision
    ? [...mobileItems.slice(0, -1), supervisionItem, mobileItems[mobileItems.length - 1]]
    : mobileItems;

  return (
    <>
      <nav className="member-nav" aria-label="أقسام السعد">
        <span className="member-nav__label">السعد — النسخة الحالية</span>
        {primaryItems.map((item) => (
          <NavigationLink item={item} key={item.href} pathname={pathname} />
        ))}

        <span className="member-nav__label">الحساب</span>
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

      <nav
        className={`member-bottom-nav${showSupervision ? ' member-bottom-nav--supervision' : ''}`}
        aria-label="التنقل السريع"
      >
        {mobileNavigationItems.map((item) => {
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
