import React from 'react';
import { PartCategory } from '../types/partbridge';

interface PartIllustrationProps {
  category: PartCategory;
  className?: string;
}

export const PartIllustration: React.FC<PartIllustrationProps> = ({ category, className = 'w-14 h-14' }) => {
  const renderGlyph = () => {
    switch (category) {
      case 'Bearings':
        return (
          <g>
            <circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" strokeWidth="4" />
            <circle cx="32" cy="32" r="10" fill="none" stroke="#FF6B35" strokeWidth="3.5" />
            <circle cx="32" cy="16" r="3" fill="currentColor" />
            <circle cx="32" cy="48" r="3" fill="currentColor" />
            <circle cx="16" cy="32" r="3" fill="currentColor" />
            <circle cx="48" cy="32" r="3" fill="currentColor" />
            <circle cx="21" cy="21" r="2.5" fill="currentColor" />
            <circle cx="43" cy="43" r="2.5" fill="currentColor" />
            <circle cx="43" cy="21" r="2.5" fill="currentColor" />
            <circle cx="21" cy="43" r="2.5" fill="currentColor" />
          </g>
        );
      case 'Sensors':
        return (
          <g>
            <rect x="14" y="22" width="28" height="20" rx="3" fill="none" stroke="currentColor" strokeWidth="3" />
            <rect x="42" y="24" width="10" height="16" rx="2" fill="#FF6B35" />
            <line x1="6" y1="32" x2="14" y2="32" stroke="currentColor" strokeWidth="3" />
            <line x1="20" y1="22" x2="20" y2="42" stroke="currentColor" strokeWidth="2" />
            <line x1="26" y1="22" x2="26" y2="42" stroke="currentColor" strokeWidth="2" />
            <path d="M55 24 Q60 32 55 40" fill="none" stroke="#FF6B35" strokeWidth="2.5" />
          </g>
        );
      case 'Valves':
      case 'Hydraulic components':
        return (
          <g>
            <rect x="14" y="24" width="36" height="22" rx="3" fill="none" stroke="currentColor" strokeWidth="3" />
            <rect x="23" y="12" width="18" height="12" rx="2" fill="#FF6B35" />
            <circle cx="24" cy="35" r="4" fill="currentColor" />
            <circle cx="40" cy="35" r="4" fill="currentColor" />
            <line x1="8" y1="35" x2="14" y2="35" stroke="currentColor" strokeWidth="3" />
            <line x1="50" y1="35" x2="56" y2="35" stroke="currentColor" strokeWidth="3" />
          </g>
        );
      case 'Pneumatic components':
        return (
          <g>
            <rect x="12" y="22" width="30" height="20" rx="2" fill="none" stroke="currentColor" strokeWidth="3" />
            <line x1="42" y1="32" x2="56" y2="32" stroke="#FF6B35" strokeWidth="4" />
            <line x1="56" y1="26" x2="56" y2="38" stroke="currentColor" strokeWidth="3" />
            <line x1="18" y1="16" x2="18" y2="22" stroke="currentColor" strokeWidth="2.5" />
            <line x1="36" y1="16" x2="36" y2="22" stroke="currentColor" strokeWidth="2.5" />
          </g>
        );
      case 'Belts':
        return (
          <g>
            <circle cx="20" cy="34" r="10" fill="none" stroke="currentColor" strokeWidth="3" />
            <circle cx="45" cy="30" r="8" fill="none" stroke="currentColor" strokeWidth="3" />
            <line x1="18" y1="24" x2="45" y2="22" stroke="#FF6B35" strokeWidth="3.5" />
            <line x1="21" y1="44" x2="46" y2="38" stroke="#FF6B35" strokeWidth="3.5" />
          </g>
        );
      case 'Motors':
        return (
          <g>
            <rect x="14" y="18" width="32" height="28" rx="4" fill="none" stroke="currentColor" strokeWidth="3" />
            <line x1="20" y1="24" x2="40" y2="24" stroke="currentColor" strokeWidth="2" />
            <line x1="20" y1="32" x2="40" y2="32" stroke="currentColor" strokeWidth="2" />
            <line x1="20" y1="40" x2="40" y2="40" stroke="currentColor" strokeWidth="2" />
            <rect x="46" y="28" width="12" height="8" rx="1" fill="#FF6B35" />
            <line x1="18" y1="46" x2="18" y2="51" stroke="currentColor" strokeWidth="3" />
            <line x1="42" y1="46" x2="42" y2="51" stroke="currentColor" strokeWidth="3" />
          </g>
        );
      case 'Contactors':
      case 'Electrical relays':
      case 'PLC components':
        return (
          <g>
            <rect x="16" y="12" width="32" height="40" rx="3" fill="none" stroke="currentColor" strokeWidth="3" />
            <rect x="22" y="18" width="20" height="10" rx="1.5" fill="#FF6B35" />
            <circle cx="23" cy="44" r="2.5" fill="currentColor" />
            <circle cx="32" cy="44" r="2.5" fill="currentColor" />
            <circle cx="41" cy="44" r="2.5" fill="currentColor" />
            <line x1="22" y1="34" x2="42" y2="34" stroke="currentColor" strokeWidth="2" />
          </g>
        );
      case 'Gears':
        return (
          <g>
            <circle cx="32" cy="32" r="16" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray="6 4" />
            <circle cx="32" cy="32" r="7" fill="none" stroke="#FF6B35" strokeWidth="3" />
          </g>
        );
      default:
        return (
          <g>
            <polygon points="22,18 42,18 48,30 42,42 22,42 16,30" fill="none" stroke="currentColor" strokeWidth="3" />
            <circle cx="32" cy="30" r="6" fill="none" stroke="#FF6B35" strokeWidth="3" />
          </g>
        );
    }
  };

  return (
    <div
      className={`flex items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 shrink-0 ${className}`}
      aria-label={`${category} schematic`}
    >
      <svg viewBox="0 0 64 64" className="w-4/5 h-4/5">
        {renderGlyph()}
      </svg>
    </div>
  );
};
