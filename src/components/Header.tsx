import { useEffect, useRef, useState } from 'react';
import {
  Search,
  Bell,
  ChevronDown,
  Menu,
  CheckCheck,
  Trash2,
  User,
  LogIn,
  UserPlus,
  Settings,
  LogOut,
} from 'lucide-react';
import type { NotificationItem, PageId, UserProfile } from '../types/khan.ts';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: (q: string) => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onDeleteNotification: (id: string) => void;
  user: UserProfile | null;
  displayName: string;
  avatarUrl: string;
  onNavigate: (page: PageId) => void;
  onLogout: () => void;
  onOpenMobileMenu: () => void;
}

export function Header({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  notifications,
  onMarkAllRead,
  onDeleteNotification,
  user,
  displayName,
  avatarUrl,
  onNavigate,
  onLogout,
  onOpenMobileMenu,
}: HeaderProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeName = user ? user.name : displayName;
  const initials = activeName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'K';

  useEffect(() => {
    setAvatarFailed(false);
  }, [avatarUrl]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-20 w-full bg-[#F8F8FF]/92 dark:bg-[#0F1323]/92 backdrop-blur-md border-b border-transparent">
      <div className="w-full max-w-[1380px] mx-auto flex items-center justify-between gap-2.5 sm:gap-4 px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0 max-w-xl">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden w-10 h-10 rounded-xl bg-white dark:bg-[#191F36] border border-[#E5E3F2] dark:border-[#28304F] text-[#18213D] dark:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSearchSubmit(searchQuery);
            }}
            className="relative flex-1 min-w-0"
          >
            <Search className="w-4 h-4 text-[#777B91] absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search videos or paste link..."
              aria-label="Search for videos or paste a link"
              className="w-full h-10 sm:h-11 pl-10 sm:pl-11 pr-3.5 sm:pr-4 rounded-full bg-white dark:bg-[#191F36] border border-[#E5E3F2] dark:border-[#28304F] text-[13.5px] sm:text-[14px] text-[#18213D] dark:text-white placeholder:text-[#777B91] dark:placeholder:text-slate-400 focus:outline-none focus:border-[#7047E8] focus:ring-2 focus:ring-[#7047E8]/20 transition-all khan-shadow-soft"
            />
          </form>
        </div>

        <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((v) => !v);
              setProfileOpen(false);
            }}
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative w-10 h-10 rounded-full flex items-center justify-center bg-white dark:bg-[#191F36] border border-[#E5E3F2] dark:border-[#28304F] text-[#18213D] dark:text-slate-200 hover:border-[#7047E8]/50 transition-colors cursor-pointer"
          >
            <Bell className="w-[19px] h-[19px]" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EF4444] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="fixed inset-x-3 top-[68px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2.5 sm:w-96 max-h-[75vh] flex flex-col rounded-2xl bg-white dark:bg-[#191F36] border border-[#E5E3F2] dark:border-[#28304F] shadow-xl overflow-hidden z-40">
              <div className="flex items-center justify-between px-4 py-3 border-b border-[#EFEFF8] dark:border-[#28304F]">
                <h3 className="text-sm font-bold text-[#18213D] dark:text-white">
                  Notifications
                </h3>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#7047E8] dark:text-[#A58CFF] hover:underline cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto khan-scrollbar divide-y divide-[#F2F1FA] dark:divide-[#252D4A]">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#777B91] dark:text-slate-400">
                    No notifications yet.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3.5 flex items-start gap-3 transition-colors ${
                        !n.read
                          ? 'bg-[#F8F6FF] dark:bg-[#212746]'
                          : 'bg-white dark:bg-[#191F36]'
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-[#18213D] dark:text-white">
                          {n.title}
                        </p>
                        <p className="text-[11.5px] text-[#5E637A] dark:text-slate-300 mt-0.5 leading-relaxed">
                          {n.message}
                        </p>
                        <p className="text-[10.5px] text-[#777B91] dark:text-slate-400 mt-1 tabular-nums">
                          {formatRelativeTime(n.createdAt)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteNotification(n.id)}
                        aria-label="Delete notification"
                        className="p-1 text-[#777B91] hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/20 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((v) => !v);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2 sm:gap-2.5 pl-1 pr-2 sm:pr-2.5 py-1 rounded-full bg-white dark:bg-[#191F36] border border-[#E5E3F2] dark:border-[#28304F] hover:border-[#7047E8]/45 transition-colors cursor-pointer"
          >
            {!avatarFailed && avatarUrl ? (
              <img
                src={avatarUrl}
                alt={activeName}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover bg-[#DCD5FF] shrink-0"
                onError={() => setAvatarFailed(true)}
              />
            ) : (
              <span className="w-8 h-8 rounded-full bg-[#7047E8] text-white text-xs font-bold flex items-center justify-center shrink-0">
                {initials}
              </span>
            )}
            <span className="hidden md:inline text-[13.5px] font-semibold text-[#18213D] dark:text-white whitespace-nowrap max-w-[130px] truncate">
              {activeName}
            </span>
            <ChevronDown className="w-4 h-4 text-[#777B91] shrink-0" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2.5 w-60 rounded-2xl bg-white dark:bg-[#191F36] border border-[#E5E3F2] dark:border-[#28304F] shadow-xl overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-[#EFEFF8] dark:border-[#28304F]">
                <p className="text-sm font-bold text-[#18213D] dark:text-white truncate">
                  {user ? user.name : displayName}
                </p>
                <p className="text-xs text-[#777B91] dark:text-slate-400 truncate">
                  {user ? user.email : 'Guest workspace'}
                </p>
              </div>
              <div className="p-1.5 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('settings');
                    setProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#18213D] dark:text-slate-200 hover:bg-[#F3F1FF] dark:hover:bg-white/8 cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-[#7047E8]" />
                  <span>Settings & Profile</span>
                </button>
                {!user ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('login');
                        setProfileOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#18213D] dark:text-slate-200 hover:bg-[#F3F1FF] dark:hover:bg-white/8 cursor-pointer"
                    >
                      <LogIn className="w-4 h-4 text-[#7047E8]" />
                      <span>Sign In</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('register');
                        setProfileOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#18213D] dark:text-slate-200 hover:bg-[#F3F1FF] dark:hover:bg-white/8 cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4 text-[#3DA2FF]" />
                      <span>Create Account</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('history');
                        setProfileOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#18213D] dark:text-slate-200 hover:bg-[#F3F1FF] dark:hover:bg-white/8 cursor-pointer"
                    >
                      <User className="w-4 h-4 text-[#7047E8]" />
                      <span>My Downloads</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onLogout();
                        setProfileOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      </div>
    </header>
  );
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const secs = Math.max(1, Math.floor(diffMs / 1000));
  if (secs < 60) return 'Just now';
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}
