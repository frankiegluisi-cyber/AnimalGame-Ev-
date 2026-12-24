import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  applyCareDecay,
  createInitialSaveState,
  getPetVoiceProfile,
  MYSTERY_PET_CATALOG,
  migratePetSaveState,
  sanitizePetName,
  selectActivePet,
  unlockOrSelectRoomTheme,
  unlockOrToggleFunUpgrade,
  unlockPet,
  validateStructuredReply,
  type AiBrainTier,
  type AiVoiceMode,
  type CareNudgeFrequency,
  type DailyAiCallCap,
  type FunUpgradeId,
  type MysteryPetDef,
  type PetEmotion,
  CARE_COIN_REWARDS,
  canClaimDailyGift,
  claimDailyGift,
  getTodayDateKey,
  isFavoriteSnackForPet,
  type PetId,
  type PetSaveState,
  type PetStructuredReply,
  type RoomScene,
  type RoomThemePackId,
  type SnackItem,
} from './game/petEngine';
import {
  computeExpressiveProsody,
  estimateSpeechWatchdogMs,
  evaluateGentleNudge,
  generateLocalReply,
  getDancePartyReaction,
  getDressUpReaction,
  getFeedReaction,
  getGentleNudgeLine,
  getTickleComboLine,
  getTickleReaction,
  NUDGE_AUTO_FADE_MS,
  NUDGE_BATH_MAX_MS,
  NUDGE_BATH_MIN_MS,
  NUDGE_FEED_MAX_MS,
  NUDGE_FEED_MIN_MS,
  NUDGE_QUIET_AFTER_SPEECH_MS,
  pickRandomNudgeIntervalMs,
  selectBestWarmEnglishVoice,
  type ActiveMode,
  type CompanionCue,
  type DancePadId,
  type GentleNudgeKind,
  type SpeechMood,
  type TickleSpotId,
} from './game/localCompanion';
import { pcmStreamPlayer } from './game/pcmStreamPlayer';
import { soundFx } from './game/soundFx';
import { voiceMimic, type VoiceMimicErrorCode } from './game/voiceMimic';
import {
  buildCompactSmartAiPayload,
  incrementDailyAiUsage,
  MAX_SMART_AI_HISTORY_CHARS,
  MAX_SMART_AI_HISTORY_TURNS,
  resetDailyAiUsage,
  resolveDailyAiUsage,
  shouldInvokeSmartAi,
  SMART_AI_TIMEOUT_MS,
  type SmartAiEvent,
  type SmartAiHistoryTurn,
} from './game/smartAiRouter';
import {
  PipCharacterRig,
  type ActiveEatingFood,
  type ActivePlayedToy,
  type BathFoamSpot,
  type BathSmudge,
  type PlayedToyVariant,
} from './components/PipCharacterRig';
import { TitleOverlay } from './components/TitleOverlay';
import {
  CareHudAndDock,
  type ParrotEchoState,
  type VoiceStatus,
} from './components/CareHudAndDock';
import {
  DraggableCareTools,
  ToySvg,
  type DressUpDragItem,
  type PlaySubMode,
  type SillyToyItem,
} from './components/DraggableCareTools';
import {
  EnchantedGuideLine,
  type GuideSegment,
} from './components/EnchantedGuideLine';
import { PauseModal, RenameModal } from './components/RenameModal';
import { ShopModal } from './components/ShopModal';
import { NurseryHatchView } from './components/NurseryHatchView';
import {
  ParentControlsModal,
  type ApiHealthStatus,
} from './components/ParentControlsModal';
import { InteractiveRoomBackdrop } from './components/InteractiveRoomBackdrop';
import { MiniEventsLayer } from './components/MiniEventsLayer';
import { CoinIcon } from './components/HudIcons';
import { getRoomThemePackVisual } from './game/roomThemes';
import {
  claimDailyPlayBoardChest,
  createCoinCooldownThrottler,
  DAILY_BOARD_CHEST_REWARD,
  getNextUnvisitedHotspot,
  markDailyPlayGoal,
  maybeSpawnMiniEvent,
  MINI_EVENT_DURATION_MS,
  PEEKABOO_COIN_REWARD,
  PLAYDATE_WAVE_COIN_REWARD,
  RAINBOW_TREAT_COIN_REWARD,
  resolveDailyPlayBoard,
  shouldAllowAutoHintGuide,
  type ActiveMiniEvent,
  type ActiveMiniEventKind,
  type CoinEarnBucket,
  type DailyGoalKey,
} from './game/phase2Helpers';
import {
  BEDTIME_ACTIVITIES,
  DEV_BONUS_COINS,
  PET_SAVE_STORAGE_KEY,
  getBedtimeActivityReaction,
  getFullscreenElement,
  getPetStageClearance,
  getToyTapBackReaction,
  grantBonusCoinsAndPersist,
  loadBedtimeMode,
  requestDocumentFullscreen,
  resolveRoomScene,
  saveBedtimeMode,
  toggleBedtimeMode,
  updateSmartAiSettingsAndPersist,
  type BedtimeActivityId,
} from './game/phase6Helpers';
import {
  computeToyTossArcPoint,
  createActionDedupGuard,
  getFavoriteCravingSpeechLine,
  getSpeciesFavoriteCraving,
  hasAnyAffordableShopItem,
  type Point2D,
} from './game/update1Helpers';

// === CONFIG ===
type GameShellState = 'title' | 'playing' | 'paused';

const SAVE_STORAGE_KEY = PET_SAVE_STORAGE_KEY;
const SILENCE_DEBOUNCE_MS = 650;
const RECENT_CONVERSATION_WINDOW_MS = 45_000;
const SPEECH_POST_CANCEL_DELAY_MS = 20;
const RESUME_LISTENING_COOLDOWN_MS = 200;
const MAX_SPEECH_TRANSIENT_RETRIES = 3;
const SPEECH_NO_SPEECH_BACKOFF_MS = [500, 1200, 2600] as const;
const SPEECH_NETWORK_BACKOFF_MS = [450, 1200, 2600] as const;

interface FlyingCoinPop {
  id: number;
  amount: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
}

interface FloatingWandBubble {
  id: number;
  x: number;
  y: number;
  size: number;
  hue: number;
}

// Minimal typed Web Speech API shapes for cross-browser TypeScript safety
interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}
interface BrowserSpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}
interface BrowserSpeechRecognitionResultList {
  readonly length: number;
  [index: number]: BrowserSpeechRecognitionResult;
}
interface BrowserSpeechRecognitionEvent {
  readonly resultIndex: number;
  readonly results: BrowserSpeechRecognitionResultList;
}
interface BrowserSpeechRecognitionErrorEvent {
  readonly error: string;
}
interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function createInitialBathSmudges(): BathSmudge[] {
  return [
    { id: 'smudge-cheek-l', x: 152, y: 198, r: 17, cleaned: false },
    { id: 'smudge-cheek-r', x: 248, y: 196, r: 16, cleaned: false },
    { id: 'smudge-belly', x: 198, y: 274, r: 21, cleaned: false },
    { id: 'smudge-paw', x: 162, y: 318, r: 15, cleaned: false },
  ];
}

function loadSavedState(): PetSaveState {
  if (typeof window === 'undefined') return createInitialSaveState();
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return createInitialSaveState();
    const parsed = JSON.parse(raw) as Partial<PetSaveState>;
    const migrated = migratePetSaveState(parsed);
    const elapsedSec = parsed.lastSavedAt
      ? Math.min(240, Math.max(0, (Date.now() - parsed.lastSavedAt) / 1000))
      : 0;
    const restoredMeters = applyCareDecay(migrated.meters, elapsedSec, false);
    return {
      ...migrated,
      meters: restoredMeters,
      lastSavedAt: Date.now(),
    };
  } catch {
    return createInitialSaveState();
  }
}

function getPipScreenCenter(): { x: number; y: number } {
  if (typeof document === 'undefined') return { x: 320, y: 260 };
  const el = document.querySelector('[data-testid="pip-drop-zone"]');
  if (el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height * 0.45 };
  }
  return { x: window.innerWidth / 2, y: window.innerHeight * 0.42 };
}

// === APP SHELL ===
export default function App() {
  const [saveState, setSaveState] = useState<PetSaveState>(() =>
    loadSavedState()
  );
  const [gameState, setGameState] = useState<GameShellState>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'playing';
    }
    return 'title';
  });

  // 4-Mode Care State
  const [activeMode, setActiveMode] = useState<ActiveMode>('feed');
  const [bedtimeMode, setBedtimeMode] = useState<boolean>(() =>
    loadBedtimeMode(typeof window !== 'undefined' ? window.localStorage : null)
  );
  const [room, setRoom] = useState<RoomScene>(() =>
    resolveRoomScene(
      'feed',
      loadBedtimeMode(typeof window !== 'undefined' ? window.localStorage : null)
    )
  );
  const [emotion, setEmotion] = useState<PetEmotion>('happy');
  const [animationCue, setAnimationCue] = useState<CompanionCue>('wave');
  const [cueToken, setCueToken] = useState(1);

  // Caption & Hands-Free Voice State
  const [speechText, setSpeechText] = useState<string>(
    `Hi! I am ${saveState.petName}! Just talk to me or drag a yummy snack!`
  );
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>(() =>
    getSpeechRecognitionCtor() ? 'listening' : 'unavailable'
  );
  const [voiceNotice, setVoiceNotice] = useState<string | null>(() =>
    getSpeechRecognitionCtor() ? null : 'Tap & Play'
  );
  const [parrotEchoState, setParrotEchoState] =
    useState<ParrotEchoState>('idle');
  const [parrotEchoLevel, setParrotEchoLevel] = useState(0);
  const [hasEchoReplay, setHasEchoReplay] = useState(false);
  const [parrotMicFallback, setParrotMicFallback] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true
  );
  const [lastApiLatencyMs, setLastApiLatencyMs] = useState<number | null>(null);
  const [lastApiStatus, setLastApiStatus] = useState<ApiHealthStatus>('idle');

  // Feed / Play Hover Glow States
  const [isFoodHovering, setIsFoodHovering] = useState(false);
  const [isToyHovering, setIsToyHovering] = useState(false);
  const [isAccessoryHovering, setIsAccessoryHovering] = useState(false);
  const [activeEatingFood, setActiveEatingFood] =
    useState<ActiveEatingFood | null>(null);
  const [activePlayedToy, setActivePlayedToy] =
    useState<ActivePlayedToy | null>(null);

  // Bath Mode State (Smudges + Foam + Water Toggle + Poppable Wand Bubbles)
  const [bathSmudges, setBathSmudges] = useState<BathSmudge[]>(() =>
    createInitialBathSmudges()
  );
  const [bathFoamSpots, setBathFoamSpots] = useState<BathFoamSpot[]>([]);
  const [waterOn, setWaterOn] = useState(false);
  const [wandBubbles, setWandBubbles] = useState<FloatingWandBubble[]>([]);

  // Tickle Mode Combo Counter (0..4 toward every 5th rainbow celebration)
  const [tickleProgress, setTickleProgress] = useState(0);

  // Step 2: Enchanted Transparent Guiding Line (Once Per Interaction Segment)
  const [activeGuide, setActiveGuide] = useState<GuideSegment | null>(null);
  const [playSubMode, setPlaySubMode] = useState<PlaySubMode>('toys');

  // Step 3: Randomized Gentle Engagement Nudge ('hungry' | 'bath' | null) + Species Favorite Craving
  const [activeNudge, setActiveNudge] = useState<GentleNudgeKind | null>(null);
  const [cravedSnack, setCravedSnack] = useState<SnackItem | null>(null);
  const [tossedToyFlight, setTossedToyFlight] = useState<{
    id: SillyToyItem['id'];
    x: number;
    y: number;
    rotationDeg: number;
    scale: number;
    key: number;
  } | null>(null);

  // Reusable Flying "+X Coins" Popups
  const [flyingCoins, setFlyingCoins] = useState<FlyingCoinPop[]>([]);

  // Modals & Backdrop Fallback
  const [showRename, setShowRename] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [hatchingPet, setHatchingPet] = useState<MysteryPetDef | null>(null);
  const [showParentControls, setShowParentControls] = useState(false);
  const [starGlowActive, setStarGlowActive] = useState(false);
  const [starDanceToken, setStarDanceToken] = useState(0);
  const [lullabyPlaying, setLullabyPlaying] = useState(false);

  // Master Phase 2: Dance Party beat pulse, glowing hotspot hint, and 4 zero-API mini-events
  const [danceBeatStep, setDanceBeatStep] = useState(0);
  const [highlightedHotspotId, setHighlightedHotspotId] = useState<string | null>(null);
  const [activeMiniEvent, setActiveMiniEvent] = useState<ActiveMiniEvent | null>(null);

  // Refs for stable zero-echo voice loop & timers
  const coinThrottlerRef = useRef(createCoinCooldownThrottler());
  const lastListenChimeAtRef = useRef(0);
  const visitedHotspotsRef = useRef<Set<string>>(new Set());
  const lastAutoHintAtRef = useRef(0);
  const lastMiniEventEndedAtRef = useRef(0);
  const lastMiniEventKindRef = useRef<ActiveMiniEventKind | null>(null);
  const starGlowTimerRef = useRef<number | null>(null);
  const bedtimeStoryIdxRef = useRef(0);
  const saveStateRef = useRef(saveState);
  saveStateRef.current = saveState;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const isOnlineRef = useRef(isOnline);
  isOnlineRef.current = isOnline;
  const roomRef = useRef(room);
  roomRef.current = room;
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;
  const showRenameRef = useRef(showRename);
  showRenameRef.current = showRename;
  const showShopRef = useRef(showShop);
  showShopRef.current = showShop;
  const hatchingPetRef = useRef(hatchingPet);
  hatchingPetRef.current = hatchingPet;
  const showParentControlsRef = useRef(showParentControls);
  showParentControlsRef.current = showParentControls;
  const bedtimeModeRef = useRef(bedtimeMode);
  bedtimeModeRef.current = bedtimeMode;

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const isPipSpeakingRef = useRef(false);
  const voiceUnavailableRef = useRef(!getSpeechRecognitionCtor());
  const pendingTranscriptRef = useRef('');
  const pendingInterimRef = useRef('');
  const silenceTimerRef = useRef<number | null>(null);
  const speechStartDelayRef = useRef<number | null>(null);
  const speechWatchdogRef = useRef<number | null>(null);
  const resumeListenTimerRef = useRef<number | null>(null);
  const cachedVoicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const transientSpeechRetriesRef = useRef(0);
  const lastSpeechErrorRef = useRef<string | null>(null);
  const speechPausedForRetriesRef = useRef(false);
  const speechTurnTokenRef = useRef(0);
  const pendingSpeechRemainderRef = useRef<{
    text: string;
    emotion: SpeechMood | PetEmotion;
    turnToken: number;
  } | null>(null);
  const serverTtsAbortRef = useRef<AbortController | null>(null);
  const smartAiAbortRef = useRef<AbortController | null>(null);
  const smartAiTurnTokenRef = useRef(0);
  const smartAiHistoryRef = useRef<SmartAiHistoryTurn[]>([]);
  const lastSpeechAiAtRef = useRef(0);
  const lastTactileAiAtRef = useRef(0);
  const seenFirstPropRef = useRef<Set<string>>(new Set());
  const mouthAmplitudeRef = useRef<number | null>(null);
  const lastEchoUiLevelAtRef = useRef(0);
  const parrotMicFallbackTimerRef = useRef<number | null>(null);
  const smartGateRunningRef = useRef(false);
  const speechGateActiveRef = useRef(false);
  const speechGateLastActiveAtRef = useRef(0);
  const lastPetReplyAtRef = useRef(0);
  const lastUserSpeechAtRef = useRef(0);
  const parrotEchoActiveRef = useRef(false);
  const parrotEchoRestartTimerRef = useRef<number | null>(null);

  const coinIdRef = useRef(1);
  const eatingFoodIdRef = useRef(1);
  const eatingTimersRef = useRef<number[]>([]);
  const playedToyKeyRef = useRef(1);
  const playedToyTimersRef = useRef<number[]>([]);
  const toyFlightRafRef = useRef<number>(0);
  const appActionGuardRef = useRef(createActionDedupGuard(280));
  const foamIdRef = useRef(1);
  const wandBubbleIdRef = useRef(1);
  const lastWandSfxAtRef = useRef(0);
  const lastFoamTimeRef = useRef(0);
  const extraScrubCountRef = useRef(0);
  const bathCelebratedRef = useRef(false);
  const tickleComboCountRef = useRef(0);
  const bathSmudgesRef = useRef(bathSmudges);
  bathSmudgesRef.current = bathSmudges;
  const bathFoamRef = useRef(bathFoamSpots);
  bathFoamRef.current = bathFoamSpots;

  // Guide once-per-segment tracker & nudge timers
  const shownGuidesRef = useRef<Set<GuideSegment>>(new Set());
  const guideTriggerTimerRef = useRef<number | null>(null);
  const lastFedAtRef = useRef<number>(Date.now());
  const lastBathedAtRef = useRef<number>(Date.now());
  const lastNudgeAtRef = useRef<number>(0);
  const lastNudgeKindRef = useRef<GentleNudgeKind | null>(null);
  const nudgeFadeTimerRef = useRef<number | null>(null);
  const feedNudgeIntervalRef = useRef<number>(
    pickRandomNudgeIntervalMs(NUDGE_FEED_MIN_MS, NUDGE_FEED_MAX_MS)
  );
  const bathNudgeIntervalRef = useRef<number>(
    pickRandomNudgeIntervalMs(NUDGE_BATH_MIN_MS, NUDGE_BATH_MAX_MS)
  );
  const isDraggingRef = useRef(false);
  const celebrationUntilRef = useRef(0);
  const activeNudgeRef = useRef<GentleNudgeKind | null>(activeNudge);
  activeNudgeRef.current = activeNudge;
  const playSubModeRef = useRef<PlaySubMode>(playSubMode);
  playSubModeRef.current = playSubMode;

  // Sync game state machine to body dataset
  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  // Persist save state cleanly in localStorage
  useEffect(() => {
    try {
      const payload: PetSaveState = {
        ...saveState,
        lastSavedAt: Date.now(),
      };
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [saveState]);

  // Sync toddler-safe max volume cap across all audio engines (SFX, Gemini PCM stream, Parrot Echo)
  useEffect(() => {
    const cap = saveState.maxVolumeCap;
    soundFx.setMaxVolumeCap(cap);
    pcmStreamPlayer.setMaxVolumeCap(cap);
    voiceMimic.setMaxVolumeCap(cap);
  }, [saveState.maxVolumeCap]);

  // Auto-request fullscreen on first user tap when playing with Fullscreen Lock enabled (Fire Tablet friendly)
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      gameState !== 'playing' ||
      !saveState.fullscreenLockEnabled ||
      getFullscreenElement()
    ) {
      return;
    }
    const handleFirstTap = () => {
      if (!getFullscreenElement() && gameStateRef.current === 'playing') {
        void requestDocumentFullscreen();
      }
    };
    window.addEventListener('pointerdown', handleFirstTap, {
      capture: true,
      once: true,
    });
    return () => {
      window.removeEventListener('pointerdown', handleFirstTap, {
        capture: true,
      });
    };
  }, [gameState, saveState.fullscreenLockEnabled]);

  // Preload browser SpeechSynthesis voices cleanly
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      try {
        cachedVoicesRef.current = window.speechSynthesis.getVoices();
      } catch {
        cachedVoicesRef.current = [];
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  // Track live connectivity so offline/online transitions fall back or resume silently
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncOnline = () => {
      const online =
        typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
      isOnlineRef.current = online;
      setIsOnline(online);
      if (!online && smartAiAbortRef.current) {
        smartAiAbortRef.current.abort();
        smartAiAbortRef.current = null;
      }
    };
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
    return () => {
      window.removeEventListener('online', syncOnline);
      window.removeEventListener('offline', syncOnline);
    };
  }, []);

  // Gentle natural care decay while playing
  useEffect(() => {
    if (gameState !== 'playing') return;
    const interval = window.setInterval(() => {
      setSaveState((prev) => ({
        ...prev,
        meters: applyCareDecay(prev.meters, 2, false),
      }));
    }, 3000);
    return () => clearInterval(interval);
  }, [gameState]);

  const triggerCue = useCallback(
    (nextCue: CompanionCue, nextEmotion?: PetEmotion) => {
      setAnimationCue(nextCue);
      if (nextEmotion) setEmotion(nextEmotion);
      setCueToken((c) => c + 1);
    },
    []
  );

  // === STEP 2: ENCHANTED GUIDING LINE (ONCE PER SEGMENT, RESPECTING CARE NUDGE FREQUENCY) ===
  const dismissGuide = useCallback(() => {
    if (guideTriggerTimerRef.current !== null) {
      window.clearTimeout(guideTriggerTimerRef.current);
      guideTriggerTimerRef.current = null;
    }
    setActiveGuide(null);
    setHighlightedHotspotId(null);
  }, []);

  const showGuideOnce = useCallback((segment: GuideSegment, delayMs = 70) => {
    if (saveStateRef.current.careNudgeFrequency === 'off') return;
    if (shownGuidesRef.current.has(segment)) return;
    if (guideTriggerTimerRef.current !== null) {
      window.clearTimeout(guideTriggerTimerRef.current);
      guideTriggerTimerRef.current = null;
    }
    guideTriggerTimerRef.current = window.setTimeout(() => {
      guideTriggerTimerRef.current = null;
      if (saveStateRef.current.careNudgeFrequency === 'off') return;
      if (shownGuidesRef.current.has(segment)) return;
      if (gameStateRef.current !== 'playing') return;
      shownGuidesRef.current.add(segment);
      lastAutoHintAtRef.current = Date.now();
      setActiveGuide(segment);
    }, delayMs);
  }, []);

  // Silent fire-and-forget /api/health warmup ping on app load so Cloud Run wakes before first voice turn
  useEffect(() => {
    if (typeof fetch === 'undefined') return;
    fetch('/api/health', { method: 'GET', cache: 'no-store' }).catch(() => {
      // Ignore offline/warmup errors silently
    });
  }, []);

  // Show the initial Feed guide once when entering active play
  useEffect(() => {
    if (gameState === 'playing') {
      showGuideOnce('feed', 180);
    } else {
      dismissGuide();
    }
  }, [gameState, showGuideOnce, dismissGuide]);

  // === DAILY 3-STAR PLAY BOARD HELPER ===
  const markDailyGoal = useCallback((goal: DailyGoalKey) => {
    const todayKey = getTodayDateKey();
    setSaveState((prev) => {
      const res = markDailyPlayGoal(prev, goal, todayKey);
      return res.newlyCompletedGoal ? res.state : prev;
    });
  }, []);

  // === REUSABLE FLYING "+X COINS" POP ANIMATION (WITH SENSIBLE COOLDOWN THROTTLING) ===
  const awardCoins = useCallback(
    (
      amount: number,
      originX?: number,
      originY?: number,
      skipStateIncrement = false,
      bucket?: CoinEarnBucket
    ) => {
      if (amount <= 0) return;
      const effectiveAmount = bucket
        ? coinThrottlerRef.current.claimCoins(bucket, amount, Date.now())
        : amount;
      if (effectiveAmount <= 0) return;
      soundFx.playCoin();

      if (!skipStateIncrement) {
        setSaveState((prev) => ({
          ...prev,
          coins: prev.coins + effectiveAmount,
          totalInteractions: prev.totalInteractions + 1,
        }));
      }

      const fallback = getPipScreenCenter();
      const startX =
        typeof originX === 'number' && Number.isFinite(originX)
          ? originX
          : fallback.x;
      const startY =
        typeof originY === 'number' && Number.isFinite(originY)
          ? originY
          : fallback.y;

      let targetX = typeof window !== 'undefined' ? window.innerWidth - 110 : 300;
      let targetY = 34;
      if (typeof document !== 'undefined') {
        const counterEl = document.querySelector('[data-testid="coin-counter"]');
        if (counterEl) {
          const rect = counterEl.getBoundingClientRect();
          targetX = rect.left + rect.width / 2;
          targetY = rect.top + rect.height / 2;
        }
      }

      const id = coinIdRef.current++;
      const pop: FlyingCoinPop = {
        id,
        amount,
        x: startX,
        y: startY,
        dx: targetX - startX,
        dy: targetY - startY,
      };

      setFlyingCoins((prev) => [...prev.slice(-8), pop]);
      window.setTimeout(() => {
        setFlyingCoins((prev) => prev.filter((item) => item.id !== id));
      }, 950);
    },
    []
  );

  // === STEP 1: HANDS-FREE AUTOMATIC VOICE LOOP (ZERO SELF-ECHO, ZERO API KEY) ===
  const clearVoiceTimers = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (speechStartDelayRef.current !== null) {
      window.clearTimeout(speechStartDelayRef.current);
      speechStartDelayRef.current = null;
    }
    if (speechWatchdogRef.current !== null) {
      window.clearTimeout(speechWatchdogRef.current);
      speechWatchdogRef.current = null;
    }
    if (resumeListenTimerRef.current !== null) {
      window.clearTimeout(resumeListenTimerRef.current);
      resumeListenTimerRef.current = null;
    }
  }, []);

  const pauseListeningImmediately = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (resumeListenTimerRef.current !== null) {
      window.clearTimeout(resumeListenTimerRef.current);
      resumeListenTimerRef.current = null;
    }
    pendingTranscriptRef.current = '';
    pendingInterimRef.current = '';

    const activeRec = recognitionRef.current;
    if (activeRec) {
      recognitionRef.current = null;
      activeRec.onresult = null;
      activeRec.onerror = null;
      activeRec.onend = null;
      activeRec.onstart = null;
      try {
        activeRec.abort();
      } catch {
        try {
          activeRec.stop();
        } catch {
          // Already stopped
        }
      }
    }
  }, []);

  const startHandsFreeListeningRef = useRef<() => void>(() => {});

  const scheduleResumeListening = useCallback((delayMs: number) => {
    if (resumeListenTimerRef.current !== null) {
      window.clearTimeout(resumeListenTimerRef.current);
    }
    resumeListenTimerRef.current = window.setTimeout(() => {
      resumeListenTimerRef.current = null;
      startHandsFreeListeningRef.current();
    }, delayMs);
  }, []);

  const speakPipLine = useCallback(
    (text: string, nextEmotion: SpeechMood | PetEmotion = 'happy') => {
      const cleaned = text.trim();
      if (!cleaned) return;

      // Always pause/stop SpeechRecognition, smart_gate, and any active Parrot Echo BEFORE Pip speaks (zero self-echo!)
      pauseListeningImmediately();
      if (smartGateRunningRef.current) {
        smartGateRunningRef.current = false;
        speechGateActiveRef.current = false;
        voiceMimic.cancelAll();
      }
      if (parrotEchoActiveRef.current) {
        if (parrotEchoRestartTimerRef.current !== null) {
          window.clearTimeout(parrotEchoRestartTimerRef.current);
          parrotEchoRestartTimerRef.current = null;
        }
        parrotEchoActiveRef.current = false;
        soundFx.setAudioDucked(false);
        mouthAmplitudeRef.current = null;
        setParrotEchoLevel(0);
        voiceMimic.cancelAll();
        setParrotEchoState('idle');
      }

      if (speechStartDelayRef.current !== null) {
        window.clearTimeout(speechStartDelayRef.current);
        speechStartDelayRef.current = null;
      }
      if (speechWatchdogRef.current !== null) {
        window.clearTimeout(speechWatchdogRef.current);
        speechWatchdogRef.current = null;
      }
      if (serverTtsAbortRef.current) {
        serverTtsAbortRef.current.abort();
        serverTtsAbortRef.current = null;
      }
      pcmStreamPlayer.stop();

      const turnToken = ++speechTurnTokenRef.current;
      pendingSpeechRemainderRef.current = null;
      lastPetReplyAtRef.current = Date.now();
      setSpeechText(cleaned);

      if (
        mutedRef.current ||
        typeof window === 'undefined' ||
        !('speechSynthesis' in window)
      ) {
        isPipSpeakingRef.current = false;
        setIsSpeaking(false);
        if (mutedRef.current) {
          setVoiceStatus('muted');
        } else if (!voiceUnavailableRef.current && gameStateRef.current === 'playing') {
          scheduleResumeListening(RESUME_LISTENING_COOLDOWN_MS);
        }
        return;
      }

      setIsThinking(false);
      isPipSpeakingRef.current = true;
      setIsSpeaking(true);
      setVoiceStatus('talking');

      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser cancel errors
      }

      let finished = false;
      const finishSpeaking = () => {
        if (finished || turnToken !== speechTurnTokenRef.current) return;
        finished = true;
        pendingSpeechRemainderRef.current = null;
        if (speechWatchdogRef.current !== null) {
          window.clearTimeout(speechWatchdogRef.current);
          speechWatchdogRef.current = null;
        }
        lastPetReplyAtRef.current = Date.now();
        isPipSpeakingRef.current = false;
        setIsSpeaking(false);

        if (mutedRef.current) {
          setVoiceStatus('muted');
          return;
        }
        if (voiceUnavailableRef.current) {
          setVoiceStatus('unavailable');
          return;
        }
        if (
          gameStateRef.current === 'playing' &&
          !showRenameRef.current &&
          !showShopRef.current &&
          !hatchingPetRef.current &&
          !showParentControlsRef.current &&
          !parrotEchoActiveRef.current &&
          !speechPausedForRetriesRef.current
        ) {
          scheduleResumeListening(RESUME_LISTENING_COOLDOWN_MS);
        }
      };

      const speakBrowserUtterance = (
        textToSpeak: string,
        utteranceEmotion: SpeechMood | PetEmotion,
        onDone: () => void
      ) => {
        if (
          finished ||
          turnToken !== speechTurnTokenRef.current ||
          mutedRef.current ||
          gameStateRef.current !== 'playing'
        ) {
          finishSpeaking();
          return;
        }

        let utteranceSettled = false;
        const settleUtterance = () => {
          if (utteranceSettled) return;
          utteranceSettled = true;
          if (speechWatchdogRef.current !== null) {
            window.clearTimeout(speechWatchdogRef.current);
            speechWatchdogRef.current = null;
          }
          onDone();
        };

        try {
          const availableVoices =
            cachedVoicesRef.current.length > 0
              ? cachedVoicesRef.current
              : window.speechSynthesis.getVoices();
          const bestVoice = selectBestWarmEnglishVoice(availableVoices);

          if (speechWatchdogRef.current !== null) {
            window.clearTimeout(speechWatchdogRef.current);
          }
          speechWatchdogRef.current = window.setTimeout(
            settleUtterance,
            estimateSpeechWatchdogMs(textToSpeak)
          );

          const utterance = new SpeechSynthesisUtterance(textToSpeak);
          if (bestVoice) {
            try {
              utterance.voice = bestVoice;
            } catch {
              // Fall back to default voice if browser handle became stale
            }
            utterance.lang = bestVoice.lang || 'en-US';
          } else {
            utterance.lang = 'en-US';
          }

          // Dynamic per-pet emotion-based prosody with gentler clamps
          const voiceProfile = getPetVoiceProfile(
            saveStateRef.current.activePetId
          );
          const prosody = computeExpressiveProsody(
            utteranceEmotion,
            Math.random,
            voiceProfile
          );
          utterance.pitch = prosody.pitch;
          utterance.rate = prosody.rate;
          utterance.volume = Math.max(
            0.2,
            Math.min(1, saveStateRef.current.maxVolumeCap)
          );

          utterance.onend = settleUtterance;
          utterance.onerror = settleUtterance;

          window.speechSynthesis.speak(utterance);
        } catch {
          settleUtterance();
        }
      };

      const speakWithBrowserSynthesis = () => {
        speakBrowserUtterance(cleaned, nextEmotion, () => {
          if (finished || turnToken !== speechTurnTokenRef.current) return;
          const queued = pendingSpeechRemainderRef.current;
          if (
            queued &&
            queued.turnToken === turnToken &&
            !mutedRef.current &&
            gameStateRef.current === 'playing'
          ) {
            pendingSpeechRemainderRef.current = null;
            speakBrowserUtterance(queued.text, queued.emotion, finishSpeaking);
            return;
          }
          finishSpeaking();
        });
      };

      // Optional Gemini TTS hook (server.ts /api/pet/tts) — only when Parent Controls set aiVoiceMode === 'gemini_tts' and online
      if (
        saveStateRef.current.aiVoiceMode === 'gemini_tts' &&
        saveStateRef.current.aiBrainTier !== 'off' &&
        isOnlineRef.current
      ) {
        const controller = new AbortController();
        serverTtsAbortRef.current = controller;
        const fallbackTimer = window.setTimeout(
          () => controller.abort(),
          SMART_AI_TIMEOUT_MS
        );
        const voiceProfile = getPetVoiceProfile(
          saveStateRef.current.activePetId
        );

        fetch('/api/pet/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: cleaned,
            emotion: nextEmotion,
            petId: saveStateRef.current.activePetId,
            voice: voiceProfile.geminiVoiceName,
          }),
          signal: controller.signal,
        })
          .then(async (res) => {
            window.clearTimeout(fallbackTimer);
            if (!res.ok || !isOnlineRef.current) {
              throw new Error('server_tts_unavailable');
            }
            const data = (await res.json()) as {
              audioBase64?: string;
              mimeType?: string;
              fallback?: string;
            };
            if (!data.audioBase64 || data.fallback) {
              throw new Error('server_tts_fallback');
            }
            if (turnToken !== speechTurnTokenRef.current || mutedRef.current) {
              finishSpeaking();
              return;
            }
            if ((data.mimeType || '').includes('pcm')) {
              speechWatchdogRef.current = window.setTimeout(
                finishSpeaking,
                estimateSpeechWatchdogMs(cleaned)
              );
              pcmStreamPlayer.beginStream({ onEnd: finishSpeaking });
              pcmStreamPlayer.pushBase64Pcm(data.audioBase64);
              if (!pcmStreamPlayer.finishStream()) {
                speakWithBrowserSynthesis();
              }
            } else {
              const audio = new Audio(
                `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`
              );
              audio.volume = Math.max(
                0.2,
                Math.min(1, saveStateRef.current.maxVolumeCap)
              );
              audio.onended = finishSpeaking;
              audio.onerror = () => speakWithBrowserSynthesis();
              speechWatchdogRef.current = window.setTimeout(
                finishSpeaking,
                estimateSpeechWatchdogMs(cleaned)
              );
              await audio.play();
            }
          })
          .catch(() => {
            window.clearTimeout(fallbackTimer);
            speakWithBrowserSynthesis();
          });
        return;
      }

      // Mandatory 20ms post-cancel yield so Chrome never drops utterances
      speechStartDelayRef.current = window.setTimeout(() => {
        speechStartDelayRef.current = null;
        speakWithBrowserSynthesis();
      }, SPEECH_POST_CANCEL_DELAY_MS);
    },
    [pauseListeningImmediately, scheduleResumeListening]
  );

  const stopSmartGate = useCallback(() => {
    if (smartGateRunningRef.current) {
      smartGateRunningRef.current = false;
      speechGateActiveRef.current = false;
      if (voiceMimic.getMode() === 'smart_gate') {
        voiceMimic.cancelAll();
      }
    }
  }, []);

  const invokeSmartAiOrFallback = useCallback(
    async (params: {
      event: SmartAiEvent;
      lastAction: string;
      localFallback: () => {
        text: string;
        emotion: PetEmotion;
        cue?: CompanionCue;
      };
    }) => {
      const now = Date.now();
      const state = saveStateRef.current;
      const decision = shouldInvokeSmartAi(
        params.event,
        {
          aiBrainTier: state.aiBrainTier,
          aiVoiceMode: state.aiVoiceMode,
          dailyAiCallCap: state.dailyAiCallCap,
          dailyAiCallCount: state.dailyAiCallCount,
          dailyAiCallDate: state.dailyAiCallDate,
          lastSpeechAiAtMs: lastSpeechAiAtRef.current,
          lastTactileAiAtMs: lastTactileAiAtRef.current,
        },
        isOnlineRef.current,
        now
      );

      const runLocalFallback = () => {
        const fb = params.localFallback();
        if (fb.cue) triggerCue(fb.cue, fb.emotion);
        speakPipLine(fb.text, fb.emotion);
      };

      if (!decision.invoke) {
        runLocalFallback();
        return;
      }

      if (params.event.kind === 'speech') {
        lastSpeechAiAtRef.current = now;
      } else {
        lastTactileAiAtRef.current = now;
      }

      const nextSave = incrementDailyAiUsage(
        state,
        decision.effectiveDailyDate,
        now
      );
      saveStateRef.current = nextSave;
      setSaveState(nextSave);

      if (smartAiAbortRef.current) {
        smartAiAbortRef.current.abort();
      }
      const turnController = new AbortController();
      smartAiAbortRef.current = turnController;
      const turnToken = ++smartAiTurnTokenRef.current;

      // Pop up species-tailored comic thought bubble while Smart AI thinks
      if (!isPipSpeakingRef.current) {
        setIsThinking(true);
      }

      const payload = buildCompactSmartAiPayload({
        aiBrainTier: decision.brainTier === 'flash' ? 'flash' : 'lite',
        includeVoice: decision.includeVoice,
        thinkingLevel: decision.thinkingLevel,
        saveState: nextSave,
        room: roomRef.current,
        bedtimeMode: bedtimeModeRef.current,
        lastAction: params.lastAction,
        recentTranscript: params.event.transcript,
        history: smartAiHistoryRef.current,
      });

      const applySmartReply = (
        reply: PetStructuredReply,
        skipSpeak = false
      ) => {
        if (turnToken !== smartAiTurnTokenRef.current) return;
        const userLine = params.event.transcript?.trim();
        const nextHist = [...smartAiHistoryRef.current];
        if (userLine) {
          nextHist.push({
            role: 'evie',
            text: userLine.slice(0, MAX_SMART_AI_HISTORY_CHARS),
          });
        }
        nextHist.push({
          role: 'pet',
          text: reply.replyText.slice(0, MAX_SMART_AI_HISTORY_CHARS),
        });
        smartAiHistoryRef.current = nextHist.slice(-MAX_SMART_AI_HISTORY_TURNS);
        lastPetReplyAtRef.current = Date.now();

        triggerCue(reply.animationCue as CompanionCue, reply.emotion);
        setSpeechText(reply.replyText);
        if (reply.coinBonus > 0) {
          const center = getPipScreenCenter();
          awardCoins(reply.coinBonus, center.x, center.y - 24);
        }
        if (!skipSpeak) {
          speakPipLine(reply.replyText, reply.emotion);
        }
      };

      // Stream ALL Smart AI turns over SSE (/api/pet/voice-turn) so partial_text starts immediately
      // and time-to-first-word is minimized for both Free Browser Voice and Cartoon AI Voice.
      const requestStartedAt = performance.now();
      let replyTimeout: number | null = window.setTimeout(() => {
        replyTimeout = null;
        turnController.abort();
      }, SMART_AI_TIMEOUT_MS);
      const clearReplyTimeout = () => {
        if (replyTimeout !== null) {
          window.clearTimeout(replyTimeout);
          replyTimeout = null;
        }
      };

      const AUDIO_WAIT_TIMEOUT_MS = 6000;
      let audioWaitTimer: number | null = null;
      const clearAudioWaitTimer = () => {
        if (audioWaitTimer !== null) {
          window.clearTimeout(audioWaitTimer);
          audioWaitTimer = null;
        }
      };

      const replyBox: { value: PetStructuredReply | null } = { value: null };
      let streamedAudio = false;
      let pcmStreamStarted = false;
      let audioFallbackHandled = false;
      let recordedFirstWordLatency = false;
      let earlySpokenSentence = '';
      let earlySpeechTurnToken = -1;

      const ensurePcmStreamStarted = () => {
        if (pcmStreamStarted || mutedRef.current) return;
        pcmStreamStarted = true;
        pauseListeningImmediately();
        stopSmartGate();
        pcmStreamPlayer.beginStream({
          onStart: () => {
            setIsThinking(false);
            isPipSpeakingRef.current = true;
            setIsSpeaking(true);
            setVoiceStatus('talking');
          },
          onEnd: () => {
            lastPetReplyAtRef.current = Date.now();
            isPipSpeakingRef.current = false;
            setIsSpeaking(false);
            if (
              gameStateRef.current === 'playing' &&
              !mutedRef.current &&
              !voiceUnavailableRef.current &&
              !parrotEchoActiveRef.current &&
              !speechPausedForRetriesRef.current
            ) {
              scheduleResumeListening(RESUME_LISTENING_COOLDOWN_MS);
            }
          },
        });
      };

      const armAudioWaitFallback = () => {
        if (
          !decision.includeVoice ||
          streamedAudio ||
          audioFallbackHandled ||
          mutedRef.current ||
          audioWaitTimer !== null
        ) {
          return;
        }
        audioWaitTimer = window.setTimeout(() => {
          audioWaitTimer = null;
          if (
            turnToken !== smartAiTurnTokenRef.current ||
            streamedAudio ||
            audioFallbackHandled
          ) {
            return;
          }
          audioFallbackHandled = true;
          pcmStreamPlayer.stop();
          if (replyBox.value) {
            speakPipLine(replyBox.value.replyText, replyBox.value.emotion);
          }
          turnController.abort();
        }, AUDIO_WAIT_TIMEOUT_MS);
      };

      try {
        const res = await fetch('/api/pet/voice-turn', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
          },
          body: JSON.stringify(payload),
          signal: turnController.signal,
        });

        if (!res.ok || !res.body || !isOnlineRef.current) {
          clearReplyTimeout();
          clearAudioWaitTimer();
          setIsThinking(false);
          setLastApiStatus(isOnlineRef.current ? 'fallback' : 'offline');
          runLocalFallback();
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let currentEvent = 'message';

        const handleSseBlock = (block: string) => {
          const lines = block.split('\n');
          let dataStr = '';
          currentEvent = 'message';
          for (const line of lines) {
            if (line.startsWith('event:')) {
              currentEvent = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              dataStr += line.slice(5).trim();
            }
          }
          if (!dataStr) return;

          let parsed: Record<string, unknown>;
          try {
            parsed = JSON.parse(dataStr) as Record<string, unknown>;
          } catch {
            return;
          }

          if (currentEvent === 'partial_text') {
            if (turnToken !== smartAiTurnTokenRef.current) return;
            clearReplyTimeout();
            const partialText =
              typeof parsed.text === 'string' ? parsed.text.trim() : '';
            const firstSentence =
              typeof parsed.firstSentence === 'string'
                ? parsed.firstSentence.trim()
                : '';
            if (partialText) {
              setSpeechText(partialText);
              setLastApiStatus('connected');
              if (!recordedFirstWordLatency) {
                recordedFirstWordLatency = true;
                const ms =
                  typeof parsed.latencyMs === 'number'
                    ? Math.round(parsed.latencyMs)
                    : Math.round(performance.now() - requestStartedAt);
                setLastApiLatencyMs(ms);
              }
            }
            if (decision.includeVoice && firstSentence) {
              armAudioWaitFallback();
            }
            // Start speaking the first sentence immediately in Free Browser Voice mode
            if (
              !decision.includeVoice &&
              firstSentence &&
              !earlySpokenSentence &&
              !mutedRef.current
            ) {
              setIsThinking(false);
              earlySpokenSentence = firstSentence;
              speakPipLine(firstSentence, 'happy');
              earlySpeechTurnToken = speechTurnTokenRef.current;
            }
          } else if (currentEvent === 'reply') {
            clearReplyTimeout();
            if (!decision.includeVoice || mutedRef.current) {
              setIsThinking(false);
            }
            const nextReply = validateStructuredReply(
              parsed,
              saveStateRef.current.meters
            );
            replyBox.value = nextReply;
            setLastApiStatus('connected');
            const ms =
              typeof parsed.latencyMs === 'number'
                ? Math.round(parsed.latencyMs)
                : Math.round(performance.now() - requestStartedAt);
            setLastApiLatencyMs(ms);

            if (!decision.includeVoice) {
              if (earlySpokenSentence) {
                applySmartReply(nextReply, true);
                // Queue only the remaining second sentence (if any) with full onend/onerror + watchdog
                const fullText = nextReply.replyText.trim();
                const remainder = fullText
                  .slice(
                    fullText
                      .toLowerCase()
                      .startsWith(earlySpokenSentence.toLowerCase())
                      ? earlySpokenSentence.length
                      : fullText.length
                  )
                  .trim();
                if (remainder && !mutedRef.current) {
                  if (
                    isPipSpeakingRef.current &&
                    speechTurnTokenRef.current === earlySpeechTurnToken
                  ) {
                    pendingSpeechRemainderRef.current = {
                      text: remainder,
                      emotion: nextReply.emotion,
                      turnToken: earlySpeechTurnToken,
                    };
                  } else {
                    speakPipLine(remainder, nextReply.emotion);
                  }
                }
              } else {
                applySmartReply(nextReply, false);
              }
              audioFallbackHandled = true;
              return;
            }

            applySmartReply(nextReply, true);
            if (!mutedRef.current && !audioFallbackHandled) {
              ensurePcmStreamStarted();
              armAudioWaitFallback();
            }
          } else if (
            currentEvent === 'audio' &&
            typeof parsed.pcmBase64 === 'string' &&
            !mutedRef.current &&
            !audioFallbackHandled
          ) {
            clearReplyTimeout();
            clearAudioWaitTimer();
            ensurePcmStreamStarted();
            streamedAudio = true;
            pcmStreamPlayer.pushBase64Pcm(parsed.pcmBase64);
          } else if (currentEvent === 'audio_fallback') {
            clearAudioWaitTimer();
            pcmStreamPlayer.stop();
            if (replyBox.value && !audioFallbackHandled) {
              audioFallbackHandled = true;
              speakPipLine(replyBox.value.replyText, replyBox.value.emotion);
            }
          } else if (currentEvent === 'error') {
            throw new Error('sse_error');
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let idx = buffer.indexOf('\n\n');
          while (idx !== -1) {
            const block = buffer.slice(0, idx).trim();
            buffer = buffer.slice(idx + 2);
            if (block) handleSseBlock(block);
            idx = buffer.indexOf('\n\n');
          }
        }

        clearReplyTimeout();
        clearAudioWaitTimer();
        const finalReply = replyBox.value;
        if (!finalReply) {
          setLastApiStatus(isOnlineRef.current ? 'fallback' : 'offline');
          runLocalFallback();
          return;
        }
        if (decision.includeVoice) {
          if (streamedAudio) {
            if (!pcmStreamPlayer.finishStream() && !audioFallbackHandled) {
              audioFallbackHandled = true;
              speakPipLine(finalReply.replyText, finalReply.emotion);
            }
          } else {
            pcmStreamPlayer.stop();
            if (!audioFallbackHandled) {
              audioFallbackHandled = true;
              speakPipLine(finalReply.replyText, finalReply.emotion);
            }
          }
        }
      } catch {
        clearReplyTimeout();
        clearAudioWaitTimer();
        setIsThinking(false);
        pcmStreamPlayer.stop();
        if (turnToken !== smartAiTurnTokenRef.current) return;
        if (replyBox.value) {
          if (!audioFallbackHandled) {
            audioFallbackHandled = true;
            speakPipLine(replyBox.value.replyText, replyBox.value.emotion);
          }
        } else if (!earlySpokenSentence) {
          setLastApiStatus(isOnlineRef.current ? 'fallback' : 'offline');
          runLocalFallback();
        }
      }
    },
    [
      awardCoins,
      pauseListeningImmediately,
      scheduleResumeListening,
      speakPipLine,
      stopSmartGate,
      triggerCue,
    ]
  );

  const handleSettledUserSpeech = useCallback(
    (spokenText: string) => {
      const cleaned = spokenText.trim();
      if (!cleaned || isPipSpeakingRef.current) return;

      // Snapshot smart_gate state BEFORE stopping it so confirmed speech isn't misclassified
      const wasGateRunning = smartGateRunningRef.current;
      const wasGateActive = speechGateActiveRef.current;
      const lastGateAt = speechGateLastActiveAtRef.current;

      // Immediately stop listening before generating and speaking reply
      pauseListeningImmediately();
      stopSmartGate();

      const now = Date.now();
      lastUserSpeechAtRef.current = now;
      const speechGateConfirmed =
        !wasGateRunning || wasGateActive || now - lastGateAt <= 3000;
      const hasRecentConversation =
        lastPetReplyAtRef.current > 0 &&
        now - lastPetReplyAtRef.current <= RECENT_CONVERSATION_WINDOW_MS;
      const isActiveTurn =
        hasRecentConversation || smartAiHistoryRef.current.length > 0;

      const localFallback = () =>
        generateLocalReply(
          cleaned,
          saveStateRef.current.petName,
          saveStateRef.current.meters
        );

      setSaveState((prev) => ({
        ...prev,
        meters: {
          ...prev.meters,
          happiness: Math.min(100, prev.meters.happiness + 4),
        },
      }));

      const center = getPipScreenCenter();
      awardCoins(3, center.x, center.y - 30, false, 'voice_chat');
      markDailyGoal('chat');

      void invokeSmartAiOrFallback({
        event: {
          kind: 'speech',
          transcript: cleaned,
          speechGateConfirmed,
          hasRecentConversation,
          isActiveTurn,
        },
        lastAction: 'talking',
        localFallback,
      });
    },
    [
      pauseListeningImmediately,
      stopSmartGate,
      awardCoins,
      markDailyGoal,
      invokeSmartAiOrFallback,
    ]
  );

  const startHandsFreeListening = useCallback(() => {
    if (
      gameStateRef.current !== 'playing' ||
      mutedRef.current ||
      showRenameRef.current ||
      showShopRef.current ||
      showParentControlsRef.current ||
      isPipSpeakingRef.current ||
      parrotEchoActiveRef.current ||
      speechPausedForRetriesRef.current
    ) {
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor || voiceUnavailableRef.current) {
      voiceUnavailableRef.current = true;
      setVoiceStatus('unavailable');
      setVoiceNotice('Tap & Play');
      return;
    }

    if (recognitionRef.current) return;

    try {
      const recognition = new Ctor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        if (!isPipSpeakingRef.current && !parrotEchoActiveRef.current) {
          setVoiceStatus('listening');
          setVoiceNotice(null);
        }
      };

      recognition.onresult = (event: BrowserSpeechRecognitionEvent) => {
        if (isPipSpeakingRef.current || parrotEchoActiveRef.current) return;

        // Loop from event.resultIndex so stale finalized phrases are never re-read
        let finalChunk = '';
        let interimChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const res = event.results[i];
          const transcript = res?.[0]?.transcript?.trim();
          if (!transcript) continue;
          if (res.isFinal) {
            finalChunk = finalChunk ? `${finalChunk} ${transcript}` : transcript;
          } else {
            interimChunk = interimChunk ? `${interimChunk} ${transcript}` : transcript;
          }
        }
        if (!finalChunk && !interimChunk) return;

        lastUserSpeechAtRef.current = Date.now();
        // Reset capped retry counter on any valid speech result
        transientSpeechRetriesRef.current = 0;
        lastSpeechErrorRef.current = null;
        speechPausedForRetriesRef.current = false;

        // Append consecutive finalized segments with a single space during the 650ms debounce
        if (finalChunk) {
          pendingTranscriptRef.current = pendingTranscriptRef.current
            ? `${pendingTranscriptRef.current} ${finalChunk}`
            : finalChunk;
        }
        pendingInterimRef.current = interimChunk;

        if (silenceTimerRef.current !== null) {
          window.clearTimeout(silenceTimerRef.current);
        }
        silenceTimerRef.current = window.setTimeout(() => {
          silenceTimerRef.current = null;
          const settled = [
            pendingTranscriptRef.current,
            pendingInterimRef.current,
          ]
            .filter(Boolean)
            .join(' ')
            .trim();
          pendingTranscriptRef.current = '';
          pendingInterimRef.current = '';
          if (settled) {
            handleSettledUserSpeech(settled);
          }
        }, SILENCE_DEBOUNCE_MS);
      };

      recognition.onerror = (event: BrowserSpeechRecognitionErrorEvent) => {
        const err = event?.error || '';
        if (
          err === 'not-allowed' ||
          err === 'service-not-allowed' ||
          err === 'audio-capture'
        ) {
          voiceUnavailableRef.current = true;
          pauseListeningImmediately();
          setVoiceStatus('unavailable');
          setVoiceNotice('Mic Off');
          return;
        }

        if (err === 'network' || err === 'no-speech') {
          lastSpeechErrorRef.current = err;
          transientSpeechRetriesRef.current += 1;
          if (transientSpeechRetriesRef.current > MAX_SPEECH_TRANSIENT_RETRIES) {
            // Stop cleanly after 3 capped retries instead of an infinite tight onend loop
            transientSpeechRetriesRef.current = MAX_SPEECH_TRANSIENT_RETRIES + 1;
            speechPausedForRetriesRef.current = true;
            setVoiceStatus('unavailable');
            setVoiceNotice('Tap & Play');
          }
        }
      };

      recognition.onend = () => {
        if (recognitionRef.current === recognition) {
          recognitionRef.current = null;
        }
        if (
          !isPipSpeakingRef.current &&
          !parrotEchoActiveRef.current &&
          !voiceUnavailableRef.current &&
          !mutedRef.current &&
          !speechPausedForRetriesRef.current &&
          transientSpeechRetriesRef.current <= MAX_SPEECH_TRANSIENT_RETRIES &&
          gameStateRef.current === 'playing' &&
          !showRenameRef.current &&
          !showShopRef.current &&
          !showParentControlsRef.current
        ) {
          const retries = transientSpeechRetriesRef.current;
          let delayMs = 260;
          if (lastSpeechErrorRef.current === 'network' && retries > 0) {
            const idx = Math.min(retries - 1, SPEECH_NETWORK_BACKOFF_MS.length - 1);
            delayMs = SPEECH_NETWORK_BACKOFF_MS[idx];
          } else if (lastSpeechErrorRef.current === 'no-speech' && retries > 0) {
            const idx = Math.min(retries - 1, SPEECH_NO_SPEECH_BACKOFF_MS.length - 1);
            delayMs = SPEECH_NO_SPEECH_BACKOFF_MS[idx];
          }
          scheduleResumeListening(delayMs);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
      setVoiceStatus('listening');
    } catch {
      recognitionRef.current = null;
      voiceUnavailableRef.current = true;
      setVoiceStatus('unavailable');
      setVoiceNotice('Tap & Play');
    }
  }, [
    handleSettledUserSpeech,
    pauseListeningImmediately,
    scheduleResumeListening,
  ]);

  startHandsFreeListeningRef.current = startHandsFreeListening;

  const stopParrotEcho = useCallback(
    (resumeHandsFree = false) => {
      if (parrotEchoRestartTimerRef.current !== null) {
        window.clearTimeout(parrotEchoRestartTimerRef.current);
        parrotEchoRestartTimerRef.current = null;
      }
      const wasActive = parrotEchoActiveRef.current;
      parrotEchoActiveRef.current = false;
      soundFx.setAudioDucked(false);
      mouthAmplitudeRef.current = null;
      setParrotEchoLevel(0);
      voiceMimic.cancelAll();
      setParrotEchoState('idle');
      setHasEchoReplay(voiceMimic.hasLastRecording());

      if (wasActive && isPipSpeakingRef.current) {
        isPipSpeakingRef.current = false;
        setIsSpeaking(false);
      }

      if (wasActive) {
        setVoiceNotice(voiceUnavailableRef.current ? 'Tap & Play' : null);
        if (mutedRef.current) {
          setVoiceStatus('muted');
        } else if (voiceUnavailableRef.current) {
          setVoiceStatus('unavailable');
        } else if (
          resumeHandsFree &&
          gameStateRef.current === 'playing' &&
          !showRenameRef.current &&
          !showShopRef.current &&
          !hatchingPetRef.current &&
          !showParentControlsRef.current
        ) {
          transientSpeechRetriesRef.current = 0;
          lastSpeechErrorRef.current = null;
          speechPausedForRetriesRef.current = false;
          setVoiceStatus('listening');
          scheduleResumeListening(220);
        }
      }
    },
    [scheduleResumeListening]
  );

  const startParrotEchoTurnRef = useRef<() => void>(() => {});

  const triggerParrotMicFallbackCue = useCallback(() => {
    setParrotMicFallback(true);
    if (parrotMicFallbackTimerRef.current !== null) {
      window.clearTimeout(parrotMicFallbackTimerRef.current);
    }
    parrotMicFallbackTimerRef.current = window.setTimeout(() => {
      setParrotMicFallback(false);
      parrotMicFallbackTimerRef.current = null;
    }, 2400);
  }, []);

  const updateEchoUiLevel = useCallback((level: number) => {
    const now = performance.now();
    if (now - lastEchoUiLevelAtRef.current < 55 && level > 0.02) return;
    lastEchoUiLevelAtRef.current = now;
    setParrotEchoLevel(Math.max(0, Math.min(1, level)));
  }, []);

  const startParrotEchoTurn = useCallback(() => {
    if (
      !parrotEchoActiveRef.current ||
      mutedRef.current ||
      gameStateRef.current !== 'playing' ||
      showRenameRef.current ||
      showShopRef.current ||
      hatchingPetRef.current ||
      showParentControlsRef.current
    ) {
      stopParrotEcho(false);
      return;
    }

    // Pause hands-free SpeechRecognition & smart_gate cleanly BEFORE opening voiceMimic's echo stream
    pauseListeningImmediately();
    stopSmartGate();
    const activePetId = saveStateRef.current.activePetId;
    voiceMimic.setPetProfile(
      activePetId,
      getPetVoiceProfile(activePetId).mimicPlaybackRate
    );

    void voiceMimic.startListening(
      {
        mode: 'echo',
        petId: activePetId,
        onListeningStart: () => {
          if (!parrotEchoActiveRef.current) {
            voiceMimic.cancelAll();
            return;
          }
          soundFx.setAudioDucked(true, 'record');
          mouthAmplitudeRef.current = null;
          setParrotEchoLevel(0.08);
          setParrotEchoState('listening');
          setVoiceStatus('listening');
          setVoiceNotice('Echo');
          setSpeechText(
            'Parrot Echo is ON! Say something silly and I will copy you!'
          );
        },
        onVoiceActivity: (level) => {
          if (parrotEchoActiveRef.current) {
            updateEchoUiLevel(level);
          }
        },
        onPlaybackStart: () => {
          if (!parrotEchoActiveRef.current) {
            voiceMimic.cancelAll();
            return;
          }
          soundFx.setAudioDucked(true, 'playback');
          isPipSpeakingRef.current = true;
          setIsSpeaking(true);
          setParrotEchoState('talking');
          setVoiceStatus('talking');
          setHasEchoReplay(voiceMimic.hasLastRecording());
          triggerCue('giggle', 'silly');
          setSpeechText('Hee-hee! Copy-cat echo!');
        },
        onPlaybackAmplitude: (level) => {
          mouthAmplitudeRef.current = level;
          updateEchoUiLevel(level);
        },
        onPlaybackEnd: () => {
          mouthAmplitudeRef.current = null;
          setParrotEchoLevel(0);
          soundFx.setAudioDucked(false);
          isPipSpeakingRef.current = false;
          setIsSpeaking(false);
          setHasEchoReplay(voiceMimic.hasLastRecording());
          if (
            parrotEchoActiveRef.current &&
            gameStateRef.current === 'playing' &&
            !mutedRef.current &&
            !showRenameRef.current &&
            !showShopRef.current &&
            !showParentControlsRef.current
          ) {
            setParrotEchoState('listening');
            parrotEchoRestartTimerRef.current = window.setTimeout(() => {
              parrotEchoRestartTimerRef.current = null;
              startParrotEchoTurnRef.current();
            }, 260);
          } else {
            setParrotEchoState('idle');
          }
        },
        onNoSpeech: () => {
          mouthAmplitudeRef.current = null;
          setParrotEchoLevel(0);
          soundFx.setAudioDucked(false);
          if (
            parrotEchoActiveRef.current &&
            gameStateRef.current === 'playing' &&
            !mutedRef.current &&
            !showRenameRef.current &&
            !showShopRef.current &&
            !showParentControlsRef.current
          ) {
            parrotEchoRestartTimerRef.current = window.setTimeout(() => {
              parrotEchoRestartTimerRef.current = null;
              startParrotEchoTurnRef.current();
            }, 420);
          } else {
            setParrotEchoState('idle');
          }
        },
        onError: (code: VoiceMimicErrorCode) => {
          if (parrotEchoRestartTimerRef.current !== null) {
            window.clearTimeout(parrotEchoRestartTimerRef.current);
            parrotEchoRestartTimerRef.current = null;
          }
          parrotEchoActiveRef.current = false;
          soundFx.setAudioDucked(false);
          mouthAmplitudeRef.current = null;
          setParrotEchoLevel(0);
          voiceMimic.cancelAll();
          isPipSpeakingRef.current = false;
          setIsSpeaking(false);
          setParrotEchoState('idle');
          triggerParrotMicFallbackCue();

          if (code === 'permission_denied' || code === 'no_microphone') {
            voiceUnavailableRef.current = true;
            setVoiceStatus('unavailable');
            setVoiceNotice('Tap & Play');
            setSpeechText(
              'Let us play with yummy snacks, bubbles, and toys!'
            );
          } else {
            setVoiceNotice(voiceUnavailableRef.current ? 'Tap & Play' : null);
            setSpeechText(
              'Let us play with yummy snacks, bubbles, and toys!'
            );
            if (
              !mutedRef.current &&
              !voiceUnavailableRef.current &&
              gameStateRef.current === 'playing' &&
              !showRenameRef.current &&
              !showShopRef.current &&
              !showParentControlsRef.current
            ) {
              scheduleResumeListening(260);
            }
          }
        },
      },
      {
        mode: 'echo',
        petId: activePetId,
        playbackRate: getPetVoiceProfile(activePetId).mimicPlaybackRate,
      }
    );
  }, [
    pauseListeningImmediately,
    scheduleResumeListening,
    stopParrotEcho,
    stopSmartGate,
    triggerCue,
    triggerParrotMicFallbackCue,
    updateEchoUiLevel,
  ]);

  startParrotEchoTurnRef.current = startParrotEchoTurn;

  const handleToggleParrotEcho = useCallback(() => {
    soundFx.unlock();
    soundFx.playSoftClick();
    dismissGuide();

    if (parrotEchoActiveRef.current) {
      stopParrotEcho(true);
      setSpeechText('All done echoing! Talk to me or play with snacks and toys!');
      return;
    }

    if (mutedRef.current) {
      setSpeechText('Sound is muted! Tap the speaker icon to hear my silly Parrot Echo!');
      return;
    }

    // Stop any current SpeechRecognition, smart_gate & TTS cleanly before opening voiceMimic's mic stream
    pauseListeningImmediately();
    stopSmartGate();
    speechTurnTokenRef.current += 1;
    if (speechStartDelayRef.current !== null) {
      window.clearTimeout(speechStartDelayRef.current);
      speechStartDelayRef.current = null;
    }
    if (speechWatchdogRef.current !== null) {
      window.clearTimeout(speechWatchdogRef.current);
      speechWatchdogRef.current = null;
    }
    if (serverTtsAbortRef.current) {
      serverTtsAbortRef.current.abort();
      serverTtsAbortRef.current = null;
    }
    pcmStreamPlayer.stop();
    isPipSpeakingRef.current = false;
    setIsSpeaking(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }

    voiceMimic.unlock();
    parrotEchoActiveRef.current = true;
    setParrotMicFallback(false);
    setParrotEchoState('listening');
    setVoiceStatus('listening');
    setVoiceNotice('Echo');

    // Brief 60ms handoff so browser releases SpeechRecognition mic cleanly before getUserMedia
    parrotEchoRestartTimerRef.current = window.setTimeout(() => {
      parrotEchoRestartTimerRef.current = null;
      startParrotEchoTurnRef.current();
    }, 60);
  }, [dismissGuide, pauseListeningImmediately, stopParrotEcho, stopSmartGate]);

  const handleReplayParrotEcho = useCallback(() => {
    if (mutedRef.current || !voiceMimic.hasLastRecording()) {
      setHasEchoReplay(false);
      return;
    }
    soundFx.unlock();
    dismissGuide();
    pauseListeningImmediately();
    stopSmartGate();
    pcmStreamPlayer.stop();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }

    const played = voiceMimic.replayLast(
      {
        onPlaybackStart: () => {
          soundFx.setAudioDucked(true, 'playback');
          isPipSpeakingRef.current = true;
          setIsSpeaking(true);
          setParrotEchoState('talking');
          setVoiceStatus('talking');
          triggerCue('giggle', 'silly');
          setSpeechText('Hehe! Silly echo replay!');
        },
        onPlaybackAmplitude: (level) => {
          mouthAmplitudeRef.current = level;
          updateEchoUiLevel(level);
        },
        onPlaybackEnd: () => {
          mouthAmplitudeRef.current = null;
          setParrotEchoLevel(0);
          soundFx.setAudioDucked(false);
          isPipSpeakingRef.current = false;
          setIsSpeaking(false);
          setParrotEchoState('idle');
          setHasEchoReplay(voiceMimic.hasLastRecording());
          if (mutedRef.current) {
            setVoiceStatus('muted');
          } else if (voiceUnavailableRef.current) {
            setVoiceStatus('unavailable');
          } else if (gameStateRef.current === 'playing') {
            setVoiceStatus('listening');
            scheduleResumeListening(220);
          }
        },
      },
      {
        sillyPitchHop: true,
        petId: saveStateRef.current.activePetId,
      }
    );

    if (!played) {
      setHasEchoReplay(false);
    }
  }, [
    dismissGuide,
    pauseListeningImmediately,
    scheduleResumeListening,
    stopSmartGate,
    triggerCue,
    updateEchoUiLevel,
  ]);

  const stopAllVoiceAndAudio = useCallback(() => {
    speechTurnTokenRef.current += 1;
    smartAiTurnTokenRef.current += 1;
    clearVoiceTimers();
    stopParrotEcho(false);
    stopSmartGate();
    pauseListeningImmediately();
    soundFx.setAudioDucked(false);
    mouthAmplitudeRef.current = null;
    setParrotEchoLevel(0);
    if (smartAiAbortRef.current) {
      smartAiAbortRef.current.abort();
      smartAiAbortRef.current = null;
    }
    if (serverTtsAbortRef.current) {
      serverTtsAbortRef.current.abort();
      serverTtsAbortRef.current = null;
    }
    pendingSpeechRemainderRef.current = null;
    pcmStreamPlayer.stop();
    soundFx.stopWaterLoop();
    soundFx.stopDanceMarimbaLoop();
    soundFx.stopLullaby();
    setLullabyPlaying(false);
    isPipSpeakingRef.current = false;
    setIsSpeaking(false);
    setIsThinking(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }, [clearVoiceTimers, pauseListeningImmediately, stopParrotEcho, stopSmartGate]);

  // Tap-to-Interrupt (explicit tap ONLY — never auto-voice barge-in so tablet speaker echo never cuts off pet)
  const playDebouncedListenChime = useCallback(() => {
    if (mutedRef.current) return;
    const now = Date.now();
    if (now - lastListenChimeAtRef.current < 1600) return;
    lastListenChimeAtRef.current = now;
    soundFx.playListenChime();
  }, []);

  const interruptSpeechAndListen = useCallback(() => {
    soundFx.unlock();
    speechTurnTokenRef.current += 1;
    smartAiTurnTokenRef.current += 1;
    clearVoiceTimers();
    pendingSpeechRemainderRef.current = null;
    if (smartAiAbortRef.current) {
      smartAiAbortRef.current.abort();
      smartAiAbortRef.current = null;
    }
    if (serverTtsAbortRef.current) {
      serverTtsAbortRef.current.abort();
      serverTtsAbortRef.current = null;
    }
    pcmStreamPlayer.stop();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    if (parrotEchoActiveRef.current) {
      stopParrotEcho(false);
    }
    isPipSpeakingRef.current = false;
    setIsSpeaking(false);
    setIsThinking(false);
    triggerCue('wave', 'happy');

    if (mutedRef.current) {
      setVoiceStatus('muted');
      return;
    }

    playDebouncedListenChime();
    setSpeechText(`I'm listening! Tell ${saveStateRef.current.petName} anything!`);
    if (!voiceUnavailableRef.current) {
      transientSpeechRetriesRef.current = 0;
      lastSpeechErrorRef.current = null;
      speechPausedForRetriesRef.current = false;
      setVoiceStatus('listening');
      setVoiceNotice(null);
      startHandsFreeListeningRef.current();
    }
  }, [clearVoiceTimers, playDebouncedListenChime, stopParrotEcho, triggerCue]);

  const handleTapVoiceStatus = useCallback(() => {
    soundFx.unlock();
    if (isPipSpeakingRef.current || isThinking) {
      interruptSpeechAndListen();
      return;
    }
    if (mutedRef.current) {
      setMuted(false);
      mutedRef.current = false;
      soundFx.setMuted(false);
      playDebouncedListenChime();
      if (!voiceUnavailableRef.current) {
        transientSpeechRetriesRef.current = 0;
        speechPausedForRetriesRef.current = false;
        setVoiceStatus('listening');
        setVoiceNotice(null);
        startHandsFreeListeningRef.current();
      } else {
        setVoiceStatus('unavailable');
      }
      return;
    }
    playDebouncedListenChime();
    triggerCue('wave', 'happy');
    if (!voiceUnavailableRef.current) {
      transientSpeechRetriesRef.current = 0;
      speechPausedForRetriesRef.current = false;
      setVoiceStatus('listening');
      setVoiceNotice(null);
      startHandsFreeListeningRef.current();
    }
  }, [interruptSpeechAndListen, isThinking, playDebouncedListenChime, triggerCue]);

  // Keep hands-free listening synced with playing/muted/rename/shop/hatching/parent-controls state
  useEffect(() => {
    if (
      gameState === 'playing' &&
      !muted &&
      !showRename &&
      !showShop &&
      !hatchingPet &&
      !showParentControls
    ) {
      if (
        !isPipSpeakingRef.current &&
        !voiceUnavailableRef.current &&
        !parrotEchoActiveRef.current
      ) {
        startHandsFreeListening();
      }
    } else {
      stopParrotEcho(false);
      pauseListeningImmediately();
      if (muted) {
        setVoiceStatus('muted');
      }
    }
  }, [
    gameState,
    muted,
    showRename,
    showShop,
    hatchingPet,
    showParentControls,
    startHandsFreeListening,
    pauseListeningImmediately,
    stopParrotEcho,
  ]);

  const clearEatingSequence = useCallback(() => {
    for (const timerId of eatingTimersRef.current) {
      window.clearTimeout(timerId);
    }
    eatingTimersRef.current = [];
    setActiveEatingFood(null);
  }, []);

  const clearPlayedToy = useCallback(() => {
    if (toyFlightRafRef.current) {
      window.cancelAnimationFrame(toyFlightRafRef.current);
      toyFlightRafRef.current = 0;
    }
    setTossedToyFlight(null);
    for (const timerId of playedToyTimersRef.current) {
      window.clearTimeout(timerId);
    }
    playedToyTimersRef.current = [];
    setActivePlayedToy(null);
  }, []);

  const clearActiveNudge = useCallback(() => {
    if (nudgeFadeTimerRef.current !== null) {
      window.clearTimeout(nudgeFadeTimerRef.current);
      nudgeFadeTimerRef.current = null;
    }
    setActiveNudge(null);
    setCravedSnack(null);
  }, []);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (guideTriggerTimerRef.current !== null) {
        window.clearTimeout(guideTriggerTimerRef.current);
      }
      if (starGlowTimerRef.current !== null) {
        window.clearTimeout(starGlowTimerRef.current);
      }
      if (nudgeFadeTimerRef.current !== null) {
        window.clearTimeout(nudgeFadeTimerRef.current);
      }
      clearEatingSequence();
      clearPlayedToy();
      stopAllVoiceAndAudio();
    };
  }, [clearEatingSequence, clearPlayedToy, stopAllVoiceAndAudio]);

  // === STEP 3: NON-NAGGY SINGLE-SUGGESTION CARE PROMPTS (25s POST-SPEECH QUIET + 7s AUTO-FADE) ===
  useEffect(() => {
    if (gameState !== 'playing') return;

    const timer = window.setInterval(() => {
      if (activeNudgeRef.current) return;
      const now = Date.now();
      const isIdle =
        !isDraggingRef.current &&
        !isPipSpeakingRef.current &&
        !parrotEchoActiveRef.current &&
        now >= celebrationUntilRef.current &&
        !showRenameRef.current &&
        !showShopRef.current &&
        !hatchingPetRef.current &&
        !showParentControlsRef.current;

      const isUserSpeaking =
        speechGateActiveRef.current ||
        Boolean(
          pendingTranscriptRef.current ||
            pendingInterimRef.current ||
            silenceTimerRef.current !== null
        );
      const lastSpeechOrReplyAt = Math.max(
        lastUserSpeechAtRef.current,
        lastPetReplyAtRef.current,
        lastSpeechAiAtRef.current
      );

      const nextNudge = evaluateGentleNudge({
        now,
        lastFedAt: lastFedAtRef.current,
        lastBathedAt: lastBathedAtRef.current,
        lastNudgeAt: lastNudgeAtRef.current,
        feedIntervalMs: feedNudgeIntervalRef.current,
        bathIntervalMs: bathNudgeIntervalRef.current,
        isIdle,
        activeNudge: activeNudgeRef.current,
        lastSpeechOrReplyAt,
        isUserSpeaking,
        quietAfterSpeechMs: NUDGE_QUIET_AFTER_SPEECH_MS,
        lastNudgeKind: lastNudgeKindRef.current,
        nudgeFrequency: saveStateRef.current.careNudgeFrequency,
      });

      if (!nextNudge) return;

      lastNudgeAtRef.current = now;
      lastNudgeKindRef.current = nextNudge;
      setActiveNudge(nextNudge);
      if (nudgeFadeTimerRef.current !== null) {
        window.clearTimeout(nudgeFadeTimerRef.current);
      }
      nudgeFadeTimerRef.current = window.setTimeout(() => {
        nudgeFadeTimerRef.current = null;
        setActiveNudge(null);
        setCravedSnack(null);
      }, NUDGE_AUTO_FADE_MS);

      if (nextNudge === 'hungry') {
        feedNudgeIntervalRef.current = pickRandomNudgeIntervalMs(
          NUDGE_FEED_MIN_MS,
          NUDGE_FEED_MAX_MS
        );
        const favSnack = getSpeciesFavoriteCraving(saveStateRef.current.activePetId);
        setCravedSnack(favSnack);
        if (roomRef.current === 'kitchen') {
          setActiveGuide('feed');
        }
        soundFx.playTummyRumble();
        triggerCue('eat', 'hungry');
        speakPipLine(
          getFavoriteCravingSpeechLine(saveStateRef.current.petName, favSnack),
          'curious'
        );
      } else {
        bathNudgeIntervalRef.current = pickRandomNudgeIntervalMs(
          NUDGE_BATH_MIN_MS,
          NUDGE_BATH_MAX_MS
        );
        setCravedSnack(null);
        soundFx.playDustPuff();
        triggerCue('dust_puff', 'silly');
        speakPipLine(getGentleNudgeLine('bath'), 'silly');
      }
    }, 3000);

    return () => window.clearInterval(timer);
  }, [gameState, triggerCue, speakPipLine]);

  // === START GAME (ONE CLEAN PLAY TAP UNLOCKS AUDIO + HANDS-FREE MIC) ===
  const handleStartGame = useCallback(() => {
    soundFx.unlock();
    soundFx.playCelebrate();
    voiceUnavailableRef.current = !getSpeechRecognitionCtor();
    transientSpeechRetriesRef.current = 0;
    lastSpeechErrorRef.current = null;
    speechPausedForRetriesRef.current = false;
    const now = Date.now();
    lastFedAtRef.current = now;
    lastBathedAtRef.current = now;
    lastNudgeAtRef.current = 0;
    lastNudgeKindRef.current = null;
    lastPetReplyAtRef.current = 0;
    lastUserSpeechAtRef.current = 0;
    smartAiHistoryRef.current = [];
    clearActiveNudge();
    setGameState('playing');
    triggerCue('jump_happy', 'excited');
    setSpeechText(
      `Boop-a-doop! I am ${saveStateRef.current.petName}! Talk to me or drag a yummy snack!`
    );

    if (!mutedRef.current && !voiceUnavailableRef.current) {
      window.setTimeout(() => {
        startHandsFreeListeningRef.current();
      }, 80);
    }

    void requestDocumentFullscreen();
  }, [clearActiveNudge, triggerCue]);

  // Global keyboard shortcuts (Enter/Space on Title, P/Esc Pause, M Mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (gameState === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleStartGame();
        }
        return;
      }

      if (isTyping) return;

      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (showRename) {
          setShowRename(false);
          return;
        }
        if (showShop) {
          setShowShop(false);
          return;
        }
        if (showParentControls) {
          setShowParentControls(false);
          return;
        }
        setGameState((prev) => (prev === 'playing' ? 'paused' : 'playing'));
      } else if (e.key.toLowerCase() === 'm') {
        setMuted((prev) => {
          const next = !prev;
          soundFx.setMuted(next);
          if (next) {
            stopAllVoiceAndAudio();
            setWaterOn(false);
            setVoiceStatus('muted');
          } else {
            transientSpeechRetriesRef.current = 0;
            lastSpeechErrorRef.current = null;
            speechPausedForRetriesRef.current = false;
          }
          return next;
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    gameState,
    handleStartGame,
    showRename,
    showShop,
    showParentControls,
    stopAllVoiceAndAudio,
  ]);

  // === STEP 2: 4-MODE SWITCHING ===
  const handleSelectMode = useCallback(
    (mode: ActiveMode) => {
      soundFx.unlock();
      soundFx.playSoftClick();
      dismissGuide();
      // Gently re-arm listening if paused after transient network/no-speech retries
      if (speechPausedForRetriesRef.current && !mutedRef.current && !voiceUnavailableRef.current) {
        transientSpeechRetriesRef.current = 0;
        lastSpeechErrorRef.current = null;
        speechPausedForRetriesRef.current = false;
        scheduleResumeListening(200);
      }
      setActiveMode(mode);
      setIsFoodHovering(false);
      setIsToyHovering(false);
      setIsAccessoryHovering(false);
      clearEatingSequence();
      clearPlayedToy();
      stopParrotEcho(true);

      // Tapping Feed, Bath, or Play while in Bedtime Mode smoothly wakes up to Daytime
      if (bedtimeModeRef.current && mode !== 'tickle') {
        bedtimeModeRef.current = false;
        setBedtimeMode(false);
        setStarGlowActive(false);
        saveBedtimeMode(
          false,
          typeof window !== 'undefined' ? window.localStorage : null
        );
      }

      // Clear active gentle nudge immediately once toddler starts that activity
      const wasHungryNudge = mode === 'feed' && activeNudgeRef.current === 'hungry';
      let activeFavCraving: SnackItem | null = null;
      if (wasHungryNudge) {
        if (nudgeFadeTimerRef.current !== null) {
          window.clearTimeout(nudgeFadeTimerRef.current);
          nudgeFadeTimerRef.current = null;
        }
        setActiveNudge(null);
        activeFavCraving = getSpeciesFavoriteCraving(saveStateRef.current.activePetId);
        setCravedSnack(activeFavCraving);
      } else if (mode === 'bath' && activeNudgeRef.current === 'bath') {
        clearActiveNudge();
      } else if (mode !== 'feed') {
        setCravedSnack(null);
      }

      if (mode === 'bath') {
        setRoom(resolveRoomScene('bath', bedtimeModeRef.current));
        const remaining = bathSmudgesRef.current.filter((s) => !s.cleaned).length;
        if (remaining === 0 && bathFoamRef.current.length === 0) {
          setBathSmudges(createInitialBathSmudges());
          bathCelebratedRef.current = false;
          showGuideOnce('bath_scrub', 90);
        } else if (remaining > 0) {
          showGuideOnce('bath_scrub', 90);
        } else {
          showGuideOnce('bath_rinse', 90);
        }
        setSpeechText('Splishy-splashy bubble time! Tap or drag the sponge, duck, or bubble wand!');
        triggerCue('wash', 'excited');
      } else {
        setWaterOn(false);
        setWandBubbles([]);
        soundFx.stopWaterLoop();
        setRoom(resolveRoomScene(mode, bedtimeModeRef.current));

        if (mode === 'feed') {
          if (activeFavCraving) {
            setSpeechText(
              getFavoriteCravingSpeechLine(saveStateRef.current.petName, activeFavCraving)
            );
            triggerCue('eat', 'happy');
            setActiveGuide('feed');
          } else {
            setSpeechText('Yum-yum-yummy! Tap or drag a tasty snack to my mouth!');
            triggerCue('wave', 'happy');
            showGuideOnce('feed', 90);
          }
        } else if (mode === 'tickle') {
          setSpeechText('Hee-hee! Tap my belly, ears, nose, paws, or head for wiggle-jiggles!');
          triggerCue('giggle', 'silly');
          showGuideOnce('tickle', 90);
        } else if (mode === 'play') {
          setSpeechText('Playtime party! Tap or flick toys, match shapes, dress up, dance, or clean up!');
          triggerCue('play', 'excited');
          const sub = playSubModeRef.current;
          if (sub === 'toys') showGuideOnce('play_toys', 90);
          else if (sub === 'shapes') showGuideOnce('play_shapes', 90);
          else if (sub === 'cleanup') showGuideOnce('play_cleanup', 110);
          else if (sub === 'dressup') showGuideOnce('play_dressup', 90);
        }
      }
    },
    [
      triggerCue,
      dismissGuide,
      showGuideOnce,
      scheduleResumeListening,
      clearEatingSequence,
      clearPlayedToy,
      clearActiveNudge,
      stopParrotEcho,
    ]
  );

  const handlePlayTabChange = useCallback(
    (tab: PlaySubMode) => {
      setPlaySubMode(tab);
      dismissGuide();
      if (tab !== 'toys') {
        clearPlayedToy();
      }
      if (tab === 'toys') showGuideOnce('play_toys', 90);
      else if (tab === 'shapes') showGuideOnce('play_shapes', 90);
      else if (tab === 'cleanup') {
        setSpeechText('Clean-up time! Tap or drag every toy into the Toy Box!');
        triggerCue('wave', 'happy');
        showGuideOnce('play_cleanup', 110);
      } else if (tab === 'dressup') showGuideOnce('play_dressup', 90);
      else if (tab === 'dance') {
        setSpeechText('Boogie time! Tap a musical star pad to make me twirl, hop, or toot!');
        triggerCue('dance_hop', 'excited');
      }
    },
    [dismissGuide, clearPlayedToy, showGuideOnce, triggerCue]
  );

  // === STEP 3: FEED MODE (DRAG-AND-DROP + VISIBLE 3-BITE EATING + RAINBOW ICE CREAM SHIVER) ===
  const handleFeedDrop = useCallback(
    (snack: SnackItem, x: number, y: number) => {
      if (
        !appActionGuardRef.current.tryAcquire(
          `feed:${snack.id}`,
          performance.now()
        )
      ) {
        return;
      }
      dismissGuide();
      setIsFoodHovering(false);
      setCravedSnack(null);
      // Clear any previous in-flight bite timers immediately so rapid drops never leave ghost food
      clearEatingSequence();

      const now = Date.now();
      lastFedAtRef.current = now;
      if (lastNudgeKindRef.current === 'hungry') {
        lastNudgeKindRef.current = null;
      }
      if (activeNudgeRef.current === 'hungry') {
        clearActiveNudge();
      }

      const isIceCream = snack.id === 'rainbow_ice_cream';
      const isWarmMilk = snack.id === 'warm_milk';
      const eatId = eatingFoodIdRef.current++;

      celebrationUntilRef.current = now + (isIceCream ? 2200 : 1900);

      // Award hunger, happiness, coins, and spoken reaction exactly once per drop
      setSaveState((prev) => ({
        ...prev,
        meters: {
          ...prev.meters,
          hunger: Math.min(100, prev.meters.hunger + snack.hungerBoost),
          happiness: Math.min(100, prev.meters.happiness + snack.happinessBoost),
        },
      }));
      const isFavSnack = isFavoriteSnackForPet(
        saveStateRef.current.activePetId,
        snack.id
      );
      awardCoins(
        isFavSnack ? CARE_COIN_REWARDS.feedFavorite : CARE_COIN_REWARDS.feed,
        x,
        y,
        false,
        'feed'
      );
      markDailyGoal('feed');
      if (isFavSnack) {
        void invokeSmartAiOrFallback({
          event: { kind: 'favorite_snack', actionLabel: snack.name },
          lastAction: `ate favorite snack ${snack.name}`,
          localFallback: () => ({
            text: `Ooh my favorite ${snack.name}! Yummy-yum!`,
            emotion: isIceCream ? 'silly' : 'happy',
            cue: 'eat',
          }),
        });
      } else {
        speakPipLine(
          getFeedReaction(snack.name),
          isIceCream ? 'silly' : isWarmMilk ? 'cozy' : 'yummy'
        );
      }

      // Bite 1 (0 ms): Full snack near Pip's mouth, wide mouth, crunch/sip SFX, shrink to ~72%
      setActiveEatingFood({
        id: eatId,
        snack,
        biteStage: 0,
        isFavorite: isFavSnack,
      });
      if (isWarmMilk) {
        soundFx.playPop(0.92);
      } else {
        soundFx.playCrunch();
      }
      triggerCue('eat', 'happy');

      const scheduleEatingStep = (delayMs: number, fn: () => void) => {
        const timerId = window.setTimeout(() => {
          eatingTimersRef.current = eatingTimersRef.current.filter(
            (id) => id !== timerId
          );
          fn();
        }, delayMs);
        eatingTimersRef.current.push(timerId);
      };

      scheduleEatingStep(130, () => {
        setActiveEatingFood((prev) =>
          prev && prev.id === eatId ? { ...prev, biteStage: 1 } : prev
        );
      });

      // Bite 2 (~600 ms): Chew wiggle, crumbs/hearts, shrink to ~42% (or deeper milk sip)
      scheduleEatingStep(600, () => {
        if (isWarmMilk) {
          soundFx.playPop(1.06);
        } else {
          soundFx.playCrunch();
        }
        setActiveEatingFood((prev) =>
          prev && prev.id === eatId ? { ...prev, biteStage: 2 } : prev
        );
      });

      // Bite 3 (~1200 ms): Final gulp/swallow bounce + hearts/sparkles (extra sparkle bounce on favorite!)
      scheduleEatingStep(1200, () => {
        setActiveEatingFood((prev) =>
          prev && prev.id === eatId ? { ...prev, biteStage: 3 } : prev
        );
        if (isIceCream) {
          soundFx.playChillyShiver();
          triggerCue('chilly_shiver', 'excited');
        } else if (isFavSnack) {
          soundFx.playCelebrate();
          triggerCue('jump_happy', 'excited');
        } else {
          soundFx.playSparkleChime();
          triggerCue('jump_happy', 'happy');
        }
      });

      // Clear (~1800 ms)
      scheduleEatingStep(1800, () => {
        setActiveEatingFood((prev) => (prev && prev.id === eatId ? null : prev));
      });
    },
    [
      dismissGuide,
      clearEatingSequence,
      clearActiveNudge,
      triggerCue,
      awardCoins,
      markDailyGoal,
      speakPipLine,
      invokeSmartAiOrFallback,
    ]
  );

  // === STEP 4: BATH MODE (SPONGE SCRUB + WATER ON/OFF + BUBBLE WAND + DUCK) ===
  const handleSpongeScrub = useCallback(
    (svgX: number, svgY: number, clientX: number, clientY: number) => {
      dismissGuide();
      lastBathedAtRef.current = Date.now();
      if (activeNudgeRef.current === 'bath') {
        clearActiveNudge();
      }

      const now = performance.now();
      let cleanedAny = false;
      let nextRemaining = 0;

      const updatedSmudges = bathSmudgesRef.current.map((smudge) => {
        if (smudge.cleaned) return smudge;
        const dist = Math.hypot(smudge.x - svgX, smudge.y - svgY);
        if (dist <= smudge.r + 52) {
          cleanedAny = true;
          return { ...smudge, cleaned: true };
        }
        nextRemaining += 1;
        return smudge;
      });

      if (cleanedAny) {
        bathCelebratedRef.current = false;
        setBathSmudges(updatedSmudges);
        soundFx.playPop(1.22);
        triggerCue('wash', 'silly');

        const newFoam: BathFoamSpot = {
          id: `foam-${foamIdRef.current++}`,
          x: Math.max(125, Math.min(275, svgX)),
          y: Math.max(150, Math.min(335, svgY)),
          r: 18 + (foamIdRef.current % 7),
        };
        setBathFoamSpots((prev) => [...prev.slice(-11), newFoam]);

        setSaveState((prev) => ({
          ...prev,
          meters: {
            ...prev.meters,
            hygiene: Math.min(100, prev.meters.hygiene + 12),
            happiness: Math.min(100, prev.meters.happiness + 4),
          },
        }));

        awardCoins(CARE_COIN_REWARDS.washScrub, clientX, clientY, false, 'bath_scrub');
        if (nextRemaining === 0) {
          setSpeechText('All soapy-fluffy! Tap Water On for a sparkly rinse!');
          showGuideOnce('bath_rinse', 120);
        } else {
          setSpeechText('Hee-hee! Tickly scrubby soap bubbles!');
        }
        return;
      }

      // Extra fluffy foam puffs when scrubbing Pip even between/after smudges
      if (now - lastFoamTimeRef.current > 240) {
        lastFoamTimeRef.current = now;
        extraScrubCountRef.current += 1;
        bathCelebratedRef.current = false;

        soundFx.playPop(1.06);
        triggerCue('wash', 'happy');

        const newFoam: BathFoamSpot = {
          id: `foam-${foamIdRef.current++}`,
          x: Math.max(125, Math.min(275, svgX)),
          y: Math.max(150, Math.min(335, svgY)),
          r: 16 + (foamIdRef.current % 8),
        };
        setBathFoamSpots((prev) => [...prev.slice(-11), newFoam]);

        if (extraScrubCountRef.current % 3 === 0) {
          awardCoins(CARE_COIN_REWARDS.washScrub, clientX, clientY, false, 'bath_scrub');
        }
      }
    },
    [dismissGuide, showGuideOnce, triggerCue, awardCoins]
  );

  const handleToggleWater = useCallback(() => {
    soundFx.unlock();
    dismissGuide();
    lastBathedAtRef.current = Date.now();
    if (activeNudgeRef.current === 'bath') {
      clearActiveNudge();
    }
    setWaterOn((prev) => {
      const next = !prev;
      if (next) {
        soundFx.startWaterLoop();
        setSpeechText('Splishy-splashy! Sparkling water rinsing away the bubbles!');
        triggerCue('wash', 'excited');
      } else {
        soundFx.stopWaterLoop();
        soundFx.playSoftClick();
      }
      return next;
    });
  }, [clearActiveNudge, dismissGuide, triggerCue]);

  // Rinse foam puffs continuously while Water is ON, then trigger clean celebration!
  useEffect(() => {
    if (activeMode !== 'bath' || !waterOn) return;

    const timer = window.setInterval(() => {
      const currentFoam = bathFoamRef.current;
      const uncleanedCount = bathSmudgesRef.current.filter(
        (s) => !s.cleaned
      ).length;

      if (currentFoam.length > 0) {
        setBathFoamSpots((prev) => prev.slice(1));
        soundFx.playSparkleChime();
        setSaveState((prev) => ({
          ...prev,
          meters: {
            ...prev.meters,
            hygiene: Math.min(100, prev.meters.hygiene + 5),
          },
        }));
        return;
      }

      if (uncleanedCount === 0 && !bathCelebratedRef.current) {
        bathCelebratedRef.current = true;
        lastBathedAtRef.current = Date.now();
        if (lastNudgeKindRef.current === 'bath') {
          lastNudgeKindRef.current = null;
        }
        clearActiveNudge();
        celebrationUntilRef.current = Date.now() + 2600;
        setWaterOn(false);
        soundFx.stopWaterLoop();
        soundFx.playCelebrate();

        setSaveState((prev) => ({
          ...prev,
          meters: {
            ...prev.meters,
            hygiene: 100,
            happiness: Math.min(100, prev.meters.happiness + 15),
          },
        }));

        triggerCue('rainbow_celebrate', 'excited');
        const center = getPipScreenCenter();
        awardCoins(CARE_COIN_REWARDS.bathRinse, center.x, center.y - 20, false, 'bath_rinse');
        speakPipLine('Squeaky-clean and sparkly-bright! Yay!', 'celebrate');
      }
    }, 280);

    return () => window.clearInterval(timer);
  }, [activeMode, waterOn, clearActiveNudge, triggerCue, awardCoins, speakPipLine]);

  const handleWandBubbleTrail = useCallback((clientX: number, clientY: number) => {
    const now = performance.now();
    if (now - lastWandSfxAtRef.current > 320) {
      lastWandSfxAtRef.current = now;
      soundFx.playWandShimmer();
    }

    lastBathedAtRef.current = Date.now();
    if (activeNudgeRef.current === 'bath') {
      clearActiveNudge();
    }

    const id = wandBubbleIdRef.current++;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 800;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 700;
    const jitterX = ((id * 29) % 44) - 22;
    const jitterY = ((id * 19) % 30) - 15;
    const bx = Math.max(44, Math.min(vw - 44, clientX + jitterX));
    const by = Math.max(96, Math.min(vh - 200, clientY + jitterY));
    const size = 56 + (id % 3) * 8;
    const hue = (id * 65) % 360;

    const hasDisco = saveStateRef.current.unlockedTrails.includes('disco_wand');
    const extraId = hasDisco ? wandBubbleIdRef.current++ : null;

    setWandBubbles((prev) => {
      const nextList = [...prev.slice(-11), { id, x: bx, y: by, size, hue }];
      if (extraId !== null) {
        nextList.push({
          id: extraId,
          x: Math.max(44, Math.min(vw - 44, bx + 28)),
          y: Math.max(96, Math.min(vh - 200, by - 22)),
          size: size + 8,
          hue: (hue + 140) % 360,
        });
      }
      return nextList.slice(-14);
    });
    window.setTimeout(() => {
      setWandBubbles((prev) =>
        prev.filter((b) => b.id !== id && b.id !== extraId)
      );
    }, 5600);
  }, []);

  const handlePopWandBubble = useCallback(
    (bubble: FloatingWandBubble, e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      soundFx.unlock();
      soundFx.playPop(1.32);
      setWandBubbles((prev) => prev.filter((b) => b.id !== bubble.id));
      triggerCue('wash', 'excited');
      setSaveState((prev) => ({
        ...prev,
        meters: {
          ...prev.meters,
          happiness: Math.min(100, prev.meters.happiness + 3),
        },
      }));
      const cx = e.clientX > 0 ? e.clientX : bubble.x;
      const cy = e.clientY > 0 ? e.clientY : bubble.y;
      awardCoins(2, cx, cy, false, 'bath_bubble');
      setSpeechText('Pop-pop-pop! Rainbow magic bubbles!');
    },
    [triggerCue, awardCoins]
  );

  const handleDuckSplash = useCallback(
    (x: number, y: number) => {
      soundFx.playSqueak();
      triggerCue('wash', 'excited');
      setSaveState((prev) => ({
        ...prev,
        meters: {
          ...prev.meters,
          happiness: Math.min(100, prev.meters.happiness + 6),
        },
      }));
      awardCoins(3, x, y, false, 'bath_duck');
      setSpeechText('Quack-squeak! Splashy-dashy rubber duck bubbles!');
    },
    [triggerCue, awardCoins]
  );

  // === STEP 5: TICKLE MODE (5 FUNNY SPOTS + EVERY 5TH RAINBOW COMBO) ===
  const handleTickleSpot = useCallback(
    (spot: TickleSpotId, clientX: number, clientY: number) => {
      soundFx.unlock();
      dismissGuide();
      const reaction = getTickleReaction(spot);

      if (spot === 'belly') soundFx.playGiggle();
      else if (spot === 'ears') soundFx.playSparkleChime();
      else if (spot === 'nose') soundFx.playSneeze();
      else if (spot === 'paws') soundFx.playBoing();
      else soundFx.playPurr();

      setSaveState((prev) => ({
        ...prev,
        meters: {
          ...prev.meters,
          happiness: Math.min(100, prev.meters.happiness + 8),
        },
      }));

      awardCoins(reaction.coins, clientX, clientY, false, 'tickle');

      const nextCount = tickleProgress + 1;
      if (nextCount >= 5) {
        setTickleProgress(0);
        const comboIdx = tickleComboCountRef.current;
        tickleComboCountRef.current += 1;
        celebrationUntilRef.current = Date.now() + 2600;

        soundFx.playCelebrate();
        triggerCue('rainbow_celebrate', 'excited');
        awardCoins(
          CARE_COIN_REWARDS.tickleCombo,
          clientX,
          Math.max(96, clientY - 40),
          false,
          'tickle_combo'
        );
        speakPipLine(getTickleComboLine(comboIdx), 'celebrate');
      } else {
        setTickleProgress(nextCount);
        triggerCue(reaction.cue, reaction.emotion);
        speakPipLine(
          reaction.spoken,
          spot === 'head' ? 'gentle' : spot === 'belly' ? 'giggle' : reaction.emotion
        );
      }
    },
    [tickleProgress, dismissGuide, awardCoins, triggerCue, speakPipLine]
  );

  // === STEP 6: PLAY MODE (SHAPE MATCH + SILLY TOYS + DRESS-UP + DANCE PARTY) ===
  const handleShapeMatch = useCallback(
    (shapeLabel: string, completedSet: boolean, x: number, y: number) => {
      dismissGuide();
      markDailyGoal('play');
      awardCoins(5, x, y, false, 'shape_match');
      setSaveState((prev) => ({
        ...prev,
        meters: {
          ...prev.meters,
          happiness: Math.min(100, prev.meters.happiness + 7),
        },
      }));

      if (completedSet) {
        celebrationUntilRef.current = Date.now() + 2500;
        soundFx.playCelebrate();
        triggerCue('rainbow_celebrate', 'excited');
        awardCoins(15, x, Math.max(96, y - 44));
        speakPipLine('Hip-hip-hooray! You matched every sparkly shape!', 'celebrate');
      } else {
        soundFx.playSparkleChime();
        triggerCue('jump_happy', 'excited');
        setSpeechText(`Sparkle-pop! Yay for the ${shapeLabel}!`);
      }
    },
    [dismissGuide, awardCoins, triggerCue, speakPipLine]
  );

  const handleCleanupToyDropped = useCallback(
    (
      toyLabel: string,
      completedAll: boolean,
      coinReward: number,
      x: number,
      y: number
    ) => {
      if (
        !appActionGuardRef.current.tryAcquire(
          `cleanup:${toyLabel}`,
          performance.now()
        )
      ) {
        return;
      }
      dismissGuide();
      markDailyGoal('play');
      setSaveState((prev) => ({
        ...prev,
        meters: {
          ...prev.meters,
          happiness: Math.min(100, prev.meters.happiness + 6),
        },
      }));

      if (completedAll) {
        celebrationUntilRef.current = Date.now() + 2600;
        soundFx.playCelebrate();
        triggerCue('rainbow_celebrate', 'excited');
        if (coinReward > 0) {
          awardCoins(coinReward, x, Math.max(96, y - 36), false, 'cleanup');
        }
        void invokeSmartAiOrFallback({
          event: { kind: 'cleanup_complete', actionLabel: 'Clean-Up finished' },
          lastAction: 'finished cleaning up all toys into the Toy Box',
          localFallback: () => ({
            text: 'Hooray! Every single toy is tidy in the Toy Box! What a super helper!',
            emotion: 'excited',
            cue: 'rainbow_celebrate',
          }),
        });
      } else {
        soundFx.playToyBoxPop();
        triggerCue('jump_happy', 'excited');
        setSpeechText(`Pop! ${toyLabel} is snug in the Toy Box!`);
      }
    },
    [dismissGuide, awardCoins, triggerCue, invokeSmartAiOrFallback]
  );

  const handleToyDrop = useCallback(
    (toy: SillyToyItem, x: number, y: number, launchOrigin?: Point2D) => {
      if (
        !appActionGuardRef.current.tryAcquire(
          `toy:${toy.id}`,
          performance.now()
        )
      ) {
        return;
      }
      dismissGuide();
      setIsToyHovering(false);
      // Rapid re-drops immediately clear any prior toy timers or arc flights so zero stuck toys occur
      clearPlayedToy();

      const variant: PlayedToyVariant =
        toy.variant ??
        (toy.id === 'soft_plushie'
          ? 'cuddle'
          : toy.id === 'ring_toss' || toy.id === 'carrot_rattle' || toy.id === 'star_wand_toy'
            ? 'toss'
            : 'bounce');
      const toyKey = playedToyKeyRef.current++;
      const durationMs =
        variant === 'cuddle' ? 2800 : variant === 'toss' ? 2750 : 2700;

      const completeToyCatch = (impactX: number, impactY: number) => {
        celebrationUntilRef.current = Date.now() + durationMs + 150;
        setActivePlayedToy({
          id: toy.id,
          variant,
          key: toyKey,
          settled: false,
          tapToken: 0,
        });

        // Award happiness, coins, and spoken reaction once per toss/drop
        setSaveState((prev) => ({
          ...prev,
          meters: {
            ...prev.meters,
            happiness: Math.min(100, prev.meters.happiness + 10),
          },
        }));
        awardCoins(CARE_COIN_REWARDS.play, impactX, impactY, false, 'toy_toss');

        const scheduleToyStep = (delayMs: number, fn: () => void) => {
          const timerId = window.setTimeout(() => {
            playedToyTimersRef.current = playedToyTimersRef.current.filter(
              (id) => id !== timerId
            );
            fn();
          }, delayMs);
          playedToyTimersRef.current.push(timerId);
        };

        if (variant === 'bounce') {
          soundFx.playBoing();
          triggerCue('dance_hop', 'excited');
          const bounceLine =
            toy.id === 'squeaky_bone'
              ? 'Squeak-boing! Catch the bouncy bone!'
              : toy.id === 'shell_ball'
                ? 'Splish-boing! Catch the shiny shell ball!'
                : toy.id === 'bamboo_ball'
                  ? 'Boing-roll! Catch the lucky bamboo ball!'
                  : 'Boing-a-boing! Catch the bouncy ball!';
          speakPipLine(bounceLine, 'excited');
          scheduleToyStep(320, () => soundFx.playGiggle());
          scheduleToyStep(760, () => soundFx.playBoing());
          scheduleToyStep(1520, () => soundFx.playBoing());
        } else if (variant === 'toss') {
          soundFx.playBoing();
          triggerCue('ear_flop', 'excited');
          const tossLine =
            toy.id === 'carrot_rattle'
              ? 'Shake-shake-wheee! Hoppy carrot rattle!'
              : toy.id === 'star_wand_toy'
                ? 'Twinkle-whoosh! Star wand rainbow spin!'
                : 'Wheee! Ring toss sparkle spin!';
          speakPipLine(tossLine, 'excited');
          scheduleToyStep(340, () => soundFx.playGiggle());
          scheduleToyStep(860, () => soundFx.playSparkleChime());
        } else {
          soundFx.playSqueak();
          triggerCue('purr', 'happy');
          speakPipLine('Aww, squishy cuddle plushie! So soft and cozy!', 'cozy');
          scheduleToyStep(650, () => soundFx.playPurr());
        }

        // Settle toy beside pet for Tap-Back room interaction, then auto-clear after 12s idle
        scheduleToyStep(durationMs, () => {
          setActivePlayedToy((prev) =>
            prev && prev.key === toyKey ? { ...prev, settled: true } : prev
          );
        });
        scheduleToyStep(durationMs + 12000, () => {
          setActivePlayedToy((prev) => (prev && prev.key === toyKey ? null : prev));
        });
      };

      if (launchOrigin) {
        const petEl = document.querySelector('[data-testid="pet-character-stage"]');
        const petRect = petEl?.getBoundingClientRect();
        const target: Point2D = petRect
          ? {
              x: petRect.left + petRect.width * 0.5,
              y: petRect.top + petRect.height * 0.44,
            }
          : { x, y };

        soundFx.playPop(1.22);
        const startTime = performance.now();
        const flightDurationMs = 340;
        const spinTurns = variant === 'cuddle' ? 0.5 : 1.15;

        const stepFlight = (nowMs: number) => {
          const progress = Math.min(1, (nowMs - startTime) / flightDurationMs);
          const pt = computeToyTossArcPoint(
            launchOrigin,
            target,
            progress,
            124,
            spinTurns
          );
          if (progress < 1) {
            setTossedToyFlight({
              id: toy.id,
              x: pt.x,
              y: pt.y,
              rotationDeg: pt.rotationDeg,
              scale: pt.scale,
              key: toyKey,
            });
            toyFlightRafRef.current = window.requestAnimationFrame(stepFlight);
          } else {
            toyFlightRafRef.current = 0;
            setTossedToyFlight(null);
            completeToyCatch(target.x, target.y);
          }
        };

        const initPt = computeToyTossArcPoint(
          launchOrigin,
          target,
          0,
          124,
          spinTurns
        );
        setTossedToyFlight({
          id: toy.id,
          x: initPt.x,
          y: initPt.y,
          rotationDeg: initPt.rotationDeg,
          scale: initPt.scale,
          key: toyKey,
        });
        toyFlightRafRef.current = window.requestAnimationFrame(stepFlight);
      } else {
        completeToyCatch(x, y);
      }
    },
    [dismissGuide, clearPlayedToy, triggerCue, awardCoins, speakPipLine]
  );

  const handleTapPlayedToy = useCallback(
    (toy: ActivePlayedToy) => {
      soundFx.unlock();
      dismissGuide();

      for (const timerId of playedToyTimersRef.current) {
        window.clearTimeout(timerId);
      }
      playedToyTimersRef.current = [];

      const reaction = getToyTapBackReaction(toy.id, toy.variant);
      if (reaction.sfx === 'boing') {
        soundFx.playBoing();
      } else if (reaction.sfx === 'purr_squeak') {
        soundFx.playSqueak();
        soundFx.playPurr();
      } else {
        soundFx.playSparkleChime();
      }

      celebrationUntilRef.current = Date.now() + 1800;
      triggerCue(reaction.cue, reaction.emotion);
      setSpeechText(reaction.speechCaption);

      setActivePlayedToy((prev) =>
        prev && prev.key === toy.key
          ? {
              ...prev,
              settled: true,
              tapToken: (prev.tapToken ?? 0) + 1,
            }
          : prev
      );

      const idleTimer = window.setTimeout(() => {
        playedToyTimersRef.current = playedToyTimersRef.current.filter(
          (id) => id !== idleTimer
        );
        setActivePlayedToy((prev) =>
          prev && prev.key === toy.key ? null : prev
        );
      }, 12000);
      playedToyTimersRef.current.push(idleTimer);
    },
    [dismissGuide, triggerCue]
  );

  const handleAccessoryDrop = useCallback(
    (item: DressUpDragItem, x: number, y: number) => {
      if (
        !appActionGuardRef.current.tryAcquire(
          `acc:${item.id}`,
          performance.now()
        )
      ) {
        return;
      }
      dismissGuide();
      setIsAccessoryHovering(false);
      soundFx.playSparkleChime();

      setSaveState((prev) => ({
        ...prev,
        ownedAccessories: prev.ownedAccessories.includes(item.id)
          ? prev.ownedAccessories
          : [...prev.ownedAccessories, item.id],
        equippedAccessories: {
          ...prev.equippedAccessories,
          [item.slot]: item.id,
        },
        meters: {
          ...prev.meters,
          happiness: Math.min(100, prev.meters.happiness + 10),
        },
      }));

      triggerCue('jump_happy', 'excited');
      awardCoins(10, x, y, false, 'cleanup');
      speakPipLine(getDressUpReaction(item.name), 'playful');
    },
    [dismissGuide, triggerCue, awardCoins, speakPipLine]
  );

  const handleDancePad = useCallback(
    (pad: DancePadId, x: number, y: number) => {
      soundFx.unlock();
      dismissGuide();
      markDailyGoal('play');
      soundFx.playDancePad(pad);
      const reaction = getDancePartyReaction(pad);
      celebrationUntilRef.current = Date.now() + 2000;

      setSaveState((prev) => ({
        ...prev,
        meters: {
          ...prev.meters,
          happiness: Math.min(100, prev.meters.happiness + 8),
        },
      }));

      triggerCue(reaction.cue, reaction.emotion);
      awardCoins(CARE_COIN_REWARDS.dance, x, y, false, 'dance_pad');
      speakPipLine(reaction.spoken, reaction.emotion);
    },
    [dismissGuide, markDailyGoal, triggerCue, awardCoins, speakPipLine]
  );

  // === MASTER PHASE 2: DANCE PARTY MARIMBA BEAT LOOP & BEAT SPARKLES ===
  const isDancePartyActive =
    gameState === 'playing' &&
    activeMode === 'play' &&
    playSubMode === 'dance' &&
    !bedtimeMode &&
    !showShop &&
    !showParentControls &&
    !showRename &&
    !hatchingPet;

  useEffect(() => {
    if (!isDancePartyActive) {
      soundFx.stopDanceMarimbaLoop();
      return;
    }
    if (muted) {
      soundFx.stopDanceMarimbaLoop();
      const visualTimer = window.setInterval(() => {
        setDanceBeatStep((prev) => prev + 1);
      }, 520);
      return () => {
        window.clearInterval(visualTimer);
      };
    }
    soundFx.unlock();
    soundFx.startDanceMarimbaLoop((beat) => {
      setDanceBeatStep(beat);
    });
    return () => {
      soundFx.stopDanceMarimbaLoop();
    };
  }, [isDancePartyActive, muted]);

  const handleTapBeatSparkle = useCallback(
    (x: number, y: number, beatIndex: number) => {
      soundFx.unlock();
      dismissGuide();
      markDailyGoal('play');
      soundFx.playBeatSparkle(beatIndex);
      setSaveState((prev) => ({
        ...prev,
        meters: {
          ...prev.meters,
          happiness: Math.min(100, prev.meters.happiness + 5),
        },
      }));
      const cue: CompanionCue =
        beatIndex === 0
          ? 'dance_twirl'
          : beatIndex === 1
            ? 'dance_hop'
            : 'rainbow_celebrate';
      triggerCue(cue, 'excited');
      awardCoins(4, x, y, false, 'dance_sparkle');
      setSpeechText('Bop-bop sparkle beat! Dance party yay!');
    },
    [awardCoins, dismissGuide, markDailyGoal, triggerCue]
  );

  // === MASTER PHASE 2: INTERACTIVE OWNED SHOP TOYS IN ROOM ===
  const handleShopToyTap = useCallback(
    (toyId: FunUpgradeId, cx: number, cy: number) => {
      soundFx.unlock();
      dismissGuide();
      visitedHotspotsRef.current.add(`toy-${toyId}`);
      markDailyGoal('play');

      let line = 'Yay! Playful sparkly toy!';
      let cue: CompanionCue = 'jump_happy';
      let emotionNext: PetEmotion = 'excited';

      if (toyId === 'giggle_maracas') {
        soundFx.playMaracaRattle();
        cue = 'dance_hop';
        emotionNext = 'silly';
        line = 'Chicka-shake! Giggle Maracas dance party!';
      } else if (toyId === 'squeaky_duck_toy') {
        soundFx.playDuckQuack();
        cue = 'giggle';
        emotionNext = 'silly';
        line = 'Squeak-quack! Silly Rubber Duckie hops!';
      } else if (toyId === 'sparkle_treats') {
        soundFx.playSparkleChime();
        cue = 'eat';
        emotionNext = 'happy';
        line = 'Crunch-sparkle! Starry treats taste magical!';
      } else if (toyId === 'disco_wand') {
        soundFx.playPop(1.26);
        soundFx.playSparkleChime();
        cue = 'dance_twirl';
        emotionNext = 'excited';
        line = 'Twirl-sparkle! Disco Bubble Wand shimmer!';
      } else if (toyId === 'rainbow_trail') {
        soundFx.playRainbowTreatSfx();
        cue = 'rainbow_celebrate';
        emotionNext = 'excited';
        line = 'Whoosh! Rainbow Ribbons swirl everywhere!';
      } else if (toyId === 'bubble_machine') {
        soundFx.playPop(1.08);
        window.setTimeout(() => soundFx.playPop(1.36), 110);
        cue = 'jump_happy';
        emotionNext = 'excited';
        line = 'Pop-pop-pop! Magic Bubble Machine party!';
      } else if (toyId === 'golden_star_wand') {
        soundFx.playRainbowTreatSfx();
        cue = 'rainbow_celebrate';
        emotionNext = 'excited';
        line = 'Golden Star Wand! Swirl-sparkle rainbow magic!';
      }

      setSaveState((prev) => ({
        ...prev,
        meters: {
          ...prev.meters,
          happiness: Math.min(100, prev.meters.happiness + 6),
        },
      }));
      triggerCue(cue, emotionNext);
      setSpeechText(line);
      awardCoins(4, cx, cy, false, 'shop_toy');
    },
    [awardCoins, dismissGuide, markDailyGoal, triggerCue]
  );

  const handleFishbowlFeed = useCallback(
    (cx: number, cy: number) => {
      dismissGuide();
      visitedHotspotsRef.current.add('room-prop-fishbowl');
      markDailyGoal('feed');
      setSaveState((prev) => ({
        ...prev,
        meters: {
          ...prev.meters,
          happiness: Math.min(100, prev.meters.happiness + 4),
        },
      }));
      triggerCue('jump_happy', 'happy');
      setSpeechText('Bloop-bloop! Happy little fishy loves yummy flakes!');
      awardCoins(5, cx, cy, false, 'room_prop');
    },
    [awardCoins, dismissGuide, markDailyGoal, triggerCue]
  );

  // === MASTER PHASE 2: 4 ZERO-API TODDLER MINI-EVENTS ===
  const handleClaimDailyChest = useCallback(
    (cx: number, cy: number) => {
      soundFx.unlock();
      const todayKey = getTodayDateKey();
      const res = claimDailyPlayBoardChest(saveStateRef.current, todayKey);
      if (!res.claimed) return;
      saveStateRef.current = res.state;
      setSaveState(res.state);
      soundFx.playChestFanfare();
      celebrationUntilRef.current = Date.now() + 2600;
      triggerCue('rainbow_celebrate', 'excited');
      awardCoins(res.coinsAwarded, cx, cy, true);
      speakPipLine(
        `Three sparkly stars! Yay! You opened the ${DAILY_BOARD_CHEST_REWARD} coin treasure chest!`,
        'celebrate'
      );
    },
    [awardCoins, speakPipLine, triggerCue]
  );

  const handleTapPeekaboo = useCallback(
    (cx: number, cy: number) => {
      soundFx.unlock();
      setActiveMiniEvent(null);
      lastMiniEventEndedAtRef.current = Date.now();
      markDailyGoal('play');
      soundFx.playPeekabooPop();
      celebrationUntilRef.current = Date.now() + 2200;
      triggerCue('jump_happy', 'excited');
      awardCoins(PEEKABOO_COIN_REWARD, cx, cy, false, 'mini_event');
      speakPipLine('Peek-a-boo! You found me! Hee-hee!', 'giggle');
    },
    [awardCoins, markDailyGoal, speakPipLine, triggerCue]
  );

  const handleTapRainbowTreat = useCallback(
    (cx: number, cy: number) => {
      soundFx.unlock();
      setActiveMiniEvent(null);
      lastMiniEventEndedAtRef.current = Date.now();
      markDailyGoal('feed');
      soundFx.playRainbowTreatSfx();
      celebrationUntilRef.current = Date.now() + 2400;
      setSaveState((prev) => ({
        ...prev,
        meters: {
          ...prev.meters,
          hunger: Math.min(100, prev.meters.hunger + 18),
          happiness: Math.min(100, prev.meters.happiness + 16),
        },
      }));
      triggerCue('rainbow_celebrate', 'excited');
      awardCoins(RAINBOW_TREAT_COIN_REWARD, cx, cy, false, 'mini_event');
      speakPipLine('Whoa! Mystery Rainbow Treat! Sparkly yum-yum!', 'celebrate');
    },
    [awardCoins, markDailyGoal, speakPipLine, triggerCue]
  );

  const handleTapPlaydateWave = useCallback(
    (visitorPetId: PetId, cx: number, cy: number) => {
      soundFx.unlock();
      setActiveMiniEvent(null);
      lastMiniEventEndedAtRef.current = Date.now();
      markDailyGoal('play');
      soundFx.playSparkleChime();
      celebrationUntilRef.current = Date.now() + 2200;
      const visitorName =
        MYSTERY_PET_CATALOG.find((p) => p.id === visitorPetId)?.name ?? 'Bestie';
      setSaveState((prev) => ({
        ...prev,
        meters: {
          ...prev.meters,
          happiness: Math.min(100, prev.meters.happiness + 12),
        },
      }));
      triggerCue('wave', 'excited');
      awardCoins(PLAYDATE_WAVE_COIN_REWARD, cx, cy, false, 'mini_event');
      speakPipLine(`Hi ${visitorName}! Wave-wave bestie!`, 'happy');
    },
    [awardCoins, markDailyGoal, speakPipLine, triggerCue]
  );

  // Gentle periodic mini-event spawner (zero API cost, respects modals/bedtime/cleanup)
  useEffect(() => {
    if (
      gameState !== 'playing' ||
      bedtimeMode ||
      showShop ||
      showParentControls ||
      showRename ||
      Boolean(hatchingPet)
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      if (isPipSpeakingRef.current || isDraggingRef.current) return;
      if (activeMode === 'play' && playSubMode === 'cleanup') return;
      const now = Date.now();
      setActiveMiniEvent((curr) => {
        if (curr) {
          if (now >= curr.expiresAtMs) {
            lastMiniEventEndedAtRef.current = now;
            return null;
          }
          return curr;
        }
        const spawned = maybeSpawnMiniEvent({
          nowMs: now,
          lastEventEndedAtMs: lastMiniEventEndedAtRef.current,
          activeEvent: null,
          bedtimeMode: bedtimeModeRef.current,
          isModalOpen: false,
          isHatching: false,
          activePetId: saveStateRef.current.activePetId,
          lastEventKind: lastMiniEventKindRef.current,
        });
        if (spawned) {
          lastMiniEventKindRef.current = spawned.kind;
          return spawned;
        }
        return null;
      });
    }, 6000);

    return () => window.clearInterval(interval);
  }, [
    activeMode,
    bedtimeMode,
    gameState,
    hatchingPet,
    playSubMode,
    showParentControls,
    showRename,
    showShop,
  ]);

  // Auto-expire any active mini-event cleanly after MINI_EVENT_DURATION_MS
  useEffect(() => {
    if (!activeMiniEvent) return;
    const remaining = Math.max(1000, activeMiniEvent.expiresAtMs - Date.now());
    const timer = window.setTimeout(() => {
      lastMiniEventEndedAtRef.current = Date.now();
      setActiveMiniEvent(null);
    }, Math.min(remaining, MINI_EVENT_DURATION_MS));
    return () => window.clearTimeout(timer);
  }, [activeMiniEvent]);

  // Gentle unvisited room hotspot glowing outline & dotted guide (strictly gated by careNudgeFrequency)
  useEffect(() => {
    if (
      gameState !== 'playing' ||
      bedtimeMode ||
      showShop ||
      showParentControls ||
      showRename ||
      Boolean(hatchingPet) ||
      activeGuide !== null
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      const freq = saveStateRef.current.careNudgeFrequency;
      if (freq === 'off') return;
      if (isPipSpeakingRef.current || isDraggingRef.current) return;
      if (activeMode === 'play' && playSubMode === 'cleanup') return;

      const now = Date.now();
      if (!shouldAllowAutoHintGuide(freq, now, lastAutoHintAtRef.current)) {
        return;
      }

      const themeLandmarkId = getRoomThemePackVisual(
        saveStateRef.current.activeRoomTheme
      ).landmark.id;
      const candidates = [
        themeLandmarkId,
        ...saveStateRef.current.unlockedTrails.map((id) => `toy-${id}`),
      ];
      const nextId = getNextUnvisitedHotspot(
        candidates,
        visitedHotspotsRef.current
      );
      if (!nextId) return;

      // Only trigger if element exists in DOM right now
      if (
        typeof document !== 'undefined' &&
        !document.querySelector(`[data-hotspot-id="${nextId}"]`)
      ) {
        return;
      }

      lastAutoHintAtRef.current = now;
      setHighlightedHotspotId(nextId);
      setActiveGuide('room_hotspot');
    }, 9000);

    return () => window.clearInterval(timer);
  }, [
    activeGuide,
    activeMode,
    bedtimeMode,
    gameState,
    hatchingPet,
    playSubMode,
    showParentControls,
    showRename,
    showShop,
  ]);

  // === PHASE 5 & STAGE 4: MYSTERY ANIMAL SHOP & NURSERY HATCHING HANDLERS ===
  const handleUnlockPet = useCallback(
    (petId: PetId) => {
      soundFx.unlock();
      const res = unlockPet(saveStateRef.current, petId);
      if (res.status !== 'unlocked' || !res.pet) return;
      saveStateRef.current = res.state;
      setSaveState(res.state);
      clearEatingSequence();
      clearPlayedToy();
      setShowShop(false);
      setRoom('nursery');
      setHatchingPet(res.pet);
      soundFx.playBoing();
    },
    [clearEatingSequence, clearPlayedToy]
  );

  const handleHatchComplete = useCallback(
    (pet: MysteryPetDef) => {
      soundFx.unlock();
      setHatchingPet(null);
      setRoom(resolveRoomScene(activeMode, bedtimeModeRef.current));
      soundFx.playCelebrate();
      triggerCue('rainbow_celebrate', 'excited');
      setSpeechText(pet.greeting);
      void invokeSmartAiOrFallback({
        event: { kind: 'egg_hatch', actionLabel: `hatched ${pet.name}` },
        lastAction: `just hatched from mystery egg as ${pet.name} the ${pet.species}`,
        localFallback: () => ({
          text: pet.greeting,
          emotion: 'excited',
          cue: 'rainbow_celebrate',
        }),
      });
    },
    [activeMode, triggerCue, invokeSmartAiOrFallback]
  );

  const handleSelectPet = useCallback(
    (petId: PetId) => {
      soundFx.unlock();
      const res = selectActivePet(saveStateRef.current, petId);
      if (res.status !== 'selected') return;
      saveStateRef.current = res.state;
      setSaveState(res.state);
      clearActiveNudge();
      setShowShop(false);
      soundFx.playCelebrate();
      triggerCue('jump_happy', 'excited');
      speakPipLine(res.pet?.greeting ?? 'Yay! Let us play!', 'excited');
    },
    [clearActiveNudge, triggerCue, speakPipLine]
  );

  const handleNeedMoreCoins = useCallback(
    (eggLabel: string, coinsNeeded: number) => {
      soundFx.unlock();
      soundFx.playSnapBack();
      speakPipLine(
        `Almost there! Just ${coinsNeeded} more sparkly coins for ${eggLabel}! Let us feed, splash, or play!`,
        'curious'
      );
    },
    [speakPipLine]
  );

  const handleSelectOrUnlockRoomTheme = useCallback(
    (themeId: RoomThemePackId) => {
      soundFx.unlock();
      const res = unlockOrSelectRoomTheme(saveStateRef.current, themeId);
      if (res.status === 'insufficient_coins') {
        handleNeedMoreCoins(
          res.theme?.label ?? 'Room Theme',
          (res.theme?.cost ?? 0) - saveStateRef.current.coins
        );
        return;
      }
      if (res.status === 'not_found') return;
      saveStateRef.current = res.state;
      setSaveState(res.state);
      if (res.status === 'unlocked') {
        soundFx.playCelebrate();
        speakPipLine(`Ooh! ${res.theme?.label} room looks so cozy!`, 'celebrate');
      } else {
        soundFx.playSparkleChime();
      }
    },
    [handleNeedMoreCoins, speakPipLine]
  );

  const handleSelectOrUnlockFun = useCallback(
    (upgradeId: FunUpgradeId) => {
      soundFx.unlock();
      const res = unlockOrToggleFunUpgrade(saveStateRef.current, upgradeId);
      if (res.status === 'insufficient_coins') {
        handleNeedMoreCoins(
          res.upgrade?.label ?? 'Magic Upgrade',
          (res.upgrade?.cost ?? 0) - saveStateRef.current.coins
        );
        return;
      }
      if (res.status === 'not_found') return;
      saveStateRef.current = res.state;
      setSaveState(res.state);
      if (res.status === 'unlocked') {
        soundFx.playCelebrate();
        speakPipLine(`Yay! ${res.upgrade?.label} unlocked!`, 'celebrate');
      } else {
        soundFx.playSparkleChime();
      }
    },
    [handleNeedMoreCoins, speakPipLine]
  );

  // === PHASE 6 / STAGE 1: BEDTIME WIND-DOWN & PARENT/DEV CONTROLS ===
  const handleToggleBedtime = useCallback(() => {
    soundFx.unlock();
    dismissGuide();
    const nextBedtime = toggleBedtimeMode(bedtimeModeRef.current);
    bedtimeModeRef.current = nextBedtime;
    setBedtimeMode(nextBedtime);
    saveBedtimeMode(
      nextBedtime,
      typeof window !== 'undefined' ? window.localStorage : null
    );
    setRoom(resolveRoomScene(activeMode, nextBedtime));

    if (nextBedtime) {
      soundFx.playLullabyHush();
      triggerCue('yawn', 'sleepy');
      const fallbackBedLine = `Shhh... tucked in cozy! Sleepy yawn and starry bedtime for ${saveStateRef.current.petName}.`;
      setSpeechText(fallbackBedLine);
      showGuideOnce('bed_toggle', 220);
      void invokeSmartAiOrFallback({
        event: { kind: 'bed_toggle', actionLabel: 'bedtime_on' },
        lastAction: 'tucked into cozy nighttime bed',
        localFallback: () => ({
          text: fallbackBedLine,
          emotion: 'sleepy',
          cue: 'yawn',
        }),
      });
    } else {
      soundFx.stopLullaby();
      setLullabyPlaying(false);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
      if (starGlowTimerRef.current !== null) {
        window.clearTimeout(starGlowTimerRef.current);
        starGlowTimerRef.current = null;
      }
      setStarGlowActive(false);
      soundFx.playSparkleChime();
      triggerCue('wave', 'happy');
      const fallbackWakeLine = `Good morning sunshine! Let us play with ${saveStateRef.current.petName}!`;
      setSpeechText(fallbackWakeLine);
      void invokeSmartAiOrFallback({
        event: { kind: 'bed_toggle', actionLabel: 'bedtime_off' },
        lastAction: 'woke up for sunny daytime play',
        localFallback: () => ({
          text: fallbackWakeLine,
          emotion: 'happy',
          cue: 'wave',
        }),
      });
    }
  }, [activeMode, dismissGuide, showGuideOnce, triggerCue, invokeSmartAiOrFallback]);

  const handleBedtimeActivity = useCallback(
    (id: BedtimeActivityId) => {
      soundFx.unlock();
      dismissGuide();
      const act = getBedtimeActivityReaction(id);

      if (act.sfx === 'lullaby') {
        if (soundFx.isLullabyPlaying() || lullabyPlaying) {
          soundFx.stopLullaby();
          setLullabyPlaying(false);
          if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            try {
              window.speechSynthesis.cancel();
            } catch {
              // Ignore
            }
          }
          setSpeechText('Shhh... peaceful quiet starry night.');
          return;
        }

        setLullabyPlaying(true);
        smartAiTurnTokenRef.current += 1;
        if (smartAiAbortRef.current) {
          smartAiAbortRef.current.abort();
          smartAiAbortRef.current = null;
        }
        const center = getPipScreenCenter();
        awardCoins(CARE_COIN_REWARDS.lullaby, center.x, center.y - 24, false, 'bedtime');
        triggerCue(act.cue, act.emotion);

        const speakGentleLyric = (lyric: string) => {
          if (
            mutedRef.current ||
            typeof window === 'undefined' ||
            !('speechSynthesis' in window)
          ) {
            return;
          }
          try {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(lyric);
            utter.rate = 0.82;
            utter.pitch = 1.12;
            utter.volume = Math.max(
              0.12,
              Math.min(0.65, saveStateRef.current.maxVolumeCap * 0.55)
            );
            window.speechSynthesis.speak(utter);
          } catch {
            // Ignore speech synthesis errors on restricted tablets
          }
        };

        setSpeechText('♪ Twinkle, twinkle, little star ♪');
        soundFx.playLullabyHush({
          onLyricStep: (lyric) => {
            setSpeechText(`♪ ${lyric} ♪`);
            speakGentleLyric(lyric);
          },
          onComplete: () => {
            setLullabyPlaying(false);
            setSpeechText('Sweet starry dreams... tap Play Lullaby to sing again!');
          },
        });
        return;
      }

      if (act.sfx === 'sparkle') {
        soundFx.playStarDanceHarp();
        setStarDanceToken((prev) => prev + 1);
        setStarGlowActive(true);
        if (starGlowTimerRef.current !== null) {
          window.clearTimeout(starGlowTimerRef.current);
        }
        starGlowTimerRef.current = window.setTimeout(() => {
          setStarGlowActive(false);
          starGlowTimerRef.current = null;
        }, 6500);
        triggerCue(act.cue, act.emotion);
        if (!soundFx.isLullabyPlaying()) {
          setSpeechText('Look! Dancing golden stars swirling across the whole bedroom!');
          speakPipLine(act.spokenLine, act.mood);
        }
        return;
      }

      soundFx.stopLullaby();
      setLullabyPlaying(false);
      soundFx.playPurr();
      const storyLines = [
        'Once upon a cozy moonbeam, a sleepy little bunny yawned goodnight.',
        'Under a twinkling quilt of stars, two best friends counted three soft clouds.',
        'Goodnight moon, goodnight room, sweet dreams until the morning sun!',
      ];
      const idx = bedtimeStoryIdxRef.current % storyLines.length;
      bedtimeStoryIdxRef.current += 1;
      const story = storyLines[idx];

      triggerCue(act.cue, act.emotion);
      setSpeechText(story);
      speakPipLine(story, act.mood);
    },
    [dismissGuide, lullabyPlaying, triggerCue, awardCoins, speakPipLine]
  );

  const handleClaimDailyGift = useCallback(
    (clientX: number, clientY: number) => {
      soundFx.unlock();
      dismissGuide();
      const res = claimDailyGift(saveStateRef.current, getTodayDateKey());
      if (!res.claimed) return;

      saveStateRef.current = res.state;
      setSaveState(res.state);
      soundFx.playCelebrate();
      celebrationUntilRef.current = Date.now() + 2600;
      triggerCue('rainbow_celebrate', 'excited');
      awardCoins(res.coinsAwarded, clientX, clientY, true);
      const giftLine = `Yay! Daily Mystery Gift Box! You found ${res.coinsAwarded} shiny coins!`;
      setSpeechText(giftLine);
      speakPipLine(giftLine, 'celebrate');
    },
    [dismissGuide, triggerCue, awardCoins, speakPipLine]
  );

  const handleDevAddBonusCoins = useCallback(() => {
    soundFx.unlock();
    const { nextState } = grantBonusCoinsAndPersist(
      saveStateRef.current,
      DEV_BONUS_COINS,
      typeof window !== 'undefined' ? window.localStorage : null
    );
    saveStateRef.current = nextState;
    setSaveState(nextState);
    soundFx.playCoin();
  }, []);

  const handleChangeAiBrainTier = useCallback((aiBrainTier: AiBrainTier) => {
    const { nextState } = updateSmartAiSettingsAndPersist(
      saveStateRef.current,
      { aiBrainTier },
      typeof window !== 'undefined' ? window.localStorage : null
    );
    saveStateRef.current = nextState;
    setSaveState(nextState);
  }, []);

  const handleChangeAiVoiceMode = useCallback((aiVoiceMode: AiVoiceMode) => {
    const { nextState } = updateSmartAiSettingsAndPersist(
      saveStateRef.current,
      { aiVoiceMode },
      typeof window !== 'undefined' ? window.localStorage : null
    );
    saveStateRef.current = nextState;
    setSaveState(nextState);
  }, []);

  const handleChangeDailyAiCallCap = useCallback(
    (dailyAiCallCap: DailyAiCallCap) => {
      const { nextState } = updateSmartAiSettingsAndPersist(
        saveStateRef.current,
        { dailyAiCallCap },
        typeof window !== 'undefined' ? window.localStorage : null
      );
      saveStateRef.current = nextState;
      setSaveState(nextState);
    },
    []
  );

  const handleResetDailyAiCounter = useCallback(() => {
    const reset = resetDailyAiUsage(saveStateRef.current, getTodayDateKey());
    const { nextState } = updateSmartAiSettingsAndPersist(
      reset,
      {
        dailyAiCallCount: reset.dailyAiCallCount,
        dailyAiCallDate: reset.dailyAiCallDate,
      },
      typeof window !== 'undefined' ? window.localStorage : null
    );
    saveStateRef.current = nextState;
    setSaveState(nextState);
  }, []);

  const handleChangeFullscreenLock = useCallback(
    (fullscreenLockEnabled: boolean) => {
      const { nextState } = updateSmartAiSettingsAndPersist(
        saveStateRef.current,
        { fullscreenLockEnabled },
        typeof window !== 'undefined' ? window.localStorage : null
      );
      saveStateRef.current = nextState;
      setSaveState(nextState);
    },
    []
  );

  const handleChangeMaxVolumeCap = useCallback((maxVolumeCap: number) => {
    const clamped = Math.max(0.2, Math.min(1, maxVolumeCap));
    const { nextState } = updateSmartAiSettingsAndPersist(
      saveStateRef.current,
      { maxVolumeCap: clamped },
      typeof window !== 'undefined' ? window.localStorage : null
    );
    saveStateRef.current = nextState;
    setSaveState(nextState);
    soundFx.setMaxVolumeCap(clamped);
    pcmStreamPlayer.setMaxVolumeCap(clamped);
    voiceMimic.setMaxVolumeCap(clamped);
  }, []);

  const handleChangeCareNudgeFrequency = useCallback(
    (careNudgeFrequency: CareNudgeFrequency) => {
      const { nextState } = updateSmartAiSettingsAndPersist(
        saveStateRef.current,
        { careNudgeFrequency },
        typeof window !== 'undefined' ? window.localStorage : null
      );
      saveStateRef.current = nextState;
      setSaveState(nextState);
      if (careNudgeFrequency === 'off') {
        clearActiveNudge();
      }
    },
    [clearActiveNudge]
  );

  const handleDevJumpRoom = useCallback(
    (targetRoom: RoomScene) => {
      soundFx.unlock();
      dismissGuide();
      clearActiveNudge();
      clearEatingSequence();
      clearPlayedToy();
      setWaterOn(false);
      setWandBubbles([]);
      soundFx.stopWaterLoop();

      if (targetRoom === 'night') {
        bedtimeModeRef.current = true;
        setBedtimeMode(true);
        saveBedtimeMode(
          true,
          typeof window !== 'undefined' ? window.localStorage : null
        );
        setActiveMode('tickle');
        setRoom('night');
        triggerCue('yawn', 'sleepy');
      } else {
        bedtimeModeRef.current = false;
        setBedtimeMode(false);
        setStarGlowActive(false);
        saveBedtimeMode(
          false,
          typeof window !== 'undefined' ? window.localStorage : null
        );
        const mappedMode: ActiveMode =
          targetRoom === 'kitchen'
            ? 'feed'
            : targetRoom === 'bath'
              ? 'bath'
              : 'play';
        setActiveMode(mappedMode);
        setRoom(targetRoom);
        triggerCue('wave', 'happy');
      }
      setShowParentControls(false);
    },
    [
      clearActiveNudge,
      clearEatingSequence,
      clearPlayedToy,
      dismissGuide,
      triggerCue,
    ]
  );

  const handleDevSwitchPet = useCallback(
    (petId: PetId) => {
      soundFx.unlock();
      const petDef = MYSTERY_PET_CATALOG.find((p) => p.id === petId);
      if (!petDef) return;
      const cur = saveStateRef.current;
      const unlockedPetIds = cur.unlockedPetIds.includes(petId)
        ? cur.unlockedPetIds
        : [...cur.unlockedPetIds, petId];
      const nextState: PetSaveState = {
        ...cur,
        activePetId: petId,
        petName: petDef.name,
        unlockedPetIds,
        lastSavedAt: Date.now(),
      };
      saveStateRef.current = nextState;
      setSaveState(nextState);
      clearActiveNudge();
      setShowParentControls(false);
      soundFx.playCelebrate();
      triggerCue('jump_happy', 'excited');
      setSpeechText(petDef.greeting);
    },
    [clearActiveNudge, triggerCue]
  );

  // === PARENT EXIT / RESET ===
  const handleParentExitHold = () => {
    stopAllVoiceAndAudio();
    clearEatingSequence();
    clearPlayedToy();
    setHatchingPet(null);
    setWaterOn(false);
    setWandBubbles([]);
    soundFx.playSoftClick();
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    setGameState('paused');
  };

  const handleResetGame = () => {
    stopAllVoiceAndAudio();
    clearEatingSequence();
    clearPlayedToy();
    setHatchingPet(null);
    setWaterOn(false);
    setWandBubbles([]);
    const fresh = createInitialSaveState();
    const now = Date.now();
    lastFedAtRef.current = now;
    lastBathedAtRef.current = now;
    lastNudgeAtRef.current = 0;
    lastNudgeKindRef.current = null;
    lastPetReplyAtRef.current = 0;
    lastUserSpeechAtRef.current = 0;
    smartAiHistoryRef.current = [];
    shownGuidesRef.current.clear();
    clearActiveNudge();
    setSaveState(fresh);
    setBedtimeMode(false);
    bedtimeModeRef.current = false;
    saveBedtimeMode(
      false,
      typeof window !== 'undefined' ? window.localStorage : null
    );
    setActiveMode('feed');
    setPlaySubMode('toys');
    setRoom('kitchen');
    setBathSmudges(createInitialBathSmudges());
    setBathFoamSpots([]);
    bathCelebratedRef.current = false;
    setTickleProgress(0);
    setStarGlowActive(false);
    setGameState('playing');
    setSpeechText(`Boop-a-doop! I am ${fresh.petName}! Let us play together!`);
    triggerCue('wave', 'happy');
    showGuideOnce('feed', 150);
  };

  const smudgesRemaining = bathSmudges.filter((s) => !s.cleaned).length;
  const stageClearance = getPetStageClearance(
    gameState,
    activeMode,
    bedtimeMode,
    playSubMode
  );

  return (
    <main
      onPointerDownCapture={(e) => {
        if (
          !speechPausedForRetriesRef.current ||
          gameStateRef.current !== 'playing' ||
          mutedRef.current ||
          voiceUnavailableRef.current ||
          isPipSpeakingRef.current ||
          parrotEchoActiveRef.current
        ) {
          return;
        }
        const targets = document.querySelectorAll(
          '[data-testid="voice-status-indicator"], [data-testid="pet-speech-bubble"]'
        );
        const pad = 16;
        for (const el of targets) {
          const rect = el.getBoundingClientRect();
          if (
            rect.width > 0 &&
            rect.height > 0 &&
            e.clientX >= rect.left - pad &&
            e.clientX <= rect.right + pad &&
            e.clientY >= rect.top - pad &&
            e.clientY <= rect.bottom + pad
          ) {
            speechPausedForRetriesRef.current = false;
            transientSpeechRetriesRef.current = 0;
            lastSpeechErrorRef.current = null;
            setVoiceStatus('listening');
            setVoiceNotice(null);
            startHandsFreeListeningRef.current();
            break;
          }
        }
      }}
      onContextMenu={(e) => {
        if (gameState === 'playing') e.preventDefault();
      }}
      className="relative w-full h-full overflow-hidden select-none"
    >
      {/* Interactive Per-Section & Per-Animal Cartoon Room Backdrop (Strictly Behind Pet Rig & Trays) */}
      <InteractiveRoomBackdrop
        room={room}
        petId={saveState.activePetId}
        activeRoomTheme={saveState.activeRoomTheme}
        bedtimeMode={bedtimeMode}
        waterOn={activeMode === 'bath' && waterOn}
        starGlowActive={starGlowActive}
        starDanceToken={starDanceToken}
        interactive={gameState === 'playing' && !hatchingPet}
        unlockedFunIds={saveState.unlockedTrails}
        highlightedHotspotId={highlightedHotspotId}
        onToggleBedtime={handleToggleBedtime}
        onToggleWater={handleToggleWater}
        onShopToyTap={handleShopToyTap}
        onFishbowlFeed={handleFishbowlFeed}
        onPropReact={(message, cue) => {
          dismissGuide();
          const landmarkId = getRoomThemePackVisual(
            saveStateRef.current.activeRoomTheme
          ).landmark.id;
          visitedHotspotsRef.current.add(landmarkId);
          setSpeechText(message);
          if (cue) triggerCue(cue, 'happy');
          const center = getPipScreenCenter();
          awardCoins(3, center.x, center.y - 36, false, 'room_landmark');
          const propKey = `${room}:${message.slice(0, 32)}`;
          const isRepeat = seenFirstPropRef.current.has(propKey);
          if (!isRepeat) {
            seenFirstPropRef.current.add(propKey);
            void invokeSmartAiOrFallback({
              event: {
                kind: 'first_prop_tap',
                actionLabel: message.slice(0, 48),
                isRepeat: false,
              },
              lastAction: `tapped room prop: ${message.slice(0, 60)}`,
              localFallback: () => ({
                text: message,
                emotion: 'happy',
                cue: cue ?? 'jump_happy',
              }),
            });
          }
        }}
      />

      {/* Interactive Character Stage with Dynamic HUD Clearance */}
      {!hatchingPet && (
        <div
          className={`pointer-events-none relative z-10 w-full h-full flex items-center justify-center transition-all duration-500 ease-out ${
            bedtimeMode ? 'brightness-[0.94]' : ''
          } ${stageClearance.stageClassName}`}
        >
          <PipCharacterRig
            petId={saveState.activePetId as PetId}
            petName={saveState.petName}
            emotion={emotion}
            animationCue={animationCue}
            cueToken={cueToken}
            isSpeaking={isSpeaking}
            isThinking={isThinking && !isSpeaking}
            isDanceParty={isDancePartyActive}
            danceBeatStep={danceBeatStep}
            isHidingPeekaboo={activeMiniEvent?.kind === 'peekaboo'}
            mouthAmplitudeRef={mouthAmplitudeRef}
            isNapping={false}
            bedtimeMode={bedtimeMode}
            room={room}
            activeMode={activeMode}
            activeNudge={activeNudge}
            cravedSnack={cravedSnack}
            equippedAccessories={saveState.equippedAccessories}
            interactive={gameState === 'playing' && !stageClearance.anchoredCorner}
            isFoodHovering={isFoodHovering}
            isAccessoryHovering={isAccessoryHovering}
            isToyHovering={isToyHovering}
            activeEatingFood={activeEatingFood}
            activePlayedToy={activePlayedToy}
            bathSmudges={activeMode === 'bath' ? bathSmudges : []}
            bathFoamSpots={activeMode === 'bath' ? bathFoamSpots : []}
            waterOn={activeMode === 'bath' && waterOn}
            onTickleSpot={handleTickleSpot}
            onTapPlayedToy={handleTapPlayedToy}
            onTapToInterrupt={interruptSpeechAndListen}
          />
        </div>
      )}

      {/* MASTER PHASE 2: 4 ZERO-API MINI-EVENTS (Daily 3-Star Board, Peek-a-Boo, Rainbow Treat, Playdate Wave-In) */}
      {gameState === 'playing' && !hatchingPet && (
        <MiniEventsLayer
          dailyBoard={resolveDailyPlayBoard(
            saveState.dailyPlayBoard,
            getTodayDateKey()
          )}
          activeMiniEvent={activeMiniEvent}
          bedtimeMode={bedtimeMode}
          hideOverlays={
            showShop ||
            showParentControls ||
            showRename ||
            (activeMode === 'play' && playSubMode === 'cleanup')
          }
          onClaimDailyChest={handleClaimDailyChest}
          onTapPeekaboo={handleTapPeekaboo}
          onTapRainbowTreat={handleTapRainbowTreat}
          onTapPlaydateWave={handleTapPlaydateWave}
        />
      )}

      {/* TAP-THE-BED DAY/NIGHT INTERACTIVE HIT-ZONE (Daytime Living & Kitchen Rooms, hidden during Clean-Up or Hatching) */}
      {gameState === 'playing' &&
        !hatchingPet &&
        (room === 'living' || room === 'kitchen') &&
        !(activeMode === 'play' && playSubMode === 'cleanup') && (
        <>
          <button
            type="button"
            data-testid="room-bed-toggle"
            aria-pressed={bedtimeMode}
            aria-label={
              bedtimeMode
                ? 'Tap cozy bed to wake up for Daytime'
                : 'Tap cozy bed for Nighttime Bedtime mode'
            }
            onClick={(e) => {
              e.currentTarget.blur();
              handleToggleBedtime();
            }}
            className={`fixed top-[42%] sm:top-[48%] right-2 sm:right-5 -translate-y-1/2 z-25 pointer-events-auto flex flex-col items-center justify-center gap-0.5 min-w-[72px] min-h-[72px] sm:min-w-[84px] sm:min-h-[84px] px-2.5 py-2 rounded-[26px] border-[3px] border-[#2D231E] cursor-pointer touch-manipulation select-none active:scale-95 transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFE082] ${
              bedtimeMode
                ? 'bg-[#2C335E]/95 text-[#FFE89E] ring-4 ring-[#FFE082]/65 shadow-[0_4px_0_#2D231E,0_0_22px_rgba(255,224,130,0.65)] hover:bg-[#374074]'
                : 'bg-[#FFF7E2]/94 text-[#2D231E] ring-2 ring-[#FFE082]/60 shadow-[0_4px_0_#2D231E,0_0_18px_rgba(245,184,61,0.38)] hover:bg-[#FFEDBF]'
            }`}
          >
            <svg viewBox="0 0 64 52" className="w-11 h-9 sm:w-12 sm:h-10 shrink-0" aria-hidden="true">
              {/* Headboard */}
              <rect x="6" y="14" width="10" height="28" rx="4" fill="#9E6236" stroke="#2D231E" strokeWidth="2.5" />
              <rect x="50" y="22" width="8" height="20" rx="3" fill="#9E6236" stroke="#2D231E" strokeWidth="2.5" />
              {/* Pillow */}
              <ellipse cx="21" cy="24" rx="8" ry="5" fill="#FFFDF7" stroke="#2D231E" strokeWidth="2.2" />
              {/* Cozy Quilt Blanket */}
              <path
                d="M16 25 H52 C54 25, 56 27, 56 30 V37 H16 Z"
                fill={bedtimeMode ? '#6B77D8' : '#F48A77'}
                stroke="#2D231E"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <path d="M28 25 V37 M40 25 V37" stroke="#FFFDF7" strokeWidth="1.8" opacity="0.55" />
              {/* Bed legs */}
              <rect x="9" y="38" width="46" height="5" rx="2" fill="#C68642" stroke="#2D231E" strokeWidth="2.2" />
              {/* Moon or Sun Badge */}
              {bedtimeMode ? (
                <circle cx="48" cy="11" r="7.5" fill="#FFD44A" stroke="#2D231E" strokeWidth="2" />
              ) : (
                <path
                  d="M49 5 A7 7 0 1 0 55 14 A5.5 5.5 0 1 1 49 5 Z"
                  fill="#FFE082"
                  stroke="#2D231E"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              )}
            </svg>
            <span className="font-display text-[11px] sm:text-xs font-extrabold leading-none">
              {bedtimeMode ? 'Wake Up' : 'Bedtime'}
            </span>
          </button>
        </>
      )}

      {/* DAILY MYSTERY GIFT BOX (Bouncing on living room edge once per calendar day) */}
      {gameState === 'playing' &&
        !hatchingPet &&
        room === 'living' &&
        !bedtimeMode &&
        !(activeMode === 'play' && playSubMode === 'cleanup') &&
        canClaimDailyGift(saveState, getTodayDateKey()) && (
          <button
            type="button"
            data-testid="daily-gift-box"
            aria-label="Open Daily Mystery Gift Box for bonus coins"
            onClick={(e) => {
              e.currentTarget.blur();
              handleClaimDailyGift(e.clientX, e.clientY);
            }}
            className="fixed right-2 sm:right-5 bottom-[152px] sm:bottom-[142px] z-30 pointer-events-auto flex flex-col items-center justify-center gap-0.5 min-w-[72px] min-h-[72px] sm:min-w-[84px] sm:min-h-[84px] px-2 py-2 rounded-[26px] border-[3px] border-[#2D231E] bg-[#FFF4CC]/98 text-[#2D231E] ring-4 ring-[#FFD44A]/85 shadow-[0_4px_0_#2D231E,0_0_20px_rgba(255,212,74,0.75)] hover:bg-[#FFE9A6] active:scale-95 transition-all cursor-pointer touch-manipulation select-none animate-bounce"
          >
            <svg viewBox="0 0 56 56" shapeRendering="geometricPrecision" className="w-11 h-11 sm:w-12 sm:h-12 shrink-0" aria-hidden="true">
              <rect x="10" y="22" width="36" height="26" rx="5" fill="#F4715E" stroke="#2D231E" strokeWidth="2.6" />
              <rect x="8" y="16" width="40" height="9" rx="4" fill="#FF8E7A" stroke="#2D231E" strokeWidth="2.6" />
              <rect x="24" y="16" width="8" height="32" fill="#FFD44A" stroke="#2D231E" strokeWidth="2.2" />
              <path d="M28 16 C20 7, 13 13, 21 17 M28 16 C36 7, 43 13, 35 17" fill="#FFD44A" stroke="#2D231E" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
            <span className="font-display text-[11px] sm:text-xs font-extrabold leading-none text-[#B87412]">
              Gift!
            </span>
          </button>
        )}

      {/* POPPABLE IRIDESCENT FLOATING BUBBLES FROM BATH BUBBLE WAND (+2 COINS EACH) */}
      {gameState === 'playing' && activeMode === 'bath' && wandBubbles.length > 0 && (
        <div className="fixed inset-0 z-35 pointer-events-none overflow-hidden">
          {wandBubbles.map((bubble) => (
            <button
              key={bubble.id}
              type="button"
              data-testid="wand-bubble"
              aria-label="Pop iridescent bubble"
              onClick={(e) => handlePopWandBubble(bubble, e)}
              className="pointer-events-auto fixed rounded-full cursor-pointer animate-wand-bubble active:scale-125 transition-transform"
              style={{
                left: `${bubble.x - bubble.size / 2}px`,
                top: `${bubble.y - bubble.size / 2}px`,
                width: `${bubble.size}px`,
                height: `${bubble.size}px`,
                background: `radial-gradient(circle at 30% 28%, rgba(255,255,255,0.92) 0%, hsla(${bubble.hue}, 90%, 82%, 0.52) 48%, hsla(${(bubble.hue + 110) % 360}, 92%, 75%, 0.56) 100%)`,
                border: '2.5px solid rgba(255,255,255,0.9)',
                boxShadow:
                  'inset 0 -4px 10px rgba(157,125,224,0.35), 0 4px 12px rgba(76,194,224,0.35)',
              }}
            >
              <span
                aria-hidden="true"
                className="block w-3 h-2 rounded-full bg-white/90 translate-x-2.5 -translate-y-2.5 -rotate-25"
              />
            </button>
          ))}
        </div>
      )}

      {/* STEP 2: ENCHANTED TRANSPARENT GOLD GUIDING LINE OVERLAY (~7s AUTO-FADE) */}
      {gameState === 'playing' && (
        <EnchantedGuideLine
          segment={activeGuide}
          cravedSnackId={cravedSnack?.id ?? null}
          hotspotSelector={
            highlightedHotspotId
              ? `[data-hotspot-id="${highlightedHotspotId}"]`
              : null
          }
          onAutoFadeComplete={() => {
            dismissGuide();
            if (activeNudgeRef.current !== 'hungry') {
              setCravedSnack(null);
            }
          }}
        />
      )}

      {/* PLAYFUL PARABOLIC TOY TOSS FLIGHT OVERLAY */}
      {tossedToyFlight && (
        <div
          key={tossedToyFlight.key}
          data-testid="tossed-toy-flight"
          aria-hidden="true"
          className="fixed z-50 pointer-events-none"
          style={{
            left: `${tossedToyFlight.x}px`,
            top: `${tossedToyFlight.y}px`,
            transform: `translate(-50%, -50%) rotate(${tossedToyFlight.rotationDeg}deg) scale(${tossedToyFlight.scale})`,
            willChange: 'transform, left, top',
          }}
        >
          <ToySvg
            id={tossedToyFlight.id}
            className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-[0_10px_14px_rgba(45,35,30,0.28)]"
          />
        </div>
      )}

      {/* TITLE OVERLAY (One Clean Play Tap to Unlock Audio + Hands-Free Listening) */}
      {gameState === 'title' && (
        <TitleOverlay petName={saveState.petName} onStart={handleStartGame} />
      )}

      {/* ACTIVE GAME HUD, DRAGGABLE MODE TOOLS & 4-BUTTON TODDLER DOCK */}
      {gameState !== 'title' && !hatchingPet && (
        <CareHudAndDock
          petName={saveState.petName}
          activePetId={saveState.activePetId}
          coins={saveState.coins}
          shopHasAffordable={hasAnyAffordableShopItem({
            coins: saveState.coins,
            unlockedPetIds: saveState.unlockedPetIds,
            unlockedRoomThemes: saveState.unlockedRoomThemes,
            unlockedFunIds: saveState.unlockedTrails,
          })}
          unlockedPetIds={saveState.unlockedPetIds}
          activeMode={activeMode}
          shimmerMode={
            activeNudge === 'hungry'
              ? 'feed'
              : activeNudge === 'bath'
                ? 'bath'
                : null
          }
          muted={muted}
          speechText={speechText}
          voiceStatus={
            muted
              ? 'muted'
              : isSpeaking
                ? 'talking'
                : isThinking
                  ? 'thinking'
                  : voiceStatus
          }
          voiceNotice={voiceNotice}
          parrotEchoState={parrotEchoState}
          parrotEchoLevel={parrotEchoLevel}
          hasEchoReplay={hasEchoReplay}
          parrotMicFallback={parrotMicFallback}
          tickleProgress={tickleProgress}
          petAnchoredCorner={stageClearance.anchoredCorner}
          fullscreenLockEnabled={saveState.fullscreenLockEnabled}
          onSelectMode={handleSelectMode}
          onTapVoiceStatus={handleTapVoiceStatus}
          onToggleParrotEcho={handleToggleParrotEcho}
          onReplayParrotEcho={handleReplayParrotEcho}
          onToggleMute={() => {
            setMuted((prev) => {
              const next = !prev;
              soundFx.setMuted(next);
              if (next) {
                stopAllVoiceAndAudio();
                setWaterOn(false);
                setVoiceStatus('muted');
              } else if (!voiceUnavailableRef.current) {
                transientSpeechRetriesRef.current = 0;
                lastSpeechErrorRef.current = null;
                speechPausedForRetriesRef.current = false;
                setVoiceStatus('listening');
              } else {
                setVoiceStatus('unavailable');
              }
              return next;
            });
          }}
          onParentExitHoldComplete={handleParentExitHold}
          onOpenRename={() => setShowRename(true)}
          onOpenShop={() => setShowShop(true)}
          onQuickSwitchPet={handleSelectPet}
          onOpenParentControls={() => setShowParentControls(true)}
        >
          {bedtimeMode ? (
            <div
              data-testid="bedtime-activities-tray"
              role="region"
              aria-label="Cozy nighttime activities"
              className="pointer-events-auto flex flex-nowrap overflow-x-auto max-w-[96vw] items-center justify-start sm:justify-center gap-2 sm:gap-2.5 px-2.5 sm:px-3.5 py-2 rounded-3xl bg-[#252B4D]/94 border-[2.5px] border-[#FFE082]/75 shadow-[0_5px_0_rgba(16,20,44,0.45)] animate-pop-in"
            >
              {BEDTIME_ACTIVITIES.map((act) => {
                const isLullabyBtn = act.id === 'cozy_lullaby';
                const isLullabyActive = isLullabyBtn && lullabyPlaying;
                return (
                  <button
                    key={act.id}
                    type="button"
                    data-testid={`bedtime-activity-${act.id}`}
                    aria-pressed={isLullabyBtn ? lullabyPlaying : undefined}
                    onClick={() => handleBedtimeActivity(act.id)}
                    className={`shrink-0 whitespace-nowrap flex items-center gap-1.5 min-h-[52px] px-3 sm:px-3.5 py-2 rounded-2xl border-2 shadow-[0_3px_0_#141938] active:scale-95 transition-all cursor-pointer touch-manipulation select-none font-display text-xs sm:text-sm font-extrabold ${
                      isLullabyActive
                        ? 'bg-[#FFE082] hover:bg-[#FFD44A] text-[#2D231E] border-[#FFFDF7] ring-3 ring-[#FFE082]/75'
                        : 'bg-[#343D6E] hover:bg-[#414C86] text-[#FFFDF7] border-[#FFE082]/70'
                    }`}
                  >
                    <span aria-hidden="true" className="text-base sm:text-lg leading-none">
                      {isLullabyBtn
                        ? isLullabyActive
                          ? '⏹️'
                          : '🎵'
                        : act.id === 'star_glow'
                          ? '✨'
                          : '📖'}
                    </span>
                    <span>
                      {isLullabyBtn
                        ? isLullabyActive
                          ? 'Stop Lullaby'
                          : 'Play Lullaby'
                        : act.label}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <DraggableCareTools
              activeMode={activeMode}
              activePetId={saveState.activePetId as PetId}
              unlockedFunIds={saveState.unlockedTrails}
              activeTrail={saveState.activeTrail}
              waterOn={waterOn}
              smudgesRemaining={smudgesRemaining}
              foamCount={bathFoamSpots.length}
              equippedAccessories={saveState.equippedAccessories}
              goldHintSegment={activeGuide}
              cravedSnackId={cravedSnack?.id ?? null}
              nextBathSmudgeSvg={(() => {
                const nextSmudge = bathSmudges.find((s) => !s.cleaned);
                return nextSmudge ? { x: nextSmudge.x, y: nextSmudge.y } : null;
              })()}
              onFoodHoverChange={setIsFoodHovering}
              onFeedDrop={handleFeedDrop}
              onSpongeScrub={handleSpongeScrub}
              onToggleWater={handleToggleWater}
              onWandBubbleTrail={handleWandBubbleTrail}
              onDuckSplash={handleDuckSplash}
              onShapeMatch={handleShapeMatch}
              onToyHoverChange={setIsToyHovering}
              onToyDrop={handleToyDrop}
              onCleanupToyDropped={handleCleanupToyDropped}
              onAccessoryHoverChange={setIsAccessoryHovering}
              onAccessoryDrop={handleAccessoryDrop}
              onDancePad={handleDancePad}
              danceBeatStep={danceBeatStep}
              onTapBeatSparkle={handleTapBeatSparkle}
              playSubMode={playSubMode}
              onPlayTabChange={handlePlayTabChange}
              onUserInteract={dismissGuide}
              onDraggingChange={(dragging) => {
                isDraggingRef.current = dragging;
              }}
            />
          )}
        </CareHudAndDock>
      )}

      {/* REUSABLE FLYING "+X COINS" REWARD POP LAYER */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-50 pointer-events-none overflow-hidden"
      >
        {flyingCoins.map((coin) => (
          <div
            key={coin.id}
            data-testid="flying-coin-pop"
            className="fixed flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF4CC] border-2 border-[#2D231E] font-display text-sm sm:text-base font-extrabold text-[#B87412] shadow-md animate-fly-coin whitespace-nowrap"
            style={
              {
                left: `${coin.x}px`,
                top: `${coin.y}px`,
                '--dx': `${coin.dx}px`,
                '--dy': `${coin.dy}px`,
              } as React.CSSProperties
            }
          >
            <CoinIcon className="w-4 h-4 shrink-0" />
            <span>+{coin.amount} Coins</span>
          </div>
        ))}
      </div>

      {/* RENAME PET MODAL */}
      {showRename && (
        <RenameModal
          currentName={saveState.petName}
          onSave={(newName) => {
            setSaveState((prev) => ({ ...prev, petName: newName }));
            setShowRename(false);
            soundFx.playCelebrate();
            triggerCue('jump_happy', 'excited');
            speakPipLine(`Yay! I love my name ${newName}! Let us play!`, 'excited');
          }}
          onClose={() => setShowRename(false)}
        />
      )}

      {/* MYSTERY ANIMAL SHOP MODAL */}
      {showShop && (
        <ShopModal
          coins={saveState.coins}
          unlockedPetIds={saveState.unlockedPetIds}
          activePetId={saveState.activePetId}
          unlockedRoomThemes={saveState.unlockedRoomThemes}
          activeRoomTheme={saveState.activeRoomTheme}
          unlockedFunIds={saveState.unlockedTrails}
          activeTrail={saveState.activeTrail}
          onUnlockPet={handleUnlockPet}
          onSelectPet={handleSelectPet}
          onSelectOrUnlockRoomTheme={handleSelectOrUnlockRoomTheme}
          onSelectOrUnlockFun={handleSelectOrUnlockFun}
          onNeedMoreCoins={handleNeedMoreCoins}
          onClose={() => setShowShop(false)}
        />
      )}

      {/* NURSERY EGG HATCHING SEQUENCE */}
      {hatchingPet && (
        <NurseryHatchView
          pet={hatchingPet}
          onComplete={handleHatchComplete}
        />
      )}

      {/* PARENT & DEV CONTROLS MODAL */}
      {showParentControls && (
        <ParentControlsModal
          coins={saveState.coins}
          aiBrainTier={saveState.aiBrainTier}
          aiVoiceMode={saveState.aiVoiceMode}
          dailyAiCallCap={saveState.dailyAiCallCap}
          dailyAiCallCount={
            resolveDailyAiUsage(saveState, getTodayDateKey()).dailyAiCallCount
          }
          fullscreenLockEnabled={saveState.fullscreenLockEnabled}
          maxVolumeCap={saveState.maxVolumeCap}
          careNudgeFrequency={saveState.careNudgeFrequency}
          activeRoom={room}
          activePetId={saveState.activePetId as PetId}
          lastApiStatus={lastApiStatus}
          lastApiLatencyMs={lastApiLatencyMs}
          isOnline={isOnline}
          onAddBonusCoins={handleDevAddBonusCoins}
          onChangeAiBrainTier={handleChangeAiBrainTier}
          onChangeAiVoiceMode={handleChangeAiVoiceMode}
          onChangeDailyAiCallCap={handleChangeDailyAiCallCap}
          onResetDailyAiCounter={handleResetDailyAiCounter}
          onChangeFullscreenLock={handleChangeFullscreenLock}
          onChangeMaxVolumeCap={handleChangeMaxVolumeCap}
          onChangeCareNudgeFrequency={handleChangeCareNudgeFrequency}
          onDevJumpRoom={handleDevJumpRoom}
          onDevSwitchPet={handleDevSwitchPet}
          onClose={() => setShowParentControls(false)}
        />
      )}

      {/* PAUSE MODAL */}
      {gameState === 'paused' && (
        <PauseModal
          petName={saveState.petName}
          coins={saveState.coins}
          meters={saveState.meters}
          totalInteractions={saveState.totalInteractions}
          onResume={() => setGameState('playing')}
          onReset={handleResetGame}
          onTitle={() => {
            stopAllVoiceAndAudio();
            setWaterOn(false);
            setGameState('title');
          }}
        />
      )}
    </main>
  );
}
