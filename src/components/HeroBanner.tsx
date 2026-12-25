import { Check } from 'lucide-react';
import { PlatformIcon } from './BrandAssets.tsx';
import khanLogoMark from '../assets/images/khan_logo_mark.png';

interface HeroBannerProps {
  variant: 'dashboard' | 'downloader';
}

export function HeroBanner({ variant }: HeroBannerProps) {
  return (
    <section className="relative overflow-hidden rounded-[22px] border border-[#DFDBFA] dark:border-[#2C2D52] khan-shadow-soft bg-[#EAE6FF] dark:bg-[#191D38]">
      {/* Generated pastel lavender/sky-blue ribbon artwork */}
      <img
        src="/src/assets/images/hero_banner_art_1798128669425.jpg"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-right opacity-90 dark:opacity-25 select-none pointer-events-none"
      />
      {/* Gentle readability gradient */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#E4DFFF]/90 via-[#EBF2FF]/65 to-[#DCEBFF]/35 dark:from-[#171B34]/95 dark:via-[#1F2147]/80 dark:to-[#18294A]/70 pointer-events-none"
      />

      <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-5 md:gap-6 px-5 sm:px-7 lg:px-8 py-6 sm:py-7">
        {/* Left: Play Icon + Headline */}
        <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-4 sm:gap-5 lg:gap-6 min-w-0">
          <div className="w-16 h-16 sm:w-[76px] sm:h-[76px] shrink-0 rounded-[22px] bg-white/95 border border-white/80 flex items-center justify-center p-1.5 shadow-lg shadow-[#7047E8]/20">
            <img
              src={khanLogoMark}
              alt="Khan Downloaders"
              draggable={false}
              className="w-full h-full object-contain"
            />
          </div>

          <div className="min-w-0 max-w-xl">
            <h1 className="text-[28px] sm:text-[34px] lg:text-[40px] font-extrabold tracking-tight leading-[1.1] font-display text-balance">
              <span className="text-[#18213D] dark:text-white">Khan </span>
              <span className="khan-text-gradient">Downloaders</span>
            </h1>
            <p className="text-[13.5px] sm:text-[15px] font-medium text-[#2A324E] dark:text-slate-200 mt-1.5 text-pretty">
              {variant === 'dashboard'
                ? 'Download any authorized video in HD quality, from all popular platforms.'
                : 'Download your favorite authorized videos in HD quality.'}
            </p>
            {variant === 'dashboard' && (
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-5 gap-y-1.5 mt-3 text-[13px] font-semibold text-[#18213D] dark:text-slate-200">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className="w-4 h-4 rounded-full bg-[#16A34A] text-white inline-flex items-center justify-center shrink-0">
                    <Check className="w-2.5 h-2.5" strokeWidth={3.5} />
                  </span>
                  Fast
                </span>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className="w-4 h-4 rounded-full bg-[#16A34A] text-white inline-flex items-center justify-center shrink-0">
                    <Check className="w-2.5 h-2.5" strokeWidth={3.5} />
                  </span>
                  Easy
                </span>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className="w-4 h-4 rounded-full bg-[#16A34A] text-white inline-flex items-center justify-center shrink-0">
                    <Check className="w-2.5 h-2.5" strokeWidth={3.5} />
                  </span>
                  Secure
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Floating social platform badges */}
        <div className="flex items-center justify-center gap-2 sm:gap-2.5 lg:gap-3 shrink-0 md:pr-1">
          <div className="p-1.5 rounded-2xl bg-white/90 dark:bg-[#191F36]/90 shadow-md -rotate-6">
            <PlatformIcon platform="youtube" size={34} />
          </div>
          <div className="p-1.5 rounded-2xl bg-white/90 dark:bg-[#191F36]/90 shadow-md rotate-3 -translate-y-1">
            <PlatformIcon platform="facebook" size={34} />
          </div>
          <div className="p-1.5 rounded-2xl bg-white/90 dark:bg-[#191F36]/90 shadow-md -rotate-3 translate-y-1">
            <PlatformIcon platform="instagram" size={34} />
          </div>
          <div className="p-1.5 rounded-2xl bg-white/90 dark:bg-[#191F36]/90 shadow-md rotate-6">
            <PlatformIcon platform="tiktok" size={34} />
          </div>
        </div>
      </div>
    </section>
  );
}
