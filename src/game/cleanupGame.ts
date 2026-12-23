export const CLEANUP_SNAP_RADIUS_PX = 72;
export const CLEANUP_COMPLETION_COINS = 25;

/**
 * Safe playfield bounds (percentage of viewport) guaranteed clear of:
 * - Top HUD & speech bubble (< 24%)
 * - Bottom Play tray & 4-button dock (> 64%)
 * - Left/upper-left pet cheer anchor (< 25%)
 * - Right-edge Toy Box zone (> 74%)
 */
export const CLEANUP_PLAYFIELD_BOUNDS = {
  minX: 28,
  maxX: 70,
  minY: 28,
  maxY: 58,
} as const;

export type CleanupToyKind =
  | 'bouncy_ball'
  | 'ring_toss'
  | 'soft_plushie'
  | 'star_block'
  | 'rubber_duck';

export interface CleanupToyItem {
  id: string;
  kind: CleanupToyKind;
  label: string;
  xPct: number;
  yPct: number;
  rotation: number;
  cleaned: boolean;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface BoxRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

const BASE_CLEANUP_LAYOUT: ReadonlyArray<{
  kind: CleanupToyKind;
  label: string;
  xPct: number;
  yPct: number;
  rotation: number;
}> = [
  { kind: 'bouncy_ball', label: 'Bouncy Ball', xPct: 33, yPct: 34, rotation: -12 },
  { kind: 'ring_toss', label: 'Ring Toss', xPct: 54, yPct: 31, rotation: 14 },
  { kind: 'soft_plushie', label: 'Soft Plushie', xPct: 43, yPct: 47, rotation: -8 },
  { kind: 'star_block', label: 'Star Block', xPct: 65, yPct: 44, rotation: 16 },
  { kind: 'rubber_duck', label: 'Rubber Duck', xPct: 35, yPct: 55, rotation: -10 },
];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Spawns 5 scattered toys inside safe, non-HUD playfield coordinates.
 * Deterministic per `seed` so tests and Play Again rounds vary cleanly without overlap.
 */
export function createCleanupToys(seed = 0): CleanupToyItem[] {
  const s = Math.abs(Math.floor(seed));
  return BASE_CLEANUP_LAYOUT.map((slot, idx) => {
    const dx = (((s * 7 + idx * 5) % 9) - 4) * 1.1;
    const dy = (((s * 11 + idx * 3) % 7) - 3) * 1.1;
    const xPct = clamp(
      Math.round((slot.xPct + dx) * 10) / 10,
      CLEANUP_PLAYFIELD_BOUNDS.minX,
      CLEANUP_PLAYFIELD_BOUNDS.maxX
    );
    const yPct = clamp(
      Math.round((slot.yPct + dy) * 10) / 10,
      CLEANUP_PLAYFIELD_BOUNDS.minY,
      CLEANUP_PLAYFIELD_BOUNDS.maxY
    );
    const rotation = slot.rotation + (((s + idx) % 3) - 1) * 5;
    return {
      id: `cleanup-${slot.kind}-${idx}`,
      kind: slot.kind,
      label: slot.label,
      xPct,
      yPct,
      rotation,
      cleaned: false,
    };
  });
}

/**
 * Shortest Euclidean distance from a point to a rectangle (0 if inside the rectangle).
 */
export function distanceToBox(point: Point2D, box: BoxRect): number {
  const right = box.left + box.width;
  const bottom = box.top + box.height;
  const clampedX = clamp(point.x, box.left, right);
  const clampedY = clamp(point.y, box.top, bottom);
  const dx = point.x - clampedX;
  const dy = point.y - clampedY;
  return Math.hypot(dx, dy);
}

/**
 * Returns true when the dragged toy pointer is inside or within `snapRadiusPx` (default 72px) of the Toy Box.
 */
export function isWithinToyBoxSnap(
  point: Point2D,
  box: BoxRect | null,
  snapRadiusPx = CLEANUP_SNAP_RADIUS_PX
): boolean {
  if (!box || box.width <= 0 || box.height <= 0) return false;
  return distanceToBox(point, box) <= Math.max(0, snapRadiusPx);
}

/**
 * Computes magnetic pull position toward the Toy Box opening when within snap radius.
 */
export function getMagneticToyPosition(
  point: Point2D,
  box: BoxRect | null,
  snapRadiusPx = CLEANUP_SNAP_RADIUS_PX
): { x: number; y: number; snapped: boolean } {
  if (!box || !isWithinToyBoxSnap(point, box, snapRadiusPx)) {
    return { x: point.x, y: point.y, snapped: false };
  }
  const targetX = box.left + box.width / 2;
  const targetY = box.top + box.height * 0.34;
  return {
    x: point.x + (targetX - point.x) * 0.65,
    y: point.y + (targetY - point.y) * 0.65,
    snapped: true,
  };
}

/**
 * Marks a toy as cleaned in the Toy Box, returning remaining count and the +15 coin reward on completion.
 * Idempotent: re-cleaning an already cleaned toy grants 0 coins.
 */
export function markCleanupToyCleaned(
  toys: readonly CleanupToyItem[],
  toyId: string
): {
  nextToys: CleanupToyItem[];
  remaining: number;
  completed: boolean;
  coinReward: number;
} {
  let changed = false;
  const nextToys = toys.map((toy) => {
    if (toy.id === toyId && !toy.cleaned) {
      changed = true;
      return { ...toy, cleaned: true };
    }
    return toy;
  });

  const remaining = nextToys.filter((t) => !t.cleaned).length;
  const completed = nextToys.length > 0 && remaining === 0;
  const coinReward = changed && completed ? CLEANUP_COMPLETION_COINS : 0;

  return {
    nextToys,
    remaining,
    completed,
    coinReward,
  };
}
