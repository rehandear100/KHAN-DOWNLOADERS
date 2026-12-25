import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import {
  addHistoryItem,
  addNotification,
  defaultSettings,
  findDownloadToken,
  issueDownloadToken,
  loadDb,
  saveDb,
  type StoredUser,
} from './server/db.ts';
import { analyzeWithGemini, getGeminiStatus, testGeminiConnection } from './server/gemini.ts';
import { detectMediaFromUrl, mimeFromExtension, webStreamToNodeReadable } from './server/mediaDetector.ts';
import {
  createRateLimiter,
  formatBytes,
  generateOpaqueToken,
  hashPassword,
  maskSecret,
  safeFetch,
  sanitizeFileName,
  validateSafeExternalUrl,
  verifyPassword,
} from './server/security.ts';
import type { PlatformIntegrationStatus, UserProfile, UserSettings } from './src/types/khan.ts';

const PORT = Number(process.env.PORT || 3000);
const MAX_DOWNLOAD_BYTES = Number(process.env.MAX_DOWNLOAD_BYTES || 262_144_000); // 250 MB default
const DIST_DIR = path.resolve(process.cwd(), 'dist');

interface AuthedRequest extends Request {
  user?: StoredUser;
  ownerId?: string;
}

function sanitizeUser(u: StoredUser): UserProfile {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    avatarUrl: u.avatarUrl,
    createdAt: u.createdAt,
  };
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

function attachUserContext(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    req.ownerId = 'guest';
    next();
    return;
  }
  const db = loadDb();
  const session = db.sessions.find(
    (s) => s.token === token && new Date(s.expiresAt).getTime() > Date.now()
  );
  if (!session) {
    req.ownerId = 'guest';
    next();
    return;
  }
  const user = db.users.find((u) => u.id === session.userId);
  if (!user) {
    req.ownerId = 'guest';
    next();
    return;
  }
  req.user = user;
  req.ownerId = user.id;
  next();
}

function buildIntegrationsList(): PlatformIntegrationStatus[] {
  const db = loadDb();
  const ytKey = db.integrations.youtubeDataApi.apiKey || process.env.YOUTUBE_DATA_API_KEY?.trim();
  const procUrl = db.integrations.authorizedProcessor.endpointUrl || process.env.MEDIA_PROCESSOR_ENDPOINT?.trim();
  const procToken = db.integrations.authorizedProcessor.apiToken || process.env.MEDIA_PROCESSOR_TOKEN?.trim();

  return [
    {
      id: 'direct_streamer',
      name: 'Direct Media Streamer',
      category: 'built_in',
      description:
        'Built-in SSRF-protected proxy for downloading direct public MP4, WebM, MOV, MP3, M4A, WAV, OGG, and image links with live byte progress.',
      requiresKey: false,
      configured: true,
      enabled: true,
      status: 'ready',
      lastTestedAt: null,
      lastError: null,
      capabilities: ['Live byte progress', 'Inline video/audio preview', 'Range request seeking', 'Cancel anytime'],
      limitations: ['Only works on direct downloadable media file URLs (not proprietary web player pages).'],
    },
    {
      id: 'public_oembed',
      name: 'Public oEmbed Metadata',
      category: 'built_in',
      description:
        'Reads official public title, creator, and thumbnail metadata from YouTube, Vimeo, TikTok, Reddit, SoundCloud, Dailymotion, and X.',
      requiresKey: false,
      configured: true,
      enabled: true,
      status: 'ready',
      lastTestedAt: null,
      lastError: null,
      capabilities: ['Video title & author', 'Public thumbnail download', 'No API key required'],
      limitations: ['Does not return video/audio stream download URLs.'],
    },
    {
      id: 'youtube_data_api',
      name: 'YouTube Data API v3',
      category: 'official_api',
      description:
        'Connect an official Google Cloud YouTube Data API v3 key to retrieve duration, view counts, HD/SD status, publish dates, and descriptions.',
      requiresKey: true,
      configured: Boolean(ytKey),
      enabled: Boolean(ytKey && (db.integrations.youtubeDataApi.enabled || process.env.YOUTUBE_DATA_API_KEY)),
      keyHint: maskSecret(ytKey),
      status: db.integrations.youtubeDataApi.lastError
        ? 'error'
        : ytKey
        ? 'connected'
        : 'not_configured',
      lastTestedAt: db.integrations.youtubeDataApi.lastTestedAt,
      lastError: db.integrations.youtubeDataApi.lastError,
      capabilities: ['Full duration & view count', 'HD/SD definition metadata', 'High-res thumbnail selection'],
      limitations: ['Official API provides read-only metadata and does not serve downloadable video streams.'],
    },
    {
      id: 'authorized_processor',
      name: 'Authorized Media Processor',
      category: 'authorized_provider',
      description:
        'Connect your own licensed HTTPS media-processing endpoint returning approved format arrays for user-owned or authorized media.',
      requiresKey: false,
      configured: Boolean(procUrl),
      enabled: Boolean(procUrl && (db.integrations.authorizedProcessor.enabled || process.env.MEDIA_PROCESSOR_ENDPOINT)),
      endpointUrl: procUrl || '',
      keyHint: maskSecret(procToken),
      status: db.integrations.authorizedProcessor.lastError
        ? 'error'
        : procUrl
        ? 'connected'
        : 'not_configured',
      lastTestedAt: db.integrations.authorizedProcessor.lastTestedAt,
      lastError: db.integrations.authorizedProcessor.lastError,
      capabilities: ['Dynamic quality/format options', 'Authenticated server-to-server calls', 'SSRF-checked output URLs'],
      limitations: ['You must operate or license the endpoint yourself; never connect unauthorized scrapers.'],
    },
  ];
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Baseline security headers (no X-Frame-Options so preview iframe functions)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-XSS-Protection', '0');
    next();
  });

  app.use(express.json({ limit: '1mb' }));
  app.use(attachUserContext);

  const authLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 30, label: 'auth' });
  const detectLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 30, label: 'detect' });
  const geminiLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 20, label: 'gemini' });
  const downloadLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 20, label: 'download' });

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', app: 'Khan Downloaders', timestamp: new Date().toISOString() });
  });

  // ---------------- AUTH ROUTES ----------------
  app.post('/api/auth/register', authLimiter, (req: AuthedRequest, res: Response) => {
    const { name, email, password } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
      res.status(400).json({ error: 'Please enter your full name (2-80 characters).' });
      return;
    }
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const db = loadDb();
    const normalizedEmail = email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const userId = `usr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const newUser: StoredUser = {
      id: userId,
      name: name.trim(),
      email: normalizedEmail,
      avatarUrl: '/src/assets/images/avatar_user_profile_1798128670370.jpg',
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    db.settingsByOwner[userId] = defaultSettings({
      displayName: newUser.name,
      email: newUser.email,
      avatarUrl: newUser.avatarUrl,
    });

    const token = generateOpaqueToken(32);
    db.sessions.push({
      token,
      userId,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    });
    saveDb();

    addNotification(userId, {
      title: 'Account Created',
      message: `Welcome to Khan Downloaders, ${newUser.name}. Your workspace is ready.`,
      type: 'success',
    });

    res.status(201).json({
      token,
      user: sanitizeUser(newUser),
      settings: db.settingsByOwner[userId],
    });
  });

  app.post('/api/auth/login', authLimiter, (req: Request, res: Response) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const db = loadDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = generateOpaqueToken(32);
    db.sessions.push({
      token,
      userId: user.id,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    });
    saveDb();

    const settings = db.settingsByOwner[user.id] ?? defaultSettings({
      displayName: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl,
    });

    res.json({ token, user: sanitizeUser(user), settings });
  });

  app.post('/api/auth/logout', (req: AuthedRequest, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      const db = loadDb();
      db.sessions = db.sessions.filter((s) => s.token !== token);
      saveDb();
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const ownerId = req.ownerId || 'guest';
    const settings = db.settingsByOwner[ownerId] ?? defaultSettings();
    res.json({
      authenticated: Boolean(req.user),
      user: req.user ? sanitizeUser(req.user) : null,
      settings,
    });
  });

  app.post('/api/auth/forgot-password', authLimiter, (req: Request, res: Response) => {
    const { email } = req.body ?? {};
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) {
      // Do not leak account existence
      res.json({
        ok: true,
        message: 'If an account matches that email, password reset instructions have been prepared.',
      });
      return;
    }
    const resetToken = generateOpaqueToken(24);
    db.resetTokens = db.resetTokens.filter((r) => r.userId !== user.id);
    db.resetTokens.push({
      token: resetToken,
      userId: user.id,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      used: false,
    });
    saveDb();

    res.json({
      ok: true,
      message: 'A one-time password reset token has been generated (no external email server is configured).',
      resetToken,
    });
  });

  app.post('/api/auth/reset-password', authLimiter, (req: Request, res: Response) => {
    const { token, newPassword } = req.body ?? {};
    if (typeof token !== 'string' || token.trim().length < 10) {
      res.status(400).json({ error: 'A valid reset token is required.' });
      return;
    }
    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }
    const db = loadDb();
    const record = db.resetTokens.find(
      (r) => r.token === token.trim() && !r.used && new Date(r.expiresAt).getTime() > Date.now()
    );
    if (!record) {
      res.status(400).json({ error: 'This reset token is invalid or has expired.' });
      return;
    }
    const user = db.users.find((u) => u.id === record.userId);
    if (!user) {
      res.status(400).json({ error: 'Account could not be found.' });
      return;
    }
    user.passwordHash = hashPassword(newPassword);
    record.used = true;
    // Invalidate existing sessions after password change
    db.sessions = db.sessions.filter((s) => s.userId !== user.id);
    saveDb();
    res.json({ ok: true, message: 'Password updated successfully. You can now sign in.' });
  });

  // ---------------- MEDIA DETECTION & STREAMING ----------------
  app.post('/api/media/detect', detectLimiter, async (req: AuthedRequest, res: Response) => {
    const { url } = req.body ?? {};
    if (typeof url !== 'string' || !url.trim()) {
      res.status(400).json({ error: 'Please paste a valid media URL first.' });
      return;
    }

    try {
      const result = await detectMediaFromUrl(url.trim(), req.ownerId || 'guest');
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to inspect this URL.';
      res.status(400).json({ error: message });
    }
  });

  app.get('/api/media/preview', downloadLimiter, async (req: AuthedRequest, res: Response) => {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    const record = findDownloadToken(token);
    if (!record) {
      res.status(404).json({ error: 'Preview link expired. Please click Detect Media again.' });
      return;
    }

    const headers: Record<string, string> = {};
    if (typeof req.headers.range === 'string') {
      headers.Range = req.headers.range;
    }

    try {
      const { response } = await safeFetch(record.targetUrl, {
        method: 'GET',
        headers,
        timeoutMs: 20000,
      });
      if (!response.ok && response.status !== 206) {
        res.status(response.status).json({ error: 'Upstream server refused preview request.' });
        return;
      }

      const contentType = response.headers.get('content-type') || record.mimeType;
      res.status(response.status);
      res.setHeader('Content-Type', contentType);
      const cl = response.headers.get('content-length');
      if (cl) res.setHeader('Content-Length', cl);
      const cr = response.headers.get('content-range');
      if (cr) res.setHeader('Content-Range', cr);
      const ar = response.headers.get('accept-ranges');
      if (ar) res.setHeader('Accept-Ranges', ar);
      res.setHeader('Cache-Control', 'private, max-age=300');

      if (!response.body) {
        res.end();
        return;
      }
      const nodeStream = webStreamToNodeReadable(response.body);
      req.on('close', () => {
        nodeStream.destroy();
      });
      nodeStream.pipe(res);
    } catch (err) {
      if (!res.headersSent) {
        res.status(502).json({
          error: err instanceof Error ? err.message : 'Unable to stream preview.',
        });
      }
    }
  });

  app.get('/api/media/download', downloadLimiter, async (req: AuthedRequest, res: Response) => {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    const record = findDownloadToken(token);
    if (!record) {
      res.status(404).json({ error: 'Download session expired. Please re-detect the media URL.' });
      return;
    }
    const requesterOwner = req.ownerId || 'guest';
    if (record.ownerId !== requesterOwner) {
      res.status(403).json({ error: 'You are not authorized to access this download token.' });
      return;
    }

    const abortController = new AbortController();
    req.on('close', () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    });

    try {
      const { response } = await safeFetch(record.targetUrl, {
        method: 'GET',
        signal: abortController.signal,
        timeoutMs: 30_000,
      });

      if (!response.ok) {
        res.status(response.status).json({
          error: `Upstream host returned HTTP ${response.status}. The file may be unavailable or restricted.`,
        });
        return;
      }

      const contentLengthHeader = response.headers.get('content-length');
      const totalBytes = contentLengthHeader ? Number(contentLengthHeader) : null;
      if (totalBytes && totalBytes > MAX_DOWNLOAD_BYTES) {
        res.status(413).json({
          error: `File exceeds maximum allowed download size of ${formatBytes(MAX_DOWNLOAD_BYTES)}.`,
        });
        return;
      }

      const safeName = sanitizeFileName(record.fileName, record.format.toLowerCase());
      const contentType = response.headers.get('content-type') || record.mimeType || 'application/octet-stream';
      const baseMime = contentType.split(';')[0].trim().toLowerCase();
      if (baseMime === 'text/html' || baseMime === 'application/xhtml+xml') {
        res.status(502).json({
          error: 'Upstream server returned a web page instead of a media file. Check that the link points directly to a downloadable video, audio, or image.',
        });
        return;
      }

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
      if (totalBytes && Number.isFinite(totalBytes) && totalBytes > 0) {
        res.setHeader('Content-Length', String(totalBytes));
      }
      res.setHeader('X-Khan-File-Name', safeName);

      if (!response.body) {
        res.status(502).json({ error: 'Upstream response did not contain a downloadable body.' });
        return;
      }

      const reader = response.body.getReader();
      let streamed = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        streamed += value.byteLength;
        if (streamed > MAX_DOWNLOAD_BYTES) {
          await reader.cancel();
          res.destroy(new Error('File exceeded size limit during download.'));
          return;
        }
        if (!res.write(value)) {
          await new Promise<void>((resolve) => res.once('drain', resolve));
        }
      }
      res.end();
    } catch (err) {
      if (abortController.signal.aborted) {
        return;
      }
      if (!res.headersSent) {
        res.status(502).json({
          error: err instanceof Error ? err.message : 'Download stream interrupted.',
        });
      } else {
        res.end();
      }
    }
  });

  // Re-issue a download token for an existing direct media history record
  app.post('/api/history/:id/redownload', downloadLimiter, async (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const ownerId = req.ownerId || 'guest';
    const item = db.history.find((h) => h.id === req.params.id && h.ownerId === ownerId);
    if (!item) {
      res.status(404).json({ error: 'History record not found.' });
      return;
    }
    if (!item.canRedownload) {
      res.status(400).json({ error: 'This item is metadata-only and does not have a direct downloadable stream.' });
      return;
    }
    try {
      await validateSafeExternalUrl(item.sourceUrl);
      const token = generateOpaqueToken(20);
      issueDownloadToken({
        token,
        ownerId,
        targetUrl: item.sourceUrl,
        fileName: item.fileName,
        mimeType: mimeFromExtension(item.format, 'video/mp4'),
        platform: item.platform,
        platformName: item.platformName,
        title: item.title,
        thumbnailUrl: item.thumbnailUrl,
        quality: item.quality,
        format: item.format,
        sizeBytes: item.sizeBytes,
      });
      res.json({ token, fileName: item.fileName });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Cannot re-download this URL.' });
    }
  });

  // ---------------- HISTORY ROUTES ----------------
  app.get('/api/history', (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const ownerId = req.ownerId || 'guest';
    const items = db.history.filter((h) => h.ownerId === ownerId);
    res.json({ items });
  });

  app.post('/api/history', (req: AuthedRequest, res: Response) => {
    const ownerId = req.ownerId || 'guest';
    const db = loadDb();
    const settings = db.settingsByOwner[ownerId] ?? defaultSettings();
    if (!settings.saveHistory) {
      res.json({ skipped: true });
      return;
    }

    const body = req.body ?? {};
    if (typeof body.fileName !== 'string' || typeof body.sourceUrl !== 'string') {
      res.status(400).json({ error: 'Invalid history record.' });
      return;
    }

    const item = addHistoryItem({
      ownerId,
      fileName: sanitizeFileName(body.fileName, String(body.format || 'mp4').toLowerCase()),
      title: String(body.title || body.fileName).slice(0, 140),
      sourceUrl: body.sourceUrl.slice(0, 2048),
      platform: body.platform || 'other',
      platformName: String(body.platformName || 'Web Link').slice(0, 60),
      thumbnailUrl: typeof body.thumbnailUrl === 'string' ? body.thumbnailUrl : undefined,
      quality: String(body.quality || 'Original').slice(0, 40),
      format: String(body.format || 'MP4').slice(0, 12).toUpperCase(),
      sizeBytes: typeof body.sizeBytes === 'number' ? body.sizeBytes : null,
      sizeLabel: typeof body.sizeBytes === 'number' ? formatBytes(body.sizeBytes) : String(body.sizeLabel || 'Unknown size'),
      status: ['completed', 'failed', 'cancelled', 'metadata_only'].includes(body.status) ? body.status : 'completed',
      errorMessage: typeof body.errorMessage === 'string' ? body.errorMessage.slice(0, 300) : undefined,
      canRedownload: Boolean(body.canRedownload),
    });

    if (item.status === 'completed') {
      addNotification(ownerId, {
        title: 'Download Completed',
        message: `${item.fileName} (${item.sizeLabel}) finished successfully.`,
        type: 'success',
      });
    } else if (item.status === 'failed') {
      addNotification(ownerId, {
        title: 'Download Failed',
        message: item.errorMessage || `Failed to download ${item.fileName}.`,
        type: 'error',
      });
    }

    res.status(201).json({ item });
  });

  app.delete('/api/history/:id', (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const ownerId = req.ownerId || 'guest';
    const before = db.history.length;
    db.history = db.history.filter((h) => !(h.id === req.params.id && h.ownerId === ownerId));
    if (db.history.length === before) {
      res.status(404).json({ error: 'Record not found.' });
      return;
    }
    saveDb();
    res.json({ ok: true });
  });

  app.delete('/api/history', (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const ownerId = req.ownerId || 'guest';
    db.history = db.history.filter((h) => h.ownerId !== ownerId);
    saveDb();
    res.json({ ok: true });
  });

  // ---------------- NOTIFICATIONS ROUTES ----------------
  app.get('/api/notifications', (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const ownerId = req.ownerId || 'guest';
    const items = db.notifications.filter((n) => n.ownerId === ownerId);
    res.json({ items });
  });

  app.post('/api/notifications/read-all', (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const ownerId = req.ownerId || 'guest';
    for (const n of db.notifications) {
      if (n.ownerId === ownerId) n.read = true;
    }
    saveDb();
    res.json({ ok: true });
  });

  app.delete('/api/notifications/:id', (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const ownerId = req.ownerId || 'guest';
    db.notifications = db.notifications.filter((n) => !(n.id === req.params.id && n.ownerId === ownerId));
    saveDb();
    res.json({ ok: true });
  });

  // ---------------- SETTINGS ROUTES ----------------
  app.get('/api/settings', (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const ownerId = req.ownerId || 'guest';
    const settings = db.settingsByOwner[ownerId] ?? defaultSettings();
    res.json({ settings });
  });

  app.put('/api/settings', (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const ownerId = req.ownerId || 'guest';
    const current = db.settingsByOwner[ownerId] ?? defaultSettings();
    const patch = req.body ?? {};
    const next: UserSettings = {
      theme: patch.theme === 'dark' ? 'dark' : 'light',
      language: ['en', 'es', 'fr', 'ur', 'ar'].includes(patch.language) ? patch.language : current.language,
      defaultQuality: ['best', '1080p', '720p', '480p', '360p', 'mp3'].includes(patch.defaultQuality)
        ? patch.defaultQuality
        : current.defaultQuality,
      defaultFormat: ['MP4', 'WEBM', 'MP3', 'M4A'].includes(patch.defaultFormat)
        ? patch.defaultFormat
        : current.defaultFormat,
      autoDetectOnPaste:
        typeof patch.autoDetectOnPaste === 'boolean' ? patch.autoDetectOnPaste : current.autoDetectOnPaste,
      saveHistory: typeof patch.saveHistory === 'boolean' ? patch.saveHistory : current.saveHistory,
      confirmBeforeClear:
        typeof patch.confirmBeforeClear === 'boolean' ? patch.confirmBeforeClear : current.confirmBeforeClear,
      displayName:
        typeof patch.displayName === 'string' && patch.displayName.trim().length > 0
          ? patch.displayName.trim().slice(0, 60)
          : current.displayName,
      email:
        typeof patch.email === 'string' && patch.email.trim().length > 0
          ? patch.email.trim().slice(0, 120)
          : current.email,
      avatarUrl:
        typeof patch.avatarUrl === 'string' && patch.avatarUrl.startsWith('/')
          ? patch.avatarUrl
          : current.avatarUrl,
    };
    db.settingsByOwner[ownerId] = next;
    if (req.user) {
      req.user.name = next.displayName;
      req.user.avatarUrl = next.avatarUrl;
    }
    saveDb();
    res.json({ settings: next });
  });

  // ---------------- INTEGRATIONS ROUTES ----------------
  app.get('/api/integrations', (_req, res) => {
    res.json({
      gemini: getGeminiStatus(),
      platforms: buildIntegrationsList(),
    });
  });

  app.post('/api/integrations/gemini/toggle', (req: AuthedRequest, res: Response) => {
    const { enabled } = req.body ?? {};
    const db = loadDb();
    db.integrations.gemini.enabled = Boolean(enabled);
    saveDb();
    res.json({ gemini: getGeminiStatus() });
  });

  app.post('/api/integrations/gemini/test', geminiLimiter, async (req: AuthedRequest, res: Response) => {
    const status = await testGeminiConnection();
    addNotification(req.ownerId || 'guest', {
      title: status.lastTestStatus === 'connected' ? 'Gemini Connected' : 'Gemini Test Failed',
      message:
        status.lastTestStatus === 'connected'
          ? `Server-side Gemini responded in ${status.lastLatencyMs} ms.`
          : status.lastError || 'Gemini connection test failed.',
      type: status.lastTestStatus === 'connected' ? 'success' : 'error',
    });
    res.json({ gemini: status });
  });

  app.post('/api/integrations/youtube', (req: AuthedRequest, res: Response) => {
    const { apiKey } = req.body ?? {};
    if (typeof apiKey !== 'string' || apiKey.trim().length < 15) {
      res.status(400).json({ error: 'Please provide a valid YouTube Data API v3 key.' });
      return;
    }
    const db = loadDb();
    db.integrations.youtubeDataApi.apiKey = apiKey.trim();
    db.integrations.youtubeDataApi.enabled = true;
    db.integrations.youtubeDataApi.lastError = null;
    saveDb();
    res.json({ platforms: buildIntegrationsList() });
  });

  app.post('/api/integrations/youtube/test', detectLimiter, async (_req: Request, res: Response) => {
    const db = loadDb();
    const key = db.integrations.youtubeDataApi.apiKey || process.env.YOUTUBE_DATA_API_KEY?.trim();
    if (!key) {
      res.status(400).json({ error: 'No YouTube Data API v3 key is configured.' });
      return;
    }
    try {
      const { response } = await safeFetch(
        `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=aqz-KE-bpKQ&key=${encodeURIComponent(key)}`,
        { method: 'GET', timeoutMs: 8000 }
      );
      db.integrations.youtubeDataApi.lastTestedAt = new Date().toISOString();
      if (!response.ok) {
        const text = await response.text().catch(() => '');
        db.integrations.youtubeDataApi.lastError = `YouTube API returned HTTP ${response.status}. ${text.slice(0, 120)}`;
        saveDb();
        res.status(400).json({ error: db.integrations.youtubeDataApi.lastError, platforms: buildIntegrationsList() });
        return;
      }
      db.integrations.youtubeDataApi.lastError = null;
      db.integrations.youtubeDataApi.enabled = true;
      saveDb();
      res.json({ ok: true, platforms: buildIntegrationsList() });
    } catch (err) {
      db.integrations.youtubeDataApi.lastTestedAt = new Date().toISOString();
      db.integrations.youtubeDataApi.lastError = err instanceof Error ? err.message : 'Test failed.';
      saveDb();
      res.status(502).json({ error: db.integrations.youtubeDataApi.lastError, platforms: buildIntegrationsList() });
    }
  });

  app.delete('/api/integrations/youtube', (_req, res) => {
    const db = loadDb();
    db.integrations.youtubeDataApi = {
      enabled: false,
      lastTestedAt: null,
      lastError: null,
    };
    saveDb();
    res.json({ platforms: buildIntegrationsList() });
  });

  app.post('/api/integrations/processor', async (req: Request, res: Response) => {
    const { endpointUrl, apiToken } = req.body ?? {};
    if (typeof endpointUrl !== 'string' || !endpointUrl.trim()) {
      res.status(400).json({ error: 'Please provide an HTTPS endpoint URL.' });
      return;
    }
    try {
      const parsed = await validateSafeExternalUrl(endpointUrl.trim());
      if (parsed.protocol !== 'https:') {
        res.status(400).json({ error: 'For security, authorized media endpoints must use https://.' });
        return;
      }
      const db = loadDb();
      db.integrations.authorizedProcessor.endpointUrl = parsed.toString();
      if (typeof apiToken === 'string' && apiToken.trim()) {
        db.integrations.authorizedProcessor.apiToken = apiToken.trim();
      }
      db.integrations.authorizedProcessor.enabled = true;
      db.integrations.authorizedProcessor.lastError = null;
      saveDb();
      res.json({ platforms: buildIntegrationsList() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid endpoint URL.' });
    }
  });

  app.post('/api/integrations/processor/test', detectLimiter, async (_req: Request, res: Response) => {
    const db = loadDb();
    const endpoint = db.integrations.authorizedProcessor.endpointUrl || process.env.MEDIA_PROCESSOR_ENDPOINT?.trim();
    const token = db.integrations.authorizedProcessor.apiToken || process.env.MEDIA_PROCESSOR_TOKEN?.trim();
    if (!endpoint) {
      res.status(400).json({ error: 'No authorized media processor endpoint is configured.' });
      return;
    }
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const { response } = await safeFetch(endpoint, { method: 'HEAD', headers, timeoutMs: 7000 });
      db.integrations.authorizedProcessor.lastTestedAt = new Date().toISOString();
      if (response.status >= 500) {
        db.integrations.authorizedProcessor.lastError = `Endpoint returned HTTP ${response.status}.`;
        saveDb();
        res.status(502).json({ error: db.integrations.authorizedProcessor.lastError, platforms: buildIntegrationsList() });
        return;
      }
      db.integrations.authorizedProcessor.lastError = null;
      saveDb();
      res.json({ ok: true, statusCode: response.status, platforms: buildIntegrationsList() });
    } catch (err) {
      db.integrations.authorizedProcessor.lastTestedAt = new Date().toISOString();
      db.integrations.authorizedProcessor.lastError = err instanceof Error ? err.message : 'Connection failed.';
      saveDb();
      res.status(502).json({ error: db.integrations.authorizedProcessor.lastError, platforms: buildIntegrationsList() });
    }
  });

  app.delete('/api/integrations/processor', (_req, res) => {
    const db = loadDb();
    db.integrations.authorizedProcessor = {
      enabled: false,
      lastTestedAt: null,
      lastError: null,
    };
    saveDb();
    res.json({ platforms: buildIntegrationsList() });
  });

  // ---------------- GEMINI AI ANALYSIS ----------------
  app.post('/api/gemini/analyze', geminiLimiter, async (req: Request, res: Response) => {
    try {
      const result = await analyzeWithGemini(req.body ?? {});
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI analysis failed.';
      res.status(503).json({ error: message });
    }
  });

  // Unknown API route 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Mount Vite middleware in dev, or serve static dist in production
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(DIST_DIR);
  if (isProd) {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Khan Downloaders server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Khan Downloaders server:', err);
  process.exit(1);
});
