'use client';

import React, { useEffect, useState } from 'react';

const DISALLOWED_LOCAL_SCHEMES_RE = /^(file|content|ph|assets-library):/i;
const ALLOWED_WEB_SRC_RE = /^(https?:\/\/|\/|data:image\/|blob:)/i;

export function normalizeWebImageSrc(url: string | null | undefined): string {
  const trimmed = url?.trim() || '';
  if (!trimmed || DISALLOWED_LOCAL_SCHEMES_RE.test(trimmed)) return '';
  if (!ALLOWED_WEB_SRC_RE.test(trimmed)) return '';
  return trimmed;
}

export function CardCoverBanner({
  coverUrl,
  alt,
  imageClassName,
  fallbackStyle,
  fallbackClassName,
}: {
  coverUrl: string | null | undefined;
  alt: string;
  imageClassName: string;
  fallbackStyle: React.CSSProperties;
  fallbackClassName: string;
}) {
  const src = normalizeWebImageSrc(coverUrl);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return <div style={fallbackStyle} className={fallbackClassName} />;
  }

  return (
    <div className="relative w-full overflow-hidden">
      <img
        src={src}
        alt={alt}
        className={imageClassName}
        onError={() => setFailed(true)}
      />
      {/* Cinematic bottom scrim gradient ensures high contrast for avatars and badges */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-transparent" />
    </div>
  );
}

export function CardAvatarImage({
  avatarUrl,
  fullName,
  initials,
  accent,
  isDark,
  shapeClass = 'rounded-3xl',
  ringClass,
}: {
  avatarUrl: string | null | undefined;
  fullName: string;
  initials: string;
  accent: string;
  isDark: boolean;
  shapeClass?: string;
  ringClass?: string;
}) {
  const src = normalizeWebImageSrc(avatarUrl);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const borderClass =
    ringClass ??
    (isDark
      ? 'border-4 border-zinc-900 ring-1 ring-white/15 shadow-2xl'
      : 'border-4 border-white ring-1 ring-black/10 shadow-2xl');

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={fullName}
        onError={() => setFailed(true)}
        className={`h-24 w-24 sm:h-28 sm:w-28 object-cover ${shapeClass} ${borderClass} ${
          isDark ? 'bg-zinc-800' : 'bg-slate-100'
        }`}
      />
    );
  }

  return (
    <div
      style={{ backgroundColor: accent }}
      className={`flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center text-2xl font-extrabold text-white ${shapeClass} ${borderClass}`}
    >
      {initials}
    </div>
  );
}

export function CardLogoImage({
  logoUrl,
  alt,
  className,
}: {
  logoUrl: string | null | undefined;
  alt: string;
  className: string;
}) {
  const src = normalizeWebImageSrc(logoUrl);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return null;
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
