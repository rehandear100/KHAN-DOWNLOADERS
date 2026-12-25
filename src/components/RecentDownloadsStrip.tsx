import { useState } from 'react';
import { History, ArrowRight, Download, ExternalLink, Film } from 'lucide-react';
import type { DownloadHistoryItem, PageId } from '../types/khan.ts';
import { formatRelativeTime } from './Header.tsx';

function RecentThumb({ src, alt }: { src?: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <Film className="w-5 h-5 text-[#7047E8] dark:text-[#BBA7FF]" />;
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className="w-full h-full object-cover"
      onError={() => setFailed(true)}
    />
  );
}

interface RecentDownloadsStripProps {
  items: DownloadHistoryItem[];
  onNavigate: (page: PageId) => void;
  onRedownload: (item: DownloadHistoryItem) => void;
  onInspectUrl: (url: string) => void;
}

export function RecentDownloadsStrip({
  items,
  onNavigate,
  onRedownload,
  onInspectUrl,
}: RecentDownloadsStripProps) {
  const recent = items.slice(0, 3);

  return (
    <section className="rounded-[22px] bg-white dark:bg-[#191F36] border border-[#EAE8F5] dark:border-[#272E4C] p-4 sm:p-5 khan-shadow-soft">
      <div className="flex items-center justify-between gap-3 mb-3.5">
        <div className="flex items-center gap-2 min-w-0">
          <History className="w-5 h-5 text-[#7047E8] dark:text-[#A58CFF] shrink-0" />
          <h2 className="text-[16px] font-bold text-[#18213D] dark:text-white truncate">
            Recent Downloads
          </h2>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('history')}
          className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#5A3AE0] dark:text-[#B4A0FF] hover:underline cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>View All</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>
      </div>

      {recent.length === 0 ? (
        <div className="py-6 px-4 text-center rounded-2xl bg-[#F8F8FF] dark:bg-[#14192C] border border-dashed border-[#DCD8F2] dark:border-[#2D3554]">
          <p className="text-sm font-medium text-[#5B6075] dark:text-slate-300 text-pretty">
            No downloads yet. Paste a direct media link above to get started.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {recent.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-[#FBFBFF] dark:bg-[#14192C] border border-[#EAE8F5] dark:border-[#262E4B] hover:border-[#C5B8FF] dark:hover:border-[#493D8C] transition-colors min-w-0"
            >
              <button
                type="button"
                onClick={() => onInspectUrl(item.sourceUrl)}
                className="w-20 h-14 rounded-xl overflow-hidden bg-[#E9E6FA] dark:bg-[#232947] shrink-0 cursor-pointer flex items-center justify-center"
                title={`Inspect ${item.title}`}
              >
                <RecentThumb src={item.thumbnailUrl} alt={item.title} />
              </button>

              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-bold text-[#18213D] dark:text-white truncate">
                  {item.fileName}
                </p>
                <p className="text-[11.5px] text-[#777B91] dark:text-slate-400 mt-0.5 truncate tabular-nums">
                  {item.sizeLabel} · {formatRelativeTime(item.createdAt)}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  item.canRedownload ? onRedownload(item) : onInspectUrl(item.sourceUrl)
                }
                aria-label={item.canRedownload ? `Download ${item.fileName}` : `Inspect ${item.fileName}`}
                title={item.canRedownload ? 'Re-download file' : 'Inspect link'}
                className="w-9 h-9 rounded-full bg-[#EFEAFF] dark:bg-[#292352] text-[#7047E8] dark:text-[#C4B5FD] hover:bg-[#7047E8] hover:text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                {item.canRedownload ? (
                  <Download className="w-4 h-4" />
                ) : (
                  <ExternalLink className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
