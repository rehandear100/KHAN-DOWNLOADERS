import { useCallback, useEffect, useRef, useState } from 'react';
import { Sidebar } from './components/Sidebar.tsx';
import { Header } from './components/Header.tsx';
import { HeroBanner } from './components/HeroBanner.tsx';
import { DownloaderWorkspace } from './components/DownloaderWorkspace.tsx';
import { RecentDownloadsStrip } from './components/RecentDownloadsStrip.tsx';
import { FreeVideosPage } from './components/FreeVideosPage.tsx';
import { HistoryPage } from './components/HistoryPage.tsx';
import { IntegrationsPage } from './components/IntegrationsPage.tsx';
import { SettingsPage } from './components/SettingsPage.tsx';
import { AuthPages } from './components/AuthPages.tsx';
import { UpgradeModal } from './components/UpgradeModal.tsx';
import { CinematicIntro } from './components/CinematicIntro.tsx';
import { ToastContainer, type ToastMessage } from './components/Toast.tsx';
import { api, getAuthToken, setAuthToken } from './services/api.ts';
import type {
  ActiveDownloadState,
  DetectedMedia,
  DownloadHistoryItem,
  GeminiStatus,
  MediaFormatOption,
  NotificationItem,
  PageId,
  PlatformId,
  PlatformIntegrationStatus,
  UserProfile,
  UserSettings,
} from './types/khan.ts';

const DEFAULT_SETTINGS: UserSettings = {
  theme: 'light',
  language: 'en',
  defaultQuality: '1080p',
  defaultFormat: 'MP4',
  autoDetectOnPaste: true,
  saveHistory: true,
  confirmBeforeClear: true,
  displayName: 'Rehan Nawaz',
  email: 'guest@khandownloader.app',
  avatarUrl: '/src/assets/images/avatar_user_profile_1798128670370.jpg',
};

const DEFAULT_GEMINI: GeminiStatus = {
  configured: false,
  enabled: true,
  model: 'gemini-helium',
  lastTestedAt: null,
  lastTestStatus: 'untested',
  lastLatencyMs: null,
  lastError: null,
  source: 'none',
};

const IDLE_DOWNLOAD: ActiveDownloadState = {
  status: 'idle',
  fileName: '',
  qualityLabel: '',
  progress: 0,
  loadedBytes: 0,
  totalBytes: null,
  speedBps: 0,
  message: 'Ready to download. Select a downloadable format and click Download Now.',
};

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(() => {
    try {
      return sessionStorage.getItem('khan_intro_seen') !== '1';
    } catch {
      return false;
    }
  });
  const [introAudio, setIntroAudio] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [historySearch, setHistorySearch] = useState('');

  const [user, setUser] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [history, setHistory] = useState<DownloadHistoryItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [geminiStatus, setGeminiStatus] = useState<GeminiStatus>(DEFAULT_GEMINI);
  const [platforms, setPlatforms] = useState<PlatformIntegrationStatus[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Downloader state
  const [urlInput, setUrlInput] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformId>('youtube');
  const [detecting, setDetecting] = useState(false);
  const [detectError, setDetectError] = useState<string | null>(null);
  const [detectedMedia, setDetectedMedia] = useState<DetectedMedia | null>(null);
  const [selectedFormatId, setSelectedFormatId] = useState<string | null>(null);
  const [activeDownload, setActiveDownload] = useState<ActiveDownloadState>(IDLE_DOWNLOAD);
  const downloadAbortRef = useRef<AbortController | null>(null);

  // Contextual hand-off into Integrations AI Helper
  const [aiContext, setAiContext] = useState<{
    url?: string;
    platform?: string;
    title?: string;
    errorContext?: string;
  }>({});

  const addToast = useCallback(
    (type: 'success' | 'error' | 'info', title: string, message: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings.theme]);

  const loadWorkspaceData = useCallback(async () => {
    try {
      const [meRes, histRes, notifRes, intRes] = await Promise.all([
        api.me(),
        api.getHistory(),
        api.getNotifications(),
        api.getIntegrations(),
      ]);
      setUser(meRes.user);
      setSettings(meRes.settings);
      setHistory(histRes.items);
      setNotifications(notifRes.items);
      setGeminiStatus(intRes.gemini);
      setPlatforms(intRes.platforms);
    } catch {
      // Keep graceful defaults if server is still booting
    }
  }, []);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  const refreshIntegrations = useCallback(async () => {
    const intRes = await api.getIntegrations();
    setGeminiStatus(intRes.gemini);
    setPlatforms(intRes.platforms);
    const notifRes = await api.getNotifications();
    setNotifications(notifRes.items);
  }, []);

  const refreshHistoryAndNotifs = useCallback(async () => {
    const [histRes, notifRes] = await Promise.all([api.getHistory(), api.getNotifications()]);
    setHistory(histRes.items);
    setNotifications(notifRes.items);
  }, []);

  const handleThemeChange = async (theme: 'light' | 'dark') => {
    setSettings((prev) => ({ ...prev, theme }));
    try {
      const res = await api.updateSettings({ theme });
      setSettings(res.settings);
    } catch {
      // Keep local theme active even if network fails
    }
  };

  const handleSaveSettings = async (patch: Partial<UserSettings>) => {
    const res = await api.updateSettings(patch);
    setSettings(res.settings);
    if (user && patch.displayName) {
      setUser({ ...user, name: res.settings.displayName });
    }
  };

  const handleDetectMedia = async (overrideUrl?: string) => {
    const targetUrl = (overrideUrl ?? urlInput).trim();
    if (!targetUrl) {
      setDetectError('Please paste a valid http:// or https:// media URL.');
      return;
    }
    setDetecting(true);
    setDetectError(null);
    setDetectedMedia(null);
    setSelectedFormatId(null);

    try {
      const result = await api.detectMedia(targetUrl);
      setDetectedMedia(result);
      setSelectedPlatform(result.platform);
      const firstDownloadable = result.formats.find((f) => f.downloadable);
      if (firstDownloadable) {
        setSelectedFormatId(firstDownloadable.id);
      }

      if (!result.isDirectMedia && result.sourceType !== 'authorized_processor') {
        addToast(
          'info',
          `${result.platformName} Metadata Found`,
          result.formats.length > 0
            ? 'Official thumbnail is available for download. Full video requires an authorized provider.'
            : 'Public metadata retrieved. No downloadable stream available.'
        );
        // Save metadata inspection record
        await api
          .recordHistory({
            fileName: `${result.title}.info`,
            title: result.title,
            sourceUrl: result.url,
            platform: result.platform,
            platformName: result.platformName,
            thumbnailUrl: result.thumbnailUrl,
            quality: result.resolution || 'Metadata',
            format: 'URL',
            sizeBytes: null,
            sizeLabel: 'Metadata',
            status: 'metadata_only',
            canRedownload: false,
          })
          .catch(() => {});
        void refreshHistoryAndNotifs();
      } else {
        addToast(
          'success',
          'Media Detected',
          `Found ${result.formats.length} downloadable format${result.formats.length === 1 ? '' : 's'}.`
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to inspect this URL.';
      setDetectError(msg);
      addToast('error', 'Detection Failed', msg);
    } finally {
      setDetecting(false);
    }
  };

  const streamDownloadByToken = async (meta: {
    token: string;
    fileName: string;
    title: string;
    sourceUrl: string;
    platform: PlatformId;
    platformName: string;
    thumbnailUrl?: string;
    quality: string;
    format: string;
    expectedSizeBytes: number | null;
  }) => {
    if (downloadAbortRef.current) {
      downloadAbortRef.current.abort();
    }
    const controller = new AbortController();
    downloadAbortRef.current = controller;

    setActiveDownload({
      status: 'downloading',
      fileName: meta.fileName,
      qualityLabel: meta.quality,
      progress: 0,
      loadedBytes: 0,
      totalBytes: meta.expectedSizeBytes,
      speedBps: 0,
      message: 'Connecting to media stream...',
    });

    const startedAt = Date.now();
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/media/download?token=${encodeURIComponent(meta.token)}`, {
        signal: controller.signal,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (!response.ok) {
        let errorMsg = `Download failed (HTTP ${response.status}).`;
        try {
          const data = await response.json();
          if (data?.error) errorMsg = data.error;
        } catch {
          // ignore
        }
        throw new Error(errorMsg);
      }

      const contentLengthHeader = response.headers.get('content-length');
      const totalBytes = contentLengthHeader
        ? Number(contentLengthHeader)
        : meta.expectedSizeBytes;
      const resolvedFileName = response.headers.get('x-khan-file-name') || meta.fileName;

      if (!response.body) {
        throw new Error('Browser did not receive a readable download stream.');
      }

      const reader = response.body.getReader();
      const chunks: BlobPart[] = [];
      let loadedBytes = 0;
      let lastUpdate = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          loadedBytes += value.byteLength;
          const now = Date.now();
          if (now - lastUpdate > 90) {
            lastUpdate = now;
            const elapsedSec = Math.max(0.1, (now - startedAt) / 1000);
            const speedBps = loadedBytes / elapsedSec;
            const progress = totalBytes && totalBytes > 0 ? Math.min(99, (loadedBytes / totalBytes) * 100) : 50;
            setActiveDownload({
              status: 'downloading',
              fileName: resolvedFileName,
              qualityLabel: meta.quality,
              progress,
              loadedBytes,
              totalBytes,
              speedBps,
              message: 'Downloading... Please wait',
            });
          }
        }
      }

      const blob = new Blob(chunks, {
        type: response.headers.get('content-type') || 'application/octet-stream',
      });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = resolvedFileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);

      setActiveDownload({
        status: 'completed',
        fileName: resolvedFileName,
        qualityLabel: meta.quality,
        progress: 100,
        loadedBytes,
        totalBytes: loadedBytes,
        speedBps: loadedBytes / Math.max(0.1, (Date.now() - startedAt) / 1000),
        message: 'Download complete! File saved to your browser downloads.',
      });

      await api.recordHistory({
        fileName: resolvedFileName,
        title: meta.title,
        sourceUrl: meta.sourceUrl,
        platform: meta.platform,
        platformName: meta.platformName,
        thumbnailUrl: meta.thumbnailUrl,
        quality: meta.quality,
        format: meta.format,
        sizeBytes: loadedBytes,
        status: 'completed',
        canRedownload: meta.platform === 'direct',
      });
      await refreshHistoryAndNotifs();
      addToast('success', 'Download Complete', `${resolvedFileName} has finished downloading.`);
    } catch (err) {
      if (controller.signal.aborted) {
        setActiveDownload({
          status: 'cancelled',
          fileName: meta.fileName,
          qualityLabel: meta.quality,
          progress: 0,
          loadedBytes: 0,
          totalBytes: meta.expectedSizeBytes,
          speedBps: 0,
          message: 'Download cancelled by user.',
        });
        await api
          .recordHistory({
            fileName: meta.fileName,
            title: meta.title,
            sourceUrl: meta.sourceUrl,
            platform: meta.platform,
            platformName: meta.platformName,
            thumbnailUrl: meta.thumbnailUrl,
            quality: meta.quality,
            format: meta.format,
            sizeBytes: meta.expectedSizeBytes,
            status: 'cancelled',
            canRedownload: meta.platform === 'direct',
          })
          .catch(() => {});
        void refreshHistoryAndNotifs();
        addToast('info', 'Download Cancelled', 'Transfer was stopped.');
        return;
      }

      const errorMsg = err instanceof Error ? err.message : 'Download interrupted.';
      setActiveDownload({
        status: 'error',
        fileName: meta.fileName,
        qualityLabel: meta.quality,
        progress: 0,
        loadedBytes: 0,
        totalBytes: meta.expectedSizeBytes,
        speedBps: 0,
        message: errorMsg,
        error: errorMsg,
      });
      await api
        .recordHistory({
          fileName: meta.fileName,
          title: meta.title,
          sourceUrl: meta.sourceUrl,
          platform: meta.platform,
          platformName: meta.platformName,
          thumbnailUrl: meta.thumbnailUrl,
          quality: meta.quality,
          format: meta.format,
          sizeBytes: meta.expectedSizeBytes,
          status: 'failed',
          errorMessage: errorMsg,
          canRedownload: meta.platform === 'direct',
        })
        .catch(() => {});
      void refreshHistoryAndNotifs();
      addToast('error', 'Download Failed', errorMsg);
    } finally {
      if (downloadAbortRef.current === controller) {
        downloadAbortRef.current = null;
      }
    }
  };

  const handleDownloadFormat = (format: MediaFormatOption) => {
    if (!detectedMedia || !format.downloadable) return;
    const safeExt = format.format.toLowerCase();
    const baseName =
      format.source === 'thumbnail'
        ? `${detectedMedia.title}_thumbnail.${safeExt}`
        : `${detectedMedia.title}.${safeExt}`;

    void streamDownloadByToken({
      token: format.id,
      fileName: baseName,
      title: detectedMedia.title,
      sourceUrl: detectedMedia.url,
      platform: detectedMedia.platform,
      platformName: detectedMedia.platformName,
      thumbnailUrl: detectedMedia.thumbnailUrl,
      quality: format.quality,
      format: format.format,
      expectedSizeBytes: format.sizeBytes,
    });
  };

  const handleRedownloadItem = async (item: DownloadHistoryItem) => {
    try {
      const res = await api.redownloadHistory(item.id);
      if (activePage !== 'downloader' && activePage !== 'dashboard') {
        setActivePage('downloader');
      }
      void streamDownloadByToken({
        token: res.token,
        fileName: res.fileName,
        title: item.title,
        sourceUrl: item.sourceUrl,
        platform: item.platform,
        platformName: item.platformName,
        thumbnailUrl: item.thumbnailUrl,
        quality: item.quality,
        format: item.format,
        expectedSizeBytes: item.sizeBytes,
      });
    } catch (err) {
      addToast('error', 'Re-download Unavailable', err instanceof Error ? err.message : 'Unable to start download.');
    }
  };

  const handleInspectUrl = (targetUrl: string) => {
    setUrlInput(targetUrl);
    setActivePage('downloader');
    void handleDetectMedia(targetUrl);
  };

  const handleHeaderSearchSubmit = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    if (/^https?:\/\//i.test(trimmed)) {
      setUrlInput(trimmed);
      setActivePage('downloader');
      void handleDetectMedia(trimmed);
    } else {
      setHistorySearch(trimmed);
      setActivePage('history');
    }
  };

  const handleClearDownloader = () => {
    setUrlInput('');
    setDetectError(null);
    setDetectedMedia(null);
    setSelectedFormatId(null);
    if (activeDownload.status !== 'downloading') {
      setActiveDownload(IDLE_DOWNLOAD);
    }
  };

  const handleCancelDownload = () => {
    if (downloadAbortRef.current) {
      downloadAbortRef.current.abort();
    }
  };

  const handleAskAi = (ctx: { url?: string; platform?: string; title?: string; errorContext?: string }) => {
    setAiContext(ctx);
    setActivePage('integrations');
  };

  const handleDeleteHistoryItem = async (id: string) => {
    try {
      await api.deleteHistoryItem(id);
      setHistory((prev) => prev.filter((item) => item.id !== id));
      addToast('info', 'Removed', 'History item deleted.');
    } catch (err) {
      addToast('error', 'Delete Failed', err instanceof Error ? err.message : 'Unable to delete record.');
    }
  };

  const handleClearHistory = async () => {
    try {
      await api.clearHistory();
      setHistory([]);
      addToast('info', 'History Cleared', 'All history records have been removed.');
    } catch (err) {
      addToast('error', 'Clear Failed', err instanceof Error ? err.message : 'Unable to clear history.');
    }
  };

  const handleAuthenticated = (token: string, nextUser: UserProfile, nextSettings: UserSettings) => {
    setAuthToken(token);
    setUser(nextUser);
    setSettings(nextSettings);
    void loadWorkspaceData();
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
    addToast('info', 'Signed Out', 'You are now using the guest workspace.');
    void loadWorkspaceData();
  };

  const handleIntroComplete = useCallback(() => {
    setIntroOpen(false);
    try {
      sessionStorage.setItem('khan_intro_seen', '1');
    } catch {
      // ignore
    }
  }, []);

  const isAuthPage =
    activePage === 'login' ||
    activePage === 'register' ||
    activePage === 'forgot-password' ||
    activePage === 'reset-password';

  return (
    <div className="min-h-screen flex bg-[#F8F8FF] dark:bg-[#0F1323] text-[#18213D] dark:text-slate-100 overflow-x-clip">
      <Sidebar
        activePage={activePage}
        onNavigate={(page) => setActivePage(page)}
        theme={settings.theme}
        onThemeChange={handleThemeChange}
        onOpenUpgrade={() => setUpgradeOpen(true)}
        onWatchIntro={() => {
          setIntroAudio(true);
          setIntroOpen(true);
        }}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSearchSubmit={handleHeaderSearchSubmit}
          notifications={notifications}
          onMarkAllRead={async () => {
            await api.markAllNotificationsRead();
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
          }}
          onDeleteNotification={async (id) => {
            await api.deleteNotification(id);
            setNotifications((prev) => prev.filter((n) => n.id !== id));
          }}
          user={user}
          displayName={settings.displayName}
          avatarUrl={settings.avatarUrl}
          onNavigate={(page) => setActivePage(page)}
          onLogout={handleLogout}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pb-8 pt-1 space-y-4">
          {isAuthPage ? (
            <AuthPages
              mode={activePage}
              onNavigate={setActivePage}
              onAuthenticated={handleAuthenticated}
              onToast={addToast}
            />
          ) : activePage === 'dashboard' ? (
            <>
              <HeroBanner variant="dashboard" />
              <DownloaderWorkspace
                mode="dashboard"
                url={urlInput}
                onUrlChange={setUrlInput}
                selectedPlatform={selectedPlatform}
                onSelectPlatform={setSelectedPlatform}
                detecting={detecting}
                detectError={detectError}
                detectedMedia={detectedMedia}
                selectedFormatId={selectedFormatId}
                onSelectFormatId={setSelectedFormatId}
                onDetect={handleDetectMedia}
                onClear={handleClearDownloader}
                onDownload={handleDownloadFormat}
                onCancelDownload={handleCancelDownload}
                activeDownload={activeDownload}
                autoDetectOnPaste={settings.autoDetectOnPaste}
                onNavigate={setActivePage}
                onAskAi={handleAskAi}
                onToast={addToast}
              />
              <RecentDownloadsStrip
                items={history}
                onNavigate={setActivePage}
                onRedownload={handleRedownloadItem}
                onInspectUrl={handleInspectUrl}
              />
            </>
          ) : activePage === 'downloader' ? (
            <>
              <HeroBanner variant="downloader" />
              <DownloaderWorkspace
                mode="downloader"
                url={urlInput}
                onUrlChange={setUrlInput}
                selectedPlatform={selectedPlatform}
                onSelectPlatform={setSelectedPlatform}
                detecting={detecting}
                detectError={detectError}
                detectedMedia={detectedMedia}
                selectedFormatId={selectedFormatId}
                onSelectFormatId={setSelectedFormatId}
                onDetect={handleDetectMedia}
                onClear={handleClearDownloader}
                onDownload={handleDownloadFormat}
                onCancelDownload={handleCancelDownload}
                activeDownload={activeDownload}
                autoDetectOnPaste={settings.autoDetectOnPaste}
                onNavigate={setActivePage}
                onAskAi={handleAskAi}
                onToast={addToast}
              />
            </>
          ) : activePage === 'library' ? (
            <FreeVideosPage
              onInspectUrl={handleInspectUrl}
              onToast={addToast}
            />
          ) : activePage === 'history' ? (
            <HistoryPage
              key={historySearch}
              items={history}
              initialSearch={historySearch}
              confirmBeforeClear={settings.confirmBeforeClear}
              onDeleteItem={handleDeleteHistoryItem}
              onClearAll={handleClearHistory}
              onRedownload={handleRedownloadItem}
              onInspectUrl={handleInspectUrl}
              onNavigate={setActivePage}
            />
          ) : activePage === 'integrations' ? (
            <IntegrationsPage
              key={`${aiContext.url || ''}-${aiContext.errorContext || ''}`}
              gemini={geminiStatus}
              platforms={platforms}
              onRefresh={refreshIntegrations}
              onToast={addToast}
              aiInitialUrl={aiContext.url}
              aiInitialError={aiContext.errorContext}
            />
          ) : (
            <SettingsPage
              key={settings.displayName + settings.theme + settings.defaultQuality}
              settings={settings}
              user={user}
              historyItems={history}
              onSaveSettings={handleSaveSettings}
              onClearHistory={handleClearHistory}
              onNavigate={setActivePage}
              onToast={addToast}
            />
          )}
        </main>

        {!isAuthPage && (
          <footer className="w-full border-t border-[#EAE8F5] dark:border-[#242B47] bg-white/60 dark:bg-[#14192C]/60">
            <div className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#777B91] dark:text-slate-400">
              <p className="font-medium text-center sm:text-left">
                <strong className="font-semibold text-[#18213D] dark:text-slate-200">Khan Downloaders</strong>{' '}
                · © 2026. All rights reserved.
              </p>
              <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5">
                <button
                  type="button"
                  onClick={() => setActivePage('dashboard')}
                  className="hover:text-[#7047E8] dark:hover:text-[#BBA7FF] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('downloader')}
                  className="hover:text-[#7047E8] dark:hover:text-[#BBA7FF] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Downloader
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('library')}
                  className="hover:text-[#7047E8] dark:hover:text-[#BBA7FF] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Free Videos
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('history')}
                  className="hover:text-[#7047E8] dark:hover:text-[#BBA7FF] transition-colors cursor-pointer whitespace-nowrap"
                >
                  History
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('integrations')}
                  className="hover:text-[#7047E8] dark:hover:text-[#BBA7FF] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Integrations
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('settings')}
                  className="hover:text-[#7047E8] dark:hover:text-[#BBA7FF] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Settings
                </button>
              </nav>
            </div>
          </footer>
        )}
      </div>

      <CinematicIntro
        open={introOpen}
        initialAudioEnabled={introAudio}
        onComplete={handleIntroComplete}
      />
      <UpgradeModal open={upgradeOpen} onClose={() => setUpgradeOpen(false)} />
      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
