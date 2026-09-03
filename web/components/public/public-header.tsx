'use client';

import Link from 'next/link';
import { useState } from 'react';
import { SaadMark } from '@/components/brand/saad-mark';
import { SaadThemeToggle } from '@/components/theme/saad-theme-toggle';

export function PublicHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header site-header--premium public-header">
      <div className="shell site-header__inner public-header__inner">
        <Link className="public-header__brand" href="/" aria-label="الصفحة الرئيسية للسعد">
          <SaadMark priority />
        </Link>

        <nav className="site-nav site-nav--premium public-header__desktop" aria-label="التنقل الرئيسي">
          <Link href="/#features">أقسام السعد</Link>
          <Link href="/about">عن السعد</Link>
          <Link href="/privacy">الخصوصية</Link>
          <Link href="/support">الدعم</Link>
          <SaadThemeToggle compact />
          <Link href="/login">تسجيل الدخول</Link>
          <Link className="button button--primary" href="/register">ابدأ بالسعد</Link>
        </nav>

        <div className="public-header__mobile-actions">
          <Link className="public-header__login" href="/login">دخول</Link>
          <SaadThemeToggle compact />
          <button
            className="public-header__menu-button"
            type="button"
            aria-label={open ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={open}
            aria-controls="public-mobile-menu"
            onClick={() => setOpen((value) => !value)}
          >
            <span aria-hidden="true">{open ? '×' : '☰'}</span>
          </button>
        </div>
      </div>

      {open ? (
        <div className="public-header__mobile-panel" id="public-mobile-menu">
          <nav className="shell public-header__mobile-nav" aria-label="التنقل على الهاتف">
            <Link href="/#features" onClick={() => setOpen(false)}>أقسام السعد</Link>
            <Link href="/about" onClick={() => setOpen(false)}>عن السعد</Link>
            <Link href="/privacy" onClick={() => setOpen(false)}>الخصوصية</Link>
            <Link href="/support" onClick={() => setOpen(false)}>الدعم</Link>
            <Link href="/login" onClick={() => setOpen(false)}>تسجيل الدخول</Link>
            <Link className="button button--primary" href="/register" onClick={() => setOpen(false)}>
              إنشاء حساب السعد
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
