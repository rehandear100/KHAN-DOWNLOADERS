import { GoogleGenAI } from '@google/genai';
import type { GeminiAnalysisResult, GeminiStatus } from '../src/types/khan.ts';
import { loadDb, saveDb } from './db.ts';

const DEFAULT_MODEL = 'gemini-helium';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export function getGeminiStatus(): GeminiStatus {
  const db = loadDb();
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const configured = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
  return {
    configured,
    enabled: db.integrations.gemini.enabled,
    model: DEFAULT_MODEL,
    lastTestedAt: db.integrations.gemini.lastTestedAt,
    lastTestStatus: configured ? db.integrations.gemini.lastTestStatus : 'untested',
    lastLatencyMs: db.integrations.gemini.lastLatencyMs,
    lastError: db.integrations.gemini.lastError,
    source: configured ? 'server_env' : 'none',
  };
}

export async function testGeminiConnection(): Promise<GeminiStatus> {
  const db = loadDb();
  const client = getGeminiClient();
  if (!client) {
    db.integrations.gemini.lastTestedAt = new Date().toISOString();
    db.integrations.gemini.lastTestStatus = 'error';
    db.integrations.gemini.lastLatencyMs = null;
    db.integrations.gemini.lastError =
      'Server-side GEMINI_API_KEY is not configured. Add it in Settings > Secrets to enable AI features.';
    saveDb();
    return getGeminiStatus();
  }

  const startedAt = Date.now();
  try {
    const interaction = await client.interactions.create({
      model: DEFAULT_MODEL,
      input: 'Respond with exactly: READY',
      generation_config: { thinking_level: 'minimal' },
      store: false,
    });
    const latencyMs = Date.now() - startedAt;
    if (!interaction.output_text) {
      throw new Error('Gemini returned an empty response.');
    }
    db.integrations.gemini.lastTestedAt = new Date().toISOString();
    db.integrations.gemini.lastTestStatus = 'connected';
    db.integrations.gemini.lastLatencyMs = latencyMs;
    db.integrations.gemini.lastError = null;
    saveDb();
    return getGeminiStatus();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to reach Gemini API.';
    db.integrations.gemini.lastTestedAt = new Date().toISOString();
    db.integrations.gemini.lastTestStatus = 'error';
    db.integrations.gemini.lastLatencyMs = Date.now() - startedAt;
    db.integrations.gemini.lastError = message;
    saveDb();
    return getGeminiStatus();
  }
}

export async function analyzeWithGemini(payload: {
  url?: string;
  platform?: string;
  title?: string;
  metadata?: Record<string, unknown>;
  errorContext?: string;
  question?: string;
}): Promise<GeminiAnalysisResult> {
  const db = loadDb();
  if (!db.integrations.gemini.enabled) {
    throw new Error('Gemini integration is currently disabled. Enable it on the API Integrations page.');
  }

  const client = getGeminiClient();
  if (!client) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Set it in Settings > Secrets to use AI assistance.'
    );
  }

  const promptParts = [
    payload.url ? `URL: ${payload.url}` : null,
    payload.platform ? `Platform: ${payload.platform}` : null,
    payload.title ? `Title: ${payload.title}` : null,
    payload.metadata ? `Metadata JSON: ${JSON.stringify(payload.metadata).slice(0, 2000)}` : null,
    payload.errorContext ? `Error or Limitation: ${payload.errorContext}` : null,
    payload.question ? `User Question: ${payload.question}` : null,
  ].filter(Boolean);

  const startedAt = Date.now();
  const interaction = await client.interactions.create({
    model: DEFAULT_MODEL,
    system_instruction:
      'You are the technical assistant inside Khan Downloaders, a compliant media inspection and authorized download web app. ' +
      'Never suggest bypassing DRM, private logins, rate limits, or platform terms of service. ' +
      'Be honest that Gemini AI does not download videos itself; it interprets metadata, explains platform restrictions, and helps users with authorized downloads or direct media links. ' +
      'Keep answers crisp, helpful, and beginner-friendly.',
    input: promptParts.join('\n') || 'Explain how Khan Downloaders handles media URLs safely.',
    generation_config: { thinking_level: 'low' },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          summary: { type: 'string', description: '2-3 sentence helpful summary.' },
          platformNotes: { type: 'string', description: 'Honest note about the platform or media format.' },
          recommendedAction: { type: 'string', description: 'Best compliant next step for the user.' },
          troubleshootingTips: {
            type: 'array',
            items: { type: 'string' },
            description: 'Up to 3 short, practical tips.',
          },
        },
        required: ['summary', 'platformNotes', 'recommendedAction', 'troubleshootingTips'],
      },
    },
  });

  const latencyMs = Date.now() - startedAt;
  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('Gemini did not return any analysis text.');
  }

  let parsed: {
    summary: string;
    platformNotes: string;
    recommendedAction: string;
    troubleshootingTips: string[];
  };
  try {
    parsed = JSON.parse(rawText);
  } catch {
    parsed = {
      summary: rawText,
      platformNotes: 'General media analysis.',
      recommendedAction: 'Check available formats or connect an authorized provider.',
      troubleshootingTips: [],
    };
  }

  db.integrations.gemini.lastTestedAt = new Date().toISOString();
  db.integrations.gemini.lastTestStatus = 'connected';
  db.integrations.gemini.lastLatencyMs = latencyMs;
  db.integrations.gemini.lastError = null;
  saveDb();

  return {
    summary: parsed.summary || 'Analysis completed.',
    platformNotes: parsed.platformNotes || '',
    recommendedAction: parsed.recommendedAction || '',
    troubleshootingTips: Array.isArray(parsed.troubleshootingTips) ? parsed.troubleshootingTips.slice(0, 4) : [],
    model: DEFAULT_MODEL,
    latencyMs,
  };
}
