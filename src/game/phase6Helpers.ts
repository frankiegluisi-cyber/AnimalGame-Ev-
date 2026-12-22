import type { ActiveMode, CompanionCue } from './localCompanion';
import type { PetEmotion, PetSaveState, RoomScene } from './petEngine';

export const PARENT_SETTINGS_HOLD_MS = 5000;
export const DEV_BONUS_COINS = 100;
export const PET_SAVE_STORAGE_KEY = 'evie_pip_virtual_pet_save_v1';
export const BEDTIME_STORAGE_KEY = 'evie_pip_bedtime_mode_v1';

// === 1. 5,000 ms PARENT / DEV CONTROLS PRESS-AND-HOLD ===
export interface PressHoldState {
  active: boolean;
  startedAt: number | null;
  completed: boolean;
}

export function createIdlePressHold(): PressHoldState {
  return { active: false, startedAt: null, completed: false };
}

export function startPressHold(now: number): PressHoldState {
  return { active: true, startedAt: now, completed: false };
}

export function cancelPressHold(): PressHoldState {
  return { active: false, startedAt: null, completed: false };
}

export function evaluatePressHold(
  state: PressHoldState,
  now: number,
  durationMs = PARENT_SETTINGS_HOLD_MS
): {
  progress: number;
  shouldTrigger: boolean;
  nextState: PressHoldState;
} {
  if (!state.active || state.startedAt === null || state.completed) {
    return { progress: 0, shouldTrigger: false, nextState: state };
  }

  const safeDuration = Math.max(1, durationMs);
  const elapsed = Math.max(0, now - state.startedAt);
  const progress = Math.min(1, elapsed / safeDuration);

  if (elapsed >= safeDuration) {
    return {
      progress: 1,
      shouldTrigger: true,
      nextState: { active: false, startedAt: null, completed: true },
    };
  }

  return {
    progress,
    shouldTrigger: false,
    nextState: state,
  };
}

// === 2. +100 COINS PERSISTENCE HELPERS ===
export function addBonusCoinsToState(
  state: PetSaveState,
  amount = DEV_BONUS_COINS,
  now = Date.now()
): PetSaveState {
  return {
    ...state,
    coins: Math.max(0, Math.round(state.coins + amount)),
    lastSavedAt: now,
  };
}

export function persistPetSaveState(
  state: PetSaveState,
  storage?: Pick<Storage, 'setItem'> | null,
  now = Date.now()
): boolean {
  if (!storage) return false;
  try {
    const payload: PetSaveState = {
      ...state,
      lastSavedAt: now,
    };
    storage.setItem(PET_SAVE_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function grantBonusCoinsAndPersist(
  state: PetSaveState,
  amount = DEV_BONUS_COINS,
  storage?: Pick<Storage, 'setItem'> | null,
  now = Date.now()
): { nextState: PetSaveState; persisted: boolean } {
  const nextState = addBonusCoinsToState(state, amount, now);
  const persisted = persistPetSaveState(nextState, storage, now);
  return { nextState, persisted };
}

// === 3. BEDTIME WIND-DOWN MODE ===
export function toggleBedtimeMode(current: boolean): boolean {
  return !current;
}

export function resolveRoomScene(
  activeMode: ActiveMode,
  bedtimeMode: boolean
): RoomScene {
  if (bedtimeMode) return 'night';
  return activeMode === 'bath' ? 'bath' : 'living';
}

export function loadBedtimeMode(
  storage?: Pick<Storage, 'getItem'> | null
): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(BEDTIME_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveBedtimeMode(
  enabled: boolean,
  storage?: Pick<Storage, 'setItem'> | null
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(BEDTIME_STORAGE_KEY, enabled ? 'true' : 'false');
    return true;
  } catch {
    return false;
  }
}

// === 4. FULLSCREEN HELPERS (WITH SAFARI/WEBKIT FALLBACKS) ===
interface WebkitDocument extends Document {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface WebkitHTMLElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

export function isFullscreenSupported(doc?: Document | null): boolean {
  const targetDoc =
    doc ?? (typeof document !== 'undefined' ? document : null);
  if (!targetDoc) return false;

  const wDoc = targetDoc as WebkitDocument;
  const root = targetDoc.documentElement as WebkitHTMLElement | null;
  if (!root) return false;

  const hasRequest =
    typeof root.requestFullscreen === 'function' ||
    typeof root.webkitRequestFullscreen === 'function';
  if (!hasRequest) return false;

  if (typeof targetDoc.fullscreenEnabled === 'boolean') {
    return targetDoc.fullscreenEnabled;
  }
  if (typeof wDoc.webkitFullscreenEnabled === 'boolean') {
    return wDoc.webkitFullscreenEnabled;
  }
  return true;
}

export function getFullscreenElement(doc?: Document | null): Element | null {
  const targetDoc =
    doc ?? (typeof document !== 'undefined' ? document : null);
  if (!targetDoc) return null;
  const wDoc = targetDoc as WebkitDocument;
  return targetDoc.fullscreenElement ?? wDoc.webkitFullscreenElement ?? null;
}

export async function toggleDocumentFullscreen(
  doc?: Document | null
): Promise<boolean> {
  const targetDoc =
    doc ?? (typeof document !== 'undefined' ? document : null);
  if (!targetDoc || !isFullscreenSupported(targetDoc)) return false;

  const wDoc = targetDoc as WebkitDocument;
  const activeEl = getFullscreenElement(targetDoc);

  try {
    if (activeEl) {
      if (typeof targetDoc.exitFullscreen === 'function') {
        await targetDoc.exitFullscreen();
      } else if (typeof wDoc.webkitExitFullscreen === 'function') {
        await wDoc.webkitExitFullscreen();
      }
      return Boolean(getFullscreenElement(targetDoc));
    }

    const root = targetDoc.documentElement as WebkitHTMLElement | null;
    if (!root) return false;

    if (typeof root.requestFullscreen === 'function') {
      await root.requestFullscreen();
    } else if (typeof root.webkitRequestFullscreen === 'function') {
      await root.webkitRequestFullscreen();
    }
    return Boolean(getFullscreenElement(targetDoc));
  } catch {
    return Boolean(getFullscreenElement(targetDoc));
  }
}

// === 5. TAP-BACK ROOM TOY INTERACTIONS ===
export interface ToyTapBackReaction {
  toyId: string;
  variant: 'bounce' | 'toss' | 'cuddle';
  sfx: 'boing' | 'chime' | 'purr_squeak';
  cue: CompanionCue;
  emotion: PetEmotion;
  particleBurst: 'sparkle' | 'heart' | 'confetti';
  speechCaption: string;
}

export function getToyTapBackReaction(
  toyId: string,
  variant: 'bounce' | 'toss' | 'cuddle'
): ToyTapBackReaction {
  if (variant === 'cuddle') {
    return {
      toyId,
      variant,
      sfx: 'purr_squeak',
      cue: 'purr',
      emotion: 'happy',
      particleBurst: 'heart',
      speechCaption: 'Aww! Big squishy plushie hug!',
    };
  }
  if (variant === 'toss') {
    return {
      toyId,
      variant,
      sfx: 'chime',
      cue: 'ear_flop',
      emotion: 'excited',
      particleBurst: 'confetti',
      speechCaption: 'Ding-ding! Sparkly ring spin!',
    };
  }
  return {
    toyId,
    variant,
    sfx: 'boing',
    cue: 'dance_hop',
    emotion: 'excited',
    particleBurst: 'sparkle',
    speechCaption: 'Boing-boing! Super bouncy tap!',
  };
}
