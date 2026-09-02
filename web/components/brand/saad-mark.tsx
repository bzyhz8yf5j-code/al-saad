interface SaadMarkProps {
  compact?: boolean;
  priority?: boolean;
}

export function SaadMark({ compact = false, priority = false }: SaadMarkProps) {
  return (
    <span
      className={`brand-mark brand-mark--approved${compact ? ' brand-mark--compact' : ''}`}
      aria-label="السعد"
    >
      <img
        alt=""
        aria-hidden="true"
        className="brand-mark__approved-logo"
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        src="/brand/al-saad-approved-logo-v2.png"
      />
      <span className="sr-only">السعد</span>
    </span>
  );
}
