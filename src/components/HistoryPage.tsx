import { useMemo, useState } from 'react';
import {
  Search,
  Trash2,
  Download,
  ExternalLink,
  History,
  CheckCircle2,
  XCircle,
  Ban,
  Info,
  Film,
  ArrowUpDown,
} from 'lucide-react';
import type { DownloadHistoryItem, DownloadStatus, PageId, PlatformId } from '../types/khan.ts';
import { PlatformIcon } from './BrandAssets.tsx';
import { formatRelativeTime } from './Header.tsx';

function HistoryThumb({ src, alt, className = 'w-14 h-9' }: { src?: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`${className} rounded-lg overflow-hidden bg-[#EAE7FA] dark:bg-[#232947] shrink-0 flex items-center justify-center`}>
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <Film className="w-4 h-4 text-[#7047E8] dark:text-[#BBA7FF]" />
      )}
    </div>
  );
}

interface HistoryPageProps {
  items: DownloadHistoryItem[];
  initialSearch?: string;
  confirmBeforeClear: boolean;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
  onRedownload: (item: DownloadHistoryItem) => void;
  onInspectUrl: (url: string) => void;
  onNavigate: (page: PageId) => void;
}

const STATUS_META: Record<
  DownloadStatus,
  { label: string; colorClass: string; icon: typeof CheckCircle2 }
> = {
  completed: {
    label: 'Completed',
    colorClass: 'text-emerald-600 dark:text-emerald-400',
    icon: CheckCircle2,
  },
  failed: {
    label: 'Failed',
    colorClass: 'text-rose-600 dark:text-rose-400',
    icon: XCircle,
  },
  cancelled: {
    label: 'Cancelled',
    colorClass: 'text-amber-600 dark:text-amber-400',
    icon: Ban,
  },
  metadata_only: {
    label: 'Inspected',
    colorClass: 'text-[#7047E8] dark:text-[#A58CFF]',
    icon: Info,
  },
};

export function HistoryPage({
  items,
  initialSearch = '',
  confirmBeforeClear,
  onDeleteItem,
  onClearAll,
  onRedownload,
  onInspectUrl,
  onNavigate,
}: HistoryPageProps) {
  const [query, setQuery] = useState(initialSearch);
  const [platformFilter, setPlatformFilter] = useState<PlatformId | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<DownloadStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'largest' | 'name'>('newest');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const uniquePlatforms = useMemo(() => {
    const set = new Set<PlatformId>();
    items.forEach((i) => set.add(i.platform));
    return Array.from(set);
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((item) => {
      if (platformFilter !== 'all' && item.platform !== platformFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (q) {
        const hay = `${item.fileName} ${item.title} ${item.platformName} ${item.format} ${item.sourceUrl}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === 'largest') {
        return (b.sizeBytes || 0) - (a.sizeBytes || 0);
      }
      if (sortBy === 'name') {
        return a.fileName.localeCompare(b.fileName);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [items, query, platformFilter, statusFilter, sortBy]);

  const handleClearClick = () => {
    if (confirmBeforeClear) {
      setConfirmClearOpen(true);
    } else {
      onClearAll();
    }
  };

  return (
    <div className="space-y-5">
      {/* Page Title & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#18213D] dark:text-white tracking-tight font-display">
            Download History
          </h1>
          <p className="text-sm text-[#777B91] dark:text-slate-400 mt-0.5 tabular-nums">
            {items.length} saved record{items.length === 1 ? '' : 's'} · Re-download authorized streams or clean up anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {items.length > 0 && !confirmClearOpen && (
            <button
              type="button"
              onClick={handleClearClick}
              className="h-10 px-4 rounded-xl bg-white dark:bg-[#191F36] border border-[#E5E3F2] dark:border-[#2C3454] text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>Clear History</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('downloader')}
            className="h-10 px-4 rounded-xl text-xs font-semibold text-white khan-gradient-btn inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>New Download</span>
          </button>
        </div>
      </div>

      {confirmClearOpen && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm font-medium text-rose-800 dark:text-rose-200">
            Are you sure you want to permanently clear all {items.length} history records?
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmClearOpen(false)}
              className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#191F36] border border-[#E5E3F2] dark:border-[#2C3454] text-xs font-semibold text-[#18213D] dark:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onClearAll();
                setConfirmClearOpen(false);
              }}
              className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
            >
              Confirm Clear
            </button>
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <section className="rounded-[22px] bg-white dark:bg-[#191F36] border border-[#EAE8F5] dark:border-[#272E4C] p-4 sm:p-5 khan-shadow-soft space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#777B91] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by file name, platform, format, or URL..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#E3E1F0] dark:border-[#2C3454] text-sm text-[#18213D] dark:text-white placeholder:text-[#777B91] focus:outline-none focus:border-[#7047E8]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex items-center gap-2 shrink-0">
            <select
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value as PlatformId | 'all')}
              aria-label="Filter by platform"
              className="h-10 w-full lg:w-auto px-3 rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#E3E1F0] dark:border-[#2C3454] text-xs font-semibold text-[#18213D] dark:text-white focus:outline-none focus:border-[#7047E8]"
            >
              <option value="all">All Platforms</option>
              {uniquePlatforms.map((p) => (
                <option key={p} value={p}>
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as DownloadStatus | 'all')}
              aria-label="Filter by status"
              className="h-10 w-full lg:w-auto px-3 rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#E3E1F0] dark:border-[#2C3454] text-xs font-semibold text-[#18213D] dark:text-white focus:outline-none focus:border-[#7047E8]"
            >
              <option value="all">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="metadata_only">Inspected</option>
              <option value="cancelled">Cancelled</option>
              <option value="failed">Failed</option>
            </select>

            <div className="inline-flex items-center gap-1.5 h-10 w-full lg:w-auto px-3 rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#E3E1F0] dark:border-[#2C3454]">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#777B91] shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                aria-label="Sort downloads"
                className="bg-transparent w-full lg:w-auto text-xs font-semibold text-[#18213D] dark:text-white focus:outline-none"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="largest">Largest Size</option>
                <option value="name">File Name (A–Z)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Table / List */}
        {filtered.length === 0 ? (
          <div className="py-14 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#F2EEFF] dark:bg-[#26204A] text-[#7047E8] flex items-center justify-center mx-auto mb-3">
              <History className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[#18213D] dark:text-white">
              No matching records
            </h3>
            <p className="text-xs text-[#777B91] dark:text-slate-400 mt-1 max-w-sm mx-auto">
              {items.length === 0
                ? 'Your completed downloads and inspected links will appear here.'
                : 'Try adjusting your search keywords or active filters.'}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile clean stacked cards (no horizontal scroll) */}
            <div className="md:hidden divide-y divide-[#F2F1FA] dark:divide-[#242C4A]">
              {filtered.map((item) => {
                const meta = STATUS_META[item.status] || STATUS_META.completed;
                const StatusIcon = meta.icon;
                return (
                  <div key={item.id} className="py-3.5 space-y-2.5">
                    <div className="flex items-start gap-3">
                      <HistoryThumb src={item.thumbnailUrl} alt={item.title} className="w-16 h-11" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] font-bold text-[#18213D] dark:text-white truncate">
                          {item.fileName}
                        </p>
                        <p className="text-[11px] text-[#777B91] dark:text-slate-400 truncate mt-0.5">
                          {item.platformName} · {item.quality} ({item.format})
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            item.canRedownload
                              ? onRedownload(item)
                              : onInspectUrl(item.sourceUrl)
                          }
                          aria-label={item.canRedownload ? 'Re-download' : 'Open in Downloader'}
                          className="p-2 rounded-lg text-[#7047E8] dark:text-[#BBA7FF] hover:bg-[#EFEAFF] dark:hover:bg-[#2A2454] cursor-pointer"
                        >
                          {item.canRedownload ? (
                            <Download className="w-4 h-4" />
                          ) : (
                            <ExternalLink className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteItem(item.id)}
                          aria-label="Delete record"
                          className="p-2 rounded-lg text-[#777B91] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#5B6075] dark:text-slate-400 pl-[76px]">
                      <span className={`inline-flex items-center gap-1 font-semibold ${meta.colorClass}`}>
                        <StatusIcon className="w-3.5 h-3.5" />
                        <span>{meta.label}</span>
                      </span>
                      <span className="tabular-nums">
                        {item.sizeLabel} · {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Tablet & Desktop full table */}
            <div className="hidden md:block overflow-x-auto khan-scrollbar">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b border-[#ECEAF6] dark:border-[#2A3252] text-[12px] font-semibold text-[#777B91] dark:text-slate-400">
                    <th className="py-3 px-3">Media</th>
                    <th className="py-3 px-3">Platform</th>
                    <th className="py-3 px-3">Quality / Format</th>
                    <th className="py-3 px-3 text-right">Size</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F1FA] dark:divide-[#242C4A] text-[13px]">
                  {filtered.map((item) => {
                    const meta = STATUS_META[item.status] || STATUS_META.completed;
                    const StatusIcon = meta.icon;
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-[#FAF9FF] dark:hover:bg-white/[0.03] transition-colors"
                      >
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <HistoryThumb src={item.thumbnailUrl} alt={item.title} />
                            <div className="min-w-0">
                              <p className="font-bold text-[#18213D] dark:text-white truncate max-w-[240px]">
                                {item.fileName}
                              </p>
                              <p className="text-[11px] text-[#777B91] dark:text-slate-400 truncate max-w-[240px]">
                                {item.sourceUrl}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#18213D] dark:text-slate-200 whitespace-nowrap">
                            <PlatformIcon platform={item.platform} size={20} />
                            <span>{item.platformName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-[#3C425E] dark:text-slate-300 whitespace-nowrap">
                          {item.quality} · {item.format}
                        </td>
                        <td className="py-3 px-3 text-right text-xs font-medium text-[#18213D] dark:text-slate-200 tabular-nums whitespace-nowrap">
                          {item.sizeLabel}
                        </td>
                        <td className="py-3 px-3 text-xs text-[#777B91] dark:text-slate-400 tabular-nums whitespace-nowrap">
                          {formatRelativeTime(item.createdAt)}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${meta.colorClass}`}>
                            <StatusIcon className="w-3.5 h-3.5" />
                            <span>{meta.label}</span>
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                item.canRedownload
                                  ? onRedownload(item)
                                  : onInspectUrl(item.sourceUrl)
                              }
                              title={item.canRedownload ? 'Re-download' : 'Open in Downloader'}
                              className="p-2 rounded-lg text-[#7047E8] dark:text-[#BBA7FF] hover:bg-[#EFEAFF] dark:hover:bg-[#2A2454] transition-colors cursor-pointer"
                            >
                              {item.canRedownload ? (
                                <Download className="w-4 h-4" />
                              ) : (
                                <ExternalLink className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteItem(item.id)}
                              title="Delete record"
                              className="p-2 rounded-lg text-[#777B91] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
