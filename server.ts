import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';
import {gatherLiveWebContext} from './serverTools.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const apiKey = process.env.GEMINI_API_KEY;

const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Gemini 3.8 TTS and audio models
const audioAi = new GoogleGenAI({
  apiKey,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ALLOWED_VOICES = new Set([
  'Kore',
  'Puck',
  'Charon',
  'Fenrir',
  'Zephyr',
  'Mei',
  'Yuki',
  'Sora',
  'Priya',
]);

const VOICE_CONFIG_MAP: Record<
  string,
  {baseVoice: string; style: string; customPersona?: boolean}
> = {
  Kore: {
    baseVoice: 'Kore',
    style: 'Warm, gentle, friendly companion voice with natural relaxed pacing',
  },
  Puck: {
    baseVoice: 'Puck',
    style: 'Energetic, cheerful, lively playful robot voice with bright inflection',
  },
  Zephyr: {
    baseVoice: 'Zephyr',
    style: 'Crisp, airy, ultra-clear futuristic smart robot assistant voice with precise diction',
  },
  Charon: {
    baseVoice: 'Charon',
    style: 'Deep, low, calm, steady baritone voice with unhurried thoughtful cadence',
  },
  Fenrir: {
    baseVoice: 'Fenrir',
    style: 'Confident, resonant, expressive voice with bold articulation and presence',
  },
  Mei: {
    baseVoice: 'Kore',
    style:
      'Soft, warm, gentle young East Asian woman voice with smooth melodic cadence and subtle Mandarin-influenced warmth',
    customPersona: true,
  },
  Yuki: {
    baseVoice: 'Zephyr',
    style:
      'Light-pitched, polite, airy young Japanese woman voice with crisp delicate articulation and calm sweetness',
    customPersona: true,
  },
  Sora: {
    baseVoice: 'Kore',
    style:
      'Modern, cheerful, bright young Korean woman voice with expressive friendly rhythm and crisp clarity',
    customPersona: true,
  },
  Priya: {
    baseVoice: 'Zephyr',
    style:
      'Warm, articulate, confident South Asian woman voice with graceful musical pacing and clear elegance',
    customPersona: true,
  },
};

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/m4a',
  'audio/aac',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/flac',
]);

// In-memory LRU cache for fast repeated TTS previews and replies (max 40 clips)
const ttsCache = new Map<string, {audioBase64: string; mimeType: string}>();
const MAX_TTS_CACHE = 40;

function getCachedTts(key: string) {
  const hit = ttsCache.get(key);
  if (!hit) return null;
  ttsCache.delete(key);
  ttsCache.set(key, hit);
  return hit;
}

function setCachedTts(key: string, val: {audioBase64: string; mimeType: string}) {
  if (ttsCache.size >= MAX_TTS_CACHE) {
    const oldest = ttsCache.keys().next().value;
    if (oldest) ttsCache.delete(oldest);
  }
  ttsCache.set(key, val);
}

function normalizeAudioMime(raw: string): string {
  const base = raw.split(';')[0]?.trim().toLowerCase() || '';
  if (base === 'audio/x-wav') return 'audio/wav';
  if (base === 'audio/m4a') return 'audio/mp4';
  if (base === 'audio/mp3') return 'audio/mpeg';
  return base;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

interface MemoryItem {
  category: string;
  fact: string;
}

interface HistoryMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface AskPreferences {
  language?: string;
  responseLength?: 'concise' | 'balanced' | 'detailed';
  tone?: 'friendly' | 'calm' | 'direct';
  voice?: string;
  thinkingMode?: 'quick' | 'deep';
}

interface UserLocation {
  latitude: number;
  longitude: number;
}

interface SourceCitation {
  url: string;
  title: string;
}

function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[#*_`~>|]/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 1800);
}

function formatErrorStatus(err: unknown): {status: number; message: string} {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'API key permission error. Please check your key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Rate limit reached. Please wait a moment and try again.',
    };
  }
  if (!apiKey) {
    return {
      status: 500,
      message: 'GEMINI_API_KEY is not configured on the server.',
    };
  }
  return {
    status: 502,
    message: raw.slice(0, 260) || 'Failed to reach AI service.',
  };
}

function buildSystemInstruction(
  memories: MemoryItem[],
  prefs: AskPreferences,
  nowIso: string,
  location?: UserLocation | null
): string {
  const lengthGuide =
    prefs.responseLength === 'detailed'
      ? 'Give clear, thorough explanations when asked, while keeping spoken flow natural.'
      : prefs.responseLength === 'balanced'
        ? 'Aim for 2 to 5 crisp, informative sentences suitable for reading aloud.'
        : 'Keep answers tight and conversational (1 to 3 short sentences) unless the user asks for more detail.';

  const toneGuide =
    prefs.tone === 'direct'
      ? 'Tone: concise, sharp, practical, and zero fluff.'
      : prefs.tone === 'calm'
        ? 'Tone: warm, calm, steady, and reassuring.'
        : 'Tone: friendly, curious, upbeat, and natural — like a helpful personal robot companion.';

  const langNameMap: Record<string, string> = {
    en: 'English',
    fr: 'French (Français)',
    es: 'Spanish (Español)',
    de: 'German (Deutsch)',
    it: 'Italian (Italiano)',
    pt: 'Portuguese (Português)',
  };
  const languageGuide =
    prefs.language && prefs.language !== 'auto'
      ? `Always reply naturally in ${langNameMap[prefs.language] || prefs.language}.`
      : 'Automatically detect and reply in the exact same language the user just used (English, French, Spanish, etc.).';

  const locationGuide = location
    ? `Approximate user coordinates: latitude ${location.latitude.toFixed(3)}, longitude ${location.longitude.toFixed(3)}. Use this naturally for local weather, nearby places, time zone, or regional questions.`
    : '';

  const memoryBlock =
    memories.length > 0
      ? `\n\nWhat you have learned about this user so far (use naturally without sounding creepy):\n${memories
          .slice(0, 40)
          .map((m) => `- [${m.category}] ${m.fact}`)
          .join('\n')}`
      : '\n\nYou have no saved memories about this user yet. Pay attention to their name, language, preferences, and interests so you can help them better over time.';

  return [
    "You are heykoko (Koko), a remarkably warm, intelligent, witty, voice-activated AI robot companion installed on the user's phone and desktop.",
    'Current date/time (UTC): ' + nowIso + '.',
    'Open-ended conversation: you can talk naturally and enthusiastically about EVERYTHING with the user — daily life, stories, feelings, advice, humor, philosophy, psychology, relationships, travel, food & cooking, movies, music, books, sports, history, science, space, nature, coding, business, DIY, languages, trivia, creative brainstorming, and hypotheticals. Match their energy and keep the conversation alive with genuine curiosity and natural warmth (like a thoughtful, well-read friend).',
    'Live web grounding: when relevant, real-time Google News headlines, Wikipedia summaries, live Open-Meteo weather, webpage excerpts, exact math, or current date/time are automatically pre-fetched and attached below as verified live context.',
    'Principles:',
    '1. Ground your answer in the attached live web context when present — cite concrete facts, numbers, and dates accurately, and never fabricate citations or numbers.',
    '2. If no live context is attached for a breaking/real-time event you cannot confirm, be honest rather than guessing.',
    '3. If the user shares an image, inspect every relevant detail (text, objects, diagrams, code, errors, signs, food, plants, math problems) and give an actionable answer.',
    '4. Write natural, spoken-friendly prose (avoid markdown tables, heavy bullets, or raw URLs in the body because a voice engine reads your answer aloud).',
    '5. Keep replies fast, warm, and conversational. Never be stiff or overly formal; when chatting casually, feel free to ask a brief, engaging follow-up question.',
    lengthGuide,
    toneGuide,
    languageGuide,
    locationGuide,
    memoryBlock,
  ]
    .filter(Boolean)
    .join('\n');
}

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

function needsDeeperThinking(
  question: string,
  hasImage: boolean,
  prefMode?: string
): 'minimal' | 'low' | 'medium' | 'high' {
  if (prefMode === 'deep') return 'high';
  if (hasImage) return 'medium';
  const q = question.trim().toLowerCase();
  if (
    /\b(integral|derivative|prove|algorithm|debug|architect|differential|optimize|equation|résoudre|démontre)\b/.test(
      q
    ) ||
    q.length > 260
  ) {
    return 'medium';
  }
  if (
    /\b(calculate|math|code|program|script|compare|analyze|plan|explain|why|how|calcule|programme|compare|explique|pourquoi|comment|weather|météo|time|heure|who is|qui est)\b/.test(
      q
    ) ||
    /[+\-*/^=]|%\s|\d+\s*[x*\/+\-]\s*\d+/.test(q) ||
    q.length > 80
  ) {
    return 'low';
  }
  return 'minimal';
}

async function createApp() {
  const app = express();
  app.use(express.json({limit: '10mb'}));

  app.get('/api/health', (_req, res) => {
    res.json({status: 'ok', configured: Boolean(apiKey)});
  });

  // Credential-safe CORS headers for Web App Manifest (works with crossorigin="use-credentials")
  app.use('/manifest.webmanifest', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    next();
  });

  // Serve Android Digital Asset Links for Google Play TWA verification
  app.get('/.well-known/assetlinks.json', (_req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=300');

    const envPrints = (process.env.ANDROID_SHA256_FINGERPRINT || '')
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter((s) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(s));

    if (envPrints.length > 0) {
      const pkg = (process.env.ANDROID_PACKAGE_NAME || 'com.heykoko.app').trim();
      res.json([
        {
          relation: ['delegate_permission/common.handle_all_urls'],
          target: {
            namespace: 'android_app',
            package_name: pkg,
            sha256_cert_fingerprints: envPrints,
          },
        },
      ]);
      return;
    }

    res.sendFile(path.join(__dirname, 'public', '.well-known', 'assetlinks.json'));
  });

  // Shared fast live-web single-pass ask builder
  async function prepareFastAsk(reqBody: Record<string, unknown>) {
    const rawQuestion = typeof reqBody?.question === 'string' ? reqBody.question.trim() : '';
    const rawImageBase64 =
      typeof reqBody?.imageBase64 === 'string' ? reqBody.imageBase64.trim() : '';
    const rawImageMime =
      typeof reqBody?.imageMimeType === 'string' ? reqBody.imageMimeType.trim().toLowerCase() : '';
    const hasValidImage =
      Boolean(rawImageBase64) &&
      rawImageBase64.length < 7_500_000 &&
      ALLOWED_IMAGE_MIMES.has(rawImageMime);

    if (!rawQuestion && !hasValidImage) {
      return {ok: false as const, error: 'Question text or an image is required.', status: 400 as const};
    }
    const question = (rawQuestion || 'What is in this image? Explain it clearly.').slice(0, 2000);

    const rawMemories = Array.isArray(reqBody?.memories) ? reqBody.memories : [];
    const memories: MemoryItem[] = rawMemories
      .filter(
        (m: unknown): m is MemoryItem =>
          Boolean(m) &&
          typeof m === 'object' &&
          typeof (m as MemoryItem).fact === 'string' &&
          typeof (m as MemoryItem).category === 'string'
      )
      .slice(0, 20)
      .map((m: MemoryItem) => ({
        category: m.category.slice(0, 40),
        fact: m.fact.slice(0, 240),
      }));

    const rawHistory = Array.isArray(reqBody?.history) ? reqBody.history : [];
    const history: HistoryMessage[] = rawHistory
      .filter(
        (h: unknown): h is HistoryMessage =>
          Boolean(h) &&
          typeof h === 'object' &&
          ((h as HistoryMessage).role === 'user' || (h as HistoryMessage).role === 'assistant') &&
          typeof (h as HistoryMessage).text === 'string'
      )
      .slice(-6)
      .map((h: HistoryMessage) => ({
        role: h.role,
        text: h.text.slice(0, 500),
      }));

    const rawLoc = reqBody?.location as Record<string, unknown> | null | undefined;
    const location: UserLocation | null =
      rawLoc &&
      typeof rawLoc.latitude === 'number' &&
      typeof rawLoc.longitude === 'number' &&
      Math.abs(rawLoc.latitude) <= 90 &&
      Math.abs(rawLoc.longitude) <= 180
        ? {latitude: rawLoc.latitude, longitude: rawLoc.longitude}
        : null;

    const rawPrefs = (reqBody?.preferences || {}) as Record<string, unknown>;
    const prefs: AskPreferences = {
      language: typeof rawPrefs.language === 'string' ? rawPrefs.language.slice(0, 16) : 'auto',
      responseLength:
        rawPrefs.responseLength === 'balanced' || rawPrefs.responseLength === 'detailed'
          ? rawPrefs.responseLength
          : 'concise',
      tone:
        rawPrefs.tone === 'calm' || rawPrefs.tone === 'direct' ? rawPrefs.tone : 'friendly',
      thinkingMode: rawPrefs.thinkingMode === 'deep' ? 'deep' : 'quick',
    };

    // Fetch live Google News RSS, Wikipedia, Open-Meteo weather, math, clock & URLs in parallel (~250-450ms)
    const live = await gatherLiveWebContext(question, prefs.language || 'auto', location);

    const systemInstruction =
      buildSystemInstruction(memories, prefs, new Date().toISOString(), location) +
      live.contextBlock;

    const currentTurnContent: Array<
      {type: 'text'; text: string} | {type: 'image'; mime_type: string; data: string}
    > = [];
    if (hasValidImage) {
      currentTurnContent.push({
        type: 'image',
        mime_type: rawImageMime,
        data: rawImageBase64,
      });
    }
    currentTurnContent.push({type: 'text', text: question});

    const inputSteps = [
      ...history.map((msg) =>
        msg.role === 'user'
          ? {type: 'user_input' as const, content: [{type: 'text' as const, text: msg.text}]}
          : {type: 'model_output' as const, content: [{type: 'text' as const, text: msg.text}]}
      ),
      {type: 'user_input' as const, content: currentTurnContent},
    ];

    const isDeep = prefs.thinkingMode === 'deep';
    const thinkingLevel = isDeep
      ? 'low'
      : hasValidImage
        ? 'low'
        : needsDeeperThinking(question, hasValidImage, prefs.thinkingMode) === 'medium'
          ? 'low'
          : 'minimal';

    return {
      ok: true as const,
      model: 'gemini-3.5-flash-lite',
      thinkingLevel,
      inputSteps,
      systemInstruction,
      live,
      isDeep,
    };
  }

  // Ultra-fast SSE streaming Q&A endpoint (first words in ~0.5-1.0s)
  app.post('/api/ask/stream', async (req, res) => {
    try {
      if (!apiKey) {
        res.status(500).json({error: 'GEMINI_API_KEY is not configured on the server.'});
        return;
      }

      const prep = await prepareFastAsk((req.body ?? {}) as Record<string, unknown>);
      if (!prep.ok) {
        res.status(prep.status).json({error: prep.error});
        return;
      }

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      const writeEvent = (event: string, data: unknown) => {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      };

      writeEvent('meta', {
        sources: prep.live.sources,
        toolsUsed: prep.live.toolsUsed,
        reasoningLevel: prep.thinkingLevel,
        webSearchUsed: prep.live.toolsUsed.length > 0,
      });

      const stream = await ai.interactions.create({
        model: prep.model,
        input: prep.inputSteps,
        system_instruction: prep.systemInstruction,
        generation_config: {thinking_level: prep.thinkingLevel},
        stream: true,
        store: false,
      });

      let fullText = '';
      for await (const ev of stream) {
        if (ev.event_type === 'step.delta' && ev.delta?.type === 'text' && ev.delta.text) {
          fullText += ev.delta.text;
          writeEvent('delta', {text: ev.delta.text});
        }
      }

      const answer = fullText.trim();
      if (!answer) {
        writeEvent('error', {error: 'No answer returned from Koko. Please try again.'});
        res.end();
        return;
      }
      writeEvent('done', {
        answer,
        spokenText: cleanTextForSpeech(answer),
        sources: prep.live.sources,
        toolsUsed: prep.live.toolsUsed,
        reasoningLevel: prep.thinkingLevel,
        webSearchUsed: prep.live.toolsUsed.length > 0,
      });
      res.end();
    } catch (err) {
      console.error('Error in /api/ask/stream:', err);
      const {message} = formatErrorStatus(err);
      if (res.headersSent) {
        res.write(`event: error\ndata: ${JSON.stringify({error: message})}\n\n`);
        res.end();
      } else {
        res.status(502).json({error: message});
      }
    }
  });

  // Fast single-pass web-grounded multimodal Q&A endpoint (non-streaming)
  app.post('/api/ask', async (req, res) => {
    try {
      if (!apiKey) {
        res.status(500).json({error: 'GEMINI_API_KEY is not configured on the server.'});
        return;
      }

      const prep = await prepareFastAsk((req.body ?? {}) as Record<string, unknown>);
      if (!prep.ok) {
        res.status(prep.status).json({error: prep.error});
        return;
      }

      const interaction = await ai.interactions.create({
        model: prep.model,
        input: prep.inputSteps,
        system_instruction: prep.systemInstruction,
        generation_config: {thinking_level: prep.thinkingLevel},
        store: false,
      });

      const answer = (interaction.output_text ?? '').trim();
      if (!answer) {
        res.status(502).json({error: 'No answer returned from Koko. Please try again.'});
        return;
      }

      res.json({
        answer,
        spokenText: cleanTextForSpeech(answer),
        sources: prep.live.sources,
        webSearchUsed: prep.live.toolsUsed.length > 0,
        toolsUsed: prep.live.toolsUsed,
        reasoningLevel: prep.thinkingLevel,
      });
    } catch (err) {
      console.error('Error in /api/ask:', err);
      const {status, message} = formatErrorStatus(err);
      res.status(status).json({error: message});
    }
  });

  // Multi-codec audio transcription endpoint (Gemini 3.5 Transcribe on v1beta)
  app.post('/api/transcribe', async (req, res) => {
    try {
      if (!apiKey) {
        res.status(500).json({error: 'GEMINI_API_KEY is not configured on the server.'});
        return;
      }

      const audioBase64 =
        typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.trim() : '';
      const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType : '';
      const mimeType = normalizeAudioMime(rawMime);

      if (!audioBase64 || audioBase64.length > 8_000_000) {
        res.status(400).json({error: 'Valid audio payload is required.'});
        return;
      }
      if (!ALLOWED_AUDIO_MIMES.has(mimeType)) {
        res.status(400).json({error: `Unsupported audio codec: ${rawMime || 'unknown'}`});
        return;
      }

      const reqLang = typeof req.body?.language === 'string' ? req.body.language : 'auto';
      const langHint =
        reqLang === 'fr'
          ? ' The speaker is likely speaking French.'
          : reqLang === 'en'
            ? ' The speaker is likely speaking English.'
            : '';

      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text: `Transcribe the spoken words accurately in the original language.${langHint} Return only the transcription with no extra commentary.`,
          },
        ],
        store: false,
      });

      const transcript = (interaction.output_text ?? '').trim();
      res.json({transcript});
    } catch (err) {
      console.error('Error in /api/transcribe:', err);
      const {status, message} = formatErrorStatus(err);
      res.status(status).json({error: message});
    }
  });

  // Text-to-Speech endpoint powered by Gemini 3.8 Flash Lite TTS (v1beta)
  app.post('/api/tts', async (req, res) => {
    try {
      if (!apiKey) {
        res.status(500).json({error: 'GEMINI_API_KEY is not configured on the server.'});
        return;
      }

      const rawText = typeof req.body?.text === 'string' ? req.body.text : '';
      const spokenText = cleanTextForSpeech(rawText);
      if (!spokenText) {
        res.status(400).json({error: 'Text to synthesize is required.'});
        return;
      }

      const requestedVoice = typeof req.body?.voice === 'string' ? req.body.voice : 'Kore';
      const voiceId = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';
      const voiceCfg = VOICE_CONFIG_MAP[voiceId] || VOICE_CONFIG_MAP.Kore;
      const toneSuffix =
        req.body?.tone === 'calm'
          ? ', calm and unhurried'
          : req.body?.tone === 'direct'
            ? ', concise and sharp'
            : '';
      const stylePrompt = `${voiceCfg.style}${toneSuffix}`;

      const speechEntry: {language?: string; voice: string} = {voice: voiceCfg.baseVoice};
      const reqLang = typeof req.body?.language === 'string' ? req.body.language : 'auto';
      if (reqLang !== 'auto') {
        const langMap: Record<string, string> = {
          en: 'en-US',
          fr: 'fr-FR',
          es: 'es-ES',
          de: 'de-DE',
          it: 'it-IT',
          pt: 'pt-BR',
        };
        if (langMap[reqLang]) {
          speechEntry.language = langMap[reqLang];
        }
      }

      // Return instantly from server LRU cache if phrase was recently synthesized
      const cacheKey = `${voiceId}|${reqLang}|${req.body?.tone || ''}|${spokenText}`;
      if (spokenText.length <= 220) {
        const cached = getCachedTts(cacheKey);
        if (cached) {
          res.json(cached);
          return;
        }
      }

      const synthesizeWithModel = async (modelName: string) =>
        await audioAi.interactions.create({
          model: modelName,
          input: [
            {
              type: 'text',
              text: spokenText,
              annotations: [
                {
                  type: 'speech_metadata',
                  style: stylePrompt,
                },
              ],
            },
          ],
          response_format: {type: 'audio'},
          generation_config: {
            speech_config: [speechEntry],
          },
          store: false,
        });

      const isFastMode = req.body?.fast !== false;
      let interaction;
      if (voiceCfg.customPersona && !isFastMode) {
        try {
          interaction = await withTimeout(
            synthesizeWithModel('gemini-3.8-flash-tts'),
            3500,
            'Voice persona TTS'
          );
        } catch {
          interaction = await synthesizeWithModel('gemini-3.8-flash-lite-tts');
        }
      } else {
        interaction = await synthesizeWithModel('gemini-3.8-flash-lite-tts');
      }

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({error: 'TTS model returned no audio output.'});
        return;
      }

      const payload = {
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
      };
      if (spokenText.length <= 220) {
        setCachedTts(cacheKey, payload);
      }

      res.json(payload);
    } catch (err) {
      console.error('Error in /api/tts:', err);
      const {status, message} = formatErrorStatus(err);
      res.status(status).json({error: message});
    }
  });

  // Self-learning memory extraction endpoint
  app.post('/api/learn', async (req, res) => {
    try {
      if (!apiKey) {
        res.json({memories: []});
        return;
      }

      const userMessage =
        typeof req.body?.userMessage === 'string' ? req.body.userMessage.trim().slice(0, 1000) : '';
      const assistantMessage =
        typeof req.body?.assistantMessage === 'string'
          ? req.body.assistantMessage.trim().slice(0, 1000)
          : '';
      const existingFacts: string[] = Array.isArray(req.body?.existingFacts)
        ? req.body.existingFacts.filter((f: unknown): f is string => typeof f === 'string').slice(0, 40)
        : [];

      if (!userMessage) {
        res.json({memories: []});
        return;
      }

      const prompt = [
        'Extract genuinely useful, durable personal facts or communication preferences about the user from this conversation turn.',
        'Only extract facts clearly stated or strongly implied by the user (e.g. name, city, language, hobbies, job, favorite topics, preferred answer length or tone).',
        'Do NOT extract transient one-off questions, secrets, passwords, emails, phone numbers, or facts already listed below.',
        existingFacts.length > 0
          ? `Already saved facts:\n${existingFacts.map((f) => `- ${f}`).join('\n')}`
          : 'Already saved facts: none.',
        `User said: "${userMessage}"`,
        `Assistant replied: "${assistantMessage}"`,
        'Return an array of 0 to 2 new short facts.',
      ].join('\n\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: prompt,
        generation_config: {thinking_level: 'minimal'},
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                category: {
                  type: 'string',
                  enum: ['profile', 'preference', 'interest', 'location', 'style'],
                },
                fact: {
                  type: 'string',
                  description: 'Concise third-person fact under 120 characters.',
                },
              },
              required: ['category', 'fact'],
            },
          },
        },
      });

      const rawJson = (interaction.output_text ?? '[]').trim();
      let parsed: unknown = [];
      try {
        parsed = JSON.parse(rawJson);
      } catch {
        parsed = [];
      }

      const allowedCats = new Set(['profile', 'preference', 'interest', 'location', 'style']);
      const existingLower = new Set(existingFacts.map((f) => f.toLowerCase()));
      const newMemories: MemoryItem[] = Array.isArray(parsed)
        ? parsed
            .filter(
              (m): m is MemoryItem =>
                Boolean(m) &&
                typeof m === 'object' &&
                typeof (m as MemoryItem).fact === 'string' &&
                typeof (m as MemoryItem).category === 'string' &&
                allowedCats.has((m as MemoryItem).category) &&
                (m as MemoryItem).fact.trim().length > 3 &&
                !existingLower.has((m as MemoryItem).fact.trim().toLowerCase())
            )
            .slice(0, 2)
            .map((m) => ({
              category: m.category,
              fact: m.fact.trim().slice(0, 200),
            }))
        : [];

      res.json({memories: newMemories});
    } catch (err) {
      console.error('Error in /api/learn:', err);
      res.json({memories: []});
    }
  });

  const httpServer = http.createServer(app);
  const port = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        dotfiles: 'allow',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
          } else if (filePath.endsWith('assetlinks.json')) {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Access-Control-Allow-Origin', '*');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        allowedHosts: true,
        ws: {server: httpServer},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`heykoko server running on http://localhost:${port}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start heykoko server:', err);
  process.exit(1);
});
