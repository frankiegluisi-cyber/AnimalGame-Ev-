import React, { useRef, useState } from 'react';
import {
  SNACK_CATALOG,
  type AccessorySlot,
  type SnackItem,
} from '../game/petEngine';
import type { ActiveMode, DancePadId } from '../game/localCompanion';
import { soundFx } from '../game/soundFx';

// === TYPES ===
export type PlaySubMode = 'shapes' | 'toys' | 'dressup' | 'dance';

export interface DressUpDragItem {
  id:
    | 'party_hat'
    | 'starry_crown'
    | 'berry_bow'
    | 'sunny_shades'
    | 'butterfly_wings'
    | 'magic_wand';
  name: string;
  slot: AccessorySlot;
  color: string;
}

export interface SillyToyItem {
  id: 'bouncy_ball' | 'ring_toss' | 'soft_plushie';
  name: string;
  color: string;
}

interface ShapeItem {
  id: 'star' | 'heart' | 'circle' | 'moon' | 'diamond' | 'clover';
  label: string;
  color: string;
}

const SHAPE_SETS: readonly (readonly ShapeItem[])[] = [
  [
    { id: 'star', label: 'Star', color: '#F5B83D' },
    { id: 'heart', label: 'Heart', color: '#F4715E' },
    { id: 'circle', label: 'Circle', color: '#2BA89E' },
  ],
  [
    { id: 'moon', label: 'Moon', color: '#7E6BC4' },
    { id: 'diamond', label: 'Diamond', color: '#38B6D8' },
    { id: 'clover', label: 'Clover', color: '#58C472' },
  ],
];

const SILLY_TOYS: readonly SillyToyItem[] = [
  { id: 'bouncy_ball', name: 'Bouncy Ball', color: '#F4715E' },
  { id: 'ring_toss', name: 'Ring Toss', color: '#2BA89E' },
  { id: 'soft_plushie', name: 'Soft Plushie', color: '#9D7DE0' },
];

const DRESSUP_ITEMS: readonly DressUpDragItem[] = [
  { id: 'party_hat', name: 'Party Hat', slot: 'head', color: '#FF6B9D' },
  { id: 'starry_crown', name: 'Crown', slot: 'head', color: '#F5C04B' },
  { id: 'berry_bow', name: 'Bow', slot: 'head', color: '#F4715E' },
  { id: 'sunny_shades', name: 'Shades', slot: 'eyes', color: '#E89B2D' },
  { id: 'butterfly_wings', name: 'Wings', slot: 'back', color: '#B589F5' },
  { id: 'magic_wand', name: 'Star Wand', slot: 'hand', color: '#FF85B3' },
];

interface DraggableCareToolsProps {
  activeMode: ActiveMode;
  waterOn: boolean;
  smudgesRemaining: number;
  foamCount: number;
  equippedAccessories: Partial<Record<AccessorySlot, string>>;
  onFoodHoverChange: (hovering: boolean) => void;
  onFeedDrop: (snack: SnackItem, x: number, y: number) => void;
  onSpongeScrub: (svgX: number, svgY: number, clientX: number, clientY: number) => void;
  onToggleWater: () => void;
  onDuckSplash: (x: number, y: number) => void;
  onWandBubbleTrail: (x: number, y: number) => void;
  onShapeMatch: (
    shapeLabel: string,
    completedSet: boolean,
    x: number,
    y: number
  ) => void;
  onToyHoverChange: (hovering: boolean) => void;
  onToyDrop: (toy: SillyToyItem, x: number, y: number) => void;
  onAccessoryHoverChange: (hovering: boolean) => void;
  onAccessoryDrop: (item: DressUpDragItem, x: number, y: number) => void;
  onDancePad: (pad: DancePadId, x: number, y: number) => void;
  playSubMode?: PlaySubMode;
  onPlayTabChange?: (tab: PlaySubMode) => void;
  onUserInteract?: () => void;
  onDraggingChange?: (isDragging: boolean) => void;
}

// === HIT-TEST HELPERS ===
function getPipRect(): DOMRect | null {
  const el = document.querySelector('[data-testid="pip-drop-zone"]');
  return el ? el.getBoundingClientRect() : null;
}

function isPointInsideRect(
  x: number,
  y: number,
  rect: DOMRect | null,
  pad = 22
): boolean {
  if (!rect) return false;
  return (
    x >= rect.left - pad &&
    x <= rect.right + pad &&
    y >= rect.top - pad &&
    y <= rect.bottom + pad
  );
}

// === BESPOKE ILLUSTRATED TOOL SVGs ===
export function FoodArtwork({
  id,
  className = 'w-12 h-12 sm:w-14 sm:h-14',
}: {
  id: string;
  className?: string;
}) {
  if (id === 'berry_cupcake') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M16 34 L21 54 H43 L48 34 Z" fill="#F2C27B" stroke="#2D231E" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M14 34 C14 21, 24 14, 32 14 C40 14, 50 21, 50 34 Z" fill="#FF8DA1" stroke="#2D231E" strokeWidth="3.2" />
        <circle cx="32" cy="12" r="5.5" fill="#E94E58" stroke="#2D231E" strokeWidth="2.8" />
        <circle cx="24" cy="25" r="2.2" fill="#FFFDF7" />
        <circle cx="38" cy="24" r="2.2" fill="#FFE07D" />
        <circle cx="31" cy="28" r="2.2" fill="#8EE5DD" />
      </svg>
    );
  }
  if (id === 'honey_waffle') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <circle cx="32" cy="34" r="21" fill="#F4B94B" stroke="#2D231E" strokeWidth="3.2" />
        <path d="M22 18 V50 M32 14 V54 M42 18 V50 M15 26 H49 M13 34 H51 M15 42 H49" stroke="#C97B23" strokeWidth="2.8" strokeLinecap="round" />
        <rect x="25" y="27" width="14" height="12" rx="3" fill="#FFF5C4" stroke="#2D231E" strokeWidth="2.4" />
      </svg>
    );
  }
  if (id === 'rainbow_apple') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M32 18 C22 14, 12 22, 14 36 C16 49, 25 54, 32 51 C39 54, 48 49, 50 36 C52 22, 42 14, 32 18 Z" fill="#E9574F" stroke="#2D231E" strokeWidth="3.2" />
        <path d="M32 18 C32 11, 35 8, 39 8" stroke="#5A3928" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        <path d="M34 15 C41 8, 49 11, 46 18 C42 20, 36 18, 34 15 Z" fill="#58C472" stroke="#2D231E" strokeWidth="2.4" />
        <ellipse cx="23" cy="29" rx="3.5" ry="6" fill="#FFFFFF" opacity="0.45" transform="rotate(-18 23 29)" />
      </svg>
    );
  }
  if (id === 'rainbow_ice_cream') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M21 32 L32 57 L43 32 Z" fill="#F2BE73" stroke="#2D231E" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M25 38 L37 44 M27 45 L35 49" stroke="#C98A3A" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="32" cy="27" r="13" fill="#7CE4F5" stroke="#2D231E" strokeWidth="3" />
        <circle cx="24" cy="22" r="9.5" fill="#FFE066" stroke="#2D231E" strokeWidth="3" />
        <circle cx="39" cy="22" r="9.5" fill="#FF85B3" stroke="#2D231E" strokeWidth="3" />
        <circle cx="32" cy="14" r="8.5" fill="#C49BFF" stroke="#2D231E" strokeWidth="3" />
        <circle cx="32" cy="12" r="2.2" fill="#FFFDF7" />
        <circle cx="25" cy="21" r="1.8" fill="#FFFDF7" />
        <circle cx="39" cy="21" r="1.8" fill="#FFFDF7" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="19" y="18" width="26" height="36" rx="6" fill="#FFFDF7" stroke="#2D231E" strokeWidth="3.2" />
      <rect x="22" y="27" width="20" height="24" rx="3" fill="#DFF2FC" />
      <path d="M17 18 H47" stroke="#5B9BD5" strokeWidth="5" strokeLinecap="round" />
      <path d="M27 11 C25 7, 29 7, 27 4 M37 11 C35 7, 39 7, 37 4" stroke="#A6D5EE" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function ShapeSvg({
  id,
  color,
  outline = false,
  matched = false,
}: {
  id: ShapeItem['id'];
  color: string;
  outline?: boolean;
  matched?: boolean;
}) {
  const fill = outline && !matched ? 'rgba(255,253,247,0.45)' : color;
  const stroke = outline && !matched ? color : '#2D231E';
  const strokeDash = outline && !matched ? '6 4' : undefined;

  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-14 sm:h-14" aria-hidden="true">
      {id === 'star' && (
        <path
          d="M32 7 L39.5 23 L57 25.5 L44 37.5 L47.2 55 L32 46.5 L16.8 55 L20 37.5 L7 25.5 L24.5 23 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="3.5"
          strokeLinejoin="round"
          strokeDasharray={strokeDash}
        />
      )}
      {id === 'heart' && (
        <path
          d="M32 54 C14 42, 8 31, 10 21 C12 12, 22 10, 32 20 C42 10, 52 12, 54 21 C56 31, 50 42, 32 54 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="3.5"
          strokeLinejoin="round"
          strokeDasharray={strokeDash}
        />
      )}
      {id === 'circle' && (
        <circle
          cx="32"
          cy="32"
          r="22"
          fill={fill}
          stroke={stroke}
          strokeWidth="3.5"
          strokeDasharray={strokeDash}
        />
      )}
      {id === 'moon' && (
        <path
          d="M42 12 C27 12, 16 23, 16 35 C16 47, 27 54, 41 52 C32 47, 28 38, 30 28 C32 20, 36 15, 42 12 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="3.5"
          strokeLinejoin="round"
          strokeDasharray={strokeDash}
        />
      )}
      {id === 'diamond' && (
        <path
          d="M32 8 L54 32 L32 56 L10 32 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="3.5"
          strokeLinejoin="round"
          strokeDasharray={strokeDash}
        />
      )}
      {id === 'clover' && (
        <path
          d="M32 24 C32 12, 46 12, 46 24 C56 24, 56 38, 44 38 C46 50, 32 52, 32 42 C32 52, 18 50, 20 38 C8 38, 8 24, 18 24 C18 12, 32 12, 32 24 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="3.5"
          strokeLinejoin="round"
          strokeDasharray={strokeDash}
        />
      )}
    </svg>
  );
}

export function ToySvg({
  id,
  className = 'w-12 h-12 sm:w-14 sm:h-14',
}: {
  id: SillyToyItem['id'];
  className?: string;
}) {
  if (id === 'bouncy_ball') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <circle cx="32" cy="32" r="22" fill="#F4715E" stroke="#2D231E" strokeWidth="3.2" />
        <path d="M12 26 Q32 36 52 26" stroke="#FFE07D" strokeWidth="6" fill="none" />
        <path d="M16 42 Q32 48 48 42" stroke="#53D2DC" strokeWidth="5" fill="none" />
        <circle cx="23" cy="20" r="4" fill="#FFFFFF" opacity="0.65" />
      </svg>
    );
  }
  if (id === 'ring_toss') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <circle cx="32" cy="32" r="20" fill="none" stroke="#2BA89E" strokeWidth="11" />
        <circle cx="32" cy="32" r="25" fill="none" stroke="#2D231E" strokeWidth="3" />
        <circle cx="32" cy="32" r="14.5" fill="none" stroke="#2D231E" strokeWidth="3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="20" cy="19" r="7" fill="#B593F0" stroke="#2D231E" strokeWidth="3" />
      <circle cx="44" cy="19" r="7" fill="#B593F0" stroke="#2D231E" strokeWidth="3" />
      <circle cx="32" cy="34" r="18" fill="#CBB3F7" stroke="#2D231E" strokeWidth="3.2" />
      <circle cx="26" cy="31" r="2.6" fill="#2D231E" />
      <circle cx="38" cy="31" r="2.6" fill="#2D231E" />
      <ellipse cx="32" cy="38" rx="6" ry="4.5" fill="#FFFDF7" />
      <circle cx="32" cy="36.5" r="2" fill="#F4715E" />
    </svg>
  );
}

function DressUpSvg({ id }: { id: DressUpDragItem['id'] }) {
  if (id === 'party_hat') {
    return (
      <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-14 sm:h-14" aria-hidden="true">
        <path d="M14 52 L32 14 L50 52 Z" fill="#FF6B9D" stroke="#2D231E" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M20 40 H44" stroke="#F5C04B" strokeWidth="5" strokeLinecap="round" />
        <path d="M25 28 H39" stroke="#53D2DC" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="32" cy="12" r="6" fill="#F5C04B" stroke="#2D231E" strokeWidth="2.8" />
      </svg>
    );
  }
  if (id === 'starry_crown') {
    return (
      <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-14 sm:h-14" aria-hidden="true">
        <path d="M12 46 L10 20 L24 32 L32 14 L40 32 L54 20 L52 46 Z" fill="#F5C04B" stroke="#2D231E" strokeWidth="3.2" strokeLinejoin="round" />
        <circle cx="32" cy="34" r="4" fill="#F4715E" />
        <circle cx="20" cy="38" r="3" fill="#2BA89E" />
        <circle cx="44" cy="38" r="3" fill="#2BA89E" />
      </svg>
    );
  }
  if (id === 'berry_bow') {
    return (
      <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-14 sm:h-14" aria-hidden="true">
        <path d="M32 32 C14 14, 6 44, 32 36 C58 44, 50 14, 32 32 Z" fill="#F4715E" stroke="#2D231E" strokeWidth="3.2" strokeLinejoin="round" />
        <circle cx="32" cy="33" r="6.5" fill="#FF9E8E" stroke="#2D231E" strokeWidth="3" />
      </svg>
    );
  }
  if (id === 'butterfly_wings') {
    return (
      <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-14 sm:h-14" aria-hidden="true">
        <path d="M30 30 C12 10, 4 28, 16 37 C8 45, 16 54, 30 42 Z" fill="#D6B4FF" stroke="#2D231E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M34 30 C52 10, 60 28, 48 37 C56 45, 48 54, 34 42 Z" fill="#D6B4FF" stroke="#2D231E" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="19" cy="27" r="4" fill="#FF9ED2" />
        <circle cx="45" cy="27" r="4" fill="#FF9ED2" />
        <rect x="29.5" y="24" width="5" height="22" rx="2.5" fill="#F5B83D" stroke="#2D231E" strokeWidth="2.4" />
      </svg>
    );
  }
  if (id === 'magic_wand') {
    return (
      <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-14 sm:h-14" aria-hidden="true">
        <path d="M16 52 L38 28" stroke="#FF85B3" strokeWidth="6" strokeLinecap="round" />
        <path d="M16 52 L38 28" stroke="#2D231E" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M40 8 L44.5 18.5 L56 19.5 L47 27 L49.5 38 L40 32.2 L30.5 38 L33 27 L24 19.5 L35.5 18.5 Z" fill="#FFE066" stroke="#2D231E" strokeWidth="3" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-14 sm:h-14" aria-hidden="true">
      <circle cx="20" cy="34" r="11" fill="#3A261B" stroke="#E89B2D" strokeWidth="3.5" />
      <circle cx="44" cy="34" r="11" fill="#3A261B" stroke="#E89B2D" strokeWidth="3.5" />
      <path d="M31 32 Q32 29 33 32" stroke="#E89B2D" strokeWidth="4" fill="none" />
      <path d="M15 29 L21 26 M39 29 L45 26" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
    </svg>
  );
}

// === MAIN DRAGGABLE CARE TOOLS COMPONENT ===
export const DraggableCareTools: React.FC<DraggableCareToolsProps> = ({
  activeMode,
  waterOn,
  smudgesRemaining,
  foamCount,
  equippedAccessories,
  onFoodHoverChange,
  onFeedDrop,
  onSpongeScrub,
  onToggleWater,
  onDuckSplash,
  onWandBubbleTrail,
  onShapeMatch,
  onToyHoverChange,
  onToyDrop,
  onAccessoryHoverChange,
  onAccessoryDrop,
  onDancePad,
  playSubMode,
  onPlayTabChange,
  onUserInteract,
  onDraggingChange,
}) => {
  // Active drag state rendered in fixed viewport overlay for silky 60fps pointer drags
  const [dragging, setDragging] = useState<{
    kind: 'food' | 'sponge' | 'duck' | 'wand' | 'shape' | 'toy' | 'dressup';
    id: string;
    x: number;
    y: number;
  } | null>(null);
  const [wiggleId, setWiggleId] = useState<string | null>(null);

  // Play mode sub-tab + Shape Match set state (Toys is the default first Play tab)
  const [internalPlayTab, setInternalPlayTab] = useState<PlaySubMode>('toys');
  const playTab = playSubMode ?? internalPlayTab;
  const [shapeSetIdx, setShapeSetIdx] = useState(0);
  const [matchedShapes, setMatchedShapes] = useState<string[]>([]);

  const lastScrubAtRef = useRef(0);
  const lastWandTrailAtRef = useRef(0);

  const startDrag = (
    next: {
      kind: 'food' | 'sponge' | 'duck' | 'wand' | 'shape' | 'toy' | 'dressup';
      id: string;
      x: number;
      y: number;
    }
  ) => {
    onUserInteract?.();
    onDraggingChange?.(true);
    setDragging(next);
  };

  const stopDrag = () => {
    onDraggingChange?.(false);
    setDragging(null);
  };

  const selectPlayTab = (tab: PlaySubMode) => {
    soundFx.playSoftClick();
    setInternalPlayTab(tab);
    onPlayTabChange?.(tab);
  };

  const triggerWiggle = (id: string) => {
    soundFx.playSnapBack();
    setWiggleId(id);
    window.setTimeout(() => {
      setWiggleId((curr) => (curr === id ? null : curr));
    }, 380);
  };

  // === FEED DRAG HANDLERS ===
  const handleFoodPointerDown = (
    snack: SnackItem,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    soundFx.playSoftClick();
    startDrag({ kind: 'food', id: snack.id, x: e.clientX, y: e.clientY });
  };

  const handleFoodPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging || dragging.kind !== 'food') return;
    setDragging((prev) =>
      prev ? { ...prev, x: e.clientX, y: e.clientY } : null
    );
    const overPip = isPointInsideRect(e.clientX, e.clientY, getPipRect(), 26);
    onFoodHoverChange(overPip);
  };

  const handleFoodPointerUp = (
    snack: SnackItem,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (!dragging || dragging.kind !== 'food') return;
    const droppedOnPip = isPointInsideRect(
      e.clientX,
      e.clientY,
      getPipRect(),
      32
    );
    stopDrag();
    onFoodHoverChange(false);

    if (droppedOnPip) {
      onFeedDrop(snack, e.clientX, e.clientY);
    } else {
      triggerWiggle(snack.id);
    }
  };

  // === BATH SPONGE, BUBBLE WAND & DUCK HANDLERS ===
  const handleSpongeDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    soundFx.playPop(1.05);
    startDrag({ kind: 'sponge', id: 'sponge', x: e.clientX, y: e.clientY });
  };

  const handleSpongeMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging || dragging.kind !== 'sponge') return;
    setDragging((prev) =>
      prev ? { ...prev, x: e.clientX, y: e.clientY } : null
    );

    const rect = getPipRect();
    if (rect && isPointInsideRect(e.clientX, e.clientY, rect, 12)) {
      const now = performance.now();
      if (now - lastScrubAtRef.current >= 75) {
        lastScrubAtRef.current = now;
        const normX = Math.max(0.15, Math.min(0.85, (e.clientX - rect.left) / rect.width));
        const normY = Math.max(0.18, Math.min(0.85, (e.clientY - rect.top) / rect.height));
        onSpongeScrub(normX * 400, normY * 410, e.clientX, e.clientY);
      }
    }
  };

  const handleSpongeUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging || dragging.kind !== 'sponge') return;
    // Also register one scrub if dropped straight onto Pip
    const rect = getPipRect();
    if (rect && isPointInsideRect(e.clientX, e.clientY, rect, 18)) {
      const normX = Math.max(0.2, Math.min(0.8, (e.clientX - rect.left) / rect.width));
      const normY = Math.max(0.22, Math.min(0.8, (e.clientY - rect.top) / rect.height));
      onSpongeScrub(normX * 400, normY * 410, e.clientX, e.clientY);
    }
    stopDrag();
  };

  const handleWandDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    soundFx.playWandShimmer();
    lastWandTrailAtRef.current = performance.now();
    startDrag({ kind: 'wand', id: 'wand', x: e.clientX, y: e.clientY });
    onWandBubbleTrail(e.clientX, Math.max(120, e.clientY - 60));
  };

  const handleWandMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging || dragging.kind !== 'wand') return;
    setDragging((prev) =>
      prev ? { ...prev, x: e.clientX, y: e.clientY } : null
    );
    const now = performance.now();
    if (now - lastWandTrailAtRef.current >= 140) {
      lastWandTrailAtRef.current = now;
      onWandBubbleTrail(e.clientX, e.clientY);
    }
  };

  const handleWandUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging || dragging.kind !== 'wand') return;
    onWandBubbleTrail(e.clientX, Math.max(110, e.clientY - 40));
    stopDrag();
  };

  const handleDuckDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    soundFx.playSqueak();
    startDrag({ kind: 'duck', id: 'duck', x: e.clientX, y: e.clientY });
  };

  const handleDuckMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging || dragging.kind !== 'duck') return;
    setDragging((prev) =>
      prev ? { ...prev, x: e.clientX, y: e.clientY } : null
    );
  };

  const handleDuckUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging || dragging.kind !== 'duck') return;
    const onPip = isPointInsideRect(e.clientX, e.clientY, getPipRect(), 48);
    const startX = dragging.x;
    const startY = dragging.y;
    stopDrag();
    // Squeaking/bouncing rubber duck rewards both dragging onto Pip or quick playful tap!
    if (onPip || Math.hypot(e.clientX - startX, e.clientY - startY) < 16) {
      onDuckSplash(e.clientX, e.clientY);
    } else {
      triggerWiggle('duck');
    }
  };

  // === PLAY MODE: SHAPE MATCH HANDLERS ===
  const currentShapes = SHAPE_SETS[shapeSetIdx % SHAPE_SETS.length];

  const handleShapeDown = (
    shape: ShapeItem,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (matchedShapes.includes(shape.id)) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    soundFx.playSoftClick();
    startDrag({ kind: 'shape', id: shape.id, x: e.clientX, y: e.clientY });
  };

  const handleShapeMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging || dragging.kind !== 'shape') return;
    setDragging((prev) =>
      prev ? { ...prev, x: e.clientX, y: e.clientY } : null
    );
  };

  const handleShapeUp = (
    shape: ShapeItem,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (!dragging || dragging.kind !== 'shape') return;
    stopDrag();

    const targetEl = document.querySelector(
      `[data-testid="shape-target-${shape.id}"]`
    );
    const targetRect = targetEl ? targetEl.getBoundingClientRect() : null;

    if (isPointInsideRect(e.clientX, e.clientY, targetRect, 34)) {
      const nextMatched = [...matchedShapes, shape.id];
      const allDone = nextMatched.length >= currentShapes.length;
      setMatchedShapes(nextMatched);
      onShapeMatch(shape.label, allDone, e.clientX, e.clientY);

      if (allDone) {
        window.setTimeout(() => {
          setMatchedShapes([]);
          setShapeSetIdx((idx) => (idx + 1) % SHAPE_SETS.length);
        }, 950);
      }
    } else {
      triggerWiggle(`shape-${shape.id}`);
    }
  };

  // === PLAY MODE: SILLY TOY HANDLERS ===
  const handleToyDown = (
    toy: SillyToyItem,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    soundFx.playSoftClick();
    startDrag({ kind: 'toy', id: toy.id, x: e.clientX, y: e.clientY });
  };

  const handleToyMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging || dragging.kind !== 'toy') return;
    setDragging((prev) =>
      prev ? { ...prev, x: e.clientX, y: e.clientY } : null
    );
    const hoopEl = document.querySelector('[data-testid="play-toy-hoop"]');
    const overPip = isPointInsideRect(e.clientX, e.clientY, getPipRect(), 28);
    const overHoop = isPointInsideRect(
      e.clientX,
      e.clientY,
      hoopEl ? hoopEl.getBoundingClientRect() : null,
      28
    );
    onToyHoverChange(overPip || overHoop);
  };

  const handleToyUp = (
    toy: SillyToyItem,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (!dragging || dragging.kind !== 'toy') return;
    const hoopEl = document.querySelector('[data-testid="play-toy-hoop"]');
    const hit =
      isPointInsideRect(e.clientX, e.clientY, getPipRect(), 34) ||
      isPointInsideRect(
        e.clientX,
        e.clientY,
        hoopEl ? hoopEl.getBoundingClientRect() : null,
        34
      );
    stopDrag();
    onToyHoverChange(false);

    if (hit) {
      onToyDrop(toy, e.clientX, e.clientY);
    } else {
      triggerWiggle(`toy-${toy.id}`);
    }
  };

  // === PLAY MODE: HAT, WINGS & WAND DRESS-UP HANDLERS ===
  const handleDressUpDown = (
    item: DressUpDragItem,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    soundFx.playSoftClick();
    startDrag({ kind: 'dressup', id: item.id, x: e.clientX, y: e.clientY });
  };

  const handleDressUpMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging || dragging.kind !== 'dressup') return;
    setDragging((prev) =>
      prev ? { ...prev, x: e.clientX, y: e.clientY } : null
    );
    onAccessoryHoverChange(
      isPointInsideRect(e.clientX, e.clientY, getPipRect(), 30)
    );
  };

  const handleDressUpUp = (
    item: DressUpDragItem,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (!dragging || dragging.kind !== 'dressup') return;
    const hit = isPointInsideRect(e.clientX, e.clientY, getPipRect(), 36);
    stopDrag();
    onAccessoryHoverChange(false);

    if (hit) {
      onAccessoryDrop(item, e.clientX, e.clientY);
    } else {
      triggerWiggle(`dressup-${item.id}`);
    }
  };

  // Nothing to show in tray for Tickle mode (pure direct tapping on Pip!)
  if (activeMode === 'tickle') {
    return null;
  }

  return (
    <>
      {/* FLOATING SHAPE TARGET SILHOUETTES (Play -> Shape Match) */}
      {activeMode === 'play' && playTab === 'shapes' && (
        <div
          data-testid="shape-targets-bar"
          className="fixed top-[22%] sm:top-[24%] left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex items-center gap-3 sm:gap-5 px-4 py-2.5 rounded-3xl bg-[#FFFDF7]/92 border-[2.5px] border-[#2D231E] shadow-[0_5px_0_rgba(45,35,30,0.22)] animate-pop-in"
        >
          {currentShapes.map((shape) => {
            const isMatched = matchedShapes.includes(shape.id);
            return (
              <div
                key={shape.id}
                data-testid={`shape-target-${shape.id}`}
                data-matched={isMatched ? 'true' : 'false'}
                className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center transition-transform duration-200 ${
                  isMatched
                    ? 'bg-[#FFF5CC] scale-105 border-2 border-[#2D231E]'
                    : 'bg-[#FAF3E6]/85 border-2 border-dashed border-[#B8A28A]'
                }`}
              >
                <ShapeSvg
                  id={shape.id}
                  color={shape.color}
                  outline
                  matched={isMatched}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* GLOWING TOY HOOP BESIDE PIP (Play -> Silly Toy Play) */}
      {activeMode === 'play' && playTab === 'toys' && (
        <div
          data-testid="play-toy-hoop"
          className="fixed right-3 sm:right-10 top-[44%] -translate-y-1/2 z-20 pointer-events-none flex flex-col items-center animate-float-gentle"
        >
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full border-[5px] border-dashed border-[#F5B83D] bg-[#FFF4C2]/45 shadow-md flex items-center justify-center">
            <span className="font-display text-xs sm:text-sm font-bold text-[#2D231E]">
              Hoop!
            </span>
          </div>
        </div>
      )}

      {/* MODE-SPECIFIC INTERACTIVE TRAY SITTING CLEANLY ABOVE THE 4-BUTTON DOCK */}
      <div className="pointer-events-auto flex flex-col items-center gap-2 mb-1">
        {/* === FEED MODE (5 BIG DRAGGABLE FOOD ITEMS INCLUDING RAINBOW ICE CREAM) === */}
        {activeMode === 'feed' && (
          <div
            data-testid="feed-tray"
            role="region"
            aria-label="Drag food to Pip"
            className="flex flex-wrap items-center justify-center max-w-[96vw] gap-1.5 sm:gap-2.5 px-2.5 sm:px-3.5 py-2 rounded-3xl bg-[#FFFDF7]/95 border-[2.5px] border-[#2D231E] shadow-[0_5px_0_rgba(45,35,30,0.22)] animate-pop-in"
          >
            {SNACK_CATALOG.map((snack) => {
              const shortLabel =
                snack.id === 'berry_cupcake'
                  ? 'Cupcake'
                  : snack.id === 'honey_waffle'
                    ? 'Waffle'
                    : snack.id === 'rainbow_apple'
                      ? 'Apple'
                      : snack.id === 'rainbow_ice_cream'
                        ? 'Ice Cream'
                        : 'Warm Milk';
              const isDragged =
                dragging?.kind === 'food' && dragging.id === snack.id;
              return (
                <button
                  key={snack.id}
                  type="button"
                  data-testid={`food-item-${snack.id}`}
                  aria-label={`Drag ${shortLabel} to Pip`}
                  onPointerDown={(e) => handleFoodPointerDown(snack, e)}
                  onPointerMove={handleFoodPointerMove}
                  onPointerUp={(e) => handleFoodPointerUp(snack, e)}
                  onPointerCancel={() => {
                    stopDrag();
                    onFoodHoverChange(false);
                  }}
                  className={`touch-none select-none flex flex-col items-center justify-center px-2 sm:px-3.5 py-1.5 rounded-2xl border-2 border-[#2D231E] shadow-[0_3px_0_#2D231E] cursor-grab active:cursor-grabbing transition-opacity ${
                    snack.id === 'rainbow_ice_cream'
                      ? 'bg-[#FFF0F6] hover:bg-[#FFE3EE]'
                      : 'bg-[#FAF2E3] hover:bg-[#F5E4C8]'
                  } ${isDragged ? 'opacity-30' : 'opacity-100'} ${
                    wiggleId === snack.id ? 'animate-snap-wiggle' : ''
                  }`}
                >
                  <FoodArtwork id={snack.id} />
                  <span className="font-display text-[11px] sm:text-sm font-bold text-[#2D231E] whitespace-nowrap">
                    {shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* === BATH MODE (SPONGE + WATER ON/OFF + BUBBLE WAND + RUBBER DUCK) === */}
        {activeMode === 'bath' && (
          <div
            data-testid="bath-tools-tray"
            role="region"
            aria-label="Bath tools"
            className="flex flex-wrap items-center justify-center max-w-[96vw] gap-2 sm:gap-3 px-2.5 sm:px-3.5 py-2 rounded-3xl bg-[#FFFDF7]/95 border-[2.5px] border-[#2D231E] shadow-[0_5px_0_rgba(45,35,30,0.22)] animate-pop-in"
          >
            {/* 1. Draggable Soap Sponge */}
            <button
              type="button"
              data-testid="bath-sponge"
              aria-label="Drag Soap Sponge across Pip to scrub"
              onPointerDown={handleSpongeDown}
              onPointerMove={handleSpongeMove}
              onPointerUp={handleSpongeUp}
              onPointerCancel={stopDrag}
              className={`touch-none select-none flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-2xl bg-[#FFF4C2] border-[2.5px] border-[#2D231E] shadow-[0_3px_0_#2D231E] cursor-grab active:cursor-grabbing transition-opacity ${
                dragging?.kind === 'sponge' ? 'opacity-35' : 'opacity-100'
              }`}
            >
              <svg viewBox="0 0 56 44" className="w-10 h-8 sm:w-11 sm:h-9 shrink-0" aria-hidden="true">
                <rect x="4" y="8" width="48" height="28" rx="10" fill="#FFE066" stroke="#2D231E" strokeWidth="3.2" />
                <circle cx="16" cy="18" r="3" fill="#E8A525" />
                <circle cx="29" cy="26" r="3.5" fill="#E8A525" />
                <circle cx="40" cy="18" r="2.8" fill="#E8A525" />
                <circle cx="44" cy="9" r="5" fill="#FFFFFF" stroke="#7AD7F0" strokeWidth="2" />
                <circle cx="13" cy="8" r="4" fill="#FFFFFF" stroke="#7AD7F0" strokeWidth="2" />
              </svg>
              <div className="text-left">
                <div className="font-display text-xs sm:text-base font-bold text-[#2D231E] leading-tight">
                  Soap Sponge
                </div>
                <div className="text-[10px] sm:text-[11px] font-bold text-[#6B574A] leading-tight">
                  {smudgesRemaining > 0
                    ? `${smudgesRemaining} spots left`
                    : foamCount > 0
                      ? 'Ready to rinse!'
                      : 'Scrub bubbles!'}
                </div>
              </div>
            </button>

            {/* 2. Big Bright Water On / Off Faucet Toggle */}
            <button
              type="button"
              data-testid="bath-water-toggle"
              aria-pressed={waterOn}
              onClick={() => {
                onUserInteract?.();
                onToggleWater();
              }}
              className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-2xl border-[2.5px] border-[#2D231E] font-display text-xs sm:text-base font-bold shadow-[0_3px_0_#2D231E] active:translate-y-[2px] cursor-pointer transition-colors whitespace-nowrap ${
                waterOn
                  ? 'bg-[#2BA89E] text-[#FFFDF7]'
                  : 'bg-[#4CC2E0] text-[#2D231E] hover:bg-[#38B6D8]'
              }`}
            >
              <svg viewBox="0 0 36 36" className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" aria-hidden="true">
                <path
                  d="M18 5 C12 14, 9 19, 9 24 C9 29, 13 32, 18 32 C23 32, 27 29, 27 24 C27 19, 24 14, 18 5 Z"
                  fill={waterOn ? '#FFFDF7' : '#E3FAFF'}
                  stroke="#2D231E"
                  strokeWidth="2.8"
                />
              </svg>
              <span>{waterOn ? 'Water Off' : 'Water On'}</span>
            </button>

            {/* 3. Draggable Iridescent Bubble Wand (trails poppable bubbles!) */}
            <button
              type="button"
              data-testid="bath-bubble-wand"
              aria-label="Drag Bubble Wand to make big iridescent bubbles"
              onPointerDown={handleWandDown}
              onPointerMove={handleWandMove}
              onPointerUp={handleWandUp}
              onPointerCancel={stopDrag}
              className={`touch-none select-none flex flex-col items-center justify-center px-2.5 sm:px-3 py-1.5 rounded-2xl bg-[#F4ECFF] border-[2.5px] border-[#2D231E] shadow-[0_3px_0_#2D231E] cursor-grab active:cursor-grabbing transition-opacity ${
                dragging?.kind === 'wand' ? 'opacity-35' : 'opacity-100'
              }`}
            >
              <svg viewBox="0 0 48 44" className="w-9 h-8 sm:w-10 sm:h-9" aria-hidden="true">
                <path d="M10 38 L24 22" stroke="#9D7DE0" strokeWidth="5.5" strokeLinecap="round" />
                <path d="M10 38 L24 22" stroke="#2D231E" strokeWidth="2" strokeLinecap="round" />
                <circle cx="31" cy="15" r="10.5" fill="#E3F7FC" fillOpacity="0.8" stroke="#FF8DA1" strokeWidth="3.5" />
                <circle cx="31" cy="15" r="10.5" fill="none" stroke="#2D231E" strokeWidth="1.6" />
                <ellipse cx="28" cy="11" rx="3" ry="1.8" transform="rotate(-25 28 11)" fill="#FFFFFF" />
                <circle cx="42" cy="8" r="3" fill="#B8F0FF" stroke="#2D231E" strokeWidth="1.3" />
              </svg>
              <span className="font-display text-[11px] font-bold text-[#2D231E] whitespace-nowrap">
                Bubbles
              </span>
            </button>

            {/* 4. Draggable Squeaky Rubber Duck */}
            <button
              type="button"
              data-testid="bath-duck"
              aria-label="Drag or tap Rubber Duck to squeak and splash"
              onPointerDown={handleDuckDown}
              onPointerMove={handleDuckMove}
              onPointerUp={handleDuckUp}
              onPointerCancel={stopDrag}
              className={`touch-none select-none flex flex-col items-center justify-center px-2.5 sm:px-3 py-1.5 rounded-2xl bg-[#E3F7FC] border-[2.5px] border-[#2D231E] shadow-[0_3px_0_#2D231E] cursor-grab active:cursor-grabbing transition-opacity ${
                dragging?.kind === 'duck' ? 'opacity-35' : 'opacity-100'
              } ${wiggleId === 'duck' ? 'animate-snap-wiggle' : ''}`}
            >
              <svg viewBox="0 0 48 44" className="w-9 h-8 sm:w-10 sm:h-9" aria-hidden="true">
                <path d="M8 28 C8 20, 18 20, 24 22 C31 24, 38 21, 40 28 C40 36, 32 39, 22 39 C12 39, 8 35, 8 28 Z" fill="#FFD43B" stroke="#2D231E" strokeWidth="2.8" />
                <circle cx="30" cy="16" r="9" fill="#FFD43B" stroke="#2D231E" strokeWidth="2.8" />
                <path d="M38 15 L45 17 L38 20 Z" fill="#F4715E" stroke="#2D231E" strokeWidth="2.2" strokeLinejoin="round" />
                <circle cx="32" cy="14" r="2" fill="#2D231E" />
              </svg>
              <span className="font-display text-[11px] font-bold text-[#2D231E]">
                Duck
              </span>
            </button>
          </div>
        )}

        {/* === PLAY MODE (4 VISUAL ICON TABS: TOYS, SHAPES, DRESS-UP, DANCE) === */}
        {activeMode === 'play' && (
          <div
            data-testid="play-tools-tray"
            role="region"
            aria-label="Play mini-games"
            className="flex flex-col items-center gap-2 animate-pop-in"
          >
            {/* Visual Icon Tabs */}
            <div className="flex flex-wrap items-center justify-center max-w-[96vw] gap-1.5 sm:gap-2 px-2 py-1.5 rounded-2xl bg-[#FFFDF7]/95 border-2 border-[#2D231E] shadow-sm">
              <button
                type="button"
                data-testid="play-tab-toys"
                onClick={() => selectPlayTab('toys')}
                aria-label="Silly Toy Play game"
                className={`flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-xl font-display text-xs sm:text-sm font-bold border-2 cursor-pointer transition-colors ${
                  playTab === 'toys'
                    ? 'bg-[#2BA89E] text-[#FFFDF7] border-[#2D231E]'
                    : 'bg-[#FAF2E3] text-[#5C493E] border-transparent hover:border-[#D8CBB8]'
                }`}
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" fill="#FF8DA1" stroke="#2D231E" strokeWidth="2" />
                  <path d="M4 11 Q12 15 20 11" stroke="#FFE07D" strokeWidth="2.5" fill="none" />
                </svg>
                <span>Toys</span>
              </button>
              <button
                type="button"
                data-testid="play-tab-shapes"
                onClick={() => selectPlayTab('shapes')}
                aria-label="Shape Match game"
                className={`flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-xl font-display text-xs sm:text-sm font-bold border-2 cursor-pointer transition-colors ${
                  playTab === 'shapes'
                    ? 'bg-[#F5B83D] text-[#2D231E] border-[#2D231E]'
                    : 'bg-[#FAF2E3] text-[#5C493E] border-transparent hover:border-[#D8CBB8]'
                }`}
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                  <path d="M12 2 L15 9 L22 10 L17 15 L18 22 L12 18.5 L6 22 L7 15 L2 10 L9 9 Z" fill="#F4715E" stroke="#2D231E" strokeWidth="1.8" />
                </svg>
                <span>Shapes</span>
              </button>
              <button
                type="button"
                data-testid="play-tab-dressup"
                onClick={() => selectPlayTab('dressup')}
                aria-label="Dress-Up Hats, Wings and Wand game"
                className={`flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-xl font-display text-xs sm:text-sm font-bold border-2 cursor-pointer transition-colors ${
                  playTab === 'dressup'
                    ? 'bg-[#9D7DE0] text-[#FFFDF7] border-[#2D231E]'
                    : 'bg-[#FAF2E3] text-[#5C493E] border-transparent hover:border-[#D8CBB8]'
                }`}
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                  <path d="M4 18 L3 8 L9 13 L12 5 L15 13 L21 8 L20 18 Z" fill="#F5C04B" stroke="#2D231E" strokeWidth="1.8" strokeLinejoin="round" />
                </svg>
                <span>Dress-Up</span>
              </button>
              <button
                type="button"
                data-testid="play-tab-dance"
                onClick={() => selectPlayTab('dance')}
                aria-label="Dance Party musical pads"
                className={`flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-xl font-display text-xs sm:text-sm font-bold border-2 cursor-pointer transition-colors ${
                  playTab === 'dance'
                    ? 'bg-[#F4715E] text-[#FFFDF7] border-[#2D231E]'
                    : 'bg-[#FAF2E3] text-[#5C493E] border-transparent hover:border-[#D8CBB8]'
                }`}
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                  <path d="M9 18 V6 L20 4 V16" fill="none" stroke="#2D231E" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="6.5" cy="18" r="3" fill="#FFD43B" stroke="#2D231E" strokeWidth="1.8" />
                  <circle cx="17.5" cy="16" r="3" fill="#FF8DA1" stroke="#2D231E" strokeWidth="1.8" />
                </svg>
                <span>Dance</span>
              </button>
            </div>

            {/* Active Play Sub-Game Tray */}
            <div className="flex flex-wrap items-center justify-center max-w-[96vw] gap-2 sm:gap-3 px-3 py-2 rounded-3xl bg-[#FFFDF7]/95 border-[2.5px] border-[#2D231E] shadow-[0_5px_0_rgba(45,35,30,0.22)]">
              {playTab === 'shapes' &&
                currentShapes.map((shape) => {
                  const isMatched = matchedShapes.includes(shape.id);
                  const isDragged =
                    dragging?.kind === 'shape' && dragging.id === shape.id;
                  return (
                    <button
                      key={shape.id}
                      type="button"
                      data-testid={`shape-drag-${shape.id}`}
                      disabled={isMatched}
                      aria-label={`Drag ${shape.label} to matching outline`}
                      onPointerDown={(e) => handleShapeDown(shape, e)}
                      onPointerMove={handleShapeMove}
                      onPointerUp={(e) => handleShapeUp(shape, e)}
                      onPointerCancel={stopDrag}
                      className={`touch-none select-none flex flex-col items-center justify-center px-3.5 py-1.5 rounded-2xl border-2 border-[#2D231E] shadow-[0_3px_0_#2D231E] transition-opacity ${
                        isMatched
                          ? 'bg-[#E5F6EE] opacity-40 cursor-default'
                          : isDragged
                            ? 'bg-[#FAF2E3] opacity-30 cursor-grabbing'
                            : 'bg-[#FAF2E3] hover:bg-[#F5E4C8] cursor-grab'
                      } ${wiggleId === `shape-${shape.id}` ? 'animate-snap-wiggle' : ''}`}
                    >
                      <ShapeSvg id={shape.id} color={shape.color} />
                      <span className="font-display text-xs font-bold text-[#2D231E]">
                        {shape.label}
                      </span>
                    </button>
                  );
                })}

              {playTab === 'toys' &&
                SILLY_TOYS.map((toy) => {
                  const isDragged =
                    dragging?.kind === 'toy' && dragging.id === toy.id;
                  return (
                    <button
                      key={toy.id}
                      type="button"
                      data-testid={`toy-drag-${toy.id}`}
                      aria-label={`Drag ${toy.name} onto Pip`}
                      onPointerDown={(e) => handleToyDown(toy, e)}
                      onPointerMove={handleToyMove}
                      onPointerUp={(e) => handleToyUp(toy, e)}
                      onPointerCancel={() => {
                        stopDrag();
                        onToyHoverChange(false);
                      }}
                      className={`touch-none select-none flex flex-col items-center justify-center px-3 sm:px-4 py-1.5 rounded-2xl bg-[#FAF2E3] border-2 border-[#2D231E] shadow-[0_3px_0_#2D231E] hover:bg-[#F5E4C8] cursor-grab active:cursor-grabbing transition-opacity ${
                        isDragged ? 'opacity-30' : 'opacity-100'
                      } ${wiggleId === `toy-${toy.id}` ? 'animate-snap-wiggle' : ''}`}
                    >
                      <ToySvg id={toy.id} />
                      <span className="font-display text-xs sm:text-sm font-bold text-[#2D231E] whitespace-nowrap">
                        {toy.name}
                      </span>
                    </button>
                  );
                })}

              {playTab === 'dressup' &&
                DRESSUP_ITEMS.map((item) => {
                  const isWorn = equippedAccessories[item.slot] === item.id;
                  const isDragged =
                    dragging?.kind === 'dressup' && dragging.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`dressup-drag-${item.id}`}
                      aria-label={`Drag ${item.name} onto Pip`}
                      onPointerDown={(e) => handleDressUpDown(item, e)}
                      onPointerMove={handleDressUpMove}
                      onPointerUp={(e) => handleDressUpUp(item, e)}
                      onPointerCancel={() => {
                        stopDrag();
                        onAccessoryHoverChange(false);
                      }}
                      className={`touch-none select-none flex flex-col items-center justify-center px-2 sm:px-3 py-1.5 rounded-2xl border-2 border-[#2D231E] shadow-[0_3px_0_#2D231E] cursor-grab active:cursor-grabbing transition-all ${
                        isWorn
                          ? 'bg-[#EFE8FF]'
                          : 'bg-[#FAF2E3] hover:bg-[#F5E4C8]'
                      } ${isDragged ? 'opacity-30' : 'opacity-100'} ${
                        wiggleId === `dressup-${item.id}` ? 'animate-snap-wiggle' : ''
                      }`}
                    >
                      <DressUpSvg id={item.id} />
                      <span className="font-display text-[11px] sm:text-xs font-bold text-[#2D231E] whitespace-nowrap">
                        {item.name}
                      </span>
                    </button>
                  );
                })}

              {playTab === 'dance' && (
                <div
                  data-testid="dance-party-pads"
                  className="flex items-center justify-center gap-2.5 sm:gap-4"
                >
                  {(
                    [
                      {
                        id: 'twirl' as DancePadId,
                        label: 'Twirl!',
                        bg: 'bg-[#FFE066] hover:bg-[#FFD43B]',
                        starFill: '#F4715E',
                      },
                      {
                        id: 'hop' as DancePadId,
                        label: 'Hop!',
                        bg: 'bg-[#8AE3D4] hover:bg-[#6CD7C5]',
                        starFill: '#F5B83D',
                      },
                      {
                        id: 'toot' as DancePadId,
                        label: 'Toot!',
                        bg: 'bg-[#D8C2FF] hover:bg-[#C7A8FF]',
                        starFill: '#FF8DA1',
                      },
                    ] as const
                  ).map((pad) => (
                    <button
                      key={pad.id}
                      type="button"
                      data-testid={`dance-pad-${pad.id}`}
                      aria-label={`Tap musical star pad to ${pad.label}`}
                      onClick={(e) => {
                        onUserInteract?.();
                        const rect = e.currentTarget.getBoundingClientRect();
                        const cx =
                          e.clientX > 0 ? e.clientX : rect.left + rect.width / 2;
                        const cy =
                          e.clientY > 0 ? e.clientY : rect.top + rect.height / 2;
                        onDancePad(pad.id, cx, cy);
                      }}
                      className={`select-none flex flex-col items-center justify-center min-w-[82px] sm:min-w-[104px] py-2 px-3 rounded-[22px] border-[2.5px] border-[#2D231E] shadow-[0_4px_0_#2D231E] active:translate-y-[3px] active:scale-95 active:shadow-[0_1px_0_#2D231E] cursor-pointer transition-transform ${pad.bg}`}
                    >
                      <svg
                        viewBox="0 0 48 48"
                        className="w-11 h-11 sm:w-12 sm:h-12"
                        aria-hidden="true"
                      >
                        <path
                          d="M24 4 L29.5 16.5 L43 18 L32.5 27.5 L35.5 41 L24 34 L12.5 41 L15.5 27.5 L5 18 L18.5 16.5 Z"
                          fill={pad.starFill}
                          stroke="#2D231E"
                          strokeWidth="2.8"
                          strokeLinejoin="round"
                        />
                        {pad.id === 'twirl' && (
                          <path
                            d="M19 23 A5 5 0 1 1 26 28"
                            fill="none"
                            stroke="#FFFDF7"
                            strokeWidth="2.6"
                            strokeLinecap="round"
                          />
                        )}
                        {pad.id === 'hop' && (
                          <path
                            d="M24 30 V19 M20 23 L24 19 L28 23"
                            fill="none"
                            stroke="#FFFDF7"
                            strokeWidth="2.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        )}
                        {pad.id === 'toot' && (
                          <path
                            d="M19 28 L29 20 L31 25 Z"
                            fill="#FFFDF7"
                            stroke="#2D231E"
                            strokeWidth="1.8"
                            strokeLinejoin="round"
                          />
                        )}
                      </svg>
                      <span className="font-display text-sm sm:text-base font-extrabold text-[#2D231E] leading-tight">
                        {pad.label}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* FLOATING DRAG GHOST RENDERED AT POINTER POSITION */}
      {dragging && (
        <div
          aria-hidden="true"
          className="fixed z-50 pointer-events-none"
          style={{
            left: dragging.x,
            top: dragging.y,
            transform: 'translate(-50%, -50%) scale(1.18)',
          }}
        >
          {dragging.kind === 'food' && <FoodArtwork id={dragging.id} />}
          {dragging.kind === 'sponge' && (
            <svg viewBox="0 0 56 44" className="w-16 h-14 drop-shadow-md">
              <rect x="4" y="8" width="48" height="28" rx="10" fill="#FFE066" stroke="#2D231E" strokeWidth="3.2" />
              <circle cx="16" cy="18" r="3" fill="#E8A525" />
              <circle cx="29" cy="26" r="3.5" fill="#E8A525" />
              <circle cx="40" cy="18" r="2.8" fill="#E8A525" />
              <circle cx="44" cy="9" r="6" fill="#FFFFFF" stroke="#7AD7F0" strokeWidth="2.2" />
              <circle cx="13" cy="8" r="5" fill="#FFFFFF" stroke="#7AD7F0" strokeWidth="2.2" />
            </svg>
          )}
          {dragging.kind === 'wand' && (
            <svg viewBox="0 0 56 52" className="w-16 h-15 drop-shadow-md">
              <path d="M10 44 L27 25" stroke="#9D7DE0" strokeWidth="6" strokeLinecap="round" />
              <path d="M10 44 L27 25" stroke="#2D231E" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="35" cy="17" r="12" fill="#E3F7FC" fillOpacity="0.82" stroke="#FF8DA1" strokeWidth="4" />
              <circle cx="35" cy="17" r="12" fill="none" stroke="#2D231E" strokeWidth="1.8" />
              <ellipse cx="31" cy="12" rx="3.4" ry="2" transform="rotate(-25 31 12)" fill="#FFFFFF" />
            </svg>
          )}
          {dragging.kind === 'duck' && (
            <svg viewBox="0 0 48 44" className="w-16 h-14 drop-shadow-md">
              <path d="M8 28 C8 20, 18 20, 24 22 C31 24, 38 21, 40 28 C40 36, 32 39, 22 39 C12 39, 8 35, 8 28 Z" fill="#FFD43B" stroke="#2D231E" strokeWidth="2.8" />
              <circle cx="30" cy="16" r="9" fill="#FFD43B" stroke="#2D231E" strokeWidth="2.8" />
              <path d="M38 15 L45 17 L38 20 Z" fill="#F4715E" stroke="#2D231E" strokeWidth="2.2" strokeLinejoin="round" />
              <circle cx="32" cy="14" r="2" fill="#2D231E" />
            </svg>
          )}
          {dragging.kind === 'shape' && (
            <ShapeSvg
              id={dragging.id as ShapeItem['id']}
              color={
                currentShapes.find((s) => s.id === dragging.id)?.color ??
                '#F5B83D'
              }
            />
          )}
          {dragging.kind === 'toy' && (
            <ToySvg id={dragging.id as SillyToyItem['id']} />
          )}
          {dragging.kind === 'dressup' && (
            <DressUpSvg id={dragging.id as DressUpDragItem['id']} />
          )}
        </div>
      )}
    </>
  );
};
