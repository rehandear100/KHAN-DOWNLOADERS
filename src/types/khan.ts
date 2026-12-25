export type PageId =
  | 'dashboard'
  | 'downloader'
  | 'library'
  | 'history'
  | 'integrations'
  | 'settings'
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'reset-password';

export type PlatformId =
  | 'youtube'
  | 'facebook'
  | 'instagram'
  | 'tiktok'
  | 'snapchat'
  | 'twitter'
  | 'pinterest'
  | 'vimeo'
  | 'reddit'
  | 'soundcloud'
  | 'dailymotion'
  | 'linkedin'
  | 'threads'
  | 'quora'
  | 'direct'
  | 'other';

export type DownloadStatus = 'completed' | 'failed' | 'cancelled' | 'metadata_only';

export type MediaFormatType = 'video' | 'audio' | 'image';

export interface MediaFormatOption {
  id: string;
  label: string;
  quality: string;
  format: string;
  mimeType: string;
  type: MediaFormatType;
  sizeBytes: number | null;
  sizeLabel: string;
  recommended?: boolean;
  downloadable: boolean;
  source: 'direct' | 'authorized_processor' | 'thumbnail';
  note?: string;
}

export interface DetectedMedia {
  detectionId: string;
  url: string;
  platform: PlatformId;
  platformName: string;
  title: string;
  author?: string;
  authorUrl?: string;
  thumbnailUrl?: string;
  duration?: string;
  durationSeconds?: number;
  viewCount?: string;
  publishedAt?: string;
  description?: string;
  resolution?: string;
  mimeType?: string;
  isDirectMedia: boolean;
  downloadAvailable: boolean;
  availabilityReason: string;
  sourceType: 'direct_head' | 'oembed' | 'youtube_api' | 'authorized_processor' | 'url_parsed';
  formats: MediaFormatOption[];
  previewUrl?: string;
  previewKind?: 'video' | 'audio' | 'image' | 'thumbnail_only';
  officialPageUrl: string;
  detectedAt: string;
  warnings: string[];
}

export interface DownloadHistoryItem {
  id: string;
  ownerId: string;
  fileName: string;
  title: string;
  sourceUrl: string;
  platform: PlatformId;
  platformName: string;
  thumbnailUrl?: string;
  quality: string;
  format: string;
  sizeBytes: number | null;
  sizeLabel: string;
  status: DownloadStatus;
  errorMessage?: string;
  createdAt: string;
  canRedownload: boolean;
  downloadToken?: string;
}

export interface NotificationItem {
  id: string;
  ownerId: string;
  title: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
  read: boolean;
  createdAt: string;
}

export interface UserSettings {
  theme: 'light' | 'dark';
  language: 'en' | 'es' | 'fr' | 'ur' | 'ar';
  defaultQuality: 'best' | '1080p' | '720p' | '480p' | '360p' | 'mp3';
  defaultFormat: 'MP4' | 'WEBM' | 'MP3' | 'M4A';
  autoDetectOnPaste: boolean;
  saveHistory: boolean;
  confirmBeforeClear: boolean;
  displayName: string;
  email: string;
  avatarUrl: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  createdAt: string;
}

export interface GeminiStatus {
  configured: boolean;
  enabled: boolean;
  model: string;
  lastTestedAt: string | null;
  lastTestStatus: 'untested' | 'connected' | 'error';
  lastLatencyMs: number | null;
  lastError: string | null;
  source: 'server_env' | 'none';
}

export interface PlatformIntegrationStatus {
  id: 'youtube_data_api' | 'authorized_processor' | 'public_oembed' | 'direct_streamer';
  name: string;
  category: 'official_api' | 'authorized_provider' | 'built_in';
  description: string;
  requiresKey: boolean;
  configured: boolean;
  enabled: boolean;
  endpointUrl?: string;
  keyHint?: string;
  status: 'connected' | 'not_configured' | 'error' | 'ready';
  lastTestedAt: string | null;
  lastError: string | null;
  capabilities: string[];
  limitations: string[];
}

export interface ActiveDownloadState {
  status: 'idle' | 'downloading' | 'completed' | 'cancelled' | 'error';
  fileName: string;
  qualityLabel: string;
  progress: number;
  loadedBytes: number;
  totalBytes: number | null;
  speedBps: number;
  message: string;
  error?: string;
}

export interface GeminiAnalysisResult {
  summary: string;
  platformNotes: string;
  recommendedAction: string;
  troubleshootingTips: string[];
  model: string;
  latencyMs: number;
}
