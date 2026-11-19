import Image from 'next/image';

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
      <Image
        alt=""
        aria-hidden="true"
        className="brand-mark__approved-logo"
        width={900}
        height={623}
        unoptimized
        decoding="async"
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        src="/brand/al-saad-wordmark-v3.webp"
      />
      <span className="sr-only">السعد</span>
    </span>
  );
}
