import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import {
  ALLOWED_BRAIN_MODELS,
  buildPetSystemPrompt,
  clampMeter,
  PET_RESPONSE_JSON_SCHEMA,
  resolveAllowedGeminiVoice,
  sanitizePetName,
  validateStructuredReply,
} from './src/game/petEngine.ts';
import type {
  CareMeters,
  PetEmotion,
  PetPromptContext,
} from './src/game/petEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

// Dedicated v1beta client required for Gemini 3.8 TTS models
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    timeout: 8000,
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

const EMOTION_SPEECH_STYLES: Record<PetEmotion, string> = {
  happy:
    'Warm, friendly, gentle cartoon pet talking naturally at a clear, relaxed pace for a young child',
  excited:
    'Bright, cheerful, bouncy cartoon pet with joyful energy and clear, easy-to-follow pacing',
  sleepy:
    'Soft, cozy, soothing cartoon pet speaking slowly and gently like bedtime',
  silly:
    'Playful, giggly, expressive cartoon pet with warm comedic timing and clear diction',
  hungry:
    'Sweet, eager, playful little cartoon pet gently asking for a yummy snack',
};

const SPECIES_TTS_TONE_HINTS: Record<string, string> = {
  pip: 'curious fox-kit tone',
  mochi: 'sweet, airy bunny tone',
  biscuit: 'warm, friendly puppy tone',
  puddle: 'bubbly, cheerful otter tone',
  clover: 'calm, snuggly panda tone',
  luma: 'gentle, sparkly unicorn tone',
};

function buildTtsSpeechStyle(
  emotion: PetEmotion,
  petId?: string,
  species?: string
): string {
  const base = EMOTION_SPEECH_STYLES[emotion] ?? EMOTION_SPEECH_STYLES.happy;
  const idHint = petId ? SPECIES_TTS_TONE_HINTS[petId] : undefined;
  const speciesHint =
    idHint ??
    (species && species.trim()
      ? `${species.trim().slice(0, 32)} pet tone`
      : '');
  return speciesHint ? `${base}; ${speciesHint}` : base;
}

const SPEECH_MOOD_TO_EMOTION: Record<string, PetEmotion> = {
  happy: 'happy',
  playful: 'happy',
  curious: 'happy',
  excited: 'excited',
  celebrate: 'excited',
  giggle: 'silly',
  silly: 'silly',
  yummy: 'hungry',
  hungry: 'hungry',
  gentle: 'sleepy',
  cozy: 'sleepy',
  sleepy: 'sleepy',
};

interface ChatRequestBody {
  aiBrainTier?: 'lite' | 'flash';
  includeVoice?: boolean;
  thinkingLevel?: 'minimal' | 'medium';
  voice?: string;
  petId?: string;
  petName?: string;
  species?: string;
  room?: string;
  timeOfDay?: 'day' | 'night';
  favoriteItem?: string;
  recentTranscript?: string;
  message?: string;
  lastAction?: string;
  meters?: Partial<CareMeters>;
  mode?: 'chat' | 'story';
  history?: Array<{ role: 'evie' | 'pet'; text: string }>;
}

function normalizeMeters(raw?: Partial<CareMeters>): CareMeters {
  return {
    hunger: clampMeter(Number(raw?.hunger ?? 70)),
    happiness: clampMeter(Number(raw?.happiness ?? 80)),
    energy: clampMeter(Number(raw?.energy ?? 75)),
    hygiene: clampMeter(Number(raw?.hygiene ?? 75)),
  };
}

const TTS_MODELS = ['gemini-3.8-flash-lite-tts'] as const;

type TtsModelId = (typeof TTS_MODELS)[number];

const ttsCooldownUntil = new Map<TtsModelId, number>();
const unaryWavCache = new Map<string, { audioBase64: string; mimeType: string }>();
const MAX_TTS_CACHE_ENTRIES = 40;

function isRateLimitError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.toLowerCase().includes('rate limit') ||
    msg.toLowerCase().includes('quota')
  );
}

function parseRetryDelayMs(err: unknown): number {
  const msg = err instanceof Error ? err.message : String(err);
  const match = msg.match(
    /retry in\s*(?:(\d+)h)?(?:(\d+)m)?(?:(\d+(?:\.\d+)?)s)?/i
  );
  if (match && (match[1] || match[2] || match[3])) {
    const hours = Number(match[1] || 0);
    const minutes = Number(match[2] || 0);
    const seconds = Number(match[3] || 0);
    const ms = (hours * 3600 + minutes * 60 + seconds) * 1000;
    if (ms > 0) {
      // Cap cooldown to 30 minutes so upgrading an API key takes effect soon
      return Math.min(ms, 30 * 60 * 1000);
    }
  }
  return 10 * 60 * 1000;
}

function getAvailableTtsModels(): TtsModelId[] {
  const now = Date.now();
  return TTS_MODELS.filter((model) => (ttsCooldownUntil.get(model) ?? 0) <= now);
}

function markTtsRateLimited(model: TtsModelId, err: unknown): void {
  const cooldownMs = parseRetryDelayMs(err);
  const wasCoolingDown = (ttsCooldownUntil.get(model) ?? 0) > Date.now();
  ttsCooldownUntil.set(model, Date.now() + cooldownMs);
  if (!wasCoolingDown) {
    console.warn(
      `[api/pet/tts] ${model} rate-limited; pausing Gemini TTS for ${Math.round(
        cooldownMs / 1000
      )}s and falling back to browser speech.`
    );
  }
}

function setCachedWav(
  key: string,
  entry: { audioBase64: string; mimeType: string }
): void {
  if (unaryWavCache.size >= MAX_TTS_CACHE_ENTRIES) {
    const oldestKey = unaryWavCache.keys().next().value;
    if (oldestKey) unaryWavCache.delete(oldestKey);
  }
  unaryWavCache.set(key, entry);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const allowedOrigins = new Set<string>([
    'http://localhost:5173',
    'http://localhost:8080',
  ]);
  if (process.env.ALLOWED_ORIGIN) {
    for (const entry of process.env.ALLOWED_ORIGIN.split(',')) {
      const normalized = entry.trim().replace(/\/+$/, '');
      if (normalized) allowedOrigins.add(normalized);
    }
  }

  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.has(origin.replace(/\/+$/, ''))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  const buildFastReply = async (body: ChatRequestBody) => {
    const petName = sanitizePetName(String(body.petName ?? 'Pip'));
    const meters = normalizeMeters(body.meters);
    const lastAction = String(body.lastAction ?? 'talking').slice(0, 80);
    const userMessage = String(body.recentTranscript ?? body.message ?? '')
      .trim()
      .slice(0, 220);
    const mode = body.mode === 'story' ? 'story' : 'chat';
    const brainTier = body.aiBrainTier === 'flash' ? 'flash' : 'lite';
    const model = ALLOWED_BRAIN_MODELS[brainTier];
    const thinkingLevel =
      body.thinkingLevel === 'medium' ? 'medium' : 'minimal';
    const maxOutputTokens = thinkingLevel === 'medium' ? 220 : 140;

    const promptContext: PetPromptContext = {
      petId: typeof body.petId === 'string' ? body.petId.slice(0, 24) : undefined,
      species:
        typeof body.species === 'string' ? body.species.slice(0, 32) : undefined,
      room: typeof body.room === 'string' ? body.room.slice(0, 24) : undefined,
      timeOfDay: body.timeOfDay === 'night' ? 'night' : 'day',
      favoriteFood:
        typeof body.favoriteItem === 'string'
          ? body.favoriteItem.slice(0, 48)
          : undefined,
    };

    const recentHistory = Array.isArray(body.history)
      ? body.history
          .slice(-6)
          .map(
            (h) =>
              `${h.role === 'evie' ? 'E' : petName}:${String(h.text ?? '').slice(0, 140)}`
          )
          .join(' | ')
      : '';

    const roomTag = promptContext.room || 'living';
    const timeTag = promptContext.timeOfDay || 'day';
    const favTag = promptContext.favoriteFood
      ? `;Fav=${promptContext.favoriteFood}`
      : '';
    const compactContext = `Room=${roomTag};Time=${timeTag}${favTag};Meters:H=${meters.hunger},Hap=${meters.happiness},E=${meters.energy},C=${meters.hygiene};Act=${lastAction};Msg=${
      userMessage ||
      (mode === 'story'
        ? 'Tell a short silly riddle or tiny 2-sentence story'
        : lastAction)
    }`;

    const promptText = recentHistory
      ? `Prev:${recentHistory}\n${compactContext}`
      : compactContext;

    const interaction = await ai.interactions.create({
      model,
      system_instruction: buildPetSystemPrompt(petName, promptContext),
      input: promptText,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: PET_RESPONSE_JSON_SCHEMA,
      },
      generation_config: {
        thinking_level: thinkingLevel,
        max_output_tokens: maxOutputTokens,
      },
    });

    const rawText = interaction.output_text?.trim() ?? '';
    let parsed: unknown = {};
    try {
      parsed = JSON.parse(rawText);
    } catch {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0]);
      }
    }

    return validateStructuredReply(parsed, meters);
  };

  app.post('/api/pet/chat', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          'Gemini API key is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    try {
      const validated = await buildFastReply((req.body ?? {}) as ChatRequestBody);
      res.json(validated);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach Gemini right now.';
      if (isRateLimitError(err)) {
        res.status(429).json({
          error:
            'Pip needs a quick breather because the Gemini free-tier rate limit was reached. Try again shortly or upgrade your key in Settings > Secrets.',
        });
        return;
      }
      console.error('[api/pet/chat] error:', message);
      res.status(502).json({
        error: 'Pip got a little tongue-tied! Try talking again in a second.',
        details: message,
      });
    }
  });

  // Ultra-fast single-request SSE turn: flushes structured JSON reply immediately,
  // then streams 24kHz PCM audio chunks right away with zero extra round-trip.
  app.post('/api/pet/voice-turn', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          'Gemini API key is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    const body = (req.body ?? {}) as ChatRequestBody & { includeVoice?: boolean };
    const includeVoice = body.includeVoice === true;
    const voice = resolveAllowedGeminiVoice(body.voice, body.petId);

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (event: string, data: unknown) => {
      if (!res.writableEnded) {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      }
    };

    try {
      const validated = await buildFastReply(body);
      sendEvent('reply', validated);

      if (includeVoice && validated.replyText) {
        const style = buildTtsSpeechStyle(
          validated.emotion,
          typeof body.petId === 'string' ? body.petId : undefined,
          typeof body.species === 'string' ? body.species : undefined
        );
        const candidates = getAvailableTtsModels();
        let streamedAnyAudio = false;

        for (const model of candidates) {
          if (res.writableEnded) break;
          try {
            const ttsStream = await audioAi.interactions.create({
              model,
              input: [
                {
                  type: 'text',
                  text: validated.replyText,
                  annotations: [
                    {
                      type: 'speech_metadata',
                      style,
                    },
                  ],
                },
              ],
              response_format: { type: 'audio' },
              generation_config: {
                speech_config: [
                  {
                    language: 'en-US',
                    voice,
                  },
                ],
              },
              stream: true,
              store: false,
            });

            for await (const evt of ttsStream) {
              if (res.writableEnded) break;
              if (
                evt.event_type === 'step.delta' &&
                evt.delta.type === 'audio' &&
                evt.delta.data
              ) {
                streamedAnyAudio = true;
                sendEvent('audio', { pcmBase64: evt.delta.data });
              }
            }
            if (streamedAnyAudio) break;
          } catch (ttsErr: unknown) {
            if (isRateLimitError(ttsErr)) {
              markTtsRateLimited(model, ttsErr);
              continue;
            }
            console.warn(
              `[api/pet/voice-turn] ${model} unavailable, switching to browser speech:`,
              ttsErr instanceof Error ? ttsErr.message : String(ttsErr)
            );
            break;
          }
        }

        if (!streamedAnyAudio) {
          sendEvent('audio_fallback', {
            reason: candidates.length === 0 ? 'rate_limited' : 'tts_unavailable',
          });
        }
      }

      sendEvent('done', { ok: true });
      res.end();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach Gemini right now.';
      if (isRateLimitError(err)) {
        sendEvent('error', {
          error:
            'Pip needs a tiny rest—Gemini rate limit reached. Try again soon!',
        });
        res.end();
        return;
      }
      console.error('[api/pet/voice-turn] error:', message);
      sendEvent('error', {
        error: 'Pip got a little tongue-tied! Tap the mic to try again.',
      });
      res.end();
    }
  });

  app.post('/api/pet/tts', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Gemini API key is not configured.' });
      return;
    }

    const text = String(req.body?.text ?? '').trim().slice(0, 240);
    const rawMood = String(req.body?.emotion ?? 'happy').toLowerCase().trim();
    const normalizedEmotion: PetEmotion =
      SPEECH_MOOD_TO_EMOTION[rawMood] ?? 'happy';
    const petId =
      typeof req.body?.petId === 'string' ? req.body.petId.slice(0, 24) : undefined;
    const style = buildTtsSpeechStyle(
      normalizedEmotion,
      petId,
      typeof req.body?.species === 'string' ? req.body.species : undefined
    );
    const voice = resolveAllowedGeminiVoice(req.body?.voice, petId);

    if (!text) {
      res.status(400).json({ error: 'Missing text for speech.' });
      return;
    }

    const cacheKey = `${voice}::${petId ?? 'default'}::${normalizedEmotion}::${text}`;
    const cached = unaryWavCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const candidates = getAvailableTtsModels();
    if (candidates.length === 0) {
      res.json({
        fallback: 'browser_speech',
        reason: 'rate_limited',
      });
      return;
    }

    for (const model of candidates) {
      try {
        const interaction = await audioAi.interactions.create({
          model,
          input: [
            {
              type: 'text',
              text,
              annotations: [
                {
                  type: 'speech_metadata',
                  style,
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [
              {
                language: 'en-US',
                voice,
              },
            ],
          },
          store: false,
        });

        const audio = interaction.output_audio;
        if (audio?.data) {
          const payload = {
            audioBase64: audio.data,
            mimeType: audio.mime_type || 'audio/wav',
          };
          setCachedWav(cacheKey, payload);
          res.json(payload);
          return;
        }
      } catch (err: unknown) {
        if (isRateLimitError(err)) {
          markTtsRateLimited(model, err);
          continue;
        }
        const message =
          err instanceof Error ? err.message : 'TTS generation failed.';
        console.warn(`[api/pet/tts] ${model} fallback:`, message);
        break;
      }
    }

    res.json({
      fallback: 'browser_speech',
      reason: 'rate_limited',
    });
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Pip Virtual Pet server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
