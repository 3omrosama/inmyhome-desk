import React, { useState } from 'react';

interface AvatarProps {
  src?: string;
  alt: string;
  initials: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
};

export const Avatar: React.FC<AvatarProps> = ({
  src,
  alt,
  initials,
  size = 'sm',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${SIZE_MAP[size]} shrink-0 rounded-full object-cover object-top ring-1 ring-line ${className}`}
      />
    );
  }

  return (
    <span
      aria-label={alt}
      className={`${SIZE_MAP[size]} inline-flex shrink-0 items-center justify-center rounded-full bg-surface-hover font-semibold text-ink-secondary ring-1 ring-line ${className}`}
    >
      {initials}
    </span>
  );
};
