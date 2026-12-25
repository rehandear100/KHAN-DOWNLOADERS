import type {
  DetectedMedia,
  DownloadHistoryItem,
  GeminiAnalysisResult,
  GeminiStatus,
  NotificationItem,
  PlatformIntegrationStatus,
  UserProfile,
  UserSettings,
} from '../types/khan.ts';

// Keep auth bearer token strictly in JS memory (never localStorage/sessionStorage)
let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(path, { ...options, headers });
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const message = data?.error || `Request failed with status ${response.status}`;
    throw new Error(message);
  }
  return data as T;
}

export const api = {
  // Auth
  me: () =>
    apiRequest<{ authenticated: boolean; user: UserProfile | null; settings: UserSettings }>(
      '/api/auth/me'
    ),
  register: (payload: { name: string; email: string; password: string }) =>
    apiRequest<{ token: string; user: UserProfile; settings: UserSettings }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    apiRequest<{ token: string; user: UserProfile; settings: UserSettings }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () => apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  forgotPassword: (email: string) =>
    apiRequest<{ ok: boolean; message: string; resetToken?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  resetPassword: (payload: { token: string; newPassword: string }) =>
    apiRequest<{ ok: boolean; message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Media
  detectMedia: (url: string) =>
    apiRequest<DetectedMedia>('/api/media/detect', {
      method: 'POST',
      body: JSON.stringify({ url }),
    }),
  redownloadHistory: (id: string) =>
    apiRequest<{ token: string; fileName: string }>(`/api/history/${encodeURIComponent(id)}/redownload`, {
      method: 'POST',
    }),

  // History
  getHistory: () => apiRequest<{ items: DownloadHistoryItem[] }>('/api/history'),
  recordHistory: (entry: Partial<DownloadHistoryItem> & { fileName: string; sourceUrl: string }) =>
    apiRequest<{ item?: DownloadHistoryItem; skipped?: boolean }>('/api/history', {
      method: 'POST',
      body: JSON.stringify(entry),
    }),
  deleteHistoryItem: (id: string) =>
    apiRequest<{ ok: boolean }>(`/api/history/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  clearHistory: () => apiRequest<{ ok: boolean }>('/api/history', { method: 'DELETE' }),

  // Notifications
  getNotifications: () => apiRequest<{ items: NotificationItem[] }>('/api/notifications'),
  markAllNotificationsRead: () =>
    apiRequest<{ ok: boolean }>('/api/notifications/read-all', { method: 'POST' }),
  deleteNotification: (id: string) =>
    apiRequest<{ ok: boolean }>(`/api/notifications/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Settings
  getSettings: () => apiRequest<{ settings: UserSettings }>('/api/settings'),
  updateSettings: (settings: Partial<UserSettings>) =>
    apiRequest<{ settings: UserSettings }>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),

  // Integrations
  getIntegrations: () =>
    apiRequest<{ gemini: GeminiStatus; platforms: PlatformIntegrationStatus[] }>('/api/integrations'),
  toggleGemini: (enabled: boolean) =>
    apiRequest<{ gemini: GeminiStatus }>('/api/integrations/gemini/toggle', {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    }),
  testGemini: () =>
    apiRequest<{ gemini: GeminiStatus }>('/api/integrations/gemini/test', { method: 'POST' }),
  saveYouTubeKey: (apiKey: string) =>
    apiRequest<{ platforms: PlatformIntegrationStatus[] }>('/api/integrations/youtube', {
      method: 'POST',
      body: JSON.stringify({ apiKey }),
    }),
  testYouTube: () =>
    apiRequest<{ ok: boolean; platforms: PlatformIntegrationStatus[] }>('/api/integrations/youtube/test', {
      method: 'POST',
    }),
  disconnectYouTube: () =>
    apiRequest<{ platforms: PlatformIntegrationStatus[] }>('/api/integrations/youtube', {
      method: 'DELETE',
    }),
  saveProcessor: (payload: { endpointUrl: string; apiToken?: string }) =>
    apiRequest<{ platforms: PlatformIntegrationStatus[] }>('/api/integrations/processor', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  testProcessor: () =>
    apiRequest<{ ok: boolean; statusCode?: number; platforms: PlatformIntegrationStatus[] }>(
      '/api/integrations/processor/test',
      { method: 'POST' }
    ),
  disconnectProcessor: () =>
    apiRequest<{ platforms: PlatformIntegrationStatus[] }>('/api/integrations/processor', {
      method: 'DELETE',
    }),

  // Gemini AI Analysis
  analyzeWithGemini: (payload: {
    url?: string;
    platform?: string;
    title?: string;
    metadata?: Record<string, unknown>;
    errorContext?: string;
    question?: string;
  }) =>
    apiRequest<GeminiAnalysisResult>('/api/gemini/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
