import { useEffect, useState } from 'react';
import {
  Home,
  Download,
  History,
  Puzzle,
  Settings,
  Sun,
  Moon,
  ArrowRight,
  X,
  PlayCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Film,
} from 'lucide-react';
import type { PageId } from '../types/khan.ts';
import { CrownIcon, KhanLogo } from './BrandAssets.tsx';

interface SidebarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  theme: 'light' | 'dark';
  onThemeChange: (theme: 'light' | 'dark') => void;
  onOpenUpgrade: () => void;
  onWatchIntro: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: PageId; label: string; icon: typeof Home }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'downloader', label: 'Video Downloader', icon: Download },
  { id: 'library', label: 'Free Videos', icon: Film },
  { id: 'history', label: 'Download History', icon: History },
  { id: 'integrations', label: 'API Integrations', icon: Puzzle },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const COLLAPSE_STORAGE_KEY = 'khan_sidebar_collapsed';

export function Sidebar({
  activePage,
  onNavigate,
  theme,
  onThemeChange,
  onOpenUpgrade,
  onWatchIntro,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COLLAPSE_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_STORAGE_KEY, String(collapsed));
    } catch {
      // ignore storage restrictions
    }
  }, [collapsed]);

  const renderContent = (isCompact: boolean) => (
    <div className="flex flex-col h-full bg-white dark:bg-[#14192C] border-r border-[#EAE7F5] dark:border-[#232A45] relative overflow-hidden">
      {/* Subtle branded ambient accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#F4F1FF]/70 via-[#F8F7FF]/25 to-transparent dark:from-[#7047E8]/10 dark:via-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#EFEBFF]/75 via-[#F7F5FF]/30 to-transparent dark:from-[#7047E8]/12 dark:via-transparent"
      />

      {/* Mobile close button */}
      <button
        type="button"
        onClick={onCloseMobile}
        aria-label="Close sidebar"
        className="lg:hidden absolute top-3 right-3 z-20 w-9 h-9 rounded-xl text-[#5B6075] dark:text-slate-300 hover:bg-[#F3F1FF] dark:hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Logo & Desktop Collapse Toggle */}
      <div
        className={`relative z-10 shrink-0 border-b border-[#F1EFF9] dark:border-[#202740] ${
          isCompact ? 'px-2 pt-5 pb-4 flex flex-col items-center gap-3' : 'px-4 pt-9 lg:pt-5 pb-4'
        }`}
      >
        <div className={`flex items-center ${isCompact ? 'justify-center' : 'justify-between gap-2'}`}>
          <button
            type="button"
            onClick={() => {
              onNavigate('dashboard');
              onCloseMobile();
            }}
            aria-label="Khan Downloaders home"
            className={`flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7047E8] rounded-2xl cursor-pointer transition-opacity hover:opacity-92 ${
              isCompact ? 'mx-auto justify-center' : 'flex-1 min-w-0 justify-center'
            }`}
          >
            <KhanLogo compact={isCompact} size="md" />
          </button>

          {!isCompact && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="hidden lg:flex w-7 h-7 rounded-lg text-[#777B91] hover:text-[#7047E8] hover:bg-[#F3F1FF] dark:text-slate-400 dark:hover:text-[#B9A4FF] dark:hover:bg-white/8 items-center justify-center shrink-0 self-start transition-colors cursor-pointer"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {isCompact && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="hidden lg:flex w-8 h-8 rounded-lg text-[#777B91] hover:text-[#7047E8] hover:bg-[#F3F1FF] dark:text-slate-400 dark:hover:text-[#B9A4FF] dark:hover:bg-white/8 items-center justify-center transition-colors cursor-pointer"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav
        aria-label="Primary navigation"
        className={`flex-1 overflow-y-auto khan-scrollbar relative z-10 ${
          isCompact ? 'px-2.5 py-4 space-y-1.5' : 'px-3 py-4 space-y-1'
        }`}
      >
        {!isCompact && (
          <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8E93AB] dark:text-slate-500">
            Workspace
          </p>
        )}

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                onCloseMobile();
              }}
              title={isCompact ? item.label : undefined}
              aria-label={isCompact ? item.label : undefined}
              aria-current={isActive ? 'page' : undefined}
              className={`group relative w-full flex items-center transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                isCompact
                  ? 'justify-center w-11 h-11 mx-auto rounded-xl'
                  : 'gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-semibold'
              } ${
                isActive
                  ? 'khan-nav-active text-white shadow-sm'
                  : 'text-[#2C334E] dark:text-slate-200 hover:bg-[#F4F2FF] dark:hover:bg-white/6 hover:text-[#7047E8] dark:hover:text-[#B39EFF]'
              }`}
            >
              {isActive && !isCompact && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-white/75"
                />
              )}
              <Icon
                className={`w-[18px] h-[18px] shrink-0 transition-transform duration-150 ${
                  isActive
                    ? 'text-white'
                    : 'text-[#686E87] dark:text-slate-400 group-hover:text-[#7047E8] dark:group-hover:text-[#B39EFF] group-hover:scale-105'
                }`}
                strokeWidth={isActive ? 2.25 : 2}
              />
              {!isCompact && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Bottom Utility Section */}
      <div
        className={`relative z-10 shrink-0 border-t border-[#F1EFF9] dark:border-[#202740] ${
          isCompact ? 'px-2.5 py-3.5 space-y-2.5' : 'px-3 pt-3.5 pb-4 space-y-3'
        }`}
      >
        {/* Compact Customized Go Premium Card */}
        {isCompact ? (
          <button
            type="button"
            onClick={onOpenUpgrade}
            title="Go Premium — Unlock higher limits"
            aria-label="Go Premium"
            className="mx-auto w-11 h-11 rounded-xl bg-gradient-to-br from-[#FFF9EB] to-[#F3EEFF] dark:from-[#2C2444] dark:to-[#1F1D3A] border border-[#EADFFA] dark:border-[#3D3360] hover:border-[#7047E8]/50 flex items-center justify-center shadow-sm transition-all hover:-translate-y-0.5 cursor-pointer"
          >
            <CrownIcon className="w-6 h-5" />
          </button>
        ) : (
          <div className="group rounded-xl bg-gradient-to-br from-[#FFFDF7] via-[#FAF6FF] to-[#F0ECFF] dark:from-[#241F3E] dark:via-[#1F1D38] dark:to-[#1B1D36] border border-[#E5DDFB] dark:border-[#372F5A] p-3 shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#FFF2D1] dark:bg-[#F59E0B]/18 ring-1 ring-[#F4D382]/70 dark:ring-[#F59E0B]/30 flex items-center justify-center shrink-0">
                <CrownIcon className="w-5 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-[13px] font-bold text-[#18213D] dark:text-white leading-tight truncate">
                    Go Premium
                  </h3>
                  <span className="px-1.5 py-[1px] rounded text-[9px] font-extrabold uppercase tracking-wide bg-[#7047E8]/12 text-[#7047E8] dark:bg-[#A992FF]/20 dark:text-[#C8B9FF] shrink-0">
                    Pro
                  </span>
                </div>
                <p className="text-[10.5px] text-[#5E647D] dark:text-slate-300 leading-tight mt-0.5 truncate">
                  Higher batch limits &amp; priority
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenUpgrade}
              className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-[11.5px] font-semibold text-white khan-gradient-btn cursor-pointer whitespace-nowrap"
            >
              <span>Upgrade Now</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
            </button>
          </div>
        )}

        {/* Theme Switcher */}
        {isCompact ? (
          <button
            type="button"
            onClick={() => onThemeChange(theme === 'light' ? 'dark' : 'light')}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            className="mx-auto w-11 h-9 rounded-xl bg-[#F4F3FA] dark:bg-[#1E243D] border border-[#E7E5F4] dark:border-[#2C3454] text-[#5B6075] dark:text-slate-200 hover:text-[#7047E8] dark:hover:text-[#BBA7FF] flex items-center justify-center transition-colors cursor-pointer"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F4F3FA] dark:bg-[#1D233C] border border-[#E8E6F4] dark:border-[#2A3252]">
            <button
              type="button"
              onClick={() => onThemeChange('light')}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11.5px] font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                theme === 'light'
                  ? 'bg-white text-[#7047E8] shadow-xs ring-1 ring-[#DFD9FF]'
                  : 'text-[#6D728A] hover:text-[#18213D] dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Light</span>
            </button>
            <button
              type="button"
              onClick={() => onThemeChange('dark')}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11.5px] font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                theme === 'dark'
                  ? 'bg-[#2C3258] text-white shadow-xs ring-1 ring-[#7047E8]/50'
                  : 'text-[#6D728A] hover:text-[#18213D] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Dark</span>
            </button>
          </div>
        )}

        {/* Watch Intro & Compact Brand Footer */}
        {isCompact ? (
          <button
            type="button"
            onClick={() => {
              onWatchIntro();
              onCloseMobile();
            }}
            title="Watch Intro"
            aria-label="Watch Intro"
            className="mx-auto w-11 h-9 rounded-xl text-[#7047E8] dark:text-[#C4B5FD] hover:bg-[#EFEAFF] dark:hover:bg-[#292352] flex items-center justify-center transition-colors cursor-pointer"
          >
            <PlayCircle className="w-4 h-4" />
          </button>
        ) : (
          <div className="pt-0.5 text-center space-y-1.5">
            <button
              type="button"
              onClick={() => {
                onWatchIntro();
                onCloseMobile();
              }}
              className="mx-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#7047E8] dark:text-[#C4B5FD] hover:bg-[#EFEAFF] dark:hover:bg-[#292352] transition-colors cursor-pointer"
            >
              <PlayCircle className="w-3.5 h-3.5" />
              <span>Watch Intro</span>
            </button>
            <p className="text-[10.5px] text-[#777B91] dark:text-slate-400 leading-tight">
              <span className="font-semibold text-[#3C425E] dark:text-slate-300">Khan Downloaders</span>{' '}
              · © 2026
            </p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={`hidden lg:block shrink-0 h-screen sticky top-0 z-30 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[72px]' : 'w-[236px]'
        }`}
      >
        {renderContent(collapsed)}
      </aside>

      {/* Mobile slide-over drawer (always expanded) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#18213D]/40 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[256px] max-w-[82vw] h-full shadow-2xl">
            {renderContent(false)}
          </aside>
        </div>
      )}
    </>
  );
}
