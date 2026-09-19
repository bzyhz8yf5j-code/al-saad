'use client';

import Image from 'next/image';
import { useState } from 'react';

type Props = {
  publicId?: string | null;
  displayName: string;
  size?: number;
  className?: string;
  hasAvatar?: boolean;
};

export function MemberAvatar({
  publicId,
  displayName,
  size = 48,
  className,
  hasAvatar,
}: Readonly<Props>) {
  const [failed, setFailed] = useState(false);
  const useProfile = Boolean(publicId) && hasAvatar !== false && !failed;

  return (
    <span
      className={className}
      style={{ width: size, height: size, overflow: 'hidden' }}
      aria-label={useProfile ? `صورة ${displayName}` : 'شعار السعد'}
    >
      {useProfile ? (
        <Image
          alt=""
          height={size}
          onError={() => setFailed(true)}
          src={`/api/members/${encodeURIComponent(publicId!)}/avatar`}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          unoptimized
          width={size}
        />
      ) : (
        <Image
          alt=""
          height={size}
          src="/brand/al-saad-app-icon-192.png"
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          width={size}
        />
      )}
    </span>
  );
}
