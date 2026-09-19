'use client';

import Image from 'next/image';
import { useState } from 'react';

type Props = {
  publicId: string;
  displayName: string;
  size?: number;
  className?: string;
};

export function MemberAvatar({
  publicId,
  displayName,
  size = 48,
  className,
}: Readonly<Props>) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      className={className}
      style={{ width: size, height: size }}
      aria-label={failed ? 'شعار السعد' : `صورة ${displayName}`}
    >
      {!failed ? (
        <Image
          alt=""
          height={size}
          onError={() => setFailed(true)}
          src={`/api/members/${encodeURIComponent(publicId)}/avatar`}
          unoptimized
          width={size}
        />
      ) : (
        <Image
          alt=""
          height={size}
          src="/brand/al-saad-app-icon-192.png"
          width={size}
        />
      )}
    </span>
  );
}
