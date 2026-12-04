import React from 'react';
import { AVATAR_PRESETS } from '../data/appsCatalog';

interface AvatarBadgeProps {
  avatarId: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const AvatarBadge: React.FC<AvatarBadgeProps> = ({ avatarId, name, size = 'md' }) => {
  const preset = AVATAR_PRESETS.find((p) => p.id === avatarId) ?? AVATAR_PRESETS[0];
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'MF';

  const sizeClasses: Record<NonNullable<AvatarBadgeProps['size']>, string> = {
    sm: 'w-9 h-9 text-xs',
    md: 'w-11 h-11 text-sm',
    lg: 'w-14 h-14 text-base',
    xl: 'w-18 h-18 text-xl',
  };

  return (
    <div
      className={`${sizeClasses[size]} rounded-full flex items-center justify-center font-display font-bold shrink-0 select-none tracking-tight`}
      style={{ backgroundColor: preset.bg, color: preset.fg }}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
};
