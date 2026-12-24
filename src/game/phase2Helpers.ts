import {
  FUN_SHOP_CATALOG,
  MYSTERY_PET_CATALOG,
  ROOM_THEME_CATALOG,
  getTodayDateKey,
  type CareNudgeFrequency,
  type DailyPlayBoardState,
  type PetId,
  type PetSaveState,
  type ShopPriceTier,
} from './petEngine';

// === 1. SPECIES-TAILORED THINKING THOUGHT BUBBLES ===

export type ThoughtIconKind =
  | 'paw_acorn'
  | 'carrot'
  | 'bone_paw'
  | 'bubble_shell'
  | 'bamboo_leaf'
  | 'star_note'
  | 'sparkle';

export interface SpeciesThoughtBubbleConfig {
  petId: string;
  icon: ThoughtIconKind;
  accentColor: string;
  bgTint: string;
  label: string;
}

const SPECIES_THOUGHT_CONFIGS: Record<PetId, SpeciesThoughtBubbleConfig> = {
  pip: {
    petId: 'pip',
    icon: 'paw_acorn',
    accentColor: '#F4715E',
    bgTint: '#FFF6E8',
    label: 'Pip is thinking',
  },
  mochi: {
    petId: 'mochi',
    icon: 'carrot',
    accentColor: '#FF8B4C',
    bgTint: '#FFF2EB',
    label: 'Mochi is thinking',
  },
  biscuit: {
    petId: 'biscuit',
    icon: 'bone_paw',
    accentColor: '#DF9C4A',
    bgTint: '#FFF8E6',
    label: 'Biscuit is thinking',
  },
  puddle: {
    petId: 'puddle',
    icon: 'bubble_shell',
    accentColor: '#38B6D8',
    bgTint: '#ECF9FF',
    label: 'Puddle is thinking',
  },
  clover: {
    petId: 'clover',
    icon: 'bamboo_leaf',
    accentColor: '#58C472',
    bgTint: '#EEFAF1',
    label: 'Clover is thinking',
  },
  luma: {
    petId: 'luma',
    icon: 'star_note',
    accentColor: '#9D7DE0',
    bgTint: '#F6F0FF',
    label: 'Luma is thinking',
  },
};

export function getSpeciesThoughtBubble(
  petId?: string
): SpeciesThoughtBubbleConfig {
  if (petId && petId in SPECIES_THOUGHT_CONFIGS) {
    return SPECIES_THOUGHT_CONFIGS[petId as PetId];
  }
  return {
    petId: petId || 'fallback',
    icon: 'sparkle',
    accentColor: '#F5B83D',
    bgTint: '#FFFDF2',
    label: 'Thinking',
  };
}

// === 2. BALANCED ECONOMY COOLDOWN THROTTLER ===

export type CoinEarnBucket =
  | 'feed'
  | 'bath_scrub'
  | 'bath_rinse'
  | 'bath_bubble'
  | 'bath_duck'
  | 'tickle'
  | 'tickle_combo'
  | 'toy_toss'
  | 'toy_tapback'
  | 'shop_toy'
  | 'shape_match'
  | 'dressup'
  | 'cleanup'
  | 'dance_pad'
  | 'dance_sparkle'
  | 'room_prop'
  | 'room_landmark'
  | 'voice_chat'
  | 'bedtime'
  | 'mini_event';

export const COIN_BUCKET_COOLDOWN_MS: Record<CoinEarnBucket, number> = {
  feed: 2200,
  bath_scrub: 1200,
  bath_rinse: 4500,
  bath_bubble: 1400,
  bath_duck: 2500,
  tickle: 1600,
  tickle_combo: 6000,
  toy_toss: 2200,
  toy_tapback: 2000,
  shop_toy: 2600,
  shape_match: 3000,
  dressup: 2500,
  cleanup: 4000,
  dance_pad: 2000,
  dance_sparkle: 1600,
  room_prop: 3500,
  room_landmark: 4000,
  voice_chat: 4000,
  bedtime: 5000,
  mini_event: 5000,
};

export interface CoinCooldownThrottler {
  /**
   * Returns coins to award (requestedAmount if off cooldown, else 0) without blocking visual/SFX fun.
   */
  claimCoins: (
    bucket: CoinEarnBucket,
    requestedAmount: number,
    nowMs: number,
    subKey?: string
  ) => number;
  reset: () => void;
}

/**
 * Throttles coin payouts per action bucket so rapid button-spamming cannot break the toddler economy,
 * while normal playful pacing keeps coins flowing steadily.
 */
export function createCoinCooldownThrottler(
  customCooldowns?: Partial<Record<CoinEarnBucket, number>>
): CoinCooldownThrottler {
  const lastGrantByKey = new Map<string, number>();

  return {
    claimCoins(
      bucket: CoinEarnBucket,
      requestedAmount: number,
      nowMs: number,
      subKey?: string
    ): number {
      const safeAmount = Math.max(0, Math.round(requestedAmount));
      if (safeAmount <= 0 || !Number.isFinite(nowMs)) return 0;

      const cooldown =
        customCooldowns?.[bucket] ?? COIN_BUCKET_COOLDOWN_MS[bucket] ?? 2000;
      const key = subKey ? `${bucket}:${subKey}` : bucket;
      const prev = lastGrantByKey.get(key);
      if (typeof prev === 'number' && nowMs - prev < cooldown) {
        return 0;
      }
      lastGrantByKey.set(key, nowMs);
      return safeAmount;
    },
    reset() {
      lastGrantByKey.clear();
    },
  };
}

export function getShopTierBadge(tier: ShopPriceTier): {
  label: string;
  bgClass: string;
  textClass: string;
} {
  switch (tier) {
    case 'quick_win':
      return {
        label: 'Quick Fun',
        bgClass: 'bg-[#E3FAEE]',
        textClass: 'text-[#186A4E]',
      };
    case 'mid_tier':
      return {
        label: 'Super Toy',
        bgClass: 'bg-[#E8F4FF]',
        textClass: 'text-[#1F5689]',
      };
    case 'dream_unlock':
      return {
        label: 'Dream Goal',
        bgClass: 'bg-[#FFF0CC]',
        textClass: 'text-[#875000]',
      };
  }
}

export function getEconomyPriceSummary(): {
  quickWins: Array<{ id: string; label: string; cost: number }>;
  midTier: Array<{ id: string; label: string; cost: number }>;
  dreamUnlocks: Array<{ id: string; label: string; cost: number }>;
} {
  const all = [
    ...FUN_SHOP_CATALOG.map((f) => ({
      id: f.id,
      label: f.label,
      cost: f.cost,
      tier: f.priceTier,
    })),
    ...ROOM_THEME_CATALOG.filter((r) => r.cost > 0).map((r) => ({
      id: r.id,
      label: r.label,
      cost: r.cost,
      tier: r.priceTier,
    })),
    ...MYSTERY_PET_CATALOG.filter((p) => p.cost > 0).map((p) => ({
      id: p.id,
      label: p.name,
      cost: p.cost,
      tier: (p.cost <= 55
        ? 'quick_win'
        : p.cost <= 165
          ? 'mid_tier'
          : 'dream_unlock') as ShopPriceTier,
    })),
  ];

  return {
    quickWins: all
      .filter((i) => i.tier === 'quick_win')
      .map(({ id, label, cost }) => ({ id, label, cost })),
    midTier: all
      .filter((i) => i.tier === 'mid_tier')
      .map(({ id, label, cost }) => ({ id, label, cost })),
    dreamUnlocks: all
      .filter((i) => i.tier === 'dream_unlock')
      .map(({ id, label, cost }) => ({ id, label, cost })),
  };
}

// === 3. GLOWING HINT GUIDE CARE-NUDGE FREQUENCY GATING ===

export function shouldAllowAutoHintGuide(
  frequency: CareNudgeFrequency,
  nowMs: number,
  lastHintAtMs: number
): boolean {
  if (frequency === 'off') return false;
  const minGapMs = frequency === 'rarely' ? 95_000 : 28_000;
  if (lastHintAtMs > 0 && nowMs - lastHintAtMs < minGapMs) {
    return false;
  }
  return true;
}

export function getNextUnvisitedHotspot(
  availableHotspotIds: readonly string[],
  visitedHotspotIds: ReadonlySet<string>
): string | null {
  for (const id of availableHotspotIds) {
    if (!visitedHotspotIds.has(id)) {
      return id;
    }
  }
  return null;
}

// === 4. ZERO-API TODDLER MINI-EVENTS ===

export type DailyGoalKey = 'feed' | 'play' | 'chat';

export const DAILY_BOARD_CHEST_REWARD = 35;
export const PEEKABOO_COIN_REWARD = 12;
export const RAINBOW_TREAT_COIN_REWARD = 15;
export const PLAYDATE_WAVE_COIN_REWARD = 10;

export function resolveDailyPlayBoard(
  board: DailyPlayBoardState | undefined,
  todayKey: string = getTodayDateKey()
): DailyPlayBoardState {
  if (board && board.date === todayKey) {
    return {
      date: todayKey,
      feed: Boolean(board.feed),
      play: Boolean(board.play),
      chat: Boolean(board.chat),
      chestClaimed: Boolean(board.chestClaimed),
    };
  }
  return {
    date: todayKey,
    feed: false,
    play: false,
    chat: false,
    chestClaimed: false,
  };
}

export function countDailyBoardStars(board: DailyPlayBoardState): number {
  return (board.feed ? 1 : 0) + (board.play ? 1 : 0) + (board.chat ? 1 : 0);
}

export function markDailyPlayGoal(
  state: PetSaveState,
  goal: DailyGoalKey,
  todayKey: string = getTodayDateKey()
): { state: PetSaveState; newlyCompletedGoal: boolean; readyToClaimChest: boolean } {
  const current = resolveDailyPlayBoard(state.dailyPlayBoard, todayKey);
  if (current[goal]) {
    const stars = countDailyBoardStars(current);
    return {
      state,
      newlyCompletedGoal: false,
      readyToClaimChest: stars === 3 && !current.chestClaimed,
    };
  }
  const updated: DailyPlayBoardState = {
    ...current,
    [goal]: true,
  };
  const stars = countDailyBoardStars(updated);
  return {
    state: {
      ...state,
      dailyPlayBoard: updated,
    },
    newlyCompletedGoal: true,
    readyToClaimChest: stars === 3 && !updated.chestClaimed,
  };
}

export function claimDailyPlayBoardChest(
  state: PetSaveState,
  todayKey: string = getTodayDateKey()
): { state: PetSaveState; claimed: boolean; coinsAwarded: number } {
  const current = resolveDailyPlayBoard(state.dailyPlayBoard, todayKey);
  if (current.chestClaimed || countDailyBoardStars(current) < 3) {
    return { state, claimed: false, coinsAwarded: 0 };
  }
  return {
    state: {
      ...state,
      coins: state.coins + DAILY_BOARD_CHEST_REWARD,
      dailyPlayBoard: {
        ...current,
        chestClaimed: true,
      },
    },
    claimed: true,
    coinsAwarded: DAILY_BOARD_CHEST_REWARD,
  };
}

export type ActiveMiniEventKind = 'peekaboo' | 'rainbow_treat' | 'playdate_wave';

export interface ActiveMiniEvent {
  id: number;
  kind: ActiveMiniEventKind;
  /** Visiting pet ID for playdate_wave */
  visitorPetId?: PetId;
  visitorPetName?: string;
  /** Landmark side for peekaboo or rainbow_treat */
  side: 'left' | 'right';
  startedAtMs: number;
  expiresAtMs: number;
}

export interface MiniEventScheduleInput {
  nowMs: number;
  lastEventEndedAtMs: number;
  activeEvent: ActiveMiniEvent | null;
  bedtimeMode: boolean;
  isModalOpen: boolean;
  isHatching: boolean;
  activePetId: string;
  lastEventKind: ActiveMiniEventKind | null;
  rng?: () => number;
}

export const MINI_EVENT_COOLDOWN_MS = 48_000;
export const MINI_EVENT_DURATION_MS = 14_000;

/**
 * Picks a gentle, zero-API-cost surprise mini-event (Peek-a-Boo, Mystery Rainbow Treat,
 * or Playdate Wave-In) during calm daytime play without overlapping bedtime or modals.
 */
export function maybeSpawnMiniEvent(
  input: MiniEventScheduleInput
): ActiveMiniEvent | null {
  if (
    input.bedtimeMode ||
    input.isModalOpen ||
    input.isHatching ||
    input.activeEvent !== null
  ) {
    return null;
  }
  if (
    input.lastEventEndedAtMs > 0 &&
    input.nowMs - input.lastEventEndedAtMs < MINI_EVENT_COOLDOWN_MS
  ) {
    return null;
  }

  const rng = input.rng ?? Math.random;
  const order: ActiveMiniEventKind[] = [
    'peekaboo',
    'rainbow_treat',
    'playdate_wave',
  ];
  const candidates = order.filter((k) => k !== input.lastEventKind);
  const picked =
    candidates[Math.floor(Math.max(0, Math.min(0.999, rng())) * candidates.length)] ??
    'peekaboo';

  const side: 'left' | 'right' = rng() < 0.5 ? 'left' : 'right';

  if (picked === 'playdate_wave') {
    const friends = MYSTERY_PET_CATALOG.filter((p) => p.id !== input.activePetId);
    const visitor =
      friends[Math.floor(Math.max(0, Math.min(0.999, rng())) * friends.length)] ??
      MYSTERY_PET_CATALOG[1];
    return {
      id: Math.round(input.nowMs),
      kind: 'playdate_wave',
      visitorPetId: visitor.id,
      visitorPetName: visitor.name,
      side,
      startedAtMs: input.nowMs,
      expiresAtMs: input.nowMs + MINI_EVENT_DURATION_MS,
    };
  }

  return {
    id: Math.round(input.nowMs),
    kind: picked,
    side,
    startedAtMs: input.nowMs,
    expiresAtMs: input.nowMs + MINI_EVENT_DURATION_MS,
  };
}
