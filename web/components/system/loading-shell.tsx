import styles from './loading-shell.module.css';

type Props = Readonly<{
  label?: string;
  compact?: boolean;
}>;

export function LoadingShell({ label = 'نهيئ مساحتك في السعد', compact = false }: Props) {
  return (
    <section className={`${styles.shell} ${compact ? styles.compact : ''}`} aria-busy="true" aria-live="polite">
      <div className={styles.heading}>
        <span className={styles.mark} aria-hidden="true">س</span>
        <div>
          <span>وقف السعد الرقمي</span>
          <strong>{label}</strong>
        </div>
      </div>
      <div className={styles.heroSkeleton} aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className={styles.grid} aria-hidden="true">
        {Array.from({ length: compact ? 3 : 6 }, (_, index) => (
          <article key={index}>
            <i />
            <span />
            <small />
          </article>
        ))}
      </div>
      <p>لحظات قليلة، ولا تحتاج إلى إعادة تحميل الصفحة.</p>
    </section>
  );
}
