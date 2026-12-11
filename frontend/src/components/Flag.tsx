import React from 'react';

interface FlagProps {
  iso2: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'hero' | 'card';
  className?: string;
  alt?: string;
}

const SIZE_CLASSES: Record<NonNullable<FlagProps['size']>, string> = {
  xs: 'w-7 h-[21px] rounded-[4px]',
  sm: 'w-10 h-[30px] rounded-md',
  md: 'w-16 h-12 rounded-lg',
  lg: 'w-36 h-[108px] rounded-xl',
  hero: 'w-56 sm:w-64 aspect-[4/3] rounded-2xl',
  card: 'w-full aspect-[4/3] rounded-xl',
};

export const Flag: React.FC<FlagProps> = ({
  iso2,
  size = 'md',
  className = '',
  alt = 'Country flag',
}) => {
  const code = iso2.toLowerCase();
  return (
    <div
      className={`flag-frame shrink-0 ${SIZE_CLASSES[size]} ${className}`}
      role="img"
      aria-label={alt}
    >
      <span className={`fi fi-${code}`} />
    </div>
  );
};
