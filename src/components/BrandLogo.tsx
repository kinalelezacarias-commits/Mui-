import React, { useId } from 'react';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
  onClick?: () => void;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'light',
  compact = false,
  onClick,
}) => {
  const rawId = useId();
  const gradId = `muieGoldGrad-${rawId.replace(/:/g, '')}`;
  const textColor = variant === 'light' ? 'text-[#EBD09B]' : 'text-[#0A0908]';
  const sloganColor = variant === 'light' ? 'text-[#E7DAC4]/80' : 'text-[#4D4438]';

  const content = (
    <span className="inline-flex items-center gap-1.5 sm:gap-2.5 shrink-0 select-none">
      {/* Sophisticated Crowned M Monogram */}
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={
          compact
            ? 'h-8 w-8 sm:h-9 sm:w-9 shrink-0'
            : 'h-8 w-8 sm:h-10 sm:w-10 lg:h-11 lg:w-11 shrink-0'
        }
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5E1B0" />
            <stop offset="50%" stopColor="#D4AE6A" />
            <stop offset="100%" stopColor="#9E7330" />
          </linearGradient>
        </defs>
        {/* Minimalist Crown */}
        <path
          d="M19 20L23.5 11.5L32 16.5L40.5 11.5L45 20H19Z"
          stroke={`url(#${gradId})`}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <circle cx="23.5" cy="9.5" r="1.8" fill={`url(#${gradId})`} />
        <circle cx="32" cy="13.8" r="2.1" fill={`url(#${gradId})`} />
        <circle cx="40.5" cy="9.5" r="1.8" fill={`url(#${gradId})`} />
        {/* Sculpted Serif M */}
        <path
          d="M12 54V26.5H19.5L32 45.2L44.5 26.5H52V54H45.5V35.2L32 54.5L18.5 35.2V54H12Z"
          fill={`url(#${gradId})`}
        />
        {/* Delicate Underline Flourish */}
        <path
          d="M10 56.5H21.5M42.5 56.5H54"
          stroke={`url(#${gradId})`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>

      {!compact && (
        <span className="flex flex-col leading-none text-left">
          <span
            className={`font-display text-[20px] sm:text-[24px] lg:text-[26px] font-semibold tracking-tight leading-none ${textColor}`}
          >
            Muié
          </span>
          <span
            className={`text-[9px] sm:text-[10.5px] font-medium tracking-[0.05em] sm:tracking-[0.06em] mt-0.5 sm:mt-1 whitespace-nowrap ${sloganColor}`}
          >
            Moda que inspira.
          </span>
        </span>
      )}
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AE6A] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
        aria-label="MUIÉ — Ir para o início"
      >
        {content}
      </button>
    );
  }

  return content;
};
