'use client';

import styles from './recovery-panel.module.css';

type Props = Readonly<{
  eyebrow?: string;
  title: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  homeHref?: string;
  homeLabel?: string;
  compact?: boolean;
}>;

export function RecoveryPanel({
  eyebrow = 'السعد · استعادة هادئة',
  title,
  message,
  onRetry,
  retryLabel = 'حاول مرة أخرى',
  homeHref = '/',
  homeLabel = 'العودة إلى السعد',
  compact = false,
}: Props) {
  function goHome() {
    window.location.assign(homeHref);
  }

  return (
    <section className={`${styles.shell} ${compact ? styles.compact : ''}`} aria-labelledby="recovery-title">
      <div className={styles.glow} aria-hidden="true" />
      <div className={styles.mark} aria-hidden="true">س</div>
      <span className={styles.eyebrow}>{eyebrow}</span>
      <h1 id="recovery-title">{title}</h1>
      <p>{message}</p>
      <div className={styles.actions}>
        {onRetry ? (
          <button className={styles.primary} onClick={onRetry} type="button">
            <span aria-hidden="true">↻</span>
            {retryLabel}
          </button>
        ) : null}
        <button className={styles.secondary} onClick={goHome} type="button">
          {homeLabel}
        </button>
      </div>
      <small>لن نطلب منك إعادة إدخال بيانات حساسة بسبب خطأ عرض مؤقت.</small>
    </section>
  );
}
