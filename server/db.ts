import fs from 'fs';
import path from 'path';
import type {
  DownloadHistoryItem,
  NotificationItem,
  UserSettings,
  UserProfile,
} from '../src/types/khan.ts';

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

export interface StoredSession {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface StoredResetToken {
  token: string;
  userId: string;
  expiresAt: string;
  used: boolean;
}

export interface StoredPlatformIntegrations {
  gemini: {
    enabled: boolean;
    lastTestedAt: string | null;
    lastTestStatus: 'untested' | 'connected' | 'error';
    lastLatencyMs: number | null;
    lastError: string | null;
  };
  youtubeDataApi: {
    apiKey?: string;
    enabled: boolean;
    lastTestedAt: string | null;
    lastError: string | null;
  };
  authorizedProcessor: {
    endpointUrl?: string;
    apiToken?: string;
    enabled: boolean;
    lastTestedAt: string | null;
    lastError: string | null;
  };
}

export interface DownloadTokenRecord {
  token: string;
  ownerId: string;
  targetUrl: string;
  fileName: string;
  mimeType: string;
  platform: DownloadHistoryItem['platform'];
  platformName: string;
  title: string;
  thumbnailUrl?: string;
  quality: string;
  format: string;
  sizeBytes: number | null;
  expiresAt: string;
}

interface DatabaseSchema {
  users: StoredUser[];
  sessions: StoredSession[];
  resetTokens: StoredResetToken[];
  history: DownloadHistoryItem[];
  notifications: NotificationItem[];
  settingsByOwner: Record<string, UserSettings>;
  integrations: StoredPlatformIntegrations;
  downloadTokens: DownloadTokenRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'khan_downloader.json');

export const DEFAULT_AVATAR = '/src/assets/images/avatar_user_profile_1798128670370.jpg';

export function defaultSettings(overrides: Partial<UserSettings> = {}): UserSettings {
  return {
    theme: 'light',
    language: 'en',
    defaultQuality: '1080p',
    defaultFormat: 'MP4',
    autoDetectOnPaste: true,
    saveHistory: true,
    confirmBeforeClear: true,
    displayName: 'Rehan Nawaz',
    email: 'guest@khandownloader.app',
    avatarUrl: DEFAULT_AVATAR,
    ...overrides,
  };
}

function createInitialDb(): DatabaseSchema {
  return {
    users: [],
    sessions: [],
    resetTokens: [],
    history: [
      {
        id: 'hist-seed-1',
        ownerId: 'guest',
        fileName: 'Beautiful Sunset.mp4',
        title: 'Beautiful Sunset',
        sourceUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
        platform: 'youtube',
        platformName: 'YouTube',
        thumbnailUrl: '/src/assets/images/thumb_sunset_ocean_1798128670522.jpg',
        quality: '1080p HD',
        format: 'MP4',
        sizeBytes: 15938355,
        sizeLabel: '15.2 MB',
        status: 'metadata_only',
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        canRedownload: false,
      },
      {
        id: 'hist-seed-2',
        ownerId: 'guest',
        fileName: 'Cute Cat Video.mp4',
        title: 'Cute Cat Video',
        sourceUrl: 'https://vimeo.com/76979871',
        platform: 'vimeo',
        platformName: 'Vimeo',
        thumbnailUrl: '/src/assets/images/thumb_cat_portrait_1798128670981.jpg',
        quality: '720p HD',
        format: 'MP4',
        sizeBytes: 9122611,
        sizeLabel: '8.7 MB',
        status: 'metadata_only',
        createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
        canRedownload: false,
      },
      {
        id: 'hist-seed-3',
        ownerId: 'guest',
        fileName: 'Travel Vlog.mp4',
        title: 'Travel Vlog',
        sourceUrl: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
        platform: 'direct',
        platformName: 'Direct Media',
        thumbnailUrl: '/src/assets/images/thumb_city_skyline_1798128670694.jpg',
        quality: '720p HD',
        format: 'MP4',
        sizeBytes: 12687769,
        sizeLabel: '12.1 MB',
        status: 'completed',
        createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
        canRedownload: true,
      },
    ],
    notifications: [
      {
        id: 'notif-welcome-1',
        ownerId: 'guest',
        title: 'Welcome to Khan Downloaders',
        message: 'Paste a direct media URL to stream and download, or any social media link to inspect real metadata.',
        type: 'info',
        read: false,
        createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
      },
      {
        id: 'notif-security-2',
        ownerId: 'guest',
        title: 'Authorized Media Mode Active',
        message: 'Server-side URL validation protects all requests. Configure official APIs in API Integrations for extended metadata.',
        type: 'success',
        read: false,
        createdAt: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
      },
    ],
    settingsByOwner: {
      guest: defaultSettings(),
    },
    integrations: {
      gemini: {
        enabled: true,
        lastTestedAt: null,
        lastTestStatus: 'untested',
        lastLatencyMs: null,
        lastError: null,
      },
      youtubeDataApi: {
        enabled: false,
        lastTestedAt: null,
        lastError: null,
      },
      authorizedProcessor: {
        enabled: false,
        lastTestedAt: null,
        lastError: null,
      },
    },
    downloadTokens: [],
  };
}

let cachedDb: DatabaseSchema | null = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadDb(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  ensureDir();

  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
      const initial = createInitialDb();
      cachedDb = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
        resetTokens: Array.isArray(parsed.resetTokens) ? parsed.resetTokens : [],
        history: Array.isArray(parsed.history) ? parsed.history : initial.history,
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : initial.notifications,
        settingsByOwner: parsed.settingsByOwner ?? initial.settingsByOwner,
        integrations: {
          gemini: { ...initial.integrations.gemini, ...(parsed.integrations?.gemini ?? {}) },
          youtubeDataApi: { ...initial.integrations.youtubeDataApi, ...(parsed.integrations?.youtubeDataApi ?? {}) },
          authorizedProcessor: {
            ...initial.integrations.authorizedProcessor,
            ...(parsed.integrations?.authorizedProcessor ?? {}),
          },
        },
        downloadTokens: Array.isArray(parsed.downloadTokens) ? parsed.downloadTokens : [],
      };
      return cachedDb;
    } catch {
      cachedDb = createInitialDb();
      saveDb();
      return cachedDb;
    }
  }

  cachedDb = createInitialDb();
  saveDb();
  return cachedDb;
}

export function saveDb(): void {
  if (!cachedDb) return;
  ensureDir();
  // Prune expired download tokens and sessions on persist
  const now = Date.now();
  cachedDb.downloadTokens = cachedDb.downloadTokens.filter(
    (t) => new Date(t.expiresAt).getTime() > now
  ).slice(-200);
  cachedDb.sessions = cachedDb.sessions.filter(
    (s) => new Date(s.expiresAt).getTime() > now
  );
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(cachedDb, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function addNotification(
  ownerId: string,
  payload: Omit<NotificationItem, 'id' | 'ownerId' | 'read' | 'createdAt'>
): NotificationItem {
  const db = loadDb();
  const item: NotificationItem = {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ownerId,
    read: false,
    createdAt: new Date().toISOString(),
    ...payload,
  };
  db.notifications.unshift(item);
  db.notifications = db.notifications.slice(0, 100);
  saveDb();
  return item;
}

export function addHistoryItem(item: Omit<DownloadHistoryItem, 'id' | 'createdAt'>): DownloadHistoryItem {
  const db = loadDb();
  const entry: DownloadHistoryItem = {
    ...item,
    id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };
  db.history.unshift(entry);
  db.history = db.history.slice(0, 500);
  saveDb();
  return entry;
}

export function issueDownloadToken(record: Omit<DownloadTokenRecord, 'expiresAt'>): DownloadTokenRecord {
  const db = loadDb();
  const entry: DownloadTokenRecord = {
    ...record,
    expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
  };
  db.downloadTokens.push(entry);
  saveDb();
  return entry;
}

export function findDownloadToken(token: string): DownloadTokenRecord | undefined {
  const db = loadDb();
  const record = db.downloadTokens.find((t) => t.token === token);
  if (!record) return undefined;
  if (new Date(record.expiresAt).getTime() <= Date.now()) {
    return undefined;
  }
  return record;
}
