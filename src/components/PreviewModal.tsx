import { X, ExternalLink, Download, Film, Music2, Image as ImageIcon } from 'lucide-react';
import type { DetectedMedia } from '../types/khan.ts';

interface PreviewModalProps {
  open: boolean;
  onClose: () => void;
  media: DetectedMedia | null;
  showcaseTitle: string;
  showcaseThumb: string;
  showcaseVideoUrl?: string;
  onDownloadFirst?: () => void;
}

export function PreviewModal({
  open,
  onClose,
  media,
  showcaseTitle,
  showcaseThumb,
  showcaseVideoUrl,
  onDownloadFirst,
}: PreviewModalProps) {
  if (!open) return null;

  const isDirectVideo = media?.previewKind === 'video' && Boolean(media.previewUrl);
  const isDirectAudio = media?.previewKind === 'audio' && Boolean(media.previewUrl);
  const isDirectImage = media?.previewKind === 'image' && Boolean(media.previewUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#18213D]/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-white dark:bg-[#191F36] border border-[#E5E3F2] dark:border-[#2C3454] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#EFEFF8] dark:border-[#28304F]">
          <div className="min-w-0 pr-3">
            <h3 className="text-base font-bold text-[#18213D] dark:text-white truncate">
              {media ? media.title : showcaseTitle}
            </h3>
            <p className="text-xs text-[#777B91] dark:text-slate-400 mt-0.5 truncate">
              {media
                ? `${media.platformName}${media.author ? ` · ${media.author}` : ''}${
                    media.duration ? ` · ${media.duration}` : ''
                  }`
                : 'Niagara Falls, Canada · CC BY-SA 4.0 by GolhaMedia (Wikimedia Commons)'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="p-2 rounded-xl text-[#777B91] hover:text-[#18213D] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 bg-[#F8F8FF] dark:bg-[#111528]">
          {isDirectVideo && media?.previewUrl ? (
            <video
              controls
              autoPlay
              playsInline
              src={media.previewUrl}
              className="w-full max-h-[380px] rounded-2xl bg-black"
            />
          ) : !media && showcaseVideoUrl ? (
            <video
              controls
              autoPlay
              loop
              playsInline
              poster={showcaseThumb}
              src={showcaseVideoUrl}
              className="w-full max-h-[380px] rounded-2xl bg-black"
            />
          ) : isDirectAudio && media?.previewUrl ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-[#191F36] border border-[#E5E3F2] dark:border-[#2C3454] flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#F0ECFF] dark:bg-[#2A2452] flex items-center justify-center text-[#7047E8]">
                <Music2 className="w-8 h-8" />
              </div>
              <p className="text-sm font-semibold text-[#18213D] dark:text-white text-center">
                {media.title}
              </p>
              <audio controls src={media.previewUrl} className="w-full" />
            </div>
          ) : isDirectImage && media?.previewUrl ? (
            <img
              src={media.previewUrl}
              alt={media.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[380px] object-contain rounded-2xl bg-black/5"
            />
          ) : (
            <div className="relative rounded-2xl overflow-hidden bg-[#18213D]">
              <img
                src={media?.thumbnailUrl || showcaseThumb}
                alt={media?.title || showcaseTitle}
                referrerPolicy="no-referrer"
                className="w-full aspect-video object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent text-white flex items-end justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate flex items-center gap-1.5">
                    {media ? <ImageIcon className="w-4 h-4 shrink-0" /> : <Film className="w-4 h-4 shrink-0" />}
                    <span>
                      {media
                        ? 'Thumbnail preview from platform metadata'
                        : 'Static sample artwork'}
                    </span>
                  </p>
                  <p className="text-xs text-white/80 mt-0.5">
                    {media
                      ? 'Inline playback is available for direct video/audio URLs.'
                      : 'Detect a direct .mp4/.webm/.mp3 link for live inline playback.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {media?.description && (
            <p className="mt-4 text-xs text-[#5B6075] dark:text-slate-300 leading-relaxed line-clamp-3">
              {media.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 px-5 py-3.5 border-t border-[#EFEFF8] dark:border-[#28304F] bg-white dark:bg-[#191F36]">
          {media && (
            <a
              href={media.officialPageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-[#18213D] dark:text-slate-200 border border-[#DFDDF0] dark:border-[#30385A] hover:bg-[#F5F4FD] dark:hover:bg-white/8"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Official Page</span>
            </a>
          )}
          {media?.downloadAvailable && onDownloadFirst && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onDownloadFirst();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white khan-gradient-btn cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Selected</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-[#5B6075] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
