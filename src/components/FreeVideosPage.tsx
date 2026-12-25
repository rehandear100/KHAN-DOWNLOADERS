import { useRef, useState } from 'react';
import {
  Download,
  Play,
  Pause,
  Search,
  Sparkles,
  Film,
  ExternalLink,
} from 'lucide-react';

export interface FreeVideoItem {
  id: string;
  title: string;
  category: 'Nature' | 'Animation' | 'Short Clip';
  license: string;
  author: string;
  format: 'MP4';
  quality: string;
  sizeLabel: string;
  videoUrl: string;
  posterUrl?: string;
  isLocal?: boolean;
  fileName: string;
  description: string;
}

export const FREE_VIDEO_LIBRARY: FreeVideoItem[] = [
  {
    id: 'niagara-falls-canada',
    title: 'Niagara Falls, Canada',
    category: 'Nature',
    license: 'CC BY-SA 4.0',
    author: 'GolhaMedia (Wikimedia Commons)',
    format: 'MP4',
    quality: '720p HD',
    sizeLabel: '5.3 MB',
    videoUrl: '/assets/canada_nature_preview.mp4',
    posterUrl: '/assets/canada_nature_poster.jpg',
    isLocal: true,
    fileName: 'Niagara_Falls_Canada_720p.mp4',
    description: 'Scenic waterfall footage with mist and rainbow captured at Niagara Falls, Canada.',
  },
  {
    id: 'sintel-trailer',
    title: 'Sintel Animated Trailer',
    category: 'Animation',
    license: 'CC BY 3.0',
    author: 'Blender Foundation',
    format: 'MP4',
    quality: 'HD',
    sizeLabel: '4.2 MB',
    videoUrl: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
    fileName: 'Sintel_Trailer.mp4',
    description: 'Open-movie fantasy trailer ready for instant preview, inspection, and direct MP4 download.',
  },
  {
    id: 'big-buck-bunny',
    title: 'Big Buck Bunny Trailer',
    category: 'Animation',
    license: 'CC BY 3.0',
    author: 'Blender Foundation',
    format: 'MP4',
    quality: 'HD',
    sizeLabel: '10.5 MB',
    videoUrl: 'https://media.w3.org/2010/05/bunny/trailer.mp4',
    fileName: 'Big_Buck_Bunny_Trailer.mp4',
    description: 'Classic open-source animated short trailer hosted by W3C for free testing and playback.',
  },
  {
    id: 'blooming-flower-cc0',
    title: 'Blooming Flower Close-Up',
    category: 'Nature',
    license: 'CC0 Public Domain',
    author: 'MDN Open Media',
    format: 'MP4',
    quality: 'SD',
    sizeLabel: '1.1 MB',
    videoUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    fileName: 'Blooming_Flower_CC0.mp4',
    description: 'Clean public-domain nature clip ideal for quick video download and editing tests.',
  },
  {
    id: 'friday-clip-cc0',
    title: 'Friday Quick Loop',
    category: 'Short Clip',
    license: 'CC0 Public Domain',
    author: 'MDN Open Media',
    format: 'MP4',
    quality: 'SD',
    sizeLabel: '503 KB',
    videoUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4',
    fileName: 'Friday_Quick_Loop_CC0.mp4',
    description: 'Lightweight public-domain clip that downloads in under a second.',
  },
];

interface FreeVideosPageProps {
  onInspectUrl: (url: string) => void;
  onToast: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
}

function FreeVideoCard({
  item,
  onInspectUrl,
  onToast,
}: {
  item: FreeVideoItem;
  onInspectUrl: (url: string) => void;
  onToast: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {
        vid.muted = true;
        vid.play().catch(() => {});
      });
    } else {
      vid.pause();
    }
  };

  const handleDirectDownload = () => {
    if (item.isLocal) {
      const a = document.createElement('a');
      a.href = item.videoUrl;
      a.download = item.fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      onToast('success', 'Download Started', `${item.fileName} is saving to your device.`);
      return;
    }
    onInspectUrl(item.videoUrl);
  };

  return (
    <article className="rounded-[22px] bg-white dark:bg-[#191F36] border border-[#EAE8F5] dark:border-[#272E4C] overflow-hidden khan-shadow-soft flex flex-col">
      <div className="relative aspect-video bg-[#0F1323] overflow-hidden group">
        <video
          ref={videoRef}
          src={item.videoUrl}
          poster={item.posterUrl}
          preload="metadata"
          playsInline
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          className="w-full h-full object-cover"
        />

        {/* Center Play / Pause button */}
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? `Pause ${item.title}` : `Play ${item.title}`}
          className={`absolute inset-0 flex items-center justify-center transition-opacity cursor-pointer ${
            playing ? 'opacity-0 group-hover:opacity-100 bg-black/15' : 'opacity-100 bg-black/25'
          }`}
        >
          <span className="w-12 h-12 rounded-full bg-[#18213D]/80 hover:bg-[#7047E8] text-white border border-white/75 flex items-center justify-center shadow-lg transition-colors">
            {playing ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
          </span>
        </button>

        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 pointer-events-none">
          <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10.5px] font-bold">
            {item.quality}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-black/60 text-white text-[10.5px] font-semibold backdrop-blur-sm">
            {item.license}
          </span>
        </div>
      </div>

      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-[15px] font-bold text-[#18213D] dark:text-white leading-snug">
              {item.title}
            </h3>
            <span className="px-2 py-0.5 rounded-md bg-[#F0ECFF] dark:bg-[#2F2859] text-[#5B35D6] dark:text-[#C4B5FD] text-[10.5px] font-bold shrink-0">
              {item.format}
            </span>
          </div>
          <p className="text-xs text-[#666B82] dark:text-slate-300 mt-1 leading-relaxed">
            {item.description}
          </p>
          <p className="text-[11px] text-[#777B91] dark:text-slate-400 mt-1.5">
            {item.author} · <span className="tabular-nums font-semibold">{item.sizeLabel}</span>
          </p>
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-[#F0EFF8] dark:border-[#272F4C]">
          <button
            type="button"
            onClick={handleDirectDownload}
            className="flex-1 h-10 px-3.5 rounded-xl text-xs font-semibold text-white khan-gradient-btn inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{item.isLocal ? 'Download MP4' : 'Open & Download'}</span>
          </button>

          {item.isLocal ? (
            <a
              href={item.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${item.title} in new tab`}
              className="h-10 w-10 rounded-xl border border-[#DFDDF0] dark:border-[#2F3758] text-[#5B6075] dark:text-slate-300 hover:border-[#7047E8]/55 hover:text-[#7047E8] flex items-center justify-center shrink-0 transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => onInspectUrl(item.videoUrl)}
              aria-label={`Inspect ${item.title} in Downloader`}
              className="h-10 w-10 rounded-xl border border-[#DFDDF0] dark:border-[#2F3758] text-[#5B6075] dark:text-slate-300 hover:border-[#7047E8]/55 hover:text-[#7047E8] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function FreeVideosPage({ onInspectUrl, onToast }: FreeVideosPageProps) {
  const [category, setCategory] = useState<'All' | 'Nature' | 'Animation' | 'Short Clip'>('All');
  const [query, setQuery] = useState('');

  const filtered = FREE_VIDEO_LIBRARY.filter((item) => {
    const matchCat = category === 'All' || item.category === category;
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.author.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  return (
    <div className="space-y-4">
      <section className="rounded-[22px] bg-white dark:bg-[#191F36] border border-[#EAE8F5] dark:border-[#272E4C] p-5 sm:p-6 khan-shadow-soft">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7047E8] dark:text-[#BBA7FF] mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Copyright-Free &amp; Open-Licensed</span>
            </div>
            <h1 className="text-[22px] sm:text-[26px] font-extrabold text-[#18213D] dark:text-white font-display leading-tight">
              Free Videos Library
            </h1>
            <p className="text-sm text-[#666B82] dark:text-slate-300 mt-1 max-w-2xl">
              Preview real MP4 videos right here and download them in one click—every clip is open-licensed and ready to save.
            </p>
          </div>

          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-4 h-4 text-[#777B91] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter free videos..."
              aria-label="Filter free videos"
              className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#E2E0F0] dark:border-[#2D3554] text-sm text-[#18213D] dark:text-white placeholder:text-[#777B91] focus:outline-none focus:border-[#7047E8]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 mt-4">
          {(['All', 'Nature', 'Animation', 'Short Clip'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                category === cat
                  ? 'bg-[#7047E8] text-white shadow-xs'
                  : 'bg-[#F4F3FA] dark:bg-[#14192C] text-[#5B6075] dark:text-slate-300 hover:bg-[#EAE5FF] dark:hover:bg-[#232947]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="rounded-[22px] bg-white dark:bg-[#191F36] border border-[#EAE8F5] dark:border-[#272E4C] p-10 text-center khan-shadow-soft">
          <Film className="w-10 h-10 text-[#A58CFF] mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#18213D] dark:text-white">
            No matching videos found
          </p>
          <p className="text-xs text-[#777B91] dark:text-slate-400 mt-1">
            Try clearing your search filter or picking another category.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <FreeVideoCard
              key={item.id}
              item={item}
              onInspectUrl={onInspectUrl}
              onToast={onToast}
            />
          ))}
        </div>
      )}
    </div>
  );
}
