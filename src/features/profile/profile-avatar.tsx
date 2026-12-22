'use client';

import Image from 'next/image';
import { useState } from 'react';

const sizes = {
  sm: { pixels: 36, className: 'size-9 text-sm' },
  lg: { pixels: 48, className: 'size-12 text-lg' },
} as const;

/**
 * The user's photo in a circle, or their initials when there is no photo or it fails to load (a
 * signed link can expire on a page left open). Photos are signed Storage links that change hourly,
 * so they are not run through image optimization. Always decorative: callers show the name nearby
 * or in an accessible label.
 */
export function ProfileAvatar({ initials, url, size }: { initials: string; url: string | null; size: keyof typeof sizes }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const { pixels, className } = sizes[size];

  if (url && url !== failedUrl) {
    return (
      <Image
        alt=""
        className={`${className} shrink-0 rounded-full bg-secondary object-cover`}
        height={pixels}
        onError={() => setFailedUrl(url)}
        src={url}
        unoptimized
        width={pixels}
      />
    );
  }
  return (
    <span aria-hidden="true" className={`${className} grid shrink-0 place-items-center rounded-full bg-secondary font-semibold text-secondary-foreground`}>
      {initials}
    </span>
  );
}
