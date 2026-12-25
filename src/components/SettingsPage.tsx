import { useState } from 'react';
import {
  User,
  Palette,
  SlidersHorizontal,
  Shield,
  Save,
  Sun,
  Moon,
  Download,
  LogIn,
} from 'lucide-react';
import type { DownloadHistoryItem, PageId, UserProfile, UserSettings } from '../types/khan.ts';

interface SettingsPageProps {
  settings: UserSettings;
  user: UserProfile | null;
  historyItems: DownloadHistoryItem[];
  onSaveSettings: (patch: Partial<UserSettings>) => Promise<void>;
  onClearHistory: () => void;
  onNavigate: (page: PageId) => void;
  onToast: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
}

export function SettingsPage({
  settings,
  user,
  historyItems,
  onSaveSettings,
  onClearHistory,
  onNavigate,
  onToast,
}: SettingsPageProps) {
  const [draft, setDraft] = useState<UserSettings>(settings);
  const [saving, setSaving] = useState(false);

  const [avatarFailed, setAvatarFailed] = useState(false);

  const initials = (user ? user.name : draft.displayName)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'K';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings(draft);
      onToast('success', 'Settings Saved', 'Your preferences have been updated.');
    } catch (err) {
      onToast('error', 'Save Failed', err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportHistory = () => {
    const blob = new Blob([JSON.stringify(historyItems, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `khan-downloader-history-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    onToast('success', 'Exported', 'Download history exported as JSON.');
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#18213D] dark:text-white tracking-tight font-display">
            Settings
          </h1>
          <p className="text-sm text-[#777B91] dark:text-slate-400 mt-0.5">
            Personalize appearance, download defaults, privacy, and account preferences.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="h-11 px-6 rounded-xl text-sm font-semibold text-white khan-gradient-btn disabled:opacity-55 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </div>

      {/* Profile & Account */}
      <section className="rounded-[22px] bg-white dark:bg-[#191F36] border border-[#EAE8F5] dark:border-[#272E4C] p-5 sm:p-6 khan-shadow-soft space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <User className="w-5 h-5 text-[#7047E8]" />
            <h2 className="text-base font-bold text-[#18213D] dark:text-white">
              Profile & Account
            </h2>
          </div>
          {!user && (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7047E8] dark:text-[#BBA7FF] hover:underline cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In or Register</span>
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          {!avatarFailed && draft.avatarUrl ? (
            <img
              src={draft.avatarUrl}
              alt={draft.displayName}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-16 h-16 rounded-2xl object-cover border border-[#E5E3F2] dark:border-[#2C3454] shrink-0"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-[#7047E8] text-white text-xl font-bold flex items-center justify-center shrink-0">
              {initials}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 w-full">
            <div>
              <label className="block text-xs font-semibold text-[#5B6075] dark:text-slate-300 mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                value={draft.displayName}
                onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
                className="w-full h-10 px-3.5 rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#E2E0F0] dark:border-[#2D3554] text-sm text-[#18213D] dark:text-white focus:outline-none focus:border-[#7047E8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5B6075] dark:text-slate-300 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={user ? user.email : draft.email}
                disabled={Boolean(user)}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                className="w-full h-10 px-3.5 rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#E2E0F0] dark:border-[#2D3554] text-sm text-[#18213D] dark:text-white disabled:opacity-65 focus:outline-none focus:border-[#7047E8]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Appearance & Language */}
      <section className="rounded-[22px] bg-white dark:bg-[#191F36] border border-[#EAE8F5] dark:border-[#272E4C] p-5 sm:p-6 khan-shadow-soft space-y-4">
        <div className="flex items-center gap-2.5">
          <Palette className="w-5 h-5 text-[#7047E8]" />
          <h2 className="text-base font-bold text-[#18213D] dark:text-white">
            Appearance & Language
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#5B6075] dark:text-slate-300 mb-2">
              Theme
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setDraft({ ...draft, theme: 'light' });
                  void onSaveSettings({ theme: 'light' });
                }}
                className={`h-11 rounded-xl border inline-flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer ${
                  draft.theme === 'light'
                    ? 'border-[#7047E8] bg-[#F5F2FF] text-[#7047E8]'
                    : 'border-[#E2E0F0] dark:border-[#2D3554] text-[#5B6075] dark:text-slate-300'
                }`}
              >
                <Sun className="w-4 h-4" />
                <span>Light Mode</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft({ ...draft, theme: 'dark' });
                  void onSaveSettings({ theme: 'dark' });
                }}
                className={`h-11 rounded-xl border inline-flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer ${
                  draft.theme === 'dark'
                    ? 'border-[#7047E8] bg-[#26204A] text-white'
                    : 'border-[#E2E0F0] dark:border-[#2D3554] text-[#5B6075] dark:text-slate-300'
                }`}
              >
                <Moon className="w-4 h-4" />
                <span>Dark Mode</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5B6075] dark:text-slate-300 mb-2">
              Interface Language
            </label>
            <select
              value={draft.language}
              onChange={(e) => setDraft({ ...draft, language: e.target.value as UserSettings['language'] })}
              className="w-full h-11 px-3.5 rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#E2E0F0] dark:border-[#2D3554] text-sm text-[#18213D] dark:text-white focus:outline-none focus:border-[#7047E8]"
            >
              <option value="en">English (Default)</option>
              <option value="ur">Urdu (اردو)</option>
              <option value="ar">Arabic (العربية)</option>
              <option value="es">Español</option>
              <option value="fr">Français</option>
            </select>
          </div>
        </div>
      </section>

      {/* Download Defaults */}
      <section className="rounded-[22px] bg-white dark:bg-[#191F36] border border-[#EAE8F5] dark:border-[#272E4C] p-5 sm:p-6 khan-shadow-soft space-y-4">
        <div className="flex items-center gap-2.5">
          <SlidersHorizontal className="w-5 h-5 text-[#7047E8]" />
          <h2 className="text-base font-bold text-[#18213D] dark:text-white">
            Download Preferences
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#5B6075] dark:text-slate-300 mb-1.5">
              Preferred Video Quality
            </label>
            <select
              value={draft.defaultQuality}
              onChange={(e) =>
                setDraft({ ...draft, defaultQuality: e.target.value as UserSettings['defaultQuality'] })
              }
              className="w-full h-10 px-3.5 rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#E2E0F0] dark:border-[#2D3554] text-sm text-[#18213D] dark:text-white focus:outline-none focus:border-[#7047E8]"
            >
              <option value="best">Best Available</option>
              <option value="1080p">1080p HD</option>
              <option value="720p">720p HD</option>
              <option value="480p">480p</option>
              <option value="360p">360p</option>
              <option value="mp3">Audio Only (MP3)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5B6075] dark:text-slate-300 mb-1.5">
              Preferred Format
            </label>
            <select
              value={draft.defaultFormat}
              onChange={(e) =>
                setDraft({ ...draft, defaultFormat: e.target.value as UserSettings['defaultFormat'] })
              }
              className="w-full h-10 px-3.5 rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#E2E0F0] dark:border-[#2D3554] text-sm text-[#18213D] dark:text-white focus:outline-none focus:border-[#7047E8]"
            >
              <option value="MP4">MP4 Video</option>
              <option value="WEBM">WEBM Video</option>
              <option value="MP3">MP3 Audio</option>
              <option value="M4A">M4A Audio</option>
            </select>
          </div>
        </div>

        <div className="space-y-3 pt-2">
          {[
            {
              key: 'autoDetectOnPaste' as const,
              title: 'Auto-detect media on paste',
              desc: 'Automatically inspect URLs as soon as you paste them into the downloader.',
            },
            {
              key: 'saveHistory' as const,
              title: 'Save download history',
              desc: 'Keep a searchable log of completed downloads and inspected links.',
            },
            {
              key: 'confirmBeforeClear' as const,
              title: 'Confirm before clearing history',
              desc: 'Ask for confirmation before deleting all history items.',
            },
          ].map((opt) => (
            <label
              key={opt.key}
              className="flex items-start justify-between gap-4 p-3 rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#ECEAF6] dark:border-[#272F4C] cursor-pointer"
            >
              <div>
                <p className="text-sm font-semibold text-[#18213D] dark:text-white">{opt.title}</p>
                <p className="text-xs text-[#777B91] dark:text-slate-400 mt-0.5">{opt.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={draft[opt.key]}
                onChange={(e) => setDraft({ ...draft, [opt.key]: e.target.checked })}
                className="w-5 h-5 accent-[#7047E8] mt-1 shrink-0 cursor-pointer"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Privacy & Security */}
      <section className="rounded-[22px] bg-white dark:bg-[#191F36] border border-[#EAE8F5] dark:border-[#272E4C] p-5 sm:p-6 khan-shadow-soft space-y-4">
        <div className="flex items-center gap-2.5">
          <Shield className="w-5 h-5 text-[#7047E8]" />
          <h2 className="text-base font-bold text-[#18213D] dark:text-white">
            Privacy & Security
          </h2>
        </div>

        <p className="text-xs text-[#5B6075] dark:text-slate-300 leading-relaxed">
          All outbound URL checks validate schemes, resolve DNS records, and block private/internal networks. Authentication tokens are held in memory during your session.
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportHistory}
            className="px-4 py-2 rounded-xl bg-[#F4F2FC] dark:bg-[#232947] text-xs font-semibold text-[#5A3AE0] dark:text-[#C4B5FD] hover:bg-[#EAE5FF] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export History (JSON)</span>
          </button>
          <button
            type="button"
            onClick={onClearHistory}
            className="px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-900/60 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
          >
            Clear All History
          </button>
        </div>
      </section>
    </form>
  );
}
