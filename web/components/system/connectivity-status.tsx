'use client';

import { useSyncExternalStore } from 'react';
import styles from './connectivity-status.module.css';

function subscribe(listener: () => void) {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
}

function getSnapshot() {
  return window.navigator.onLine;
}

function getServerSnapshot() {
  return true;
}

export function ConnectivityStatus() {
  const isOnline = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (isOnline) return null;

  return (
    <div className={styles.shell} role="status" aria-live="polite">
      <span className={styles.icon} aria-hidden="true">⌁</span>
      <div className={styles.copy}>
        <strong>أنت الآن دون اتصال</strong>
        <span>المحتوى المفتوح يبقى أمامك. عند عودة الشبكة تُحدّث الرسائل والمواقيت، ويمكنك إعادة محاولة الخدمات الأخرى.</span>
      </div>
      <span className={styles.badge}>وضع الاتصال الضعيف</span>
    </div>
  );
}
