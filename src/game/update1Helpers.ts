import {
  FUN_SHOP_CATALOG,
  MYSTERY_PET_CATALOG,
  ROOM_THEME_CATALOG,
  SPECIES_FAVORITE_SNACKS,
  isFavoriteSnackForPet,
  type PetId,
  type SnackItem,
} from './petEngine';

// === CONFIG ===
export const QUICK_TAP_MAX_DIST_PX = 16;
export const QUICK_TAP_MAX_MS = 380;
export const TOY_FLICK_MIN_DIST_PX = 24;
export const TOY_FLICK_MAX_MS = 450;
export const GOLD_HINT_FADE_START_MS = 6400;
export const GOLD_HINT_TOTAL_MS = 7000;

export interface Point2D {
  x: number;
  y: number;
}

export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

// === UNIVERSAL TAP VS DRAG & DEDUP GUARD ===

/**
 * Classifies a pointer-up gesture as a quick tap when travel distance and press duration stay small.
 */
export function isQuickTapGesture(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  durationMs: number
): boolean {
  if (!Number.isFinite(durationMs) || durationMs < 0) return false;
  const dist = Math.hypot(endX - startX, endY - startY);
  return dist <= QUICK_TAP_MAX_DIST_PX && durationMs <= QUICK_TAP_MAX_MS;
}

/**
 * Detects a playful flick directed toward a target (e.g., flicking a toy upward toward the pet).
 */
export function isFlickTowardTarget(
  start: Point2D,
  end: Point2D,
  durationMs: number,
  target: Point2D
): boolean {
  if (!Number.isFinite(durationMs) || durationMs <= 0 || durationMs > TOY_FLICK_MAX_MS) {
    return false;
  }
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const dist = Math.hypot(dx, dy);
  if (dist < TOY_FLICK_MIN_DIST_PX) return false;

  const tx = target.x - start.x;
  const ty = target.y - start.y;
  const targetDist = Math.hypot(tx, ty);
  if (targetDist < 1) return true;

  const dot = (dx * tx + dy * ty) / (dist * targetDist);
  return dot >= 0.35;
}

export interface ActionDedupGuard {
  tryAcquire: (key: string, nowMs: number) => boolean;
  reset: () => void;
}

/**
 * Lightweight deterministic guard preventing duplicate care rewards when a tap + drag
 * or double pointer release fires in rapid succession.
 */
export function createActionDedupGuard(cooldownMs = 280): ActionDedupGuard {
  const lastFiredByKey = new Map<string, number>();
  return {
    tryAcquire(key: string, nowMs: number): boolean {
      const prev = lastFiredByKey.get(key);
      if (typeof prev === 'number' && nowMs - prev < cooldownMs) {
        return false;
      }
      lastFiredByKey.set(key, nowMs);
      return true;
    },
    reset() {
      lastFiredByKey.clear();
    },
  };
}

// === FAVORITE-FOOD CRAVINGS ===

/**
 * Strictly selects one of the active species' own favorite snacks from SPECIES_FAVORITE_SNACKS.
 */
export function getSpeciesFavoriteCraving(
  petId: PetId | string,
  rng: () => number = Math.random
): SnackItem {
  const favorites =
    SPECIES_FAVORITE_SNACKS[petId as PetId] ?? SPECIES_FAVORITE_SNACKS.pip;
  const unit = Math.max(0, Math.min(0.999999, rng()));
  const idx = Math.floor(unit * favorites.length);
  return favorites[idx] ?? favorites[0];
}

/**
 * Verifies a craving snack belongs strictly to the pet's species favorites.
 */
export function isValidSpeciesCraving(
  petId: PetId | string,
  snackId: string
): boolean {
  return isFavoriteSnackForPet(petId, snackId);
}

/**
 * Generates a short, toddler-friendly craving line naming the pet's exact species favorite food.
 */
export function getFavoriteCravingSpeechLine(
  petName: string,
  snack: SnackItem,
  rng: () => number = Math.random
): string {
  const cleanName = petName.trim() || 'Pip';
  const templates = [
    `Ooh, my tummy wants a yummy ${snack.name}!`,
    `Mmm! Can ${cleanName} have a ${snack.name} please?`,
    `Yum-yum! I am craving my favorite ${snack.name}!`,
  ];
  const unit = Math.max(0, Math.min(0.999999, rng()));
  return templates[Math.floor(unit * templates.length)] ?? templates[0];
}

// === TOY TOSS ARC MATH ===

export interface ToyArcSample {
  x: number;
  y: number;
  rotationDeg: number;
  scale: number;
}

/**
 * Evaluates a playful parabolic arc point between `start` and `end` at normalized `t` in [0, 1].
 */
export function computeToyTossArcPoint(
  start: Point2D,
  end: Point2D,
  t: number,
  arcLiftPx = 115,
  spinTurns = 1.1
): ToyArcSample {
  const clamped = Math.max(0, Math.min(1, t));
  const inv = 1 - clamped;
  const ctrlX = (start.x + end.x) / 2;
  const ctrlY = Math.min(start.y, end.y) - Math.max(30, arcLiftPx);

  const x = inv * inv * start.x + 2 * inv * clamped * ctrlX + clamped * clamped * end.x;
  const y = inv * inv * start.y + 2 * inv * clamped * ctrlY + clamped * clamped * end.y;
  const rotationDeg = clamped * 360 * spinTurns;
  const scale = 0.92 + Math.sin(clamped * Math.PI) * 0.24;

  return { x, y, rotationDeg, scale };
}

/**
 * Computes a gentle room resting coordinate beside the pet for a batted-back toy.
 */
export function computeToyReturnLanding(
  petRect: RectLike,
  viewportWidth: number,
  viewportHeight: number,
  variant: 'bounce' | 'toss' | 'cuddle'
): Point2D {
  const leftSide = variant === 'bounce';
  const rawX = leftSide
    ? petRect.left + petRect.width * 0.14
    : petRect.left + petRect.width * 0.86;
  const rawY = petRect.top + petRect.height * 0.82;

  return {
    x: Math.max(56, Math.min(viewportWidth - 56, rawX)),
    y: Math.max(140, Math.min(viewportHeight - 190, rawY)),
  };
}

// === GUIDED SHOP AFFORDABILITY RESOLVER ===

export type ShopGuideTab = 'pets' | 'rooms' | 'fun';

export interface ShopGuideTarget {
  tab: ShopGuideTab;
  id: string;
  label: string;
  cost: number;
  actionLabel: string;
  cardTestId: string;
  isLegendary: boolean;
}

export interface ShopAffordabilityInput {
  coins: number;
  unlockedPetIds: readonly string[];
  unlockedRoomThemes: readonly string[];
  unlockedFunIds: readonly string[];
}

/**
 * Picks the single highest-priority affordable locked item across Pets (Legendary Luma first,
 * then other Mystery Pets), Room Themes, and Fun Upgrades to guide toddlers in the Shop.
 */
export function resolveShopGuideTarget(
  input: ShopAffordabilityInput
): ShopGuideTarget | null {
  const { coins, unlockedPetIds, unlockedRoomThemes, unlockedFunIds } = input;
  if (!Number.isFinite(coins) || coins <= 0) return null;

  // Match ShopModal's display order: legendary pet (Luma) first, then remaining catalog order
  const sortedPets = [...MYSTERY_PET_CATALOG].sort((a, b) => {
    if (a.tier === 'legendary' && b.tier !== 'legendary') return -1;
    if (a.tier !== 'legendary' && b.tier === 'legendary') return 1;
    return 0;
  });

  for (const pet of sortedPets) {
    const isUnlocked = pet.id === 'pip' || unlockedPetIds.includes(pet.id);
    if (!isUnlocked && coins >= pet.cost) {
      return {
        tab: 'pets',
        id: pet.id,
        label: pet.tier === 'legendary' ? `${pet.name} (${pet.eggLabel})` : pet.eggLabel,
        cost: pet.cost,
        actionLabel: `Hatch! ${pet.cost}`,
        cardTestId: `shop-pet-card-${pet.id}`,
        isLegendary: pet.tier === 'legendary',
      };
    }
  }

  for (const theme of ROOM_THEME_CATALOG) {
    const isUnlocked = theme.cost === 0 || unlockedRoomThemes.includes(theme.id);
    if (!isUnlocked && coins >= theme.cost) {
      return {
        tab: 'rooms',
        id: theme.id,
        label: theme.label,
        cost: theme.cost,
        actionLabel: `Buy ${theme.cost}`,
        cardTestId: `shop-room-card-${theme.id}`,
        isLegendary: false,
      };
    }
  }

  for (const upgrade of FUN_SHOP_CATALOG) {
    const isUnlocked = unlockedFunIds.includes(upgrade.id);
    if (!isUnlocked && coins >= upgrade.cost) {
      return {
        tab: 'fun',
        id: upgrade.id,
        label: upgrade.label,
        cost: upgrade.cost,
        actionLabel: `Buy ${upgrade.cost}`,
        cardTestId: `shop-fun-card-${upgrade.id}`,
        isLegendary: false,
      };
    }
  }

  return null;
}

export function hasAnyAffordableShopItem(
  input: ShopAffordabilityInput
): boolean {
  return resolveShopGuideTarget(input) !== null;
}

export function getAffordableShopItemIds(
  input: ShopAffordabilityInput
): {
  pets: string[];
  rooms: string[];
  fun: string[];
  total: number;
} {
  const { coins, unlockedPetIds, unlockedRoomThemes, unlockedFunIds } = input;
  if (!Number.isFinite(coins) || coins <= 0) {
    return { pets: [], rooms: [], fun: [], total: 0 };
  }

  const pets = MYSTERY_PET_CATALOG.filter(
    (p) => p.id !== 'pip' && !unlockedPetIds.includes(p.id) && coins >= p.cost
  ).map((p) => p.id);

  const rooms = ROOM_THEME_CATALOG.filter(
    (r) => r.cost > 0 && !unlockedRoomThemes.includes(r.id) && coins >= r.cost
  ).map((r) => r.id);

  const fun = FUN_SHOP_CATALOG.filter(
    (f) => !unlockedFunIds.includes(f.id) && coins >= f.cost
  ).map((f) => f.id);

  return {
    pets,
    rooms,
    fun,
    total: pets.length + rooms.length + fun.length,
  };
}
