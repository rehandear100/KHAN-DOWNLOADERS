import { useId } from 'react';
import type { PlatformId } from '../types/khan.ts';
import khanLogoFull from '../assets/images/khan_logo_full.png';
import khanLogoMark from '../assets/images/khan_logo_mark.png';

export function KhanLogo({
  compact = false,
  size = 'md',
}: {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  if (compact) {
    return (
      <div className="flex items-center justify-center select-none">
        <img
          src={khanLogoMark}
          alt="Khan Downloaders"
          draggable={false}
          className="w-10 h-10 object-contain drop-shadow-[0_2px_8px_rgba(112,71,232,0.22)]"
        />
      </div>
    );
  }

  const heightClass =
    size === 'sm' ? 'h-16' : size === 'lg' ? 'h-28 sm:h-32' : 'h-[86px]';

  return (
    <div className="inline-flex items-center justify-center select-none rounded-2xl dark:bg-white/95 dark:px-3 dark:py-2 dark:shadow-md dark:ring-1 dark:ring-white/40 transition-colors">
      <img
        src={khanLogoFull}
        alt="Khan Downloaders"
        draggable={false}
        className={`${heightClass} w-auto max-w-full object-contain`}
      />
    </div>
  );
}

export function CrownIcon({ className = 'w-10 h-10' }: { className?: string }) {
  const crownGradId = `crown-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <svg viewBox="0 0 48 40" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={crownGradId} x1="6" y1="6" x2="42" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE169" />
          <stop offset="55%" stopColor="#FFB800" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <path
        d="M5 13L15.5 20.5L24 7L32.5 20.5L43 13L39.5 32.5C39.2 34.1 37.8 35.2 36.2 35.2H11.8C10.2 35.2 8.8 34.1 8.5 32.5L5 13Z"
        fill={`url(#${crownGradId})`}
      />
      <circle cx="5" cy="11.5" r="3" fill="#FFC933" />
      <circle cx="24" cy="5.5" r="3.2" fill="#FFE169" />
      <circle cx="43" cy="11.5" r="3" fill="#FFB800" />
      <rect x="9" y="30" width="30" height="3.2" rx="1.6" fill="#E08E00" fillOpacity="0.45" />
    </svg>
  );
}

export function PlatformIcon({ platform, size = 28 }: { platform: PlatformId | 'more'; size?: number }) {
  const uniqueId = `plat-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const s = size;
  switch (platform) {
    case 'youtube':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect x="2" y="6.5" width="28" height="19" rx="6" fill="#FF0000" />
          <path d="M13 11.8L21.5 16L13 20.2V11.8Z" fill="#FFFFFF" />
        </svg>
      );
    case 'facebook':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="14" fill="#1877F2" />
          <path
            d="M19.8 16.9L20.4 13.1H16.8V10.6C16.8 9.5 17.3 8.6 18.9 8.6H20.6V5.3C20.6 5.3 19.1 5 17.6 5C14.6 5 12.6 6.8 12.6 10.2V13.1H9.3V16.9H12.6V26C13.3 26.1 14 26.2 14.7 26.2C15.4 26.2 16.1 26.1 16.8 26V16.9H19.8Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'instagram': {
      const igGradId = `${uniqueId}-ig-grad`;
      const igGlowId = `${uniqueId}-ig-glow`;
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={igGradId} x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#515BD4" />
              <stop offset="30%" stopColor="#8134AF" />
              <stop offset="65%" stopColor="#DD2A7B" />
              <stop offset="100%" stopColor="#F58529" />
            </linearGradient>
            <radialGradient id={igGlowId} cx="28%" cy="95%" r="85%" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEDA77" />
              <stop offset="40%" stopColor="#F58529" stopOpacity="0.85" />
              <stop offset="75%" stopColor="#DD2A7B" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="2.5" y="2.5" width="27" height="27" rx="7.5" fill={`url(#${igGradId})`} />
          <rect x="2.5" y="2.5" width="27" height="27" rx="7.5" fill={`url(#${igGlowId})`} />
          <rect x="7.8" y="7.8" width="16.4" height="16.4" rx="4.7" stroke="#FFFFFF" strokeWidth="2.3" />
          <circle cx="16" cy="16" r="4.1" stroke="#FFFFFF" strokeWidth="2.3" />
          <circle cx="20.7" cy="11.3" r="1.35" fill="#FFFFFF" />
        </svg>
      );
    }
    case 'tiktok':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="26" height="26" rx="7" fill="#0B0E14" />
          <path
            d="M21.8 12.1C20.5 11.7 19.5 10.7 19.1 9.4V8.4H16.2V19.6C16.2 21.1 15 22.3 13.5 22.3C12 22.3 10.8 21.1 10.8 19.6C10.8 18.1 12 16.9 13.5 16.9C13.8 16.9 14.1 16.95 14.4 17.05V14.1C14.1 14.05 13.8 14 13.5 14C10.4 14 7.9 16.5 7.9 19.6C7.9 22.7 10.4 25.2 13.5 25.2C16.6 25.2 19.1 22.7 19.1 19.6V13.9C20.2 14.7 21.5 15.1 22.9 15.1V12.2C22.5 12.2 22.2 12.15 21.8 12.1Z"
            fill="#25F4EE"
            transform="translate(-0.7, -0.5)"
          />
          <path
            d="M21.8 12.1C20.5 11.7 19.5 10.7 19.1 9.4V8.4H16.2V19.6C16.2 21.1 15 22.3 13.5 22.3C12 22.3 10.8 21.1 10.8 19.6C10.8 18.1 12 16.9 13.5 16.9C13.8 16.9 14.1 16.95 14.4 17.05V14.1C14.1 14.05 13.8 14 13.5 14C10.4 14 7.9 16.5 7.9 19.6C7.9 22.7 10.4 25.2 13.5 25.2C16.6 25.2 19.1 22.7 19.1 19.6V13.9C20.2 14.7 21.5 15.1 22.9 15.1V12.2C22.5 12.2 22.2 12.15 21.8 12.1Z"
            fill="#FE2C55"
            transform="translate(0.7, 0.5)"
          />
          <path
            d="M21.8 12.1C20.5 11.7 19.5 10.7 19.1 9.4V8.4H16.2V19.6C16.2 21.1 15 22.3 13.5 22.3C12 22.3 10.8 21.1 10.8 19.6C10.8 18.1 12 16.9 13.5 16.9C13.8 16.9 14.1 16.95 14.4 17.05V14.1C14.1 14.05 13.8 14 13.5 14C10.4 14 7.9 16.5 7.9 19.6C7.9 22.7 10.4 25.2 13.5 25.2C16.6 25.2 19.1 22.7 19.1 19.6V13.9C20.2 14.7 21.5 15.1 22.9 15.1V12.2C22.5 12.2 22.2 12.15 21.8 12.1Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'snapchat':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="26" height="26" rx="7" fill="#FFFC00" />
          <path
            d="M16 7.5C12.8 7.5 11.1 9.8 11.1 12.6C11.1 13.6 11.2 14.4 11.2 14.7C10.6 14.5 9.9 14.3 9.5 14.6C9.1 14.9 9.2 15.6 9.8 15.9C10.3 16.1 10.8 16.3 10.8 16.7C10.7 17.5 9.3 19.2 7.5 19.8C7.1 20 7.1 20.6 7.6 20.8C8.3 21.1 9.4 21.3 9.8 21.5C10.1 21.7 10.1 22.4 10.4 22.7C10.8 23 11.6 22.7 12.6 22.9C13.6 23.1 14.5 24.3 16 24.3C17.5 24.3 18.4 23.1 19.4 22.9C20.4 22.7 21.2 23 21.6 22.7C21.9 22.4 21.9 21.7 22.2 21.5C22.6 21.3 23.7 21.1 24.4 20.8C24.9 20.6 24.9 20 24.5 19.8C22.7 19.2 21.3 17.5 21.2 16.7C21.2 16.3 21.7 16.1 22.2 15.9C22.8 15.6 22.9 14.9 22.5 14.6C22.1 14.3 21.4 14.5 20.8 14.7C20.8 14.4 20.9 13.6 20.9 12.6C20.9 9.8 19.2 7.5 16 7.5Z"
            fill="#FFFFFF"
            stroke="#18213D"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'twitter':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="26" height="26" rx="7" fill="#0F1419" />
          <path
            d="M18.9 14.7L24.5 8.2H23.1L18.3 13.8L14.4 8.2H9.8L15.6 16.7L9.8 23.5H11.2L16.2 17.6L20.3 23.5H24.9L18.9 14.7ZM17 16.9L16.4 16L11.7 9.2H13.8L17.6 14.6L18.2 15.5L23.1 22.5H21L17 16.9Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'pinterest':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="13.5" fill="#E60023" />
          <path
            d="M16.2 8.2C11.7 8.2 9.4 11.4 9.4 14.1C9.4 15.7 10 17.2 11.3 17.7C11.5 17.8 11.7 17.7 11.8 17.5C11.8 17.3 12 16.7 12 16.4C12 16.2 12 16.1 11.8 15.9C11.4 15.5 11.2 14.9 11.2 14.1C11.2 11.8 12.9 9.8 15.7 9.8C18.2 9.8 19.6 11.3 19.6 13.4C19.6 16.1 18.4 18.4 16.6 18.4C15.6 18.4 14.9 17.6 15.1 16.6C15.4 15.4 16 14.1 16 13.2C16 12.4 15.6 11.8 14.7 11.8C13.7 11.8 12.9 12.9 12.9 14.3C12.9 15.2 13.2 15.8 13.2 15.8L12 20.9C11.6 22.4 11.9 24.3 12 24.5C12 24.6 12.2 24.6 12.2 24.5C12.3 24.4 13.6 22.8 14 21.2C14.1 20.7 14.7 18.4 14.7 18.4C15.1 19.1 16.1 19.7 17.2 19.7C20.4 19.7 22.6 16.8 22.6 13.1C22.6 10.2 20.1 8.2 16.2 8.2Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'vimeo':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="26" height="26" rx="7" fill="#1AB7EA" />
          <path
            d="M23.5 11.8C23.4 14 21.8 17 18.8 20.8C15.7 24.7 13.1 26.6 11 26.6C9.7 26.6 8.6 25.4 7.7 23L6.2 17.6C5.6 15.2 5 14 4.3 14C4.2 14 3.6 14.3 2.8 14.9L2 13.8C3.2 12.7 4.4 11.7 5.5 10.7C7 9.4 8.2 8.7 9 8.6C10.9 8.4 12.1 9.7 12.5 12.5C12.9 15.5 13.2 17.4 13.4 18.1C13.9 20.3 14.4 21.4 15 21.4C15.5 21.4 16.2 20.6 17.1 19.1C18 17.6 18.5 16.5 18.6 15.7C18.7 14.4 18.2 13.7 17.1 13.7C16.6 13.7 16 13.8 15.4 14.1C16.5 10.4 18.6 8.7 21.6 8.8C23.8 8.9 23.6 10.3 23.5 11.8Z"
            fill="#FFFFFF"
            transform="translate(2.5, 0) scale(0.85)"
          />
        </svg>
      );
    case 'reddit':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="13.5" fill="#FF4500" />
          <circle cx="16" cy="17.5" r="7.5" fill="#FFFFFF" />
          <circle cx="13.2" cy="16.8" r="1.4" fill="#FF4500" />
          <circle cx="18.8" cy="16.8" r="1.4" fill="#FF4500" />
          <path d="M13 20.5C14 21.4 18 21.4 19 20.5" stroke="#FF4500" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="21.5" cy="9.8" r="1.7" fill="#FFFFFF" />
          <path d="M16 10L17.2 7.2L20 9.1" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'soundcloud':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="26" height="26" rx="7" fill="#FF5500" />
          <path
            d="M15.5 21H22.2C23.7 21 25 19.7 25 18.2C25 16.8 23.9 15.6 22.5 15.4C22.2 12.9 20 11 17.5 11C16.8 11 16.1 11.1 15.5 11.4V21Z"
            fill="#FFFFFF"
          />
          <rect x="12.6" y="13.4" width="1.6" height="7.6" rx="0.8" fill="#FFFFFF" />
          <rect x="9.7" y="15" width="1.6" height="6" rx="0.8" fill="#FFFFFF" />
          <rect x="7" y="16.4" width="1.4" height="4.6" rx="0.7" fill="#FFFFFF" />
        </svg>
      );
    case 'dailymotion':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="26" height="26" rx="7" fill="#0D0D0D" />
          <text
            x="16"
            y="21.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="800"
            fontSize="16"
          >
            d
          </text>
        </svg>
      );
    case 'linkedin':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="26" height="26" rx="7" fill="#0A66C2" />
          <circle cx="10.8" cy="11" r="1.8" fill="#FFFFFF" />
          <rect x="9.2" y="14" width="3.2" height="9.2" rx="0.6" fill="#FFFFFF" />
          <path
            d="M14.8 14H17.8V15.4C18.3 14.5 19.5 13.7 21 13.7C23.6 13.7 24.8 15.4 24.8 18.2V23.2H21.6V18.8C21.6 17.3 21 16.5 19.8 16.5C18.6 16.5 18 17.4 18 18.8V23.2H14.8V14Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'threads':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="26" height="26" rx="7" fill="#101010" />
          <path
            d="M21.4 14.8C21.2 11.4 19.1 9.5 16 9.5C13.5 9.5 11.6 10.9 10.9 13L12.9 13.5C13.4 12.1 14.5 11.4 16 11.4C17.8 11.4 19 12.4 19.3 14.2C18.4 13.9 17.3 13.7 16.1 13.7C13 13.7 11.1 15.2 11.1 17.5C11.1 19.8 12.9 21.4 15.5 21.4C17.9 21.4 19.6 20 20.1 17.8C20.9 18.4 21.4 19.3 21.4 20.4C21.4 22.8 19.2 24.4 16 24.4C11.8 24.4 9.1 21.5 9.1 16.8C9.1 11.5 12 8.2 16.5 8.2C20.1 8.2 22.8 10.2 23.7 13.5"
            stroke="#FFFFFF"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M15.7 19.6C14.1 19.6 13.1 18.7 13.1 17.5C13.1 16.2 14.2 15.5 16 15.5C17.2 15.5 18.2 15.7 19 16.1C18.8 18.2 17.5 19.6 15.7 19.6Z"
            stroke="#FFFFFF"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'quora':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="26" height="26" rx="7" fill="#B92B27" />
          <circle cx="15.5" cy="15.2" r="6.4" stroke="#FFFFFF" strokeWidth="2.8" />
          <path
            d="M16.2 18.5C17.8 18.5 18.8 20.1 19.7 21.3C20.3 22.2 21 22.7 21.8 22.7C22.4 22.7 22.9 22.4 23.2 21.9"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'direct':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="26" height="26" rx="7" fill="#7047E8" />
          <path
            d="M16 9V19M16 19L11.5 14.5M16 19L20.5 14.5M10 23H22"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    default:
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="9.5" cy="16" r="2.6" fill="#2B3654" className="dark:fill-slate-300" />
          <circle cx="16" cy="16" r="2.6" fill="#2B3654" className="dark:fill-slate-300" />
          <circle cx="22.5" cy="16" r="2.6" fill="#2B3654" className="dark:fill-slate-300" />
        </svg>
      );
  }
}
