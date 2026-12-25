import { useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Loader2,
  Trash2,
  KeyRound,
  Server,
  Globe,
  HardDriveDownload,
  Send,
  Eye,
  EyeOff,
} from 'lucide-react';
import type {
  GeminiAnalysisResult,
  GeminiStatus,
  PlatformIntegrationStatus,
} from '../types/khan.ts';
import { api } from '../services/api.ts';

interface IntegrationsPageProps {
  gemini: GeminiStatus;
  platforms: PlatformIntegrationStatus[];
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
  aiInitialQuestion?: string;
  aiInitialUrl?: string;
  aiInitialError?: string;
}

export function IntegrationsPage({
  gemini,
  platforms,
  onRefresh,
  onToast,
  aiInitialQuestion = '',
  aiInitialUrl = '',
  aiInitialError = '',
}: IntegrationsPageProps) {
  const [testingGemini, setTestingGemini] = useState(false);
  const [togglingGemini, setTogglingGemini] = useState(false);

  // YouTube Data API v3 config state
  const [ytKey, setYtKey] = useState('');
  const [showYtKey, setShowYtKey] = useState(false);
  const [savingYt, setSavingYt] = useState(false);
  const [testingYt, setTestingYt] = useState(false);

  // Authorized Media Processor config state
  const [procUrl, setProcUrl] = useState(
    platforms.find((p) => p.id === 'authorized_processor')?.endpointUrl || ''
  );
  const [procToken, setProcToken] = useState('');
  const [showProcToken, setShowProcToken] = useState(false);
  const [savingProc, setSavingProc] = useState(false);
  const [testingProc, setTestingProc] = useState(false);

  // Gemini AI Media Helper
  const [aiQuestion, setAiQuestion] = useState(
    aiInitialQuestion ||
      (aiInitialError ? `Explain why this happened and what I should try next: ${aiInitialError}` : '')
  );
  const [aiUrl, setAiUrl] = useState(aiInitialUrl);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<GeminiAnalysisResult | null>(null);

  const handleToggleGemini = async () => {
    setTogglingGemini(true);
    try {
      await api.toggleGemini(!gemini.enabled);
      await onRefresh();
      onToast(
        'info',
        gemini.enabled ? 'Gemini Paused' : 'Gemini Enabled',
        gemini.enabled
          ? 'AI helper features are now paused.'
          : 'AI metadata and error assistance are active.'
      );
    } catch (err) {
      onToast('error', 'Update Failed', err instanceof Error ? err.message : 'Unable to toggle Gemini.');
    } finally {
      setTogglingGemini(false);
    }
  };

  const handleTestGemini = async () => {
    setTestingGemini(true);
    try {
      const res = await api.testGemini();
      await onRefresh();
      if (res.gemini.lastTestStatus === 'connected') {
        onToast('success', 'Gemini Connected', `Live response verified in ${res.gemini.lastLatencyMs} ms.`);
      } else {
        onToast('error', 'Connection Failed', res.gemini.lastError || 'Could not reach Gemini API.');
      }
    } catch (err) {
      onToast('error', 'Test Failed', err instanceof Error ? err.message : 'Unable to test Gemini.');
    } finally {
      setTestingGemini(false);
    }
  };

  const handleRunAiHelper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuestion.trim() && !aiUrl.trim()) return;
    setAiLoading(true);
    setAiError(null);
    setAiResult(null);
    try {
      const result = await api.analyzeWithGemini({
        url: aiUrl.trim() || undefined,
        errorContext: aiInitialError || undefined,
        question: aiQuestion.trim() || 'Explain how this URL works with Khan Downloaders.',
      });
      setAiResult(result);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to run AI analysis.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveYt = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingYt(true);
    try {
      await api.saveYouTubeKey(ytKey);
      setYtKey('');
      await onRefresh();
      onToast('success', 'YouTube API Saved', 'Key stored securely on the backend.');
    } catch (err) {
      onToast('error', 'Save Failed', err instanceof Error ? err.message : 'Invalid API key.');
    } finally {
      setSavingYt(false);
    }
  };

  const handleTestYt = async () => {
    setTestingYt(true);
    try {
      await api.testYouTube();
      await onRefresh();
      onToast('success', 'YouTube API Verified', 'Official YouTube metadata endpoint responded normally.');
    } catch (err) {
      await onRefresh();
      onToast('error', 'YouTube Test Failed', err instanceof Error ? err.message : 'Test failed.');
    } finally {
      setTestingYt(false);
    }
  };

  const handleSaveProcessor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProc(true);
    try {
      await api.saveProcessor({ endpointUrl: procUrl, apiToken: procToken || undefined });
      setProcToken('');
      await onRefresh();
      onToast('success', 'Processor Saved', 'Authorized HTTPS endpoint saved on the backend.');
    } catch (err) {
      onToast('error', 'Save Failed', err instanceof Error ? err.message : 'Invalid endpoint.');
    } finally {
      setSavingProc(false);
    }
  };

  const handleTestProcessor = async () => {
    setTestingProc(true);
    try {
      const res = await api.testProcessor();
      await onRefresh();
      onToast(
        'success',
        'Endpoint Reachable',
        `Authorized endpoint responded with HTTP ${res.statusCode ?? 200}.`
      );
    } catch (err) {
      await onRefresh();
      onToast('error', 'Processor Test Failed', err instanceof Error ? err.message : 'Unreachable.');
    } finally {
      setTestingProc(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#18213D] dark:text-white tracking-tight font-display">
          API Integrations
        </h1>
        <p className="text-sm text-[#777B91] dark:text-slate-400 mt-0.5">
          Manage AI assistance, official metadata APIs, and authorized media-processing endpoints.
        </p>
      </div>

      {/* Security Guarantee Notice */}
      <div className="rounded-2xl bg-[#F3F0FF] dark:bg-[#211E44] border border-[#DED7FF] dark:border-[#39326A] p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#7047E8] dark:text-[#BBA7FF] shrink-0 mt-0.5" />
        <div className="text-xs sm:text-[13px] text-[#352C64] dark:text-slate-200 leading-relaxed">
          <strong className="font-bold">Server-side credential protection:</strong> API keys and provider tokens are handled strictly on the backend and never exposed to browser code. Actual video downloads require direct media URLs or authorized provider endpoints—Gemini AI provides metadata interpretation and error help only.
        </div>
      </div>

      {/* A. GEMINI API INTEGRATION */}
      <section className="rounded-[22px] bg-white dark:bg-[#191F36] border border-[#DCD5FF] dark:border-[#373264] p-5 sm:p-6 khan-shadow-soft space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl khan-nav-active text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#18213D] dark:text-white">
                Gemini AI Integration
              </h2>
              <p className="text-xs sm:text-[13px] text-[#777B91] dark:text-slate-300 mt-0.5 max-w-xl leading-relaxed">
                Managed securely through your server environment (<span className="font-mono text-[11.5px]">GEMINI_API_KEY</span> in <strong>Settings &gt; Secrets</strong>). Powers metadata interpretation, platform limitation explanations, and download troubleshooting.
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span
                  className={`inline-flex items-center gap-1.5 font-semibold ${
                    gemini.lastTestStatus === 'connected'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : gemini.lastTestStatus === 'error'
                      ? 'text-rose-600 dark:text-rose-400'
                      : gemini.configured
                      ? 'text-[#7047E8] dark:text-[#BBA7FF]'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {gemini.lastTestStatus === 'connected' ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {gemini.lastTestStatus === 'connected'
                      ? 'Connected & Verified'
                      : gemini.lastTestStatus === 'error'
                      ? 'Connection Error'
                      : gemini.configured
                      ? 'Key Detected (Untested)'
                      : 'Not Configured in Secrets'}
                  </span>
                </span>
                <span aria-hidden="true" className="text-[#DCD5FF] dark:text-slate-600">·</span>
                <span className="text-[#5B6075] dark:text-slate-400 font-mono text-[11.5px]">
                  {gemini.model}
                </span>
                {gemini.lastLatencyMs !== null && (
                  <>
                    <span aria-hidden="true" className="text-[#DCD5FF] dark:text-slate-600">·</span>
                    <span className="text-[#5B6075] dark:text-slate-400 tabular-nums">
                      {gemini.lastLatencyMs} ms
                    </span>
                  </>
                )}
              </div>
              {gemini.lastError && (
                <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{gemini.lastError}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleGemini}
              disabled={togglingGemini}
              className="h-10 px-4 rounded-xl border border-[#DFDDF0] dark:border-[#323A5C] bg-white dark:bg-[#14192C] text-xs font-semibold text-[#18213D] dark:text-white hover:bg-[#F7F5FF] dark:hover:bg-white/8 cursor-pointer"
            >
              {gemini.enabled ? 'Disable AI' : 'Enable AI'}
            </button>
            <button
              type="button"
              onClick={handleTestGemini}
              disabled={testingGemini}
              className="h-10 px-4 rounded-xl text-xs font-semibold text-white khan-gradient-btn disabled:opacity-55 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {testingGemini && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Test Connection</span>
            </button>
          </div>
        </div>

        {/* Live AI Media Helper */}
        <div className="pt-4 border-t border-[#EFEFF8] dark:border-[#28304F]">
          <h3 className="text-sm font-bold text-[#18213D] dark:text-white mb-2.5">
            AI Media & Error Assistant
          </h3>
          <form onSubmit={handleRunAiHelper} className="space-y-2.5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <input
                type="url"
                value={aiUrl}
                onChange={(e) => setAiUrl(e.target.value)}
                placeholder="Optional URL to explain..."
                className="md:col-span-1 w-full min-w-0 h-10 px-3.5 rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#E2E0F0] dark:border-[#2D3554] text-xs text-[#18213D] dark:text-white focus:outline-none focus:border-[#7047E8]"
              />
              <div className="md:col-span-2 flex flex-col sm:flex-row gap-2 min-w-0">
                <input
                  type="text"
                  value={aiQuestion}
                  onChange={(e) => setAiQuestion(e.target.value)}
                  placeholder="Ask about a video format, metadata error, or platform compatibility..."
                  className="flex-1 min-w-0 h-10 px-3.5 rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#E2E0F0] dark:border-[#2D3554] text-xs text-[#18213D] dark:text-white focus:outline-none focus:border-[#7047E8]"
                />
                <button
                  type="submit"
                  disabled={aiLoading || (!aiQuestion.trim() && !aiUrl.trim())}
                  className="h-10 px-5 rounded-xl text-xs font-semibold text-white khan-gradient-btn disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Ask</span>
                </button>
              </div>
            </div>
          </form>

          {aiError && (
            <div className="mt-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300">
              {aiError}
            </div>
          )}

          {aiResult && (
            <div className="mt-3 p-4 rounded-2xl bg-[#F8F6FF] dark:bg-[#1F2342] border border-[#E4DDFF] dark:border-[#373166] space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#5A3AE0] dark:text-[#C4B5FD]">AI Response</span>
                <span className="text-[11px] text-[#777B91] dark:text-slate-400 tabular-nums">
                  {aiResult.model} · {aiResult.latencyMs} ms
                </span>
              </div>
              <p className="text-[#18213D] dark:text-slate-100 leading-relaxed">{aiResult.summary}</p>
              {aiResult.platformNotes && (
                <p className="text-[#5B6075] dark:text-slate-300 leading-relaxed">
                  <strong>Platform note:</strong> {aiResult.platformNotes}
                </p>
              )}
              {aiResult.recommendedAction && (
                <p className="text-[#5B6075] dark:text-slate-300 leading-relaxed">
                  <strong>Recommended step:</strong> {aiResult.recommendedAction}
                </p>
              )}
              {aiResult.troubleshootingTips.length > 0 && (
                <ul className="list-disc pl-4 space-y-1 text-[#5B6075] dark:text-slate-300">
                  {aiResult.troubleshootingTips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </section>

      {/* B. PLATFORM & AUTHORIZED MEDIA INTEGRATIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {platforms.map((plat) => {
          const Icon =
            plat.id === 'direct_streamer'
              ? HardDriveDownload
              : plat.id === 'public_oembed'
              ? Globe
              : plat.id === 'youtube_data_api'
              ? KeyRound
              : Server;

          const statusColor =
            plat.status === 'connected' || plat.status === 'ready'
              ? 'text-emerald-600 dark:text-emerald-400'
              : plat.status === 'error'
              ? 'text-rose-600 dark:text-rose-400'
              : 'text-[#777B91] dark:text-slate-400';

          const statusText =
            plat.status === 'ready'
              ? 'Built-in & Ready'
              : plat.status === 'connected'
              ? 'Configured'
              : plat.status === 'error'
              ? 'Attention Needed'
              : 'Not Configured';

          return (
            <section
              key={plat.id}
              className="rounded-[22px] bg-white dark:bg-[#191F36] border border-[#EAE8F5] dark:border-[#272E4C] p-5 khan-shadow-soft flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#F2EEFF] dark:bg-[#272250] text-[#7047E8] dark:text-[#BBA7FF] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-[15.5px] font-bold text-[#18213D] dark:text-white">
                        {plat.name}
                      </h3>
                      <p className={`text-xs font-semibold ${statusColor}`}>{statusText}</p>
                    </div>
                  </div>
                  {plat.keyHint && (
                    <span className="text-[11px] font-mono text-[#777B91] dark:text-slate-400">
                      {plat.keyHint}
                    </span>
                  )}
                </div>

                <p className="mt-3 text-xs text-[#5B6075] dark:text-slate-300 leading-relaxed">
                  {plat.description}
                </p>

                <div className="mt-3 space-y-1 text-[11.5px]">
                  <p className="text-[#18213D] dark:text-slate-200 font-semibold">Capabilities:</p>
                  <p className="text-[#5B6075] dark:text-slate-400">{plat.capabilities.join(' · ')}</p>
                  <p className="text-[#777B91] dark:text-slate-400 pt-1">
                    <strong>Note:</strong> {plat.limitations[0]}
                  </p>
                </div>

                {plat.lastError && (
                  <p className="mt-2.5 text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 p-2.5 rounded-xl">
                    {plat.lastError}
                  </p>
                )}
              </div>

              {/* Dynamic configuration forms for external providers */}
              {plat.id === 'youtube_data_api' && (
                <form onSubmit={handleSaveYt} className="pt-3 border-t border-[#F0EFF8] dark:border-[#28304F] space-y-2.5">
                  <div className="flex flex-col sm:flex-row gap-2 min-w-0">
                    <div className="relative flex-1 min-w-0">
                      <input
                        type={showYtKey ? 'text' : 'password'}
                        value={ytKey}
                        onChange={(e) => setYtKey(e.target.value)}
                        placeholder={plat.configured ? 'Replace YouTube Data API v3 key...' : 'Paste YouTube Data API v3 key...'}
                        className="w-full h-10 pl-3.5 pr-9 rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#E2E0F0] dark:border-[#2D3554] text-xs text-[#18213D] dark:text-white focus:outline-none focus:border-[#7047E8]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowYtKey((v) => !v)}
                        aria-label="Toggle key visibility"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#777B91] hover:text-[#18213D] dark:hover:text-white cursor-pointer"
                      >
                        {showYtKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <button
                      type="submit"
                      disabled={savingYt || !ytKey.trim()}
                      className="h-10 px-4 rounded-xl text-xs font-semibold text-white khan-gradient-btn disabled:opacity-50 cursor-pointer shrink-0"
                    >
                      {savingYt ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!plat.configured || testingYt}
                      onClick={handleTestYt}
                      className="px-3 py-1.5 rounded-lg bg-[#F4F2FC] dark:bg-[#232947] text-xs font-semibold text-[#5A3AE0] dark:text-[#C4B5FD] hover:bg-[#EAE5FF] disabled:opacity-45 cursor-pointer"
                    >
                      {testingYt ? 'Testing...' : 'Test Connection'}
                    </button>
                    {plat.configured && (
                      <button
                        type="button"
                        onClick={async () => {
                          await api.disconnectYouTube();
                          await onRefresh();
                          onToast('info', 'Disconnected', 'YouTube Data API key removed from backend.');
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Disconnect</span>
                      </button>
                    )}
                  </div>
                </form>
              )}

              {plat.id === 'authorized_processor' && (
                <form onSubmit={handleSaveProcessor} className="pt-3 border-t border-[#F0EFF8] dark:border-[#28304F] space-y-2.5">
                  <input
                    type="url"
                    value={procUrl}
                    onChange={(e) => setProcUrl(e.target.value)}
                    placeholder="https://your-authorized-service.example.com/resolve"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#E2E0F0] dark:border-[#2D3554] text-xs text-[#18213D] dark:text-white focus:outline-none focus:border-[#7047E8]"
                  />
                  <div className="flex flex-col sm:flex-row gap-2 min-w-0">
                    <div className="relative flex-1 min-w-0">
                      <input
                        type={showProcToken ? 'text' : 'password'}
                        value={procToken}
                        onChange={(e) => setProcToken(e.target.value)}
                        placeholder="Optional Bearer token..."
                        className="w-full h-10 pl-3.5 pr-9 rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#E2E0F0] dark:border-[#2D3554] text-xs text-[#18213D] dark:text-white focus:outline-none focus:border-[#7047E8]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowProcToken((v) => !v)}
                        aria-label="Toggle token visibility"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#777B91] hover:text-[#18213D] dark:hover:text-white cursor-pointer"
                      >
                        {showProcToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <button
                      type="submit"
                      disabled={savingProc || !procUrl.trim()}
                      className="h-10 px-4 rounded-xl text-xs font-semibold text-white khan-gradient-btn disabled:opacity-50 cursor-pointer shrink-0"
                    >
                      {savingProc ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!plat.configured || testingProc}
                      onClick={handleTestProcessor}
                      className="px-3 py-1.5 rounded-lg bg-[#F4F2FC] dark:bg-[#232947] text-xs font-semibold text-[#5A3AE0] dark:text-[#C4B5FD] hover:bg-[#EAE5FF] disabled:opacity-45 cursor-pointer"
                    >
                      {testingProc ? 'Testing...' : 'Test Endpoint'}
                    </button>
                    {plat.configured && (
                      <button
                        type="button"
                        onClick={async () => {
                          await api.disconnectProcessor();
                          setProcUrl('');
                          await onRefresh();
                          onToast('info', 'Disconnected', 'Authorized processor endpoint removed.');
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Disconnect</span>
                      </button>
                    )}
                  </div>
                  <details className="rounded-xl bg-[#F8F8FF] dark:bg-[#14192C] border border-[#E5E3F2] dark:border-[#2C3454] px-3 py-2 text-[11px] text-[#5B6075] dark:text-slate-300">
                    <summary className="font-semibold text-[#5A3AE0] dark:text-[#B4A0FF] cursor-pointer select-none">
                      Expected endpoint format
                    </summary>
                    <p className="mt-1.5 leading-relaxed">
                      Accepts <code className="font-mono text-[10.5px]">POST &#123; &quot;url&quot; &#125;</code> and returns JSON with{' '}
                      <code className="font-mono text-[10.5px]">title</code>, optional <code className="font-mono text-[10.5px]">thumbnailUrl</code>, and{' '}
                      <code className="font-mono text-[10.5px]">formats: [&#123; url, label, quality, format, type &#125;]</code>.
                    </p>
                  </details>
                </form>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
