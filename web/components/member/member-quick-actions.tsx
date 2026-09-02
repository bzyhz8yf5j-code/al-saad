'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { SignOutButton } from '@/components/auth/sign-out-button';
import { SaadIcon } from '@/components/brand/saad-icon';
import { SaadThemeToggle } from '@/components/theme/saad-theme-toggle';

type MemberQuickActionsProps = {
  unreadCount: number;
  showSupervision?: boolean;
};

export function MemberQuickActions({
  unreadCount,
  showSupervision = false,
}: Readonly<MemberQuickActionsProps>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      triggerRef.current?.focus();
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const closeMenu = () => setOpen(false);
  const unreadLabel = unreadCount > 99 ? '99+' : String(unreadCount);

  return (
    <div
      className={'member-quick-actions' + (open ? ' is-open' : '')}
      ref={rootRef}
    >
      <button
        aria-controls={panelId}
        aria-expanded={open}
        aria-label={open ? 'إغلاق قائمة العضو' : 'فتح قائمة العضو'}
        className="member-quick-actions__trigger"
        onClick={() => setOpen((value) => !value)}
        ref={triggerRef}
        type="button"
      >
        <SaadIcon className="member-quick-actions__menu-icon" name="menu" size={20} />
        <span>القائمة</span>
        {unreadCount > 0 ? (
          <span
            className="member-quick-actions__trigger-badge"
            aria-label={unreadLabel + ' إشعار غير مقروء'}
          >
            {unreadLabel}
          </span>
        ) : null}
      </button>

      <div
        className="member-topbar__actions member-quick-actions__panel"
        id={panelId}
      >
        <Link className="topbar-action" href="/today" onClick={closeMenu}>
          <SaadIcon name="today" size={20} />
          <span>نور اليوم</span>
        </Link>
        <Link className="topbar-action" href="/messages" onClick={closeMenu}>
          <SaadIcon name="community" size={20} />
          <span>الرسائل</span>
        </Link>
        <Link className="topbar-action" href="/notifications" onClick={closeMenu}>
          <SaadIcon name="noor" size={20} />
          <span>الإشعارات</span>
          {unreadCount > 0 ? (
            <span
              className="topbar-action__badge"
              aria-label={unreadLabel + ' إشعار غير مقروء'}
            >
              {unreadLabel}
            </span>
          ) : null}
        </Link>
        {showSupervision ? (
          <Link
            className="topbar-action topbar-action--supervision"
            href="/supervision"
            onClick={closeMenu}
          >
            <SaadIcon name="supervision" size={20} />
            <span>الإشراف</span>
          </Link>
        ) : null}
        <Link className="topbar-action" href="/settings" onClick={closeMenu}>
          <SaadIcon name="settings" size={20} />
          <span>الإعدادات</span>
        </Link>
        <Link
          className="topbar-action member-quick-actions__mobile-only"
          href="/security"
          onClick={closeMenu}
        >
          <SaadIcon name="security" size={20} />
          <span>الأجهزة والأمان</span>
        </Link>
        <SaadThemeToggle />
        <SignOutButton
          className="member-quick-actions__signout"
          compact={false}
        />
      </div>
    </div>
  );
}
