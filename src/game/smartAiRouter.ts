import {
  ALLOWED_BRAIN_MODELS,
  getFoodsForPet,
  getPetVoiceProfile,
  getTodayDateKey,
  getToysForPet,
  MYSTERY_PET_CATALOG,
  resolveAllowedGeminiVoice,
  validateStructuredReply,
  type AiBrainTier,
  type AiVoiceMode,
  type CareMeters,
  type DailyAiCallCap,
  type PetSaveState,
  type PetStructuredReply,
  type RoomScene,
} from './petEngine.ts';

export const SMART_AI_TIMEOUT_MS = 7500;
export const SMART_AI_SPEECH_COOLDOWN_MS = 1500;
export const SMART_AI_TACTILE_COOLDOWN_MS = 4000;
export const MAX_SMART_AI_HISTORY_TURNS = 8;
export const MAX_SMART_AI_HISTORY_CHARS = 140;

export type SmartAiEventKind =
  | 'speech'
  | 'egg_hatch'
  | 'cleanup_complete'
  | 'favorite_snack'
  | 'bed_toggle'
  | 'first_prop_tap'
  | 'routine_tap';

export interface SmartAiEvent {
  kind: SmartAiEventKind;
  transcript?: string;
  actionLabel?: string;
  speechGateConfirmed?: boolean;
  hasRecentConversation?: boolean;
  isActiveTurn?: boolean;
  isRepeat?: boolean;
}

export interface SmartAiRouterSettings {
  aiBrainTier: AiBrainTier;
  aiVoiceMode: AiVoiceMode;
  dailyAiCallCap: DailyAiCallCap;
  dailyAiCallCount: number;
  dailyAiCallDate: string;
  todayKey?: string;
  lastSpeechAiAtMs?: number;
  lastTactileAiAtMs?: number;
}

export interface SmartAiDecision {
  invoke: boolean;
  reason:
    | 'ok'
    | 'tier_off'
    | 'offline'
    | 'daily_cap_reached'
    | 'noise_rejected'
    | 'empty_speech'
    | 'cooldown'
    | 'routine_local';
  thinkingLevel: 'minimal' | 'medium';
  brainTier: AiBrainTier;
  model: string | null;
  includeVoice: boolean;
  effectiveDailyCount: number;
  effectiveDailyDate: string;
}

export interface SmartAiHistoryTurn {
  role: 'evie' | 'pet';
  text: string;
}

export interface CompactSmartAiPayload {
  aiBrainTier: 'lite' | 'flash';
  includeVoice: boolean;
  thinkingLevel: 'minimal' | 'medium';
  voice: string;
  petId: string;
  petName: string;
  species: string;
  room: RoomScene;
  timeOfDay: 'day' | 'night';
  lastAction: string;
  favoriteFood: string;
  favoriteToy: string;
  favoriteItem: string;
  recentTranscript: string;
  meters: CareMeters;
  history: SmartAiHistoryTurn[];
}

export function resolveDailyAiUsage(
  state: Pick<PetSaveState, 'dailyAiCallCount' | 'dailyAiCallDate'>,
  todayKey: string = getTodayDateKey()
): { dailyAiCallCount: number; dailyAiCallDate: string; rolledOver: boolean } {
  if (state.dailyAiCallDate === todayKey) {
    const count =
      typeof state.dailyAiCallCount === 'number' &&
      Number.isFinite(state.dailyAiCallCount)
        ? Math.max(0, Math.round(state.dailyAiCallCount))
        : 0;
    return {
      dailyAiCallCount: count,
      dailyAiCallDate: todayKey,
      rolledOver: false,
    };
  }
  return {
    dailyAiCallCount: 0,
    dailyAiCallDate: todayKey,
    rolledOver: true,
  };
}

export function incrementDailyAiUsage(
  state: PetSaveState,
  todayKey: string = getTodayDateKey(),
  now: number = Date.now()
): PetSaveState {
  const usage = resolveDailyAiUsage(state, todayKey);
  return {
    ...state,
    dailyAiCallCount: usage.dailyAiCallCount + 1,
    dailyAiCallDate: usage.dailyAiCallDate,
    lastSavedAt: now,
  };
}

export function resetDailyAiUsage(
  state: PetSaveState,
  todayKey: string = getTodayDateKey(),
  now: number = Date.now()
): PetSaveState {
  return {
    ...state,
    dailyAiCallCount: 0,
    dailyAiCallDate: todayKey,
    lastSavedAt: now,
  };
}

const OPEN_ENDED_PROMPT_RE =
  /\b(who|what|where|when|why|how|tell\s+me|story|riddle|imagine|pretend|favorite|because|remember)\b/i;

export function isOpenEndedSpeechPrompt(transcript: string): boolean {
  const cleaned = transcript.trim();
  if (!cleaned) return false;
  if (cleaned.includes('?')) return true;
  if (OPEN_ENDED_PROMPT_RE.test(cleaned)) return true;
  const words = cleaned.split(/\s+/).filter(Boolean);
  return words.length >= 4;
}

const SHORT_TODDLER_ANSWER_RE =
  /^(yes|yeah|yep|yup|no|nope|hi|hey|hello|more|again|please|sleepy|tired|hungry|yummy|red|blue|green|yellow|pink|purple|orange|apple|cupcake|waffle|milk|banana|berry|carrot|cookie|pizza|dog|puppy|cat|kitty|bunny|fox|panda|otter|unicorn|duck|dino|dinosaur|bear|lion|frog|star|moon|sun|ball|bath|bubbles|book|story)$/i;

export function isShortToddlerAnswer(transcript: string): boolean {
  const cleaned = transcript
    .trim()
    .replace(/^[.,!?"']+|[.,!?"']+$/g, '')
    .trim();
  if (!cleaned) return false;
  return SHORT_TODDLER_ANSWER_RE.test(cleaned);
}

export function isRoutineSingleWordSpeech(transcript: string): boolean {
  const cleaned = transcript
    .trim()
    .replace(/[.!,]+$/g, '')
    .trim();
  if (!cleaned) return true;
  if (cleaned.includes('?') || OPEN_ENDED_PROMPT_RE.test(cleaned)) {
    return false;
  }
  const words = cleaned.split(/\s+/).filter(Boolean);
  return words.length <= 1;
}

/**
 * Incrementally extracts the readable `replyText` value from a streaming JSON buffer
 * so the UI caption and first-sentence audio can start as soon as text arrives.
 */
export function extractPartialReplyText(jsonBuffer: string): {
  text: string;
  complete: boolean;
  firstSentence: string | null;
} {
  const keyMatch = /"replyText"\s*:\s*"/.exec(jsonBuffer);
  if (!keyMatch) {
    return { text: '', complete: false, firstSentence: null };
  }
  let idx = keyMatch.index + keyMatch[0].length;
  let out = '';
  let complete = false;
  while (idx < jsonBuffer.length) {
    const ch = jsonBuffer[idx];
    if (ch === '\\') {
      if (idx + 1 >= jsonBuffer.length) break;
      const next = jsonBuffer[idx + 1];
      if (next === 'n') out += ' ';
      else if (next === '"' || next === '\\' || next === '/') out += next;
      else if (next === 'u' && idx + 5 < jsonBuffer.length) {
        const hex = jsonBuffer.slice(idx + 2, idx + 6);
        const code = Number.parseInt(hex, 16);
        if (Number.isFinite(code)) out += String.fromCharCode(code);
        idx += 4;
      }
      idx += 2;
      continue;
    }
    if (ch === '"') {
      complete = true;
      break;
    }
    out += ch;
    idx += 1;
  }

  const cleaned = out.replace(/[*_`~]/g, '').replace(/\s+/g, ' ').trim();
  let firstSentence: string | null = null;
  if (cleaned) {
    const sentMatch = cleaned.match(/^(.+?[.!?])(?:\s|$)/);
    if (sentMatch && sentMatch[1].length >= 4) {
      firstSentence = sentMatch[1].trim();
    } else if (complete) {
      firstSentence = cleaned;
    }
  }
  return { text: cleaned, complete, firstSentence };
}

export function shouldInvokeSmartAi(
  event: SmartAiEvent,
  settings: SmartAiRouterSettings,
  isOnline: boolean,
  now: number = Date.now()
): SmartAiDecision {
  const todayKey = settings.todayKey ?? getTodayDateKey(new Date(now));
  const usage = resolveDailyAiUsage(settings, todayKey);
  const effectiveDailyCount = usage.dailyAiCallCount;
  const effectiveDailyDate = usage.dailyAiCallDate;

  const deny = (
    reason: SmartAiDecision['reason']
  ): SmartAiDecision => ({
    invoke: false,
    reason,
    thinkingLevel: 'minimal',
    brainTier: settings.aiBrainTier,
    model: null,
    includeVoice: false,
    effectiveDailyCount,
    effectiveDailyDate,
  });

  if (settings.aiBrainTier === 'off') {
    return deny('tier_off');
  }
  if (!isOnline) {
    return deny('offline');
  }
  if (effectiveDailyCount >= settings.dailyAiCallCap) {
    return deny('daily_cap_reached');
  }
  if (event.kind === 'routine_tap' || event.isRepeat) {
    return deny('routine_local');
  }

  let thinkingLevel: 'minimal' | 'medium' = 'minimal';

  if (event.kind === 'speech') {
    if (event.speechGateConfirmed === false) {
      return deny('noise_rejected');
    }
    const transcript = String(event.transcript ?? '').trim();
    if (!transcript) {
      return deny('empty_speech');
    }
    if (
      typeof settings.lastSpeechAiAtMs === 'number' &&
      now - settings.lastSpeechAiAtMs < SMART_AI_SPEECH_COOLDOWN_MS
    ) {
      return deny('cooldown');
    }
    const inConversation = Boolean(
      event.hasRecentConversation || event.isActiveTurn
    );
    if (
      !inConversation &&
      !isShortToddlerAnswer(transcript) &&
      isRoutineSingleWordSpeech(transcript)
    ) {
      return deny('routine_local');
    }
    thinkingLevel = isOpenEndedSpeechPrompt(transcript)
      ? 'medium'
      : 'minimal';
  } else {
    if (
      typeof settings.lastTactileAiAtMs === 'number' &&
      now - settings.lastTactileAiAtMs < SMART_AI_TACTILE_COOLDOWN_MS
    ) {
      return deny('cooldown');
    }
    thinkingLevel = 'minimal';
  }

  const tier = settings.aiBrainTier === 'flash' ? 'flash' : 'lite';
  return {
    invoke: true,
    reason: 'ok',
    thinkingLevel,
    brainTier: tier,
    model: ALLOWED_BRAIN_MODELS[tier],
    includeVoice: settings.aiVoiceMode === 'gemini_tts',
    effectiveDailyCount,
    effectiveDailyDate,
  };
}

export function buildCompactSmartAiPayload(params: {
  aiBrainTier: 'lite' | 'flash';
  includeVoice: boolean;
  thinkingLevel: 'minimal' | 'medium';
  saveState: Pick<
    PetSaveState,
    'activePetId' | 'petName' | 'meters'
  >;
  room: RoomScene;
  bedtimeMode: boolean;
  lastAction: string;
  recentTranscript?: string;
  history?: readonly SmartAiHistoryTurn[];
}): CompactSmartAiPayload {
  const petId = params.saveState.activePetId || 'pip';
  const catalogPet = MYSTERY_PET_CATALOG.find((p) => p.id === petId);
  const voiceProfile = getPetVoiceProfile(petId);
  const foods = getFoodsForPet(petId);
  const toys = getToysForPet(petId);
  const favoriteFood = foods[0]?.name ?? 'Berry Cupcake';
  const favoriteToy = toys[0]?.name ?? 'Bouncy Ball';
  const favoriteItem = `${favoriteFood} & ${favoriteToy}`;
  const history = Array.isArray(params.history)
    ? params.history.slice(-MAX_SMART_AI_HISTORY_TURNS).map((turn) => ({
        role: turn.role,
        text: String(turn.text ?? '').slice(0, MAX_SMART_AI_HISTORY_CHARS),
      }))
    : [];

  return {
    aiBrainTier: params.aiBrainTier,
    includeVoice: params.includeVoice,
    thinkingLevel: params.thinkingLevel,
    voice: resolveAllowedGeminiVoice(voiceProfile.geminiVoiceName, petId),
    petId,
    petName: params.saveState.petName,
    species: catalogPet?.species ?? 'Fox-Kit',
    room: params.room,
    timeOfDay: params.bedtimeMode ? 'night' : 'day',
    lastAction: String(params.lastAction ?? 'talking').slice(0, 80),
    favoriteFood,
    favoriteToy,
    favoriteItem,
    recentTranscript: String(params.recentTranscript ?? '').trim().slice(0, 220),
    meters: { ...params.saveState.meters },
    history,
  };
}

export interface SmartAiFallbackResult {
  source: 'ai' | 'local';
  reply: PetStructuredReply;
}

export async function executeSmartAiJsonWithFallback(params: {
  payload: CompactSmartAiPayload;
  fallbackReply: () => PetStructuredReply;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  isOnline?: () => boolean;
  externalSignal?: AbortSignal;
}): Promise<SmartAiFallbackResult> {
  const onlineCheck = params.isOnline ?? (() => true);
  if (!onlineCheck()) {
    return { source: 'local', reply: params.fallbackReply() };
  }

  const fetchFn = params.fetchImpl ?? fetch;
  const timeoutMs = params.timeoutMs ?? SMART_AI_TIMEOUT_MS;
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (params.externalSignal) {
    if (params.externalSignal.aborted) {
      return { source: 'local', reply: params.fallbackReply() };
    }
    params.externalSignal.addEventListener('abort', onExternalAbort, {
      once: true,
    });
  }

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const res = await fetchFn('/api/pet/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params.payload),
      signal: controller.signal,
    });

    if (!res.ok || timedOut || !onlineCheck()) {
      return { source: 'local', reply: params.fallbackReply() };
    }

    const raw = (await res.json()) as unknown;
    const validated = validateStructuredReply(raw, params.payload.meters);
    return { source: 'ai', reply: validated };
  } catch {
    return { source: 'local', reply: params.fallbackReply() };
  } finally {
    clearTimeout(timeoutId);
    if (params.externalSignal) {
      params.externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}
