import type { ReactNode } from 'react';

type SaadIconProps = {
  name: string;
  size?: number;
  className?: string;
};

const iconPaths: Record<string, ReactNode> = {
  menu: (
    <>
      <path d="M4 6.5h16M4 12h16M4 17.5h16" />
    </>
  ),
  home: (
    <>
      <path d="m3.5 10.8 8.5-7 8.5 7" />
      <path d="M5.5 9.5V20h13V9.5M9.5 20v-6h5v6" />
    </>
  ),
  dashboard: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
    </>
  ),
  quran: (
    <>
      <path d="M4 5.5c3.2-.9 5.9-.2 8 2v11c-2.1-2.2-4.8-2.9-8-2V5.5Z" />
      <path d="M20 5.5c-3.2-.9-5.9-.2-8 2v11c2.1-2.2 4.8-2.9 8-2V5.5Z" />
      <path d="M12 7.5V19" />
    </>
  ),
  wird: (
    <>
      <path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3" />
      <circle cx="12" cy="12" r="4.2" />
      <path d="m6 6 2.1 2.1M15.9 15.9 18 18M18 6l-2.1 2.1M8.1 15.9 6 18" />
    </>
  ),
  khatma: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.2v5l3.3 2M7 4.8l1.2 2M17 4.8l-1.2 2" />
    </>
  ),
  'chevron-left': (
    <path d="m15 5-7 7 7 7" />
  ),
  verse: (
    <>
      <path d="M12 3.5 14.4 8l5.1.8-3.6 3.7.8 5.2-4.7-2.4-4.7 2.4.8-5.2-3.6-3.7L9.6 8 12 3.5Z" />
      <circle cx="12" cy="11.5" r="2" />
    </>
  ),
  mihrab: (
    <>
      <path d="M5 20V9.5C5 5.9 8.1 3 12 3s7 2.9 7 6.5V20" />
      <path d="M8.5 20V11c0-2.1 1.6-3.8 3.5-3.8s3.5 1.7 3.5 3.8v9" />
      <path d="M3.5 20.5h17" />
    </>
  ),
  fajr: (
    <>
      <path d="M4 17.5h16M6 14.5h12" />
      <path d="M8 14.5a4 4 0 0 1 8 0M12 3v3M5.6 7.1l2.1 2M18.4 7.1l-2.1 2" />
    </>
  ),
  pause: (
    <>
      <path d="M9 7v10M15 7v10" />
      <circle cx="12" cy="12" r="9" />
    </>
  ),
  today: (
    <>
      <rect x="3.5" y="5.5" width="17" height="15" rx="3" />
      <path d="M7.5 3.5v4M16.5 3.5v4M3.5 10h17M8 14h3M13 14h3M8 17h3" />
    </>
  ),
  'dua-box': (
    <>
      <path d="M4 9.5h16v10H4zM7 9.5V6h10v3.5" />
      <path d="M12 16.8s-4-2.2-4-4.3c0-1.8 2.4-2.4 4-.6 1.6-1.8 4-.9 4 .8 0 2-4 4.1-4 4.1Z" />
    </>
  ),
  'dua-cloud': (
    <>
      <path d="M7.2 18.5H17a4 4 0 0 0 .4-8 5.7 5.7 0 0 0-10.8-1.6 4.8 4.8 0 0 0 .6 9.6Z" />
      <path d="M10 12.5h4M12 10.5v4" />
    </>
  ),
  'lasting-light': (
    <>
      <path d="M12 3.2 14 8l5.2 1-4 3.5.7 5.2L12 15l-3.9 2.7.7-5.2-4-3.5L10 8l2-4.8Z" />
      <path d="M12 18.5v2" />
    </>
  ),
  rahmat: (
    <path d="M12 20S4.5 15.7 4.5 9.8C4.5 5.7 9.4 4 12 7.2 14.6 4 19.5 5.7 19.5 9.8 19.5 15.7 12 20 12 20Z" />
  ),
  dar: (
    <>
      <path d="m3.5 11 8.5-7 8.5 7M5.5 9.8V20h13V9.8" />
      <path d="M9 20v-5.5h6V20M8 10.5h8" />
    </>
  ),
  majalis: (
    <>
      <circle cx="8" cy="9" r="2.7" />
      <circle cx="16" cy="9" r="2.7" />
      <path d="M3.8 19c.4-3.5 2-5.3 4.2-5.3s3.8 1.8 4.2 5.3M11.8 19c.4-3.5 2-5.3 4.2-5.3s3.8 1.8 4.2 5.3" />
    </>
  ),
  family: (
    <>
      <circle cx="12" cy="7" r="3" />
      <circle cx="5.5" cy="10" r="2" />
      <circle cx="18.5" cy="10" r="2" />
      <path d="M7 20c.4-4.6 2.2-7 5-7s4.6 2.4 5 7M2.5 19c.3-3 1.3-4.5 3-4.5 1 0 1.9.5 2.5 1.4M21.5 19c-.3-3-1.3-4.5-3-4.5-1 0-1.9.5-2.5 1.4" />
    </>
  ),
  community: (
    <>
      <path d="M4 4.5h16v11H9l-5 4v-15Z" />
      <path d="M8 9h8M8 12h5" />
    </>
  ),
  nearby: (
    <>
      <path d="M12 21s6-5.6 6-11a6 6 0 1 0-12 0c0 5.4 6 11 6 11Z" />
      <circle cx="12" cy="10" r="2.2" />
    </>
  ),
  place: (
    <>
      <path d="M12 21s6-5.6 6-11a6 6 0 1 0-12 0c0 5.4 6 11 6 11Z" />
      <path d="M9.5 10.5h5M12 8v5" />
    </>
  ),
  'saad-card': (
    <>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <circle cx="8" cy="11" r="2.2" />
      <path d="M5.5 16c.6-1.8 1.4-2.7 2.5-2.7s1.9.9 2.5 2.7M13 10h5M13 14h4" />
    </>
  ),
  'saad-tree': (
    <>
      <path d="M12 21v-8M12 16c-4.7 0-7-2.4-7-7 4.7 0 7 2.3 7 7ZM12 13c0-5.3 2.3-8 7-8 0 5.3-2.3 8-7 8Z" />
    </>
  ),
  achievements: (
    <>
      <circle cx="12" cy="9" r="5" />
      <path d="m9 13-1 7 4-2 4 2-1-7M12 6.5l.8 1.5 1.7.3-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.3.8-1.5Z" />
    </>
  ),
  'impact-report': (
    <>
      <rect x="4" y="3.5" width="16" height="17" rx="2.5" />
      <path d="M8 15v-3M12 15V8M16 15v-5M8 18h8" />
    </>
  ),
  seed: (
    <>
      <path d="M12 21V10M12 14c-4 0-6-2-6-6 4 0 6 2 6 6ZM12 11c0-4 2-6 6-6 0 4-2 6-6 6Z" />
      <path d="M7 21h10" />
    </>
  ),
  library: (
    <>
      <path d="M5 4h5v16H5zM10 4h5v16h-5zM15 6l4-1 2.5 14-4 1z" />
    </>
  ),
  noor: (
    <>
      <path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M5.7 5.7l2.1 2.1M16.2 16.2l2.1 2.1M18.3 5.7l-2.1 2.1M7.8 16.2l-2.1 2.1" />
      <circle cx="12" cy="12" r="4" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.4 1a8 8 0 0 0-1.7-1L14.5 3h-5l-.4 3.1a8 8 0 0 0-1.7 1l-2.4-1-2 3.4L5.1 11a7 7 0 0 0 0 2L3 14.5l2 3.4 2.4-1a8 8 0 0 0 1.7 1l.4 3.1h5l.4-3.1a8 8 0 0 0 1.7-1l2.4 1 2-3.4-2.1-1.5a7 7 0 0 0 .1-1Z" />
    </>
  ),
  security: (
    <>
      <path d="M12 3.5 19 6v5.2c0 4.6-2.8 7.8-7 9.3-4.2-1.5-7-4.7-7-9.3V6l7-2.5Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  supervision: (
    <>
      <path d="M12 3.5 19 6v5.2c0 4.6-2.8 7.8-7 9.3-4.2-1.5-7-4.7-7-9.3V6l7-2.5Z" />
      <circle cx="12" cy="10" r="2.3" />
      <path d="M8.8 16c.7-2.1 1.8-3.2 3.2-3.2s2.5 1.1 3.2 3.2" />
    </>
  ),
};

export function SaadIcon({ name, size = 24, className }: SaadIconProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      height={size}
      viewBox="0 0 24 24"
      width={size}
    >
      <g
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      >
        {iconPaths[name] ?? iconPaths.verse}
      </g>
    </svg>
  );
}
