import { Readable } from 'stream';
import type { DetectedMedia, MediaFormatOption, PlatformId } from '../src/types/khan.ts';
import { issueDownloadToken, loadDb } from './db.ts';
import {
  formatBytes,
  generateOpaqueToken,
  safeFetch,
  sanitizeFileName,
  validateSafeExternalUrl,
} from './security.ts';

const PLATFORM_NAMES: Record<PlatformId, string> = {
  youtube: 'YouTube',
  facebook: 'Facebook',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  snapchat: 'Snapchat',
  twitter: 'X / Twitter',
  pinterest: 'Pinterest',
  vimeo: 'Vimeo',
  reddit: 'Reddit',
  soundcloud: 'SoundCloud',
  dailymotion: 'Dailymotion',
  linkedin: 'LinkedIn',
  threads: 'Threads',
  quora: 'Quora',
  direct: 'Direct Media',
  other: 'Web Link',
};

const DIRECT_VIDEO_EXTS = new Set(['mp4', 'webm', 'mov', 'm4v', 'ogv']);
const DIRECT_AUDIO_EXTS = new Set(['mp3', 'm4a', 'wav', 'ogg', 'flac', 'aac']);
const DIRECT_IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif']);

export function identifyPlatform(url: URL): PlatformId {
  const host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
  const pathname = url.pathname.toLowerCase();
  const extMatch = pathname.match(/\.([a-z0-9]{2,5})$/);
  const ext = extMatch?.[1] || '';

  if (DIRECT_VIDEO_EXTS.has(ext) || DIRECT_AUDIO_EXTS.has(ext) || DIRECT_IMAGE_EXTS.has(ext)) {
    return 'direct';
  }
  if (host === 'youtube.com' || host === 'youtu.be' || host.endsWith('.youtube.com') || host === 'youtube-nocookie.com') {
    return 'youtube';
  }
  if (host === 'facebook.com' || host === 'fb.watch' || host.endsWith('.facebook.com') || host === 'fb.com') {
    return 'facebook';
  }
  if (host === 'instagram.com' || host.endsWith('.instagram.com') || host === 'instagr.am') {
    return 'instagram';
  }
  if (host === 'tiktok.com' || host.endsWith('.tiktok.com')) {
    return 'tiktok';
  }
  if (host === 'snapchat.com' || host.endsWith('.snapchat.com')) {
    return 'snapchat';
  }
  if (host === 'twitter.com' || host === 'x.com' || host.endsWith('.twitter.com') || host.endsWith('.x.com')) {
    return 'twitter';
  }
  if (host === 'pinterest.com' || host === 'pin.it' || host.endsWith('.pinterest.com')) {
    return 'pinterest';
  }
  if (host === 'vimeo.com' || host.endsWith('.vimeo.com') || host === 'player.vimeo.com') {
    return 'vimeo';
  }
  if (host === 'reddit.com' || host.endsWith('.reddit.com') || host === 'redd.it' || host === 'v.redd.it') {
    return 'reddit';
  }
  if (host === 'soundcloud.com' || host.endsWith('.soundcloud.com') || host === 'snd.sc') {
    return 'soundcloud';
  }
  if (host === 'dailymotion.com' || host === 'dai.ly' || host.endsWith('.dailymotion.com')) {
    return 'dailymotion';
  }
  if (host === 'linkedin.com' || host === 'lnkd.in' || host.endsWith('.linkedin.com')) {
    return 'linkedin';
  }
  if (host === 'threads.net' || host === 'threads.com' || host.endsWith('.threads.net') || host.endsWith('.threads.com')) {
    return 'threads';
  }
  if (host === 'quora.com' || host === 'qr.ae' || host.endsWith('.quora.com')) {
    return 'quora';
  }
  return 'other';
}

export function extractYouTubeVideoId(url: URL): string | null {
  const host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0];
    return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  }
  if (host.includes('youtube.com') || host.includes('youtube-nocookie.com')) {
    const v = url.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const match = url.pathname.match(/\/(?:shorts|embed|live|v)\/([a-zA-Z0-9_-]{11})/);
    if (match) return match[1];
  }
  return null;
}

function parseIsoDuration(iso: string): { formatted: string; seconds: number } | null {
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return null;
  const hours = Number(match[1] || 0);
  const mins = Number(match[2] || 0);
  const secs = Number(match[3] || 0);
  const total = hours * 3600 + mins * 60 + secs;
  const pad = (n: number) => String(n).padStart(2, '0');
  const formatted = hours > 0 ? `${hours}:${pad(mins)}:${pad(secs)}` : `${mins}:${pad(secs)}`;
  return { formatted, seconds: total };
}

function formatCompactCount(count: string | number | undefined): string | undefined {
  if (count === undefined || count === null) return undefined;
  const num = Number(count);
  if (!Number.isFinite(num)) return undefined;
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1)}B views`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M views`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K views`;
  return `${num.toLocaleString()} views`;
}

const EXT_MIME_MAP: Record<string, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  m4v: 'video/mp4',
  ogv: 'video/ogg',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  flac: 'audio/flac',
  aac: 'audio/aac',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
};

export function mimeFromExtension(ext: string, fallback = 'application/octet-stream'): string {
  const normalized = ext.trim().toLowerCase().replace(/^\./, '');
  return EXT_MIME_MAP[normalized] || fallback;
}

function extFromMimeOrUrl(mimeType: string, rawUrl: string): string {
  const cleanMime = mimeType.split(';')[0].trim().toLowerCase();
  const mimeMap: Record<string, string> = {
    'video/mp4': 'mp4',
    'video/webm': 'webm',
    'video/quicktime': 'mov',
    'video/ogg': 'ogv',
    'audio/mpeg': 'mp3',
    'audio/mp3': 'mp3',
    'audio/mp4': 'm4a',
    'audio/x-m4a': 'm4a',
    'audio/wav': 'wav',
    'audio/x-wav': 'wav',
    'audio/ogg': 'ogg',
    'audio/flac': 'flac',
    'audio/aac': 'aac',
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
  };
  if (mimeMap[cleanMime]) return mimeMap[cleanMime];
  try {
    const u = new URL(rawUrl);
    const match = u.pathname.match(/\.([a-z0-9]{2,5})$/i);
    if (match) return match[1].toLowerCase();
  } catch {
    // ignore
  }
  return 'mp4';
}

function getFileNameFromUrl(rawUrl: string, fallbackExt: string): string {
  try {
    const u = new URL(rawUrl);
    const base = u.pathname.split('/').filter(Boolean).pop() || '';
    if (base) {
      const decoded = decodeURIComponent(base);
      return sanitizeFileName(decoded, fallbackExt);
    }
  } catch {
    // ignore
  }
  return `media_${Date.now()}.${fallbackExt}`;
}

async function fetchOEmbed(platform: PlatformId, targetUrl: string): Promise<{
  title?: string;
  author_name?: string;
  author_url?: string;
  thumbnail_url?: string;
  width?: number;
  height?: number;
  provider_name?: string;
} | null> {
  const encoded = encodeURIComponent(targetUrl);
  const endpoints: Partial<Record<PlatformId, string>> = {
    youtube: `https://www.youtube.com/oembed?url=${encoded}&format=json`,
    vimeo: `https://vimeo.com/api/oembed.json?url=${encoded}`,
    tiktok: `https://www.tiktok.com/oembed?url=${encoded}`,
    soundcloud: `https://soundcloud.com/oembed?url=${encoded}&format=json`,
    reddit: `https://www.reddit.com/oembed?url=${encoded}`,
    dailymotion: `https://www.dailymotion.com/services/oembed?url=${encoded}&format=json`,
    twitter: `https://publish.twitter.com/oembed?url=${encoded}&omit_script=true`,
  };

  const endpoint = endpoints[platform];
  if (!endpoint) return null;

  try {
    const { response } = await safeFetch(endpoint, { timeoutMs: 7000, method: 'GET' });
    if (!response.ok) return null;
    const data = await response.json();
    if (!data || typeof data !== 'object') return null;
    return data;
  } catch {
    return null;
  }
}

async function fetchYouTubeApiMetadata(videoId: string): Promise<{
  title?: string;
  author?: string;
  thumbnailUrl?: string;
  duration?: string;
  durationSeconds?: number;
  viewCount?: string;
  publishedAt?: string;
  description?: string;
  resolution?: string;
} | null> {
  const db = loadDb();
  const apiKey =
    db.integrations.youtubeDataApi.enabled && db.integrations.youtubeDataApi.apiKey
      ? db.integrations.youtubeDataApi.apiKey
      : process.env.YOUTUBE_DATA_API_KEY?.trim();

  if (!apiKey) return null;

  const endpoint = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&id=${encodeURIComponent(
    videoId
  )}&key=${encodeURIComponent(apiKey)}`;

  try {
    const { response } = await safeFetch(endpoint, { timeoutMs: 8000, method: 'GET' });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      items?: Array<{
        snippet?: {
          title?: string;
          channelTitle?: string;
          publishedAt?: string;
          description?: string;
          thumbnails?: Record<string, { url?: string }>;
        };
        contentDetails?: { duration?: string; definition?: string };
        statistics?: { viewCount?: string };
      }>;
    };
    const item = data.items?.[0];
    if (!item) return null;
    const dur = item.contentDetails?.duration ? parseIsoDuration(item.contentDetails.duration) : null;
    const thumbs = item.snippet?.thumbnails;
    const bestThumb =
      thumbs?.maxres?.url || thumbs?.standard?.url || thumbs?.high?.url || thumbs?.medium?.url || thumbs?.default?.url;
    return {
      title: item.snippet?.title,
      author: item.snippet?.channelTitle,
      thumbnailUrl: bestThumb,
      duration: dur?.formatted,
      durationSeconds: dur?.seconds,
      viewCount: formatCompactCount(item.statistics?.viewCount),
      publishedAt: item.snippet?.publishedAt ? item.snippet.publishedAt.slice(0, 10) : undefined,
      description: item.snippet?.description?.slice(0, 400),
      resolution: item.contentDetails?.definition === 'hd' ? 'HD' : 'SD',
    };
  } catch {
    return null;
  }
}

interface ProcessorFormatRaw {
  url?: string;
  label?: string;
  quality?: string;
  format?: string;
  mimeType?: string;
  type?: 'video' | 'audio' | 'image';
  sizeBytes?: number;
}

async function queryAuthorizedProcessor(
  targetUrl: string,
  ownerId: string,
  platform: PlatformId,
  platformName: string
): Promise<{
  result: {
    title?: string;
    author?: string;
    thumbnailUrl?: string;
    duration?: string;
    formats: MediaFormatOption[];
  } | null;
  warning?: string;
}> {
  const db = loadDb();
  const endpointUrl =
    db.integrations.authorizedProcessor.enabled && db.integrations.authorizedProcessor.endpointUrl
      ? db.integrations.authorizedProcessor.endpointUrl
      : process.env.MEDIA_PROCESSOR_ENDPOINT?.trim();
  const token =
    db.integrations.authorizedProcessor.enabled && db.integrations.authorizedProcessor.apiToken
      ? db.integrations.authorizedProcessor.apiToken
      : process.env.MEDIA_PROCESSOR_TOKEN?.trim();

  if (!endpointUrl) return { result: null };

  try {
    const parsedEndpoint = await validateSafeExternalUrl(endpointUrl);
    if (parsedEndpoint.protocol !== 'https:') {
      return {
        result: null,
        warning: 'Authorized media processor endpoint must use https://.',
      };
    }

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const { response } = await safeFetch(parsedEndpoint.toString(), {
      method: 'POST',
      headers,
      body: JSON.stringify({ url: targetUrl }),
      timeoutMs: 12000,
    });
    if (!response.ok) {
      return {
        result: null,
        warning: `Authorized media processor responded with HTTP ${response.status}.`,
      };
    }
    const data = (await response.json()) as {
      title?: string;
      author?: string;
      thumbnailUrl?: string;
      duration?: string;
      formats?: ProcessorFormatRaw[];
    };
    if (!data || !Array.isArray(data.formats) || data.formats.length === 0) {
      return {
        result: null,
        warning: 'Authorized media processor returned no downloadable formats for this URL.',
      };
    }

    const formats: MediaFormatOption[] = [];
    for (let i = 0; i < data.formats.length; i++) {
      const f = data.formats[i];
      if (!f?.url) continue;
      try {
        await validateSafeExternalUrl(f.url);
      } catch {
        continue;
      }
      const ext = (
        f.format ||
        extFromMimeOrUrl(
          f.mimeType || (f.type === 'audio' ? 'audio/mpeg' : f.type === 'image' ? 'image/jpeg' : 'video/mp4'),
          f.url
        )
      ).toUpperCase();
      const mimeType =
        f.mimeType ||
        mimeFromExtension(
          ext,
          f.type === 'audio' ? 'audio/mpeg' : f.type === 'image' ? 'image/jpeg' : 'video/mp4'
        );
      const tokenId = generateOpaqueToken(20);
      const fileName = sanitizeFileName(
        `${data.title || 'khan_media'}_${f.quality || ext}.${ext.toLowerCase()}`,
        ext.toLowerCase()
      );
      issueDownloadToken({
        token: tokenId,
        ownerId,
        targetUrl: f.url,
        fileName,
        mimeType,
        platform,
        platformName,
        title: data.title || fileName,
        thumbnailUrl: data.thumbnailUrl,
        quality: f.quality || 'Original',
        format: ext,
        sizeBytes: typeof f.sizeBytes === 'number' ? f.sizeBytes : null,
      });
      formats.push({
        id: tokenId,
        label: f.label || f.quality || ext,
        quality: f.quality || 'Original',
        format: ext,
        mimeType,
        type:
          f.type ||
          (mimeType.startsWith('audio/')
            ? 'audio'
            : mimeType.startsWith('image/')
            ? 'image'
            : 'video'),
        sizeBytes: typeof f.sizeBytes === 'number' ? f.sizeBytes : null,
        sizeLabel: formatBytes(f.sizeBytes),
        recommended: i === 0,
        downloadable: true,
        source: 'authorized_processor',
      });
    }

    if (formats.length === 0) {
      return {
        result: null,
        warning: 'Authorized media processor did not return any safe downloadable format URLs.',
      };
    }
    return {
      result: {
        title: data.title,
        author: data.author,
        thumbnailUrl: data.thumbnailUrl,
        duration: data.duration,
        formats,
      },
    };
  } catch (err) {
    return {
      result: null,
      warning:
        err instanceof Error
          ? `Authorized media processor error: ${err.message}`
          : 'Could not reach the authorized media processor endpoint.',
    };
  }
}

export async function detectMediaFromUrl(rawUrl: string, ownerId: string): Promise<DetectedMedia> {
  const parsedUrl = await validateSafeExternalUrl(rawUrl);
  const cleanUrl = parsedUrl.toString();
  const platform = identifyPlatform(parsedUrl);
  const platformName = PLATFORM_NAMES[platform];
  const detectionId = `det-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const warnings: string[] = [];

  // 1) Try HEAD inspection first if it looks like a direct media URL or unknown web URL
  if (platform === 'direct' || platform === 'other') {
    try {
      let headResp: globalThis.Response | null = null;
      let finalUrl = cleanUrl;
      try {
        const result = await safeFetch(cleanUrl, { method: 'HEAD', timeoutMs: 8000 });
        headResp = result.response;
        finalUrl = result.finalUrl;
      } catch {
        headResp = null;
      }

      // Fallback: range GET for servers that block or reject HEAD (e.g. HTTP 403/405/501)
      if (!headResp || !headResp.ok) {
        const result = await safeFetch(cleanUrl, {
          method: 'GET',
          headers: { Range: 'bytes=0-0' },
          timeoutMs: 8000,
        });
        headResp = result.response;
        finalUrl = result.finalUrl;
        if (headResp.body) {
          await headResp.body.cancel().catch(() => {});
        }
      }

      if (headResp && headResp.ok) {
        const contentType = (headResp.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
        const isVideo = contentType.startsWith('video/');
        const isAudio = contentType.startsWith('audio/');
        const isImage = contentType.startsWith('image/');

        if (isVideo || isAudio || isImage) {
          const contentLengthHeader = headResp.headers.get('content-length');
          const contentRangeHeader = headResp.headers.get('content-range');
          let sizeBytes: number | null = contentLengthHeader ? Number(contentLengthHeader) : null;
          if ((!sizeBytes || sizeBytes <= 1) && contentRangeHeader) {
            const totalMatch = contentRangeHeader.match(/\/(\d+)$/);
            if (totalMatch) sizeBytes = Number(totalMatch[1]);
          }
          if (sizeBytes !== null && (!Number.isFinite(sizeBytes) || sizeBytes <= 0)) {
            sizeBytes = null;
          }

          const ext = extFromMimeOrUrl(contentType, finalUrl);
          const fileName = getFileNameFromUrl(finalUrl, ext);
          const title = fileName.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_-]+/g, ' ');
          const mediaType = isAudio ? 'audio' : isImage ? 'image' : 'video';
          const qualityLabel = isAudio
            ? `Original Audio (${ext.toUpperCase()})`
            : isImage
            ? `Original Image (${ext.toUpperCase()})`
            : `Original Stream (${ext.toUpperCase()})`;

          const dlToken = generateOpaqueToken(20);
          issueDownloadToken({
            token: dlToken,
            ownerId,
            targetUrl: finalUrl,
            fileName,
            mimeType: contentType,
            platform: 'direct',
            platformName: 'Direct Media',
            title,
            thumbnailUrl: isImage ? `/api/media/preview?token=${dlToken}` : undefined,
            quality: 'Original',
            format: ext.toUpperCase(),
            sizeBytes,
          });

          const formats: MediaFormatOption[] = [
            {
              id: dlToken,
              label: qualityLabel,
              quality: 'Original',
              format: ext.toUpperCase(),
              mimeType: contentType,
              type: mediaType,
              sizeBytes,
              sizeLabel: formatBytes(sizeBytes),
              recommended: true,
              downloadable: true,
              source: 'direct',
              note: 'Verified direct media stream ready for download.',
            },
          ];

          return {
            detectionId,
            url: finalUrl,
            platform: 'direct',
            platformName: 'Direct Media',
            title,
            mimeType: contentType,
            isDirectMedia: true,
            downloadAvailable: true,
            availabilityReason: 'Direct media file detected. You can preview and download this file now.',
            sourceType: 'direct_head',
            formats,
            previewUrl: `/api/media/preview?token=${dlToken}`,
            previewKind: mediaType,
            officialPageUrl: finalUrl,
            detectedAt: new Date().toISOString(),
            warnings,
          };
        }
      }
    } catch (err) {
      warnings.push(
        err instanceof Error
          ? `Direct stream inspection failed: ${err.message}`
          : 'Could not reach the remote URL for direct stream inspection.'
      );
    }
  }

  // 2) Check authorized media processor (if user connected their own licensed HTTPS endpoint)
  const { result: processorResult, warning: processorWarning } = await queryAuthorizedProcessor(
    cleanUrl,
    ownerId,
    platform,
    platformName
  );
  if (processorWarning) {
    warnings.push(processorWarning);
  }
  if (processorResult) {
    const combinedFormats = [...processorResult.formats];
    const hasImageFormat = combinedFormats.some((f) => f.type === 'image');
    if (processorResult.thumbnailUrl && !hasImageFormat) {
      try {
        await validateSafeExternalUrl(processorResult.thumbnailUrl);
        const thumbToken = generateOpaqueToken(20);
        const safeTitle = sanitizeFileName(
          `${processorResult.title || platformName}_thumbnail.jpg`,
          'jpg'
        );
        issueDownloadToken({
          token: thumbToken,
          ownerId,
          targetUrl: processorResult.thumbnailUrl,
          fileName: safeTitle,
          mimeType: 'image/jpeg',
          platform,
          platformName,
          title: `${processorResult.title || platformName} (Thumbnail)`,
          thumbnailUrl: processorResult.thumbnailUrl,
          quality: 'Thumbnail HD',
          format: 'JPG',
          sizeBytes: null,
        });
        combinedFormats.push({
          id: thumbToken,
          label: 'Official Thumbnail',
          quality: 'Thumbnail HD',
          format: 'JPG',
          mimeType: 'image/jpeg',
          type: 'image',
          sizeBytes: null,
          sizeLabel: 'Image',
          downloadable: true,
          source: 'thumbnail',
          note: 'Official thumbnail image returned by the authorized provider.',
        });
      } catch {
        // Ignore unsafe thumbnail URL
      }
    }

    return {
      detectionId,
      url: cleanUrl,
      platform,
      platformName,
      title: processorResult.title || `${platformName} Media`,
      author: processorResult.author,
      thumbnailUrl: processorResult.thumbnailUrl,
      duration: processorResult.duration,
      isDirectMedia: false,
      downloadAvailable: true,
      availabilityReason: 'Authorized media processor returned verified downloadable formats.',
      sourceType: 'authorized_processor',
      formats: combinedFormats,
      previewUrl: processorResult.thumbnailUrl,
      previewKind: 'thumbnail_only',
      officialPageUrl: cleanUrl,
      detectedAt: new Date().toISOString(),
      warnings,
    };
  }

  // 3) Check official YouTube Data API v3 when configured
  let ytApiData: Awaited<ReturnType<typeof fetchYouTubeApiMetadata>> = null;
  if (platform === 'youtube') {
    const videoId = extractYouTubeVideoId(parsedUrl);
    if (videoId) {
      ytApiData = await fetchYouTubeApiMetadata(videoId);
    }
  }

  // 4) Fetch public oEmbed metadata for platforms that support it
  const oembedData = await fetchOEmbed(platform, cleanUrl);

  const title = ytApiData?.title || oembedData?.title || `${platformName} Media Link`;
  const author = ytApiData?.author || oembedData?.author_name;
  const authorUrl = oembedData?.author_url;
  const thumbnailUrl = ytApiData?.thumbnailUrl || oembedData?.thumbnail_url;

  const formats: MediaFormatOption[] = [];

  // Only offer the real thumbnail download if a valid HTTPS thumbnail URL exists
  if (thumbnailUrl) {
    try {
      await validateSafeExternalUrl(thumbnailUrl);
      const thumbToken = generateOpaqueToken(20);
      const safeTitle = sanitizeFileName(`${title}_thumbnail.jpg`, 'jpg');
      issueDownloadToken({
        token: thumbToken,
        ownerId,
        targetUrl: thumbnailUrl,
        fileName: safeTitle,
        mimeType: 'image/jpeg',
        platform,
        platformName,
        title: `${title} (Thumbnail)`,
        thumbnailUrl,
        quality: 'Thumbnail HD',
        format: 'JPG',
        sizeBytes: null,
      });
      formats.push({
        id: thumbToken,
        label: 'Official Thumbnail',
        quality: 'Thumbnail HD',
        format: 'JPG',
        mimeType: 'image/jpeg',
        type: 'image',
        sizeBytes: null,
        sizeLabel: 'Image',
        recommended: true,
        downloadable: true,
        source: 'thumbnail',
        note: 'Genuine public thumbnail image from platform metadata.',
      });
    } catch {
      // Ignore unsafe thumbnail URL
    }
  }

  let availabilityReason =
    `Public metadata was retrieved from ${platformName}, but direct video/audio file extraction is not enabled. ` +
    `Connect an authorized media-processing endpoint in API Integrations or paste a direct media file URL (.mp4, .webm, .mp3) to download full media.`;

  if (!ytApiData && !oembedData) {
    availabilityReason =
      `${platformName} does not expose public unauthenticated video stream metadata here. ` +
      `To download full media legally, paste a direct authorized media file URL or configure an authorized provider in API Integrations.`;
  }

  return {
    detectionId,
    url: cleanUrl,
    platform,
    platformName,
    title,
    author,
    authorUrl,
    thumbnailUrl,
    duration: ytApiData?.duration,
    durationSeconds: ytApiData?.durationSeconds,
    viewCount: ytApiData?.viewCount,
    publishedAt: ytApiData?.publishedAt,
    description: ytApiData?.description,
    resolution: ytApiData?.resolution,
    isDirectMedia: false,
    downloadAvailable: formats.some((f) => f.downloadable),
    availabilityReason,
    sourceType: ytApiData ? 'youtube_api' : oembedData ? 'oembed' : 'url_parsed',
    formats,
    previewUrl: thumbnailUrl,
    previewKind: 'thumbnail_only',
    officialPageUrl: cleanUrl,
    detectedAt: new Date().toISOString(),
    warnings,
  };
}

export function webStreamToNodeReadable(webStream: ReadableStream<Uint8Array>): Readable {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return Readable.fromWeb(webStream as any);
}
