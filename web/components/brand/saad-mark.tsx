interface SaadMarkProps {
  compact?: boolean;
}

export function SaadMark({ compact = false }: SaadMarkProps) {
  return (
    <span className="brand-mark" aria-label="السعد">
      <span className="brand-mark__symbol" aria-hidden="true">
        <span>س</span>
        <span className="brand-mark__star">✦</span>
      </span>
      {!compact && (
        <span className="brand-mark__copy">
          <strong>السعد</strong>
          <small>وقف رقمي، وأثرٌ باقٍ</small>
        </span>
      )}
    </span>
  );
}
