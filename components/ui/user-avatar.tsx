"use client";

import { useState } from "react";

interface UserAvatarProps {
  src?: string | null;
  alt: string;
  initials: string;
  className?: string;
  textClassName?: string;
}

export function UserAvatar({
  src,
  alt,
  initials,
  className = "h-9 w-9",
  textClassName = "text-xs font-semibold",
}: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const trimmed = src?.trim() || "";
  const showImage = Boolean(trimmed) && failedSrc !== trimmed;

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)] ${className}`}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={trimmed}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(trimmed)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className={textClassName}>{initials}</span>
      )}
    </span>
  );
}
