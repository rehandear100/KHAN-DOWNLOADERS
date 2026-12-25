import { useState, useRef, useEffect } from 'react';
import {
  Link2,
  ClipboardPaste,
  Trash2,
  Search,
  Download,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  Check,
  Clock,
  X,
  Zap,
  Lightbulb,
  Sparkles,
  ExternalLink,
  AlertCircle,
  Loader2,
  Film,
  Music2,
  Image as ImageIcon,
  Settings2,
  Video,
} from 'lucide-react';
import type {
  ActiveDownloadState,
  DetectedMedia,
  MediaFormatOption,
  PageId,
  PlatformId,
} from '../types/khan.ts';
import { PlatformIcon } from './BrandAssets.tsx';
import { PreviewModal } from './PreviewModal.tsx';

const PRIMARY_PLATFORMS: { id: PlatformId | 'more'; label: string; sampleUrl?: string }[] = [
  { id: 'youtube', label: 'YouTube', sampleUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'snapchat', label: 'Snapchat' },
  { id: 'twitter', label: 'X / Twitter' },
  { id: 'pinterest', label: 'Pinterest' },
  { id: 'more', label: 'More' },
];

const MORE_PLATFORMS: { id: PlatformId; label: string; sampleUrl?: string }[] = [
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'threads', label: 'Threads' },
  { id: 'quora', label: 'Quora' },
  { id: 'vimeo', label: 'Vimeo', sampleUrl: 'https://vimeo.com/76979871' },
  { id: 'reddit', label: 'Reddit' },
  { id: 'soundcloud', label: 'SoundCloud' },
  { id: 'dailymotion', label: 'Dailymotion' },
  {
    id: 'direct',
    label: 'Direct File URL',
    sampleUrl: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
  },
];

const SHOWCASE_VIDEO = '/assets/canada_nature_preview.mp4';
const SHOWCASE_THUMB = '/assets/canada_nature_poster.jpg';

const SHOWCASE_QUALITY_ROWS = [
  { label: '1080p HD', format: 'MP4', note: 'Available on direct/authorized streams' },
  { label: '720p HD', format: 'MP4', note: 'Balanced size & clarity' },
  { label: '480p', format: 'MP4', note: 'Standard definition' },
  { label: '360p', format: 'MP4', note: 'Data saver' },
  { label: 'Audio Only', format: 'MP3', note: 'Where supported by source' },
];

function formatBytesClient(bytes: number | null): string {
  if (!bytes || bytes <= 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  let val = bytes;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

interface DownloaderWorkspaceProps {
  mode: 'dashboard' | 'downloader';
  url: string;
  onUrlChange: (url: string) => void;
  selectedPlatform: PlatformId;
  onSelectPlatform: (p: PlatformId) => void;
  detecting: boolean;
  detectError: string | null;
  detectedMedia: DetectedMedia | null;
  selectedFormatId: string | null;
  onSelectFormatId: (id: string) => void;
  onDetect: (overrideUrl?: string) => void;
  onClear: () => void;
  onDownload: (format: MediaFormatOption) => void;
  onCancelDownload: () => void;
  activeDownload: ActiveDownloadState;
  autoDetectOnPaste: boolean;
  onNavigate: (page: PageId) => void;
  onAskAi: (context: { url?: string; platform?: string; title?: string; errorContext?: string }) => void;
  onToast: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
}

export function DownloaderWorkspace({
  mode,
  url,
  onUrlChange,
  selectedPlatform,
  onSelectPlatform,
  detecting,
  detectError,
  detectedMedia,
  selectedFormatId,
  onSelectFormatId,
  onDetect,
  onClear,
  onDownload,
  onCancelDownload,
  activeDownload,
  autoDetectOnPaste,
  onNavigate,
  onAskAi,
  onToast,
}: DownloaderWorkspaceProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);
  const [showcasePlaying, setShowcasePlaying] = useState(false);
  const [showcaseMuted, setShowcaseMuted] = useState(false);
  const [videoNoticeOpen, setVideoNoticeOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const showcaseVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    setThumbFailed(false);
    setVideoNoticeOpen(false);
  }, [detectedMedia?.thumbnailUrl, detectedMedia?.detectionId]);

  // Pause inline showcase video when modal opens or a real media URL is detected
  useEffect(() => {
    if ((previewOpen || detectedMedia) && showcaseVideoRef.current) {
      showcaseVideoRef.current.pause();
      setShowcasePlaying(false);
    }
  }, [previewOpen, detectedMedia]);

  const toggleShowcasePlayback = () => {
    const vid = showcaseVideoRef.current;
    if (!vid) return;
    if (vid.paused) {
      const p = vid.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // If unmuted playback is blocked by browser policy, fall back to muted
          vid.muted = true;
          setShowcaseMuted(true);
          vid.play().catch(() => {});
        });
      }
    } else {
      vid.pause();
    }
  };

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const handlePasteClick = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        onUrlChange(text.trim());
        onToast('info', 'Link Pasted', 'URL pasted from clipboard.');
        if (autoDetectOnPaste && /^https?:\/\//i.test(text.trim())) {
          onDetect(text.trim());
        }
      } else {
        onToast('info', 'Clipboard Empty', 'Copy a video URL first, then click Paste.');
      }
    } catch {
      onToast('info', 'Manual Paste Needed', 'Browser blocked clipboard access. Press Ctrl+V / Cmd+V in the URL field.');
    }
  };

  const selectedFormat =
    detectedMedia?.formats.find((f) => f.id === selectedFormatId) ||
    detectedMedia?.formats.find((f) => f.downloadable) ||
    null;

  const isMoreActive = MORE_PLATFORMS.some((p) => p.id === selectedPlatform);
  const thumbSrc = !thumbFailed ? detectedMedia?.thumbnailUrl || SHOWCASE_THUMB : SHOWCASE_THUMB;

  return (
    <div className="space-y-4">
      {/* Main Unified Control Card (Step 1 + Step 2) */}
      <section className="rounded-[22px] bg-white dark:bg-[#191F36] border border-[#EAE8F5] dark:border-[#272E4C] p-5 sm:p-6 khan-shadow-soft space-y-5">
        {/* Step 1: Select Platform */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#7047E8] text-white text-xs font-bold flex items-center justify-center shrink-0">
                1
              </span>
              <h2 className="text-[15.5px] font-bold text-[#18213D] dark:text-white">
                Select Platform
              </h2>
            </div>
            <div className="hidden sm:flex items-center gap-2 text-xs text-[#777B91] dark:text-slate-400">
              <span>Quick test:</span>
              <button
                type="button"
                onClick={() => {
                  const directSample =
                    'https://media.w3.org/2010/05/sintel/trailer.mp4';
                  onSelectPlatform('direct');
                  onUrlChange(directSample);
                  onDetect(directSample);
                }}
                className="font-semibold text-[#7047E8] dark:text-[#A58CFF] hover:underline cursor-pointer"
              >
                Sample Direct MP4
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  const ytSample = 'https://www.youtube.com/watch?v=aqz-KE-bpKQ';
                  onSelectPlatform('youtube');
                  onUrlChange(ytSample);
                  onDetect(ytSample);
                }}
                className="font-semibold text-[#7047E8] dark:text-[#A58CFF] hover:underline cursor-pointer"
              >
                Sample YouTube Metadata
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 sm:gap-2.5">
            {PRIMARY_PLATFORMS.map((plat) => {
              const isMore = plat.id === 'more';
              const active = isMore ? isMoreActive : selectedPlatform === plat.id;

              if (isMore) {
                return (
                  <div key="more" ref={moreRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setMoreOpen((v) => !v)}
                      className={`w-full relative flex flex-col items-center justify-center gap-1.5 py-2.5 sm:py-3 px-1 sm:px-2 rounded-2xl border transition-all duration-150 cursor-pointer ${
                        active
                          ? 'border-[#7047E8] bg-[#F7F4FF] dark:bg-[#24204A] ring-1 ring-[#7047E8]/25'
                          : 'border-[#E6E5F2] dark:border-[#2C3454] bg-white dark:bg-[#14192C] hover:border-[#7047E8]/45 hover:bg-[#FAF9FF] dark:hover:bg-[#1F2542]'
                      }`}
                    >
                      {active && (
                        <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#7047E8] text-white flex items-center justify-center shadow-sm">
                          <Check className="w-3 h-3" strokeWidth={3} />
                        </span>
                      )}
                      <PlatformIcon platform="more" size={28} />
                      <span className="text-[10.5px] sm:text-[11.5px] tracking-tight sm:tracking-normal font-semibold text-[#18213D] dark:text-slate-200 whitespace-nowrap truncate max-w-full">
                        {isMoreActive
                          ? MORE_PLATFORMS.find((m) => m.id === selectedPlatform)?.label || 'More'
                          : 'More'}
                      </span>
                    </button>

                    {moreOpen && (
                      <div className="absolute right-0 mt-2 w-48 max-w-[calc(100vw-2.5rem)] rounded-2xl bg-white dark:bg-[#191F36] border border-[#E5E3F2] dark:border-[#2C3454] shadow-xl p-1.5 z-30">
                        {MORE_PLATFORMS.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              onSelectPlatform(m.id);
                              setMoreOpen(false);
                              if (m.sampleUrl && !url.trim()) {
                                onUrlChange(m.sampleUrl);
                              }
                            }}
                            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                              selectedPlatform === m.id
                                ? 'bg-[#F0ECFF] dark:bg-[#2A2454] text-[#7047E8] dark:text-[#BBA7FF]'
                                : 'text-[#18213D] dark:text-slate-200 hover:bg-[#F7F6FC] dark:hover:bg-white/8'
                            }`}
                          >
                            <PlatformIcon platform={m.id} size={20} />
                            <span>{m.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <button
                  key={plat.id}
                  type="button"
                  onClick={() => onSelectPlatform(plat.id as PlatformId)}
                  className={`relative flex flex-col items-center justify-center gap-1.5 py-2.5 sm:py-3 px-1 sm:px-2 rounded-2xl border transition-all duration-150 cursor-pointer ${
                    active
                      ? 'border-[#7047E8] bg-[#F7F4FF] dark:bg-[#24204A] ring-1 ring-[#7047E8]/25'
                      : 'border-[#E6E5F2] dark:border-[#2C3454] bg-white dark:bg-[#14192C] hover:border-[#7047E8]/45 hover:bg-[#FAF9FF] dark:hover:bg-[#1F2542]'
                  }`}
                >
                  {active && (
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#7047E8] text-white flex items-center justify-center shadow-sm">
                      <Check className="w-3 h-3" strokeWidth={3} />
                    </span>
                  )}
                  <PlatformIcon platform={plat.id} size={28} />
                  <span className="text-[10.5px] sm:text-[11.5px] tracking-tight sm:tracking-normal font-semibold text-[#18213D] dark:text-slate-200 whitespace-nowrap truncate max-w-full">
                    {plat.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Paste Video URL */}
        <div>
          <div className="flex items-center gap-2.5 mb-2.5">
            <span className="w-6 h-6 rounded-full bg-[#7047E8] text-white text-xs font-bold flex items-center justify-center shrink-0">
              2
            </span>
            <h2 className="text-[15.5px] font-bold text-[#18213D] dark:text-white">
              Paste Video URL
            </h2>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onDetect();
            }}
            className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5"
          >
            <div className="relative flex-1 min-w-0">
              <Link2 className="w-4 h-4 text-[#5B6075] dark:text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="url"
                value={url}
                onChange={(e) => onUrlChange(e.target.value)}
                onPaste={(e) => {
                  if (!autoDetectOnPaste) return;
                  const pasted = e.clipboardData.getData('text').trim();
                  if (/^https?:\/\//i.test(pasted)) {
                    setTimeout(() => onDetect(pasted), 60);
                  }
                }}
                placeholder="https://example.com/video.mp4 or paste a supported platform link..."
                aria-label="Video or media URL"
                className="w-full h-12 pl-11 pr-4 rounded-xl bg-white dark:bg-[#14192C] border border-[#DCDDF0] dark:border-[#2F3758] text-[14px] text-[#18213D] dark:text-white placeholder:text-[#777B91] dark:placeholder:text-slate-400 focus:outline-none focus:border-[#7047E8] focus:ring-2 focus:ring-[#7047E8]/20 transition-all"
              />
            </div>

            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePasteClick}
                className="h-11 sm:h-12 px-4 rounded-xl bg-white dark:bg-[#14192C] border border-[#DCDDF0] dark:border-[#2F3758] text-[13.5px] font-semibold text-[#18213D] dark:text-slate-200 hover:border-[#7047E8]/50 hover:bg-[#F7F6FE] dark:hover:bg-[#1F2542] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ClipboardPaste className="w-4 h-4 shrink-0" />
                <span>Paste</span>
              </button>

              <button
                type="button"
                onClick={onClear}
                disabled={!url && !detectedMedia && !detectError}
                className="h-11 sm:h-12 px-4 rounded-xl bg-white dark:bg-[#14192C] border border-[#DCDDF0] dark:border-[#2F3758] text-[13.5px] font-semibold text-[#18213D] dark:text-slate-200 hover:border-rose-300 hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>Clear</span>
              </button>

              <button
                type="submit"
                disabled={detecting || !url.trim()}
                className="col-span-2 w-full sm:w-auto h-12 px-6 rounded-xl text-[14px] font-semibold text-white khan-gradient-btn disabled:opacity-55 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                {detecting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>Detecting...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 shrink-0" />
                    <span>Detect Media</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {detectError && (
            <div className="mt-3 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{detectError}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onAskAi({
                    url,
                    platform: selectedPlatform,
                    errorContext: detectError,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#191F36] border border-rose-200 dark:border-rose-800 text-xs font-semibold text-[#7047E8] dark:text-[#BBA7FF] hover:bg-[#F5F2FF] shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Explain Error</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 3-Column Preview / Available Formats / Quick Features Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Media Preview Card */}
        <div className="md:col-span-1 lg:col-span-5 rounded-[22px] bg-white dark:bg-[#191F36] border border-[#EAE8F5] dark:border-[#272E4C] p-4 khan-shadow-soft flex flex-col">
          <div
            onClick={() => {
              if (!detectedMedia) {
                toggleShowcasePlayback();
              } else {
                setPreviewOpen(true);
              }
            }}
            role="button"
            tabIndex={0}
            aria-label={
              !detectedMedia
                ? showcasePlaying
                  ? 'Pause Canadian nature preview video'
                  : 'Play Canadian nature preview video'
                : 'Open media preview'
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (!detectedMedia) {
                  toggleShowcasePlayback();
                } else {
                  setPreviewOpen(true);
                }
              }
            }}
            className="relative aspect-video rounded-2xl overflow-hidden bg-[#18213D] group cursor-pointer"
          >
            {!detectedMedia ? (
              <video
                ref={showcaseVideoRef}
                src={SHOWCASE_VIDEO}
                poster={SHOWCASE_THUMB}
                loop
                muted={showcaseMuted}
                playsInline
                preload="metadata"
                onPlay={() => setShowcasePlaying(true)}
                onPause={() => setShowcasePlaying(false)}
                aria-label="Niagara Falls, Canada nature preview video"
                className="w-full h-full object-cover"
              />
            ) : !thumbFailed ? (
              <img
                src={thumbSrc}
                alt={detectedMedia.title}
                referrerPolicy="no-referrer"
                onError={() => setThumbFailed(true)}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#2B2559] to-[#1D3566] text-white p-4 text-center">
                {detectedMedia?.previewKind === 'audio' ? (
                  <Music2 className="w-10 h-10 mb-2 opacity-90" />
                ) : (
                  <Film className="w-10 h-10 mb-2 opacity-90" />
                )}
                <p className="text-xs font-medium opacity-85 line-clamp-2">
                  {detectedMedia?.title || 'Media Preview'}
                </p>
              </div>
            )}

            {/* Top-left quality badge */}
            {(detectedMedia?.resolution || detectedMedia?.isDirectMedia || !detectedMedia) && (
              <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-md bg-[#16A34A] text-white text-[11px] font-bold tracking-wide shadow">
                {detectedMedia?.resolution || (detectedMedia?.isDirectMedia ? detectedMedia.mimeType?.split('/')[1]?.toUpperCase() || 'FILE' : 'HD')}
              </span>
            )}

            {/* Top-right inline audio & expand controls for showcase video */}
            {!detectedMedia && (
              <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowcaseMuted((m) => !m);
                  }}
                  aria-label={showcaseMuted ? 'Unmute video' : 'Mute video'}
                  className="w-8 h-8 rounded-lg bg-black/55 hover:bg-black/75 backdrop-blur-sm text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  {showcaseMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPreviewOpen(true);
                  }}
                  aria-label="Expand preview video"
                  className="w-8 h-8 rounded-lg bg-black/55 hover:bg-black/75 backdrop-blur-sm text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Center Play / Resume / Pause Button */}
            <div
              className={`absolute inset-0 flex items-center justify-center transition-opacity duration-200 ${
                !detectedMedia && showcasePlaying
                  ? 'bg-black/0 opacity-0 group-hover:opacity-100 group-hover:bg-black/20'
                  : 'bg-black/15 group-hover:bg-black/25 opacity-100'
              }`}
            >
              <div className="w-14 h-14 rounded-full bg-[#18213D]/65 backdrop-blur-[2px] border-2 border-white/90 text-white flex items-center justify-center shadow-lg transition-all duration-200 group-hover:scale-110 group-hover:bg-[#18213D]/85">
                {!detectedMedia && showcasePlaying ? (
                  <Pause className="w-6 h-6 fill-white" />
                ) : (
                  <Play className="w-6 h-6 fill-white ml-0.5" />
                )}
              </div>
            </div>

            {/* Bottom-left duration */}
            {(detectedMedia?.duration || !detectedMedia) && (
              <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-black/70 backdrop-blur-sm text-white text-[11.5px] font-semibold tabular-nums">
                <Clock className="w-3 h-3" />
                <span>{detectedMedia?.duration || '0:16'}</span>
              </span>
            )}
          </div>

          <div className="mt-3.5 px-1 flex-1 flex flex-col justify-between gap-2">
            <div>
              <h3 className="text-[16px] font-bold text-[#18213D] dark:text-white leading-snug line-clamp-2">
                {detectedMedia ? detectedMedia.title : 'Ready to Inspect Media'}
              </h3>
              <p className="text-[12.5px] text-[#777B91] dark:text-slate-400 mt-1 flex flex-wrap items-center gap-1.5">
                {detectedMedia ? (
                  <>
                    <span className="font-semibold text-[#5346B5] dark:text-[#AFA0FF]">
                      {detectedMedia.platformName}
                    </span>
                    {detectedMedia.author && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{detectedMedia.author}</span>
                      </>
                    )}
                    {detectedMedia.viewCount && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{detectedMedia.viewCount}</span>
                      </>
                    )}
                    {detectedMedia.publishedAt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{detectedMedia.publishedAt}</span>
                      </>
                    )}
                  </>
                ) : (
                  <span>
                    Paste a direct MP4/WebM/MP3 link to stream and download, or any social link to inspect metadata.
                  </span>
                )}
              </p>
            </div>

            {detectedMedia && (
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#F0EFF8] dark:border-[#272F4C]">
                <a
                  href={detectedMedia.officialPageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#7047E8] dark:text-[#A58CFF] hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Original</span>
                </a>
                <span aria-hidden="true" className="text-[#DCD5FF] dark:text-slate-600">·</span>
                <button
                  type="button"
                  onClick={() =>
                    onAskAi({
                      url: detectedMedia.url,
                      platform: detectedMedia.platformName,
                      title: detectedMedia.title,
                      errorContext: detectedMedia.availabilityReason,
                    })
                  }
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#7047E8] dark:text-[#A58CFF] hover:underline cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Ask AI About This Link</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Middle: Available Formats & Quality */}
        <div className="md:col-span-1 lg:col-span-4 rounded-[22px] bg-white dark:bg-[#191F36] border border-[#EAE8F5] dark:border-[#272E4C] p-4 sm:p-5 khan-shadow-soft flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3.5">
              <Film className="w-5 h-5 text-[#7047E8] dark:text-[#A58CFF]" />
              <h3 className="text-[15.5px] font-bold text-[#18213D] dark:text-white">
                Available Formats & Quality
              </h3>
            </div>

            {detecting ? (
              <div className="space-y-3 py-2">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-9 rounded-xl bg-[#F3F2FB] dark:bg-[#232946] animate-pulse"
                  />
                ))}
              </div>
            ) : detectedMedia ? (() => {
              const imageFormats = detectedMedia.formats.filter((f) => f.type === 'image');
              const videoFormats = detectedMedia.formats.filter((f) => f.type === 'video');
              const audioFormats = detectedMedia.formats.filter((f) => f.type === 'audio');
              const isBusy = activeDownload.status === 'downloading';
              const primaryImage = imageFormats.find((f) => f.downloadable) || null;
              const primaryVideo = videoFormats.find((f) => f.downloadable) || null;

              const triggerDirectSampleVideo = () => {
                const directSample =
                  'https://media.w3.org/2010/05/sintel/trailer.mp4';
                onSelectPlatform('direct');
                onUrlChange(directSample);
                onDetect(directSample);
              };

              return (
                <div className="space-y-2.5">
                  {/* Option 1: Image (click to download image) */}
                  {imageFormats.length > 0 ? (
                    imageFormats.map((fmt) => {
                      const active = selectedFormat?.id === fmt.id;
                      return (
                        <button
                          key={fmt.id}
                          type="button"
                          disabled={!fmt.downloadable || isBusy}
                          onClick={() => {
                            onSelectFormatId(fmt.id);
                            setVideoNoticeOpen(false);
                            onDownload(fmt);
                          }}
                          className={`group w-full flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
                            active
                              ? 'border-[#7047E8] bg-[#F7F4FF] dark:bg-[#24204A] ring-1 ring-[#7047E8]/15'
                              : 'border-[#E6E3F4] dark:border-[#2C3454] bg-white dark:bg-[#14192C] hover:border-[#7047E8]/55 hover:bg-[#FAF8FF] dark:hover:bg-[#1F2542]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-9 h-9 rounded-xl bg-[#EFEAFF] dark:bg-[#332963] text-[#7047E8] dark:text-[#C4B5FD] flex items-center justify-center shrink-0">
                              <ImageIcon className="w-4.5 h-4.5" />
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[13.5px] font-bold text-[#18213D] dark:text-white leading-tight">
                                  Image
                                </span>
                                <span className="px-1.5 py-[1px] rounded bg-[#EAE5FF] dark:bg-[#382F6E] text-[#5B35D6] dark:text-[#D1C4FF] text-[10px] font-bold uppercase">
                                  {fmt.format}
                                </span>
                              </div>
                              <p className="text-[11.5px] text-[#666B82] dark:text-slate-300 mt-0.5 leading-snug">
                                {fmt.source === 'thumbnail'
                                  ? 'Official HD thumbnail'
                                  : fmt.label}
                                {fmt.sizeBytes ? ` · ${fmt.sizeLabel}` : ''}
                              </p>
                            </div>
                          </div>
                          <span className="px-2.5 py-1.5 rounded-lg bg-[#7047E8] group-hover:bg-[#5E35D9] text-white text-[11.5px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors">
                            <Download className="w-3.5 h-3.5" />
                            <span>Save</span>
                          </span>
                        </button>
                      );
                    })
                  ) : null}

                  {/* Option 2: Video (click to download real video when available, else honest setup guide) */}
                  {videoFormats.length > 0 ? (
                    videoFormats.map((fmt) => {
                      const active = selectedFormat?.id === fmt.id;
                      return (
                        <button
                          key={fmt.id}
                          type="button"
                          disabled={!fmt.downloadable || isBusy}
                          onClick={() => {
                            onSelectFormatId(fmt.id);
                            setVideoNoticeOpen(false);
                            onDownload(fmt);
                          }}
                          className={`group w-full flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
                            active
                              ? 'border-[#3DA2FF] bg-[#F2F8FF] dark:bg-[#192A48] ring-1 ring-[#3DA2FF]/20'
                              : 'border-[#E6E3F4] dark:border-[#2C3454] bg-white dark:bg-[#14192C] hover:border-[#3DA2FF]/60 hover:bg-[#F5FAFF] dark:hover:bg-[#1D2842]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-9 h-9 rounded-xl bg-[#E6F3FF] dark:bg-[#1C3B66] text-[#1D7FE0] dark:text-[#7CC4FF] flex items-center justify-center shrink-0">
                              <Video className="w-4.5 h-4.5" />
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[13.5px] font-bold text-[#18213D] dark:text-white leading-tight">
                                  Video · {fmt.quality}
                                </span>
                                <span className="px-1.5 py-[1px] rounded bg-[#DCEEFF] dark:bg-[#1F4478] text-[#1565C0] dark:text-[#9FD0FF] text-[10px] font-bold uppercase">
                                  {fmt.format}
                                </span>
                              </div>
                              <p className="text-[11.5px] text-[#666B82] dark:text-slate-300 mt-0.5 leading-snug">
                                {fmt.sizeBytes ? `${fmt.sizeLabel} · Ready` : 'Full video stream'}
                              </p>
                            </div>
                          </div>
                          <span className="px-2.5 py-1.5 rounded-lg bg-[#2A8AF6] group-hover:bg-[#1B76DE] text-white text-[11.5px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors">
                            <Download className="w-3.5 h-3.5" />
                            <span>Save</span>
                          </span>
                        </button>
                      );
                    })
                  ) : !detectedMedia.isDirectMedia ? (
                    <button
                      type="button"
                      onClick={() => setVideoNoticeOpen(true)}
                      className={`group w-full flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        videoNoticeOpen
                          ? 'border-[#3DA2FF] bg-[#F2F8FF] dark:bg-[#1A2946] ring-1 ring-[#3DA2FF]/20'
                          : 'border-[#E6E3F4] dark:border-[#2C3454] bg-[#FAF9FE] dark:bg-[#14192C] hover:border-[#3DA2FF]/60 hover:bg-[#F4F9FF] dark:hover:bg-[#1D2842]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-[#E9F2FF] dark:bg-[#1E3359] text-[#2A7FE6] dark:text-[#7CC4FF] flex items-center justify-center shrink-0">
                          <Video className="w-4.5 h-4.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[13.5px] font-bold text-[#18213D] dark:text-white leading-tight">
                              Video
                            </span>
                            <span className="px-1.5 py-[1px] rounded bg-[#ECEFF8] dark:bg-[#2A3352] text-[#5B6482] dark:text-slate-300 text-[10px] font-bold uppercase">
                              MP4
                            </span>
                          </div>
                          <p className="text-[11.5px] text-[#666B82] dark:text-slate-300 mt-0.5 leading-snug">
                            Requires authorized endpoint
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1.5 rounded-lg bg-[#E9E4FF] dark:bg-[#322963] text-[#5B35D6] dark:text-[#D1C4FF] text-[11px] font-semibold shrink-0">
                        Setup
                      </span>
                    </button>
                  ) : null}

                  {/* Audio options (when source returns audio streams) */}
                  {audioFormats.map((fmt) => {
                    const active = selectedFormat?.id === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        disabled={!fmt.downloadable || isBusy}
                        onClick={() => {
                          onSelectFormatId(fmt.id);
                          setVideoNoticeOpen(false);
                          onDownload(fmt);
                        }}
                        className={`group w-full flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
                          active
                            ? 'border-[#7047E8] bg-[#F7F4FF] dark:bg-[#24204A]'
                            : 'border-[#E6E3F4] dark:border-[#2C3454] bg-white dark:bg-[#14192C] hover:border-[#7047E8]/55'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-9 h-9 rounded-xl bg-[#F3EEFF] dark:bg-[#332963] text-[#7047E8] dark:text-[#C4B5FD] flex items-center justify-center shrink-0">
                            <Music2 className="w-4.5 h-4.5" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[13.5px] font-bold text-[#18213D] dark:text-white leading-tight">
                                Audio
                              </span>
                              <span className="px-1.5 py-[1px] rounded bg-[#EAE5FF] dark:bg-[#382F6E] text-[#5B35D6] dark:text-[#D1C4FF] text-[10px] font-bold uppercase">
                                {fmt.format}
                              </span>
                            </div>
                            <p className="text-[11.5px] text-[#666B82] dark:text-slate-300 mt-0.5 leading-snug">
                              {fmt.label}{fmt.sizeBytes ? ` · ${fmt.sizeLabel}` : ''}
                            </p>
                          </div>
                        </div>
                        <span className="px-2.5 py-1.5 rounded-lg bg-[#7047E8] group-hover:bg-[#5E35D9] text-white text-[11.5px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors">
                          <Download className="w-3.5 h-3.5" />
                          <span>Save</span>
                        </span>
                      </button>
                    );
                  })}

                  {/* Single clean inline guidance when Video stream isn't unlocked yet */}
                  {!primaryVideo && !detectedMedia.isDirectMedia && (
                    <div
                      className={`mt-2 p-3 rounded-xl border text-[11.5px] leading-relaxed transition-colors ${
                        videoNoticeOpen
                          ? 'bg-[#EEF6FF] dark:bg-[#192844] border-[#8CC4FF] dark:border-[#3660A3] text-[#18355B] dark:text-slate-200'
                          : 'bg-[#F5F3FF] dark:bg-[#222044] border-[#E3DCFF] dark:border-[#3A3269] text-[#453B73] dark:text-slate-300'
                      }`}
                    >
                      <p>
                        {detectedMedia.platformName} only provides public metadata and its thumbnail here.
                        Connect an authorized video endpoint or paste a direct <strong>.mp4 / .webm</strong> URL to download video.
                      </p>
                      {detectedMedia.warnings.length > 0 && (
                        <p className="mt-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                          {detectedMedia.warnings[0]}
                        </p>
                      )}
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        <button
                          type="button"
                          onClick={() => onNavigate('integrations')}
                          className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#7047E8] dark:text-[#B4A0FF] hover:underline cursor-pointer"
                        >
                          <Settings2 className="w-3.5 h-3.5" />
                          <span>Connect Video API</span>
                        </button>
                        <button
                          type="button"
                          onClick={triggerDirectSampleVideo}
                          className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#1D7FE0] dark:text-[#86C7FF] hover:underline cursor-pointer"
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>Try Direct MP4</span>
                        </button>
                        <a
                          href={detectedMedia.officialPageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#5B6075] dark:text-slate-300 hover:underline"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open Source</span>
                        </a>
                      </div>
                    </div>
                  )}

                  {/* Quick Summary note when image + video both ready */}
                  {primaryImage && primaryVideo && (
                    <p className="text-[11px] text-[#777B91] dark:text-slate-400 pt-0.5">
                      Click Image to save the thumbnail or Video to save the full clip.
                    </p>
                  )}
                </div>
              );
            })() : (
              <div className="space-y-1.5">
                {SHOWCASE_QUALITY_ROWS.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-[13px] text-[#5B6075] dark:text-slate-300"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-4 h-4 rounded-full border border-[#D4D1E8] dark:border-slate-600 shrink-0" />
                      <span className="font-semibold text-[#18213D] dark:text-slate-200">
                        {row.label}
                      </span>
                      <span className="text-[11.5px] text-[#777B91] dark:text-slate-400">
                        ({row.format})
                      </span>
                    </div>
                    <span className="text-[11px] text-[#777B91] dark:text-slate-500">
                      On detect
                    </span>
                  </div>
                ))}
                <p className="text-[11.5px] text-[#777B91] dark:text-slate-400 pt-1.5 leading-relaxed">
                  Only genuinely downloadable streams returned by the URL or an authorized API are unlocked.
                </p>
              </div>
            )}
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={
                !selectedFormat ||
                !selectedFormat.downloadable ||
                activeDownload.status === 'downloading'
              }
              onClick={() => selectedFormat && onDownload(selectedFormat)}
              className="h-11 px-4 rounded-xl text-[13.5px] font-semibold text-white khan-gradient-btn disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>
                {selectedFormat?.type === 'image'
                  ? 'Download Image'
                  : selectedFormat?.type === 'video'
                    ? 'Download Video'
                    : selectedFormat?.type === 'audio'
                      ? 'Download Audio'
                      : 'Download Now'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="h-11 px-4 rounded-xl text-[13.5px] font-semibold text-[#5A3AE0] dark:text-[#C4B5FD] bg-white dark:bg-[#14192C] border border-[#B9A8FF] dark:border-[#493D8C] hover:bg-[#F6F3FF] dark:hover:bg-[#232046] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {detectedMedia?.previewKind === 'image' ? 'Preview Image' : 'Preview Video'}
              </span>
            </button>
          </div>
        </div>

        {/* Right: Quick Features + Pro Tip */}
        <div className="md:col-span-2 lg:col-span-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-3.5">
          <div className="flex-1 rounded-[22px] bg-white dark:bg-[#191F36] border border-[#EAE8F5] dark:border-[#272E4C] p-5 khan-shadow-soft">
            <div className="flex items-center gap-2 mb-3.5">
              <Zap className="w-4 h-4 text-[#F59E0B] fill-[#F59E0B]" />
              <h3 className="text-[15.5px] font-bold text-[#18213D] dark:text-white">
                Quick Features
              </h3>
            </div>
            <ul className="space-y-2.5 text-[13.5px] text-[#28314D] dark:text-slate-200 font-medium">
              {[
                'HD Video Download',
                'Multiple Formats',
                'SSRF-Safe Proxy',
                'Real Metadata Lookup',
                'Built-in AI Helper',
              ].map((feat) => (
                <li key={feat} className="flex items-center gap-2.5">
                  <span className="w-[18px] h-[18px] rounded-full bg-[#16A34A] text-white inline-flex items-center justify-center shrink-0">
                    <Check className="w-2.5 h-2.5" strokeWidth={3.5} />
                  </span>
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[20px] bg-gradient-to-br from-[#EAE5FF] to-[#DFECFF] dark:from-[#26214D] dark:to-[#1B2747] border border-[#D7D0FA] dark:border-[#39326A] p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/75 dark:bg-white/10 flex items-center justify-center text-[#7047E8] dark:text-[#C4B5FD] shrink-0">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[13.5px] font-bold text-[#5230C9] dark:text-[#C8BAFF]">
                Pro Tip
              </p>
              <p className="text-[12px] text-[#35325C] dark:text-slate-200 mt-0.5 leading-relaxed">
                Copy and paste a direct .mp4/.mp3 link for instant streaming downloads, or any supported social URL to inspect real metadata.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Download Progress Bar (Always visible on Screen 02, and during active downloads on Dashboard) */}
      {(mode === 'downloader' || activeDownload.status !== 'idle') && (
        <section className="rounded-[22px] bg-white dark:bg-[#191F36] border border-[#EAE8F5] dark:border-[#272E4C] p-5 khan-shadow-soft">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2.5">
                <Clock className="w-4 h-4 text-[#7047E8] dark:text-[#A58CFF]" />
                <h3 className="text-[15px] font-bold text-[#18213D] dark:text-white">
                  Download Progress
                </h3>
                {activeDownload.fileName && (
                  <span className="text-xs text-[#777B91] dark:text-slate-400 truncate">
                    · {activeDownload.fileName}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3.5">
                <div className="flex-1 h-3 rounded-full bg-[#ECEAF8] dark:bg-[#262C49] overflow-hidden">
                  <div
                    className="h-full rounded-full khan-progress-fill transition-all duration-200"
                    style={{ width: `${Math.min(100, Math.max(0, activeDownload.progress))}%` }}
                  />
                </div>
                <span className="text-[14px] font-bold text-[#18213D] dark:text-white tabular-nums w-12 text-right">
                  {Math.round(activeDownload.progress)}%
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                <span
                  className={`inline-flex items-center gap-1.5 font-medium ${
                    activeDownload.status === 'error'
                      ? 'text-rose-600 dark:text-rose-400'
                      : activeDownload.status === 'completed'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-[#4B516A] dark:text-slate-300'
                  }`}
                >
                  {activeDownload.status === 'downloading' && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7047E8]" />
                  )}
                  <span>{activeDownload.message}</span>
                </span>

                {activeDownload.status === 'downloading' && (
                  <span className="text-[12px] text-[#777B91] dark:text-slate-400 tabular-nums">
                    {formatBytesClient(activeDownload.loadedBytes)}
                    {activeDownload.totalBytes
                      ? ` / ${formatBytesClient(activeDownload.totalBytes)}`
                      : ''}
                    {activeDownload.speedBps > 0
                      ? ` · ${formatBytesClient(activeDownload.speedBps)}/s`
                      : ''}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {activeDownload.status === 'downloading' ? (
                <button
                  type="button"
                  onClick={onCancelDownload}
                  className="h-10 px-4 rounded-xl bg-white dark:bg-[#14192C] border border-[#DCDDF0] dark:border-[#323A5B] text-[13px] font-semibold text-[#18213D] dark:text-white hover:border-rose-300 hover:text-rose-600 dark:hover:text-rose-400 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <X className="w-4 h-4 text-rose-500" />
                  <span>Cancel</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!selectedFormat || !selectedFormat.downloadable}
                  onClick={() => selectedFormat && onDownload(selectedFormat)}
                  className="h-10 px-4 rounded-xl bg-[#F4F2FC] dark:bg-[#232947] border border-[#E1DCF7] dark:border-[#343C61] text-[13px] font-semibold text-[#5A3AE0] dark:text-[#C4B5FD] hover:bg-[#EAE5FF] disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{activeDownload.status === 'error' ? 'Retry' : 'Start'}</span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      <PreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        media={detectedMedia}
        showcaseTitle="Niagara Falls, Canada"
        showcaseThumb={SHOWCASE_THUMB}
        showcaseVideoUrl={SHOWCASE_VIDEO}
        onDownloadFirst={
          selectedFormat && selectedFormat.downloadable
            ? () => onDownload(selectedFormat)
            : undefined
        }
      />
    </div>
  );
}
