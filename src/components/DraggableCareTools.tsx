import React, { useEffect, useRef, useState } from 'react';
import {
  getFoodsForPet,
  getToysForPet,
  type AccessorySlot,
  type PetId,
  type SnackItem,
  type SpeciesToyDef,
  type SpeciesToyId,
} from '../game/petEngine';
import type { ActiveMode, DancePadId } from '../game/localCompanion';
import { soundFx } from '../game/soundFx';
import {
  CLEANUP_SNAP_RADIUS_PX,
  createCleanupToys,
  getMagneticToyPosition,
  isWithinToyBoxSnap,
  markCleanupToyCleaned,
  type CleanupToyItem,
  type CleanupToyKind,
} from '../game/cleanupGame';
import {
  computeToyTossArcPoint,
  createActionDedupGuard,
  isFlickTowardTarget,
  isQuickTapGesture,
  type Point2D,
} from '../game/update1Helpers';
import type { GuideSegment } from './EnchantedGuideLine';

// === TYPES ===
export type PlaySubMode = 'shapes' | 'toys' | 'cleanup' | 'dressup' | 'dance';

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

export type SillyToyItem = SpeciesToyDef;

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
  activePetId?: PetId;
  unlockedFunIds?: readonly string[];
  activeTrail?: string;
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
  onToyDrop: (
    toy: SillyToyItem,
    x: number,
    y: number,
    launchOrigin?: Point2D
  ) => void;
  onCleanupToyDropped?: (
    toyLabel: string,
    completedAll: boolean,
    coinReward: number,
    x: number,
    y: number
  ) => void;
  onAccessoryHoverChange: (hovering: boolean) => void;
  onAccessoryDrop: (item: DressUpDragItem, x: number, y: number) => void;
  onDancePad: (pad: DancePadId, x: number, y: number) => void;
  playSubMode?: PlaySubMode;
  onPlayTabChange?: (tab: PlaySubMode) => void;
  onUserInteract?: () => void;
  onDraggingChange?: (isDragging: boolean) => void;
  goldHintSegment?: GuideSegment | null;
  cravedSnackId?: string | null;
  nextBathSmudgeSvg?: { x: number; y: number } | null;
  danceBeatStep?: number;
  onTapBeatSparkle?: (x: number, y: number, beatIndex: number) => void;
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
  if (id === 'crunchy_carrot') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M22 24 C20 14, 28 11, 32 18 C36 11, 44 14, 42 24" fill="none" stroke="#58C472" strokeWidth="4" strokeLinecap="round" />
        <path d="M22 22 L42 22 L32 56 Z" fill="#FF8B4C" stroke="#2D231E" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M26 30 H37 M28 38 H35" stroke="#D96528" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'clover_cookie') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <circle cx="24" cy="24" r="12" fill="#84DF96" stroke="#2D231E" strokeWidth="3" />
        <circle cx="40" cy="24" r="12" fill="#84DF96" stroke="#2D231E" strokeWidth="3" />
        <circle cx="24" cy="40" r="12" fill="#84DF96" stroke="#2D231E" strokeWidth="3" />
        <circle cx="40" cy="40" r="12" fill="#84DF96" stroke="#2D231E" strokeWidth="3" />
        <circle cx="32" cy="32" r="10" fill="#A9F0B6" />
        <circle cx="27" cy="27" r="2" fill="#FFFDF7" />
        <circle cx="37" cy="36" r="2" fill="#FFE066" />
      </svg>
    );
  }
  if (id === 'bone_biscuit') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <circle cx="15" cy="25" r="7" fill="#F5C472" stroke="#2D231E" strokeWidth="3" />
        <circle cx="15" cy="39" r="7" fill="#F5C472" stroke="#2D231E" strokeWidth="3" />
        <circle cx="49" cy="25" r="7" fill="#F5C472" stroke="#2D231E" strokeWidth="3" />
        <circle cx="49" cy="39" r="7" fill="#F5C472" stroke="#2D231E" strokeWidth="3" />
        <rect x="16" y="25" width="32" height="14" fill="#F5C472" stroke="#2D231E" strokeWidth="3" />
        <rect x="14" y="27" width="36" height="10" fill="#F5C472" />
        <circle cx="26" cy="32" r="1.8" fill="#C97E36" />
        <circle cx="38" cy="32" r="1.8" fill="#C97E36" />
      </svg>
    );
  }
  if (id === 'pup_cup') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M18 32 L22 54 H42 L46 32 Z" fill="#6EC8BE" stroke="#2D231E" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M16 32 C16 20, 26 14, 32 14 C38 14, 48 20, 48 32 Z" fill="#FFFDF7" stroke="#2D231E" strokeWidth="3.2" />
        <circle cx="32" cy="14" r="5" fill="#F5C472" stroke="#2D231E" strokeWidth="2.4" />
        <circle cx="26" cy="24" r="2" fill="#F4715E" />
        <circle cx="38" cy="25" r="2" fill="#FFD44A" />
      </svg>
    );
  }
  if (id === 'star_apple') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M32 17 C22 13, 12 21, 14 35 C16 48, 25 53, 32 50 C39 53, 48 48, 50 35 C52 21, 42 13, 32 17 Z" fill="#B589F5" stroke="#2D231E" strokeWidth="3.2" />
        <path d="M32 17 C32 10, 35 7, 39 7" stroke="#5A3928" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        <path d="M32 24 L34.5 30 L41 30.8 L36 35 L37.3 41 L32 37.8 L26.7 41 L28 35 L23 30.8 L29.5 30 Z" fill="#FFE066" stroke="#2D231E" strokeWidth="1.8" />
      </svg>
    );
  }
  if (id === 'rainbow_cupcake') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M16 34 L21 54 H43 L48 34 Z" fill="#FFD44A" stroke="#2D231E" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M14 34 C14 21, 24 14, 32 14 C40 14, 50 21, 50 34 Z" fill="#C49BFF" stroke="#2D231E" strokeWidth="3.2" />
        <path d="M18 28 Q32 22 46 28" stroke="#FF85B3" strokeWidth="4" strokeLinecap="round" fill="none" />
        <circle cx="32" cy="11" r="5" fill="#7CE4F5" stroke="#2D231E" strokeWidth="2.4" />
      </svg>
    );
  }
  if (id === 'fish_cracker') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M12 22 L24 32 L12 42 Z" fill="#F5B83D" stroke="#2D231E" strokeWidth="3" strokeLinejoin="round" />
        <ellipse cx="36" cy="32" rx="18" ry="13" fill="#F5B83D" stroke="#2D231E" strokeWidth="3.2" />
        <circle cx="44" cy="29" r="2.6" fill="#2D231E" />
        <path d="M40 37 Q44 39 48 36" stroke="#2D231E" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      </svg>
    );
  }
  if (id === 'berry_kelp') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M24 52 C18 38, 30 28, 24 14" stroke="#4BA87A" strokeWidth="8" strokeLinecap="round" fill="none" />
        <path d="M38 52 C32 38, 44 28, 38 14" stroke="#58C472" strokeWidth="8" strokeLinecap="round" fill="none" />
        <circle cx="23" cy="26" r="5" fill="#FF7EB6" stroke="#2D231E" strokeWidth="2.2" />
        <circle cx="39" cy="34" r="5" fill="#7CE4F5" stroke="#2D231E" strokeWidth="2.2" />
        <circle cx="32" cy="18" r="5" fill="#FFD44A" stroke="#2D231E" strokeWidth="2.2" />
      </svg>
    );
  }
  if (id === 'bamboo_cookie') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <circle cx="32" cy="34" r="19" fill="#9CE5A7" stroke="#2D231E" strokeWidth="3.2" />
        <path d="M24 22 V46 M40 22 V46" stroke="#4BA87A" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="32" cy="34" r="4" fill="#58C472" stroke="#2D231E" strokeWidth="2" />
      </svg>
    );
  }
  if (id === 'berry_bun') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse cx="32" cy="37" rx="21" ry="15" fill="#FFFDF7" stroke="#2D231E" strokeWidth="3.2" />
        <path d="M16 32 Q32 22 48 32" fill="#FF9EB5" stroke="#2D231E" strokeWidth="2.4" />
        <circle cx="32" cy="22" r="5" fill="#F4715E" stroke="#2D231E" strokeWidth="2.2" />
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
  id: SpeciesToyId;
  className?: string;
}) {
  if (id === 'carrot_rattle') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse cx="32" cy="56" rx="15" ry="3.5" fill="#2D231E" opacity="0.15" />
        <path d="M24 22 C22 13, 28 10, 32 16 C36 10, 42 13, 40 22" fill="none" stroke="#58C472" strokeWidth="4" strokeLinecap="round" />
        <path d="M23 21 L41 21 L32 52 Z" fill="#FF8B4C" stroke="#2D231E" strokeWidth="3.2" strokeLinejoin="round" />
        <circle cx="32" cy="30" r="4" fill="#FFD44A" stroke="#2D231E" strokeWidth="2" />
      </svg>
    );
  }
  if (id === 'squeaky_bone') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse cx="32" cy="54" rx="17" ry="3.5" fill="#2D231E" opacity="0.15" />
        <circle cx="15" cy="24" r="7" fill="#F5C472" stroke="#2D231E" strokeWidth="3" />
        <circle cx="15" cy="38" r="7" fill="#F5C472" stroke="#2D231E" strokeWidth="3" />
        <circle cx="49" cy="24" r="7" fill="#F5C472" stroke="#2D231E" strokeWidth="3" />
        <circle cx="49" cy="38" r="7" fill="#F5C472" stroke="#2D231E" strokeWidth="3" />
        <rect x="16" y="24" width="32" height="14" fill="#F5C472" stroke="#2D231E" strokeWidth="3" />
        <rect x="14" y="26" width="36" height="10" fill="#F5C472" />
        <path d="M28 31 H36" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      </svg>
    );
  }
  if (id === 'star_wand_toy') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse cx="32" cy="56" rx="14" ry="3.2" fill="#2D231E" opacity="0.14" />
        <path d="M18 52 L34 28" stroke="#9D7DE0" strokeWidth="6" strokeLinecap="round" />
        <path d="M18 52 L34 28" stroke="#2D231E" strokeWidth="2.2" strokeLinecap="round" />
        <path
          d="M38 8 L42 18 L53 19 L44.5 26 L46.8 36.5 L38 31 L29.2 36.5 L31.5 26 L23 19 L34 18 Z"
          fill="#FFE066"
          stroke="#2D231E"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (id === 'shell_ball') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse cx="32" cy="56" rx="16" ry="3.5" fill="#2D231E" opacity="0.16" />
        <circle cx="32" cy="31" r="22" fill="#6EDBF0" stroke="#2D231E" strokeWidth="3.2" />
        <path d="M20 38 C20 22, 44 22, 44 38 Z" fill="#FFB8D4" stroke="#2D231E" strokeWidth="2.4" />
        <path d="M32 24 V38 M26 26 L30 38 M38 26 L34 38" stroke="#2D231E" strokeWidth="1.8" strokeLinecap="round" />
        <ellipse cx="22" cy="18" rx="4.5" ry="2.5" transform="rotate(-28 22 18)" fill="#FFFFFF" opacity="0.72" />
      </svg>
    );
  }
  if (id === 'bamboo_ball') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse cx="32" cy="56" rx="16" ry="3.5" fill="#2D231E" opacity="0.16" />
        <circle cx="32" cy="31" r="22" fill="#8BE398" stroke="#2D231E" strokeWidth="3.2" />
        <path d="M18 22 Q32 32 46 22 M18 40 Q32 30 46 40" fill="none" stroke="#36874B" strokeWidth="3" strokeLinecap="round" />
        <circle cx="32" cy="31" r="4.5" fill="#FFE066" stroke="#2D231E" strokeWidth="2" />
      </svg>
    );
  }
  if (id === 'bouncy_ball') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="ballGrad" cx="34%" cy="28%" r="68%">
            <stop offset="0%" stopColor="#FF9A8B" />
            <stop offset="55%" stopColor="#F4715E" />
            <stop offset="100%" stopColor="#C94536" />
          </radialGradient>
        </defs>
        <ellipse cx="32" cy="56" rx="16" ry="3.5" fill="#2D231E" opacity="0.16" />
        <circle cx="32" cy="31" r="22" fill="url(#ballGrad)" stroke="#2D231E" strokeWidth="3.2" />
        <path d="M12 25 Q32 37 52 25" stroke="#FFE07D" strokeWidth="6.5" strokeLinecap="round" fill="none" />
        <path d="M15 41 Q32 48 49 41" stroke="#53D2DC" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        {/* Star emblem & glossy cartoon rim highlights */}
        <path
          d="M32 16 L34 21 L39 21.5 L35.2 24.8 L36.4 29.5 L32 27 L27.6 29.5 L28.8 24.8 L25 21.5 L30 21 Z"
          fill="#FFF9D6"
          stroke="#2D231E"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <ellipse cx="22" cy="19" rx="5.2" ry="3" transform="rotate(-28 22 19)" fill="#FFFFFF" opacity="0.72" />
        <circle cx="17.5" cy="25" r="2" fill="#FFFFFF" opacity="0.55" />
      </svg>
    );
  }
  if (id === 'ring_toss') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="ringGrad" x1="15%" y1="10%" x2="85%" y2="90%">
            <stop offset="0%" stopColor="#6CE5DC" />
            <stop offset="50%" stopColor="#2BA89E" />
            <stop offset="100%" stopColor="#1B7A72" />
          </linearGradient>
        </defs>
        <ellipse cx="32" cy="56" rx="17" ry="3.5" fill="#2D231E" opacity="0.15" />
        <circle cx="32" cy="31" r="20" fill="none" stroke="url(#ringGrad)" strokeWidth="11.5" />
        {/* Candy-stripe accent ticks */}
        <path d="M16 20 A19 19 0 0 1 28 12" fill="none" stroke="#FFE07D" strokeWidth="5" strokeLinecap="round" />
        <path d="M47 42 A19 19 0 0 1 35 50" fill="none" stroke="#FF9E8E" strokeWidth="5" strokeLinecap="round" />
        <circle cx="32" cy="31" r="25.2" fill="none" stroke="#2D231E" strokeWidth="3.1" />
        <circle cx="32" cy="31" r="14.2" fill="none" stroke="#2D231E" strokeWidth="3.1" />
        <path d="M19 18 A20 20 0 0 1 27 13" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="plushGrad" cx="38%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#E4D6FF" />
          <stop offset="62%" stopColor="#CBB3F7" />
          <stop offset="100%" stopColor="#9B7CD8" />
        </radialGradient>
      </defs>
      <ellipse cx="32" cy="56" rx="16" ry="3.5" fill="#2D231E" opacity="0.15" />
      {/* Round teddy ears with soft inner pink */}
      <circle cx="19" cy="18" r="8" fill="#B593F0" stroke="#2D231E" strokeWidth="3" />
      <circle cx="19" cy="18" r="4" fill="#FFBED4" />
      <circle cx="45" cy="18" r="8" fill="#B593F0" stroke="#2D231E" strokeWidth="3" />
      <circle cx="45" cy="18" r="4" fill="#FFBED4" />
      {/* Plushie head */}
      <circle cx="32" cy="34" r="18.5" fill="url(#plushGrad)" stroke="#2D231E" strokeWidth="3.2" />
      {/* Rosy cheeks */}
      <ellipse cx="21.5" cy="37" rx="3.4" ry="2.2" fill="#FF98B5" opacity="0.72" />
      <ellipse cx="42.5" cy="37" rx="3.4" ry="2.2" fill="#FF98B5" opacity="0.72" />
      {/* Shiny button eyes */}
      <circle cx="25.5" cy="30.5" r="2.9" fill="#2D231E" />
      <circle cx="24.6" cy="29.5" r="1" fill="#FFFFFF" />
      <circle cx="38.5" cy="30.5" r="2.9" fill="#2D231E" />
      <circle cx="37.6" cy="29.5" r="1" fill="#FFFFFF" />
      {/* Cozy snout & smile */}
      <ellipse cx="32" cy="38.5" rx="6.8" ry="5" fill="#FFFDF7" stroke="#2D231E" strokeWidth="1.6" />
      <ellipse cx="32" cy="36.5" rx="2.4" ry="1.8" fill="#F4715E" />
      <path d="M29.5 40 Q32 42.5 34.5 40" stroke="#2D231E" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      {/* Cute little neck bow */}
      <path d="M32 51 L25 48 L25 54 Z M32 51 L39 48 L39 54 Z" fill="#FFD44A" stroke="#2D231E" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="32" cy="51" r="2.5" fill="#F4715E" stroke="#2D231E" strokeWidth="1.8" />
    </svg>
  );
}

function CleanupToyArtwork({
  kind,
  className = 'w-14 h-14 sm:w-16 sm:h-16',
}: {
  kind: CleanupToyKind;
  className?: string;
}) {
  if (kind === 'bouncy_ball' || kind === 'ring_toss' || kind === 'soft_plushie') {
    return <ToySvg id={kind} className={className} />;
  }
  if (kind === 'star_block') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse cx="32" cy="56" rx="16" ry="3.5" fill="#2D231E" opacity="0.16" />
        <rect x="11" y="12" width="42" height="40" rx="10" fill="#FFE066" stroke="#2D231E" strokeWidth="3.2" />
        <rect x="16" y="17" width="32" height="30" rx="6" fill="#FFF5C2" stroke="#E0A122" strokeWidth="2" />
        <path
          d="M32 21 L35.2 28 L43 28.8 L37 33.8 L38.8 41.5 L32 37.4 L25.2 41.5 L27 33.8 L21 28.8 L28.8 28 Z"
          fill="#F4715E"
          stroke="#2D231E"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <ellipse cx="32" cy="56" rx="16" ry="3.5" fill="#2D231E" opacity="0.16" />
      <path d="M12 39 C12 29, 24 29, 32 32 C41 34, 49 30, 52 39 C52 48, 42 52, 29 52 C17 52, 12 47, 12 39 Z" fill="#FFD43B" stroke="#2D231E" strokeWidth="3.2" />
      <circle cx="38" cy="24" r="11" fill="#FFD43B" stroke="#2D231E" strokeWidth="3.2" />
      <path d="M48 22 L57 25 L48 29 Z" fill="#F4715E" stroke="#2D231E" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="40.5" cy="21.5" r="2.4" fill="#2D231E" />
      <circle cx="39.8" cy="20.7" r="0.8" fill="#FFFFFF" />
      <path d="M21 38 Q28 43 36 39" fill="none" stroke="#E5A218" strokeWidth="2.6" strokeLinecap="round" />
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
  activePetId = 'pip',
  unlockedFunIds = [],
  activeTrail = '',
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
  onCleanupToyDropped,
  onAccessoryHoverChange,
  onAccessoryDrop,
  onDancePad,
  playSubMode,
  onPlayTabChange,
  onUserInteract,
  onDraggingChange,
  goldHintSegment = null,
  cravedSnackId = null,
  nextBathSmudgeSvg = null,
  danceBeatStep = 0,
  onTapBeatSparkle,
}) => {
  const petFoods = getFoodsForPet(activePetId);
  const petToys = getToysForPet(activePetId);
  const hasSparkleTreats = unlockedFunIds.includes('sparkle_treats');
  const hasDiscoWand = unlockedFunIds.includes('disco_wand');
  const hasRainbowTrail =
    activeTrail === 'rainbow_trail' && unlockedFunIds.includes('rainbow_trail');

  // Active drag state rendered in fixed viewport overlay for silky 60fps pointer drags
  const [dragging, setDragging] = useState<{
    kind:
      | 'food'
      | 'sponge'
      | 'duck'
      | 'wand'
      | 'shape'
      | 'toy'
      | 'cleanup'
      | 'dressup';
    id: string;
    x: number;
    y: number;
    snapped?: boolean;
  } | null>(null);
  const [autoFlight, setAutoFlight] = useState<{
    kind: 'food' | 'sponge' | 'duck' | 'wand' | 'shape' | 'cleanup' | 'dressup';
    id: string;
    x: number;
    y: number;
    rotationDeg: number;
    scale: number;
    cleanupKind?: CleanupToyKind;
  } | null>(null);
  const [wiggleId, setWiggleId] = useState<string | null>(null);
  const [sparklePopId, setSparklePopId] = useState<string | null>(null);
  const [poppedBeatSparkle, setPoppedBeatSparkle] = useState<number | null>(null);
  const [tappedDancePad, setTappedDancePad] = useState<DancePadId | null>(null);

  // Play mode sub-tab + Shape Match + Clean-Up mini-game state
  const [internalPlayTab, setInternalPlayTab] = useState<PlaySubMode>('toys');
  const playTab = playSubMode ?? internalPlayTab;
  const [shapeSetIdx, setShapeSetIdx] = useState(0);
  const [matchedShapes, setMatchedShapes] = useState<string[]>([]);

  const [cleanupRound, setCleanupRound] = useState(0);
  const [cleanupToys, setCleanupToys] = useState<CleanupToyItem[]>(() =>
    createCleanupToys(0)
  );
  const [toyBoxHovered, setToyBoxHovered] = useState(false);
  const [toyBoxLidBounceToken, setToyBoxLidBounceToken] = useState(0);
  const [cleanupConfettiToken, setCleanupConfettiToken] = useState(0);

  const lastScrubAtRef = useRef(0);
  const lastWandTrailAtRef = useRef(0);
  const spongeScrubbedRef = useRef(false);
  const wandTrailedRef = useRef(false);
  const pointerDownMetaRef = useRef<{
    x: number;
    y: number;
    time: number;
    kind: string;
    id: string;
  } | null>(null);
  const actionGuardRef = useRef(createActionDedupGuard(320));
  const draggingRef = useRef<typeof dragging>(null);
  const flightRafRef = useRef<number>(0);
  const cleanupToysRef = useRef(cleanupToys);
  cleanupToysRef.current = cleanupToys;
  const matchedShapesRef = useRef(matchedShapes);
  matchedShapesRef.current = matchedShapes;

  useEffect(() => {
    return () => {
      if (flightRafRef.current) cancelAnimationFrame(flightRafRef.current);
    };
  }, []);

  const launchAutoFlight = (opts: {
    kind: 'food' | 'sponge' | 'duck' | 'wand' | 'shape' | 'cleanup' | 'dressup';
    id: string;
    start: Point2D;
    end: Point2D;
    durationMs?: number;
    arcLiftPx?: number;
    spinTurns?: number;
    cleanupKind?: CleanupToyKind;
    onMidway?: () => void;
    onArrive: () => void;
  }) => {
    if (flightRafRef.current) {
      cancelAnimationFrame(flightRafRef.current);
      flightRafRef.current = 0;
    }
    const duration = opts.durationMs ?? 290;
    const arcLift = opts.arcLiftPx ?? 88;
    const spinTurns = opts.spinTurns ?? 0.25;
    const startTime = performance.now();
    let midwayFired = false;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const sample = computeToyTossArcPoint(
        opts.start,
        opts.end,
        t,
        arcLift,
        spinTurns
      );
      setAutoFlight({
        kind: opts.kind,
        id: opts.id,
        x: sample.x,
        y: sample.y,
        rotationDeg: sample.rotationDeg,
        scale: sample.scale,
        cleanupKind: opts.cleanupKind,
      });

      if (!midwayFired && t >= 0.5) {
        midwayFired = true;
        opts.onMidway?.();
      }

      if (t < 1) {
        flightRafRef.current = requestAnimationFrame(step);
      } else {
        flightRafRef.current = 0;
        setAutoFlight(null);
        opts.onArrive();
      }
    };

    flightRafRef.current = requestAnimationFrame(step);
  };

  const startDrag = (
    next: {
      kind:
        | 'food'
        | 'sponge'
        | 'duck'
        | 'wand'
        | 'shape'
        | 'toy'
        | 'cleanup'
        | 'dressup';
      id: string;
      x: number;
      y: number;
      snapped?: boolean;
    }
  ) => {
    onUserInteract?.();
    onDraggingChange?.(true);
    pointerDownMetaRef.current = {
      x: next.x,
      y: next.y,
      time: performance.now(),
      kind: next.kind,
      id: next.id,
    };
    draggingRef.current = next;
    setDragging(next);
  };

  const stopDrag = () => {
    draggingRef.current = null;
    onDraggingChange?.(false);
    setToyBoxHovered(false);
    setDragging(null);
  };

  const getPointerTapState = (endX: number, endY: number) => {
    const down = pointerDownMetaRef.current;
    const now = performance.now();
    if (!down) {
      return {
        isTap: false,
        start: { x: endX, y: endY },
        durationMs: 0,
        now,
      };
    }
    const durationMs = Math.max(1, now - down.time);
    return {
      isTap: isQuickTapGesture(down.x, down.y, endX, endY, durationMs),
      start: { x: down.x, y: down.y },
      durationMs,
      now,
    };
  };

  const triggerSparklePop = (id: string) => {
    setSparklePopId(id);
    window.setTimeout(() => {
      setSparklePopId((curr) => (curr === id ? null : curr));
    }, 640);
  };

  const handleResetCleanup = () => {
    soundFx.playSparkleChime();
    const nextRound = cleanupRound + 1;
    setCleanupRound(nextRound);
    setCleanupToys(createCleanupToys(nextRound));
    setToyBoxHovered(false);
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

  // === FEED DRAG + QUICK TAP HANDLERS ===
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
    if (!draggingRef.current || draggingRef.current.kind !== 'food') return;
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
    if (!draggingRef.current || draggingRef.current.kind !== 'food') return;
    const pipRect = getPipRect();
    const droppedOnPip = isPointInsideRect(e.clientX, e.clientY, pipRect, 32);
    const { isTap, start, now } = getPointerTapState(e.clientX, e.clientY);
    stopDrag();
    onFoodHoverChange(false);

    if (droppedOnPip) {
      if (!actionGuardRef.current.tryAcquire(`food:${snack.id}`, now)) return;
      onFeedDrop(snack, e.clientX, e.clientY);
      return;
    }

    if (isTap) {
      if (!actionGuardRef.current.tryAcquire(`food:${snack.id}`, now)) return;
      const targetX = pipRect
        ? pipRect.left + pipRect.width * 0.5
        : window.innerWidth * 0.5;
      const targetY = pipRect
        ? pipRect.top + pipRect.height * 0.5
        : window.innerHeight * 0.45;
      onFoodHoverChange(true);
      launchAutoFlight({
        kind: 'food',
        id: snack.id,
        start,
        end: { x: targetX, y: targetY },
        durationMs: 280,
        arcLiftPx: 92,
        spinTurns: 0.18,
        onArrive: () => {
          onFoodHoverChange(false);
          onFeedDrop(snack, targetX, targetY);
        },
      });
      return;
    }

    triggerWiggle(snack.id);
  };

  // === BATH SPONGE, BUBBLE WAND & DUCK HANDLERS (TAP + DRAG) ===
  const handleSpongeDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    soundFx.playPop(1.05);
    spongeScrubbedRef.current = false;
    startDrag({ kind: 'sponge', id: 'sponge', x: e.clientX, y: e.clientY });
  };

  const handleSpongeMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current || draggingRef.current.kind !== 'sponge') return;
    setDragging((prev) =>
      prev ? { ...prev, x: e.clientX, y: e.clientY } : null
    );

    const rect = getPipRect();
    if (rect && isPointInsideRect(e.clientX, e.clientY, rect, 12)) {
      const now = performance.now();
      if (now - lastScrubAtRef.current >= 75) {
        lastScrubAtRef.current = now;
        spongeScrubbedRef.current = true;
        const normX = Math.max(0.15, Math.min(0.85, (e.clientX - rect.left) / rect.width));
        const normY = Math.max(0.18, Math.min(0.85, (e.clientY - rect.top) / rect.height));
        onSpongeScrub(normX * 400, normY * 410, e.clientX, e.clientY);
      }
    }
  };

  const handleSpongeUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current || draggingRef.current.kind !== 'sponge') return;
    const rect = getPipRect();
    const { isTap, start, now } = getPointerTapState(e.clientX, e.clientY);
    const alreadyScrubbed = spongeScrubbedRef.current;
    stopDrag();

    if (isTap && !alreadyScrubbed) {
      if (!actionGuardRef.current.tryAcquire('bath:sponge', now)) return;
      const svgX = nextBathSmudgeSvg ? nextBathSmudgeSvg.x : 200;
      const svgY = nextBathSmudgeSvg ? nextBathSmudgeSvg.y : 245;
      const targetX = rect
        ? rect.left + (svgX / 400) * rect.width
        : window.innerWidth * 0.5;
      const targetY = rect
        ? rect.top + (svgY / 410) * rect.height
        : window.innerHeight * 0.48;
      launchAutoFlight({
        kind: 'sponge',
        id: 'sponge',
        start,
        end: { x: targetX, y: targetY },
        durationMs: 290,
        arcLiftPx: 75,
        spinTurns: 0.12,
        onArrive: () => {
          onSpongeScrub(svgX, svgY, targetX, targetY);
        },
      });
      return;
    }

    if (!alreadyScrubbed && rect && isPointInsideRect(e.clientX, e.clientY, rect, 18)) {
      if (!actionGuardRef.current.tryAcquire('bath:sponge', now)) return;
      const normX = Math.max(0.2, Math.min(0.8, (e.clientX - rect.left) / rect.width));
      const normY = Math.max(0.22, Math.min(0.8, (e.clientY - rect.top) / rect.height));
      onSpongeScrub(normX * 400, normY * 410, e.clientX, e.clientY);
    }
  };

  const handleWandDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    soundFx.playWandShimmer();
    lastWandTrailAtRef.current = performance.now();
    wandTrailedRef.current = false;
    startDrag({ kind: 'wand', id: 'wand', x: e.clientX, y: e.clientY });
  };

  const handleWandMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current || draggingRef.current.kind !== 'wand') return;
    setDragging((prev) =>
      prev ? { ...prev, x: e.clientX, y: e.clientY } : null
    );
    const down = pointerDownMetaRef.current;
    const movedEnough =
      !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 16;
    const now = performance.now();
    if (movedEnough && now - lastWandTrailAtRef.current >= 140) {
      lastWandTrailAtRef.current = now;
      wandTrailedRef.current = true;
      onWandBubbleTrail(e.clientX, e.clientY);
    }
  };

  const handleWandUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current || draggingRef.current.kind !== 'wand') return;
    const { isTap, start, now } = getPointerTapState(e.clientX, e.clientY);
    const alreadyTrailed = wandTrailedRef.current;
    stopDrag();

    if (isTap && !alreadyTrailed) {
      if (!actionGuardRef.current.tryAcquire('bath:wand', now)) return;
      const rect = getPipRect();
      const targetX = rect
        ? rect.left + rect.width * 0.56
        : window.innerWidth * 0.54;
      const targetY = rect
        ? Math.max(120, rect.top + rect.height * 0.25)
        : window.innerHeight * 0.34;
      launchAutoFlight({
        kind: 'wand',
        id: 'wand',
        start,
        end: { x: targetX, y: targetY },
        durationMs: 300,
        arcLiftPx: 85,
        spinTurns: 0.2,
        onMidway: () => {
          onWandBubbleTrail((start.x + targetX) / 2, Math.max(120, targetY + 24));
        },
        onArrive: () => {
          onWandBubbleTrail(targetX, targetY);
        },
      });
      return;
    }

    if (!alreadyTrailed) {
      if (!actionGuardRef.current.tryAcquire('bath:wand', now)) return;
      onWandBubbleTrail(e.clientX, Math.max(110, e.clientY - 40));
    }
  };

  const handleDuckDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    soundFx.playSqueak();
    startDrag({ kind: 'duck', id: 'duck', x: e.clientX, y: e.clientY });
  };

  const handleDuckMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current || draggingRef.current.kind !== 'duck') return;
    setDragging((prev) =>
      prev ? { ...prev, x: e.clientX, y: e.clientY } : null
    );
  };

  const handleDuckUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current || draggingRef.current.kind !== 'duck') return;
    const pipRect = getPipRect();
    const onPip = isPointInsideRect(e.clientX, e.clientY, pipRect, 48);
    const { isTap, start, now } = getPointerTapState(e.clientX, e.clientY);
    stopDrag();

    if (onPip) {
      if (!actionGuardRef.current.tryAcquire('bath:duck', now)) return;
      onDuckSplash(e.clientX, e.clientY);
      return;
    }

    if (isTap) {
      if (!actionGuardRef.current.tryAcquire('bath:duck', now)) return;
      const targetX = pipRect
        ? pipRect.left + pipRect.width * 0.62
        : window.innerWidth * 0.56;
      const targetY = pipRect
        ? pipRect.top + pipRect.height * 0.6
        : window.innerHeight * 0.5;
      launchAutoFlight({
        kind: 'duck',
        id: 'duck',
        start,
        end: { x: targetX, y: targetY },
        durationMs: 260,
        arcLiftPx: 88,
        spinTurns: 0.15,
        onArrive: () => {
          onDuckSplash(targetX, targetY);
        },
      });
      return;
    }

    triggerWiggle('duck');
  };

  // === PLAY MODE: SHAPE MATCH HANDLERS (TAP + DRAG) ===
  const currentShapes = SHAPE_SETS[shapeSetIdx % SHAPE_SETS.length];

  const completeShapeMatch = (shape: ShapeItem, fxX: number, fxY: number) => {
    if (matchedShapesRef.current.includes(shape.id)) return;
    const nextMatched = [...matchedShapesRef.current, shape.id];
    const allDone = nextMatched.length >= currentShapes.length;
    setMatchedShapes(nextMatched);
    onShapeMatch(shape.label, allDone, fxX, fxY);

    if (allDone) {
      window.setTimeout(() => {
        setMatchedShapes([]);
        setShapeSetIdx((idx) => (idx + 1) % SHAPE_SETS.length);
      }, 950);
    }
  };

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
    if (!draggingRef.current || draggingRef.current.kind !== 'shape') return;
    setDragging((prev) =>
      prev ? { ...prev, x: e.clientX, y: e.clientY } : null
    );
  };

  const handleShapeUp = (
    shape: ShapeItem,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (!draggingRef.current || draggingRef.current.kind !== 'shape') return;
    const { isTap, start, now } = getPointerTapState(e.clientX, e.clientY);
    stopDrag();

    const targetEl = document.querySelector(
      `[data-testid="shape-target-${shape.id}"]`
    );
    const targetRect = targetEl ? targetEl.getBoundingClientRect() : null;

    if (isPointInsideRect(e.clientX, e.clientY, targetRect, 34)) {
      if (!actionGuardRef.current.tryAcquire(`shape:${shape.id}`, now)) return;
      completeShapeMatch(shape, e.clientX, e.clientY);
      return;
    }

    if (isTap && targetRect) {
      if (!actionGuardRef.current.tryAcquire(`shape:${shape.id}`, now)) return;
      const targetX = targetRect.left + targetRect.width / 2;
      const targetY = targetRect.top + targetRect.height / 2;
      launchAutoFlight({
        kind: 'shape',
        id: shape.id,
        start,
        end: { x: targetX, y: targetY },
        durationMs: 280,
        arcLiftPx: 80,
        spinTurns: 0.4,
        onArrive: () => {
          completeShapeMatch(shape, targetX, targetY);
        },
      });
      return;
    }

    triggerWiggle(`shape-${shape.id}`);
  };

  // === PLAY MODE: SILLY TOY HANDLERS (TAP, FLICK TOSS & DRAG) ===
  const handleToyDown = (
    toy: SillyToyItem,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    soundFx.playSoftClick();
    triggerSparklePop(`toy-${toy.id}`);
    startDrag({ kind: 'toy', id: toy.id, x: e.clientX, y: e.clientY });
  };

  const handleToyMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current || draggingRef.current.kind !== 'toy') return;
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
    if (!draggingRef.current || draggingRef.current.kind !== 'toy') return;
    const pipRect = getPipRect();
    const hoopEl = document.querySelector('[data-testid="play-toy-hoop"]');
    const hit =
      isPointInsideRect(e.clientX, e.clientY, pipRect, 34) ||
      isPointInsideRect(
        e.clientX,
        e.clientY,
        hoopEl ? hoopEl.getBoundingClientRect() : null,
        34
      );
    const { isTap, start, durationMs, now } = getPointerTapState(
      e.clientX,
      e.clientY
    );
    const pipCenter = pipRect
      ? {
          x: pipRect.left + pipRect.width * 0.5,
          y: pipRect.top + pipRect.height * 0.48,
        }
      : { x: window.innerWidth * 0.5, y: window.innerHeight * 0.45 };
    const isFlick = isFlickTowardTarget(
      start,
      { x: e.clientX, y: e.clientY },
      durationMs,
      pipCenter
    );
    stopDrag();
    onToyHoverChange(false);

    if (hit || isTap || isFlick) {
      if (!actionGuardRef.current.tryAcquire(`toy:${toy.id}`, now)) return;
      triggerSparklePop(`toy-${toy.id}`);
      const launchOrigin: Point2D | undefined =
        isTap || isFlick
          ? { x: isTap ? start.x : e.clientX, y: isTap ? start.y : e.clientY }
          : undefined;
      onToyDrop(
        toy,
        hit ? e.clientX : pipCenter.x,
        hit ? e.clientY : pipCenter.y,
        launchOrigin
      );
    } else {
      triggerWiggle(`toy-${toy.id}`);
    }
  };

  // === PLAY MODE: CLEAN-UP THE TOYS HANDLERS (QUICK TAP + 72px MAGNETIC SNAP) ===
  const getToyBoxRect = () => {
    const el = document.querySelector('[data-testid="cleanup-toy-box"]');
    return el ? el.getBoundingClientRect() : null;
  };

  const commitCleanupToyDrop = (
    toy: CleanupToyItem,
    cx: number,
    cy: number
  ) => {
    const current = cleanupToysRef.current;
    const targetToy = current.find((t) => t.id === toy.id);
    if (!targetToy || targetToy.cleaned) return;
    const res = markCleanupToyCleaned(current, toy.id);
    setCleanupToys(res.nextToys);
    setToyBoxLidBounceToken((t) => t + 1);
    if (res.completed) {
      setCleanupConfettiToken((t) => t + 1);
    }
    onCleanupToyDropped?.(toy.label, res.completed, res.coinReward, cx, cy);
  };

  const handleCleanupDown = (
    toy: CleanupToyItem,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (toy.cleaned) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    soundFx.playSoftClick();
    startDrag({
      kind: 'cleanup',
      id: toy.id,
      x: e.clientX,
      y: e.clientY,
      snapped: false,
    });
  };

  const handleCleanupMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current || draggingRef.current.kind !== 'cleanup') return;
    const boxRect = getToyBoxRect();
    const magnetic = getMagneticToyPosition(
      { x: e.clientX, y: e.clientY },
      boxRect,
      CLEANUP_SNAP_RADIUS_PX
    );
    setToyBoxHovered(magnetic.snapped);
    setDragging((prev) =>
      prev
        ? { ...prev, x: magnetic.x, y: magnetic.y, snapped: magnetic.snapped }
        : null
    );
  };

  const handleCleanupUp = (
    toy: CleanupToyItem,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (!draggingRef.current || draggingRef.current.kind !== 'cleanup') return;
    const boxRect = getToyBoxRect();
    const snapped = isWithinToyBoxSnap(
      { x: e.clientX, y: e.clientY },
      boxRect,
      CLEANUP_SNAP_RADIUS_PX
    );
    const { isTap, start, now } = getPointerTapState(e.clientX, e.clientY);
    stopDrag();

    const cx = boxRect ? boxRect.left + boxRect.width / 2 : e.clientX;
    const cy = boxRect ? boxRect.top + boxRect.height * 0.3 : e.clientY;

    if (snapped) {
      if (!actionGuardRef.current.tryAcquire(`cleanup:${toy.id}`, now)) return;
      commitCleanupToyDrop(toy, cx, cy);
      return;
    }

    if (isTap && boxRect) {
      if (!actionGuardRef.current.tryAcquire(`cleanup:${toy.id}`, now)) return;
      launchAutoFlight({
        kind: 'cleanup',
        id: toy.id,
        cleanupKind: toy.kind,
        start,
        end: { x: cx, y: cy },
        durationMs: 300,
        arcLiftPx: 96,
        spinTurns: 0.45,
        onArrive: () => {
          commitCleanupToyDrop(toy, cx, cy);
        },
      });
      return;
    }

    triggerWiggle(`cleanup-${toy.id}`);
  };

  // === PLAY MODE: HAT, WINGS & WAND DRESS-UP HANDLERS (TAP + DRAG) ===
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
    if (!draggingRef.current || draggingRef.current.kind !== 'dressup') return;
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
    if (!draggingRef.current || draggingRef.current.kind !== 'dressup') return;
    const pipRect = getPipRect();
    const hit = isPointInsideRect(e.clientX, e.clientY, pipRect, 36);
    const { isTap, start, now } = getPointerTapState(e.clientX, e.clientY);
    stopDrag();
    onAccessoryHoverChange(false);

    if (hit) {
      if (!actionGuardRef.current.tryAcquire(`dressup:${item.id}`, now)) return;
      onAccessoryDrop(item, e.clientX, e.clientY);
      return;
    }

    if (isTap) {
      if (!actionGuardRef.current.tryAcquire(`dressup:${item.id}`, now)) return;
      const targetX = pipRect
        ? pipRect.left + pipRect.width * 0.5
        : window.innerWidth * 0.5;
      const targetY = pipRect
        ? pipRect.top +
          pipRect.height * (item.slot === 'head' || item.slot === 'eyes' ? 0.28 : 0.54)
        : window.innerHeight * 0.38;
      onAccessoryHoverChange(true);
      launchAutoFlight({
        kind: 'dressup',
        id: item.id,
        start,
        end: { x: targetX, y: targetY },
        durationMs: 280,
        arcLiftPx: 92,
        spinTurns: 0.22,
        onArrive: () => {
          onAccessoryHoverChange(false);
          onAccessoryDrop(item, targetX, targetY);
        },
      });
      return;
    }

    triggerWiggle(`dressup-${item.id}`);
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
          className="fixed left-3 sm:left-10 top-[24%] -translate-y-1/2 z-20 pointer-events-none flex flex-col items-center animate-float-gentle"
        >
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full border-[5px] border-dashed border-[#F5B83D] bg-[#FFF4C2]/45 shadow-md flex items-center justify-center">
            <span className="font-display text-xs sm:text-sm font-bold text-[#2D231E]">
              Hoop!
            </span>
          </div>
        </div>
      )}

      {/* CLEAN-UP THE TOYS PLAYFIELD: SCATTERED TOYS + OPEN TOY BOX TARGET */}
      {activeMode === 'play' && playTab === 'cleanup' && (
        <div
          data-testid="cleanup-playfield"
          className="fixed inset-0 z-25 pointer-events-none"
        >
          {/* Scattered Toys across safe non-HUD coordinates */}
          {cleanupToys.map((toy) => {
            if (toy.cleaned) return null;
            const isDragged =
              dragging?.kind === 'cleanup' && dragging.id === toy.id;
            return (
              <button
                key={toy.id}
                type="button"
                data-testid={`cleanup-toy-${toy.id}`}
                aria-label={`Drag ${toy.label} into the Toy Box`}
                onPointerDown={(e) => handleCleanupDown(toy, e)}
                onPointerMove={handleCleanupMove}
                onPointerUp={(e) => handleCleanupUp(toy, e)}
                onPointerCancel={stopDrag}
                style={{
                  left: `${toy.xPct}%`,
                  top: `${toy.yPct}%`,
                  transform: `translate(-50%, -50%) rotate(${toy.rotation}deg)`,
                }}
                className={`pointer-events-auto touch-none select-none fixed w-20 h-20 sm:w-24 sm:h-24 rounded-3xl flex items-center justify-center bg-[#FFFDF7]/65 hover:bg-[#FFFDF7]/90 border-2 border-[#2D231E]/35 shadow-[0_6px_14px_rgba(45,35,30,0.18)] cursor-grab active:cursor-grabbing active:scale-110 transition-all duration-150 ${
                  isDragged ? 'opacity-25 scale-90' : 'opacity-100'
                } ${wiggleId === `cleanup-${toy.id}` ? 'animate-snap-wiggle' : ''}`}
              >
                <CleanupToyArtwork
                  kind={toy.kind}
                  className="w-16 h-16 sm:w-18 sm:h-18 drop-shadow-sm"
                />
              </button>
            );
          })}

          {/* Cute Open Toy Box Target (72px magnetic snap radius + tap-to-box + subtle gold hint outline) */}
          <div
            data-testid="cleanup-toy-box"
            data-hovered={toyBoxHovered ? 'true' : 'false'}
            className={`pointer-events-none fixed right-[4%] sm:right-[9%] top-[48%] -translate-y-1/2 flex flex-col items-center rounded-3xl p-1 transition-transform duration-200 ${
              toyBoxHovered ? 'scale-110' : 'scale-100'
            } ${
              goldHintSegment === 'play_cleanup' ? 'animate-gold-hint-outline' : ''
            }`}
          >
            {cleanupConfettiToken > 0 &&
              cleanupToys.every((t) => t.cleaned) && (
                <div
                  key={`confetti-${cleanupConfettiToken}`}
                  aria-hidden="true"
                  data-testid="cleanup-confetti-burst"
                  className="pointer-events-none absolute -top-10 inset-x-0 flex items-center justify-center gap-2 animate-sparkle-pop"
                >
                  <span className="text-xl text-[#F4715E]">★</span>
                  <span className="text-2xl text-[#FFD44A] -mt-3">✦</span>
                  <span className="text-xl text-[#58C472]">★</span>
                  <span className="text-xl text-[#38B6D8]">✦</span>
                </div>
              )}
            {toyBoxLidBounceToken > 0 && (
              <span
                key={`catch-${toyBoxLidBounceToken}`}
                aria-hidden="true"
                className="pointer-events-none absolute -top-5 text-lg font-black text-[#FFE066] drop-shadow-[0_1px_2px_rgba(45,35,30,0.7)] animate-sparkle-pop"
              >
                ✦ ★ ✦
              </span>
            )}
            <svg
              viewBox="0 0 128 112"
              className={`w-28 h-24 sm:w-36 sm:h-32 drop-shadow-[0_8px_12px_rgba(45,35,30,0.28)] ${
                toyBoxHovered
                  ? 'drop-shadow-[0_0_18px_rgba(88,196,114,0.85)]'
                  : ''
              }`}
              aria-hidden="true"
            >
              {/* Open Toy Box Lid (bounces on catch, tilts wider on magnetic snap) */}
              <g
                key={`lid-${toyBoxLidBounceToken}`}
                style={{ transformOrigin: '20px 38px' }}
                className={
                  toyBoxLidBounceToken > 0 ? 'animate-toy-lid-bounce' : ''
                }
              >
                <g transform={toyBoxHovered ? 'rotate(-16 20 38)' : 'rotate(-6 20 38)'}>
                  <rect
                    x="14"
                    y="16"
                    width="100"
                    height="18"
                    rx="7"
                    fill="#F4715E"
                    stroke="#2D231E"
                    strokeWidth="3.5"
                  />
                  <path
                    d="M24 23 H104"
                    stroke="#FFAE9E"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </g>
              </g>
              {/* Dark interior rim */}
              <rect
                x="18"
                y="34"
                width="92"
                height="14"
                rx="4"
                fill="#5A3924"
                stroke="#2D231E"
                strokeWidth="3"
              />
              {/* Main wooden chest body */}
              <rect
                x="14"
                y="42"
                width="100"
                height="60"
                rx="14"
                fill="#F5B83D"
                stroke="#2D231E"
                strokeWidth="3.8"
              />
              {/* Decorative front panel & star badge */}
              <rect
                x="24"
                y="52"
                width="80"
                height="40"
                rx="9"
                fill="#FFF4CC"
                stroke="#C9831B"
                strokeWidth="2.4"
              />
              <path
                d="M64 58 L68 67 L78 68 L70.5 74.5 L72.5 84 L64 79 L55.5 84 L57.5 74.5 L50 68 L60 67 Z"
                fill="#58C472"
                stroke="#2D231E"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
            </svg>
            <span className="mt-0.5 px-3 py-0.5 rounded-full bg-[#FFFDF7]/95 border-2 border-[#2D231E] font-display text-xs sm:text-sm font-extrabold text-[#2D231E] shadow-sm">
              Toy Box
            </span>
          </div>
        </div>
      )}

      {/* MODE-SPECIFIC INTERACTIVE TRAY SITTING CLEANLY ABOVE THE 4-BUTTON DOCK */}
      <div className="pointer-events-auto flex flex-col items-center gap-1.5">
        {/* === FEED MODE (5 BIG DRAGGABLE FOOD ITEMS INCLUDING RAINBOW ICE CREAM) === */}
        {activeMode === 'feed' && (
          <div
            data-testid="feed-tray"
            role="region"
            aria-label="Tap or drag food to pet"
            className={`flex flex-wrap items-center justify-center max-w-[96vw] gap-1.5 sm:gap-2.5 px-2.5 sm:px-3.5 py-2 rounded-3xl bg-[#FFFDF7]/95 border-[2.5px] border-[#2D231E] shadow-[0_5px_0_rgba(45,35,30,0.22)] animate-pop-in ${
              goldHintSegment === 'feed' ? 'animate-gold-hint-outline' : ''
            }`}
          >
            {petFoods.map((snack) => {
              const shortLabel =
                snack.id === 'berry_cupcake'
                  ? 'Cupcake'
                  : snack.id === 'honey_waffle'
                    ? 'Waffle'
                    : snack.id === 'rainbow_apple'
                      ? 'Apple'
                      : snack.id === 'rainbow_ice_cream'
                        ? 'Ice Cream'
                        : snack.id === 'warm_milk'
                          ? 'Warm Milk'
                          : snack.id === 'crunchy_carrot'
                            ? 'Carrot'
                            : snack.id === 'clover_cookie'
                              ? 'Clover'
                              : snack.id === 'bone_biscuit'
                                ? 'Bone'
                                : snack.id === 'pup_cup'
                                  ? 'Pup Cup'
                                  : snack.id === 'star_apple'
                                    ? 'Star Apple'
                                    : snack.id === 'rainbow_cupcake'
                                      ? 'Rainbow'
                                      : snack.id === 'fish_cracker'
                                        ? 'Fishy'
                                        : snack.id === 'berry_kelp'
                                          ? 'Kelp'
                                          : snack.name;
              const isDragged =
                dragging?.kind === 'food' && dragging.id === snack.id;
              const isCraved = cravedSnackId === snack.id;
              return (
                <button
                  key={snack.id}
                  type="button"
                  data-testid={`food-item-${snack.id}`}
                  data-craved={isCraved ? 'true' : 'false'}
                  aria-label={`Tap or drag ${shortLabel} to pet`}
                  onPointerDown={(e) => handleFoodPointerDown(snack, e)}
                  onPointerMove={handleFoodPointerMove}
                  onPointerUp={(e) => handleFoodPointerUp(snack, e)}
                  onPointerCancel={() => {
                    stopDrag();
                    onFoodHoverChange(false);
                  }}
                  className={`relative touch-none select-none flex flex-col items-center justify-center px-2 sm:px-3.5 py-1.5 rounded-2xl border-2 border-[#2D231E] shadow-[0_3px_0_#2D231E] cursor-grab active:cursor-grabbing transition-opacity ${
                    snack.id === 'rainbow_ice_cream'
                      ? 'bg-[#FFF0F6] hover:bg-[#FFE3EE]'
                      : isCraved
                        ? 'bg-[#FFF6D1] hover:bg-[#FFECAA] ring-4 ring-[#FFD44A]/80 animate-gold-hint-outline'
                        : hasSparkleTreats
                          ? 'bg-[#FFF8DF] hover:bg-[#FFEFBD] ring-2 ring-[#FFD44A]/55'
                          : 'bg-[#FAF2E3] hover:bg-[#F5E4C8]'
                  } ${isDragged ? 'opacity-30' : 'opacity-100'} ${
                    wiggleId === snack.id ? 'animate-snap-wiggle' : ''
                  }`}
                >
                  {(hasSparkleTreats || isCraved) && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-1.5 -right-1 text-[12px] font-black text-[#E89B1C]"
                    >
                      {isCraved ? '★' : '✦'}
                    </span>
                  )}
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
            {/* 1. Tap or Draggable Soap Sponge */}
            <button
              type="button"
              data-testid="bath-sponge"
              aria-label="Tap or drag Soap Sponge across pet to scrub"
              onPointerDown={handleSpongeDown}
              onPointerMove={handleSpongeMove}
              onPointerUp={handleSpongeUp}
              onPointerCancel={stopDrag}
              className={`touch-none select-none flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-2xl bg-[#FFF4C2] border-[2.5px] border-[#2D231E] shadow-[0_3px_0_#2D231E] cursor-grab active:cursor-grabbing transition-opacity ${
                dragging?.kind === 'sponge' ? 'opacity-35' : 'opacity-100'
              } ${goldHintSegment === 'bath_scrub' ? 'animate-gold-hint-outline' : ''}`}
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
              } ${goldHintSegment === 'bath_rinse' ? 'animate-gold-hint-outline' : ''}`}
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
              className={`relative touch-none select-none flex flex-col items-center justify-center px-2.5 sm:px-3 py-1.5 rounded-2xl border-[2.5px] border-[#2D231E] shadow-[0_3px_0_#2D231E] cursor-grab active:cursor-grabbing transition-opacity ${
                hasDiscoWand
                  ? 'bg-gradient-to-br from-[#FFE8F6] via-[#E8F8FF] to-[#FFF6CC] ring-2 ring-[#38B6D8]/70'
                  : 'bg-[#F4ECFF]'
              } ${
                dragging?.kind === 'wand' ? 'opacity-35' : 'opacity-100'
              }`}
            >
              {hasDiscoWand && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-1.5 -right-1 text-[11px] font-black text-[#38B6D8]"
                >
                  ✦
                </span>
              )}
              <svg viewBox="0 0 48 44" className="w-9 h-8 sm:w-10 sm:h-9" aria-hidden="true">
                <path d="M10 38 L24 22" stroke="#9D7DE0" strokeWidth="5.5" strokeLinecap="round" />
                <path d="M10 38 L24 22" stroke="#2D231E" strokeWidth="2" strokeLinecap="round" />
                <circle cx="31" cy="15" r="10.5" fill="#E3F7FC" fillOpacity="0.8" stroke="#FF8DA1" strokeWidth="3.5" />
                <circle cx="31" cy="15" r="10.5" fill="none" stroke="#2D231E" strokeWidth="1.6" />
                <ellipse cx="28" cy="11" rx="3" ry="1.8" transform="rotate(-25 28 11)" fill="#FFFFFF" />
                <circle cx="42" cy="8" r="3" fill="#B8F0FF" stroke="#2D231E" strokeWidth="1.3" />
              </svg>
              <span className="font-display text-[11px] font-bold text-[#2D231E] whitespace-nowrap">
                {hasDiscoWand ? 'Disco Wand' : 'Bubbles'}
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
              <button
                type="button"
                data-testid="play-tab-cleanup"
                onClick={() => selectPlayTab('cleanup')}
                aria-label="Clean Up the Toys game"
                className={`flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-xl font-display text-xs sm:text-sm font-bold border-2 cursor-pointer transition-colors ${
                  playTab === 'cleanup'
                    ? 'bg-[#58C472] text-[#FFFDF7] border-[#2D231E]'
                    : 'bg-[#FAF2E3] text-[#5C493E] border-transparent hover:border-[#D8CBB8]'
                }`}
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                  <rect x="3" y="9" width="18" height="11" rx="2.5" fill="#F5B83D" stroke="#2D231E" strokeWidth="1.8" />
                  <path d="M2 9 L6 5 H18 L22 9 Z" fill="#F4715E" stroke="#2D231E" strokeWidth="1.8" strokeLinejoin="round" />
                </svg>
                <span>Clean Up</span>
              </button>
            </div>

            {/* Active Play Sub-Game Tray */}
            <div
              className={`flex flex-wrap items-center justify-center max-w-[96vw] gap-2 sm:gap-3 px-3 py-2 rounded-3xl bg-[#FFFDF7]/95 border-[2.5px] border-[#2D231E] shadow-[0_5px_0_rgba(45,35,30,0.22)] ${
                goldHintSegment === 'play_toys' ||
                goldHintSegment === 'play_shapes' ||
                goldHintSegment === 'play_dressup'
                  ? 'animate-gold-hint-outline'
                  : ''
              }`}
            >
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
                petToys.map((toy) => {
                  const isDragged =
                    dragging?.kind === 'toy' && dragging.id === toy.id;
                  const showSparkle = sparklePopId === `toy-${toy.id}`;
                  return (
                    <button
                      key={toy.id}
                      type="button"
                      data-testid={`toy-drag-${toy.id}`}
                      aria-label={`Drag ${toy.name} onto pet`}
                      onPointerDown={(e) => handleToyDown(toy, e)}
                      onPointerMove={handleToyMove}
                      onPointerUp={(e) => handleToyUp(toy, e)}
                      onPointerCancel={() => {
                        stopDrag();
                        onToyHoverChange(false);
                      }}
                      className={`relative touch-none select-none flex flex-col items-center justify-center px-3 sm:px-4 py-1.5 rounded-2xl bg-[#FAF2E3] border-2 border-[#2D231E] shadow-[0_3px_0_#2D231E] hover:bg-[#F5E4C8] hover:-translate-y-0.5 active:scale-95 cursor-grab active:cursor-grabbing transition-all ${
                        isDragged ? 'opacity-30 scale-95' : 'opacity-100'
                      } ${wiggleId === `toy-${toy.id}` ? 'animate-snap-wiggle' : ''}`}
                    >
                      {showSparkle && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-2.5 right-1 text-sm font-black text-[#FFD44A] drop-shadow-[0_1px_1px_rgba(45,35,30,0.6)] animate-sparkle-pop"
                        >
                          ✦
                        </span>
                      )}
                      <ToySvg id={toy.id} />
                      <span className="font-display text-xs sm:text-sm font-bold text-[#2D231E] whitespace-nowrap">
                        {toy.name}
                      </span>
                    </button>
                  );
                })}

              {playTab === 'cleanup' && (() => {
                const cleanedCount = cleanupToys.filter((t) => t.cleaned).length;
                const allCleaned = cleanedCount >= cleanupToys.length;
                if (allCleaned) {
                  return (
                    <div
                      data-testid="cleanup-complete-banner"
                      className="flex items-center gap-3 px-2 py-0.5 animate-pop-in"
                    >
                      <span className="font-display text-sm sm:text-base font-extrabold text-[#1F7A72]">
                        All tidy! +15 Coins!
                      </span>
                      <button
                        type="button"
                        data-testid="cleanup-play-again"
                        onClick={handleResetCleanup}
                        className="min-h-[42px] px-4 py-1.5 rounded-2xl bg-[#58C472] hover:bg-[#49B563] text-[#FFFDF7] border-2 border-[#2D231E] shadow-[0_3px_0_#2D231E] active:translate-y-[2px] font-display text-sm font-extrabold cursor-pointer transition-colors"
                      >
                        Play Again!
                      </button>
                    </div>
                  );
                }
                return (
                  <div
                    data-testid="cleanup-progress-bar"
                    className="flex items-center gap-2.5 px-2 py-1"
                  >
                    <span className="font-display text-xs sm:text-sm font-extrabold text-[#2D231E]">
                      Put toys in the Toy Box!
                    </span>
                    <div className="flex items-center gap-1">
                      {cleanupToys.map((t) => (
                        <span
                          key={t.id}
                          className={`w-4 h-4 rounded-full border-2 border-[#2D231E] transition-transform duration-200 ${
                            t.cleaned
                              ? 'bg-[#58C472] scale-110'
                              : 'bg-[#EDE4D3] scale-95'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-display text-xs sm:text-sm font-extrabold text-[#5C493E] tabular-nums">
                      {cleanedCount}/{cleanupToys.length}
                    </span>
                  </div>
                );
              })()}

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
                        setTappedDancePad(pad.id);
                        window.setTimeout(() => {
                          setTappedDancePad((curr) => (curr === pad.id ? null : curr));
                        }, 360);
                        const rect = e.currentTarget.getBoundingClientRect();
                        const cx =
                          e.clientX > 0 ? e.clientX : rect.left + rect.width / 2;
                        const cy =
                          e.clientY > 0 ? e.clientY : rect.top + rect.height / 2;
                        onDancePad(pad.id, cx, cy);
                      }}
                      className={`select-none flex flex-col items-center justify-center min-w-[82px] sm:min-w-[104px] min-h-[56px] py-2 px-3 rounded-[22px] border-[2.5px] border-[#2D231E] shadow-[0_4px_0_#2D231E] active:translate-y-[3px] active:scale-95 active:shadow-[0_1px_0_#2D231E] cursor-pointer transition-transform ${pad.bg} ${
                        tappedDancePad === pad.id ? 'animate-tactile-squish' : ''
                      }`}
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

      {/* DANCE PARTY TAPPABLE BEAT SPARKLES & FLOATING CONFETTI NOTES (Non-HUD stage edges) */}
      {activeMode === 'play' && playTab === 'dance' && (
        <div
          data-testid="dance-party-beat-sparkles"
          className="pointer-events-none fixed inset-0 z-20"
        >
          {/* Subtle decorative music notes pulsing on beat */}
          <span
            aria-hidden="true"
            className="hidden sm:block absolute left-[24%] top-[22%] font-display text-2xl font-extrabold text-[#F5B83D] drop-shadow-[0_2px_0_#2D231E] transition-transform duration-200"
            style={{
              transform: danceBeatStep % 2 === 0 ? 'translateY(-6px) rotate(-10deg) scale(1.12)' : 'translateY(2px) rotate(6deg) scale(0.95)',
            }}
          >
            ♪
          </span>
          <span
            aria-hidden="true"
            className="hidden sm:block absolute right-[24%] top-[20%] font-display text-2xl font-extrabold text-[#FF7EB6] drop-shadow-[0_2px_0_#2D231E] transition-transform duration-200"
            style={{
              transform: danceBeatStep % 2 === 1 ? 'translateY(-6px) rotate(10deg) scale(1.12)' : 'translateY(2px) rotate(-6deg) scale(0.95)',
            }}
          >
            ♫
          </span>

          {(
            [
              {
                idx: 0,
                posClass: 'left-[22%] sm:left-[26%] top-[43%] sm:top-[44%]',
                bg: '#FFE066',
                accent: '#F4715E',
                label: 'Pop left beat sparkle',
              },
              {
                idx: 1,
                posClass: 'right-[22%] sm:right-[26%] top-[43%] sm:top-[44%]',
                bg: '#8AE3D4',
                accent: '#7E6BC4',
                label: 'Pop right beat sparkle',
              },
              {
                idx: 2,
                posClass:
                  'left-1/2 -translate-x-1/2 top-[17%] lg:left-[31%] lg:translate-x-0 lg:top-[26%]',
                bg: '#FFD8EB',
                accent: '#F5B83D',
                label: 'Pop star beat sparkle',
              },
            ] as const
          ).map((orb) => {
            const isBeatLit = danceBeatStep % 3 === orb.idx;
            const isPopped = poppedBeatSparkle === orb.idx;
            return (
              <button
                key={orb.idx}
                type="button"
                data-testid={`dance-beat-sparkle-${orb.idx}`}
                aria-label={orb.label}
                onClick={(e) => {
                  onUserInteract?.();
                  setPoppedBeatSparkle(orb.idx);
                  window.setTimeout(() => {
                    setPoppedBeatSparkle((curr) => (curr === orb.idx ? null : curr));
                  }, 380);
                  const rect = e.currentTarget.getBoundingClientRect();
                  const cx = rect.left + rect.width / 2;
                  const cy = rect.top + rect.height / 2;
                  onTapBeatSparkle?.(cx, cy, orb.idx);
                }}
                className={`pointer-events-auto absolute ${orb.posClass} flex items-center justify-center w-[56px] h-[56px] rounded-full border-[2.5px] border-[#2D231E] shadow-[0_4px_0_#2D231E] cursor-pointer transition-transform duration-150 active:scale-90 ${
                  isPopped
                    ? 'animate-tactile-squish scale-115'
                    : isBeatLit
                      ? 'scale-110 ring-4 ring-[#FFE066]/65'
                      : 'scale-95 opacity-92'
                }`}
                style={{ backgroundColor: orb.bg }}
              >
                <svg viewBox="0 0 36 36" className="w-8 h-8" aria-hidden="true">
                  <path
                    d="M18 3 L21.5 13.5 L32 17 L21.5 20.5 L18 31 L14.5 20.5 L4 17 L14.5 13.5 Z"
                    fill={orb.accent}
                    stroke="#2D231E"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  <circle cx="18" cy="17" r="3" fill="#FFFDF7" />
                </svg>
              </button>
            );
          })}
        </div>
      )}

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
          {hasRainbowTrail && (
            <div className="pointer-events-none absolute -inset-3 flex items-center justify-center animate-spin">
              <span className="absolute -top-1 left-2 text-sm text-[#FF7EB6]">✦</span>
              <span className="absolute top-2 -right-1 text-sm text-[#FFD44A]">★</span>
              <span className="absolute -bottom-1 left-3 text-sm text-[#38B6D8]">✦</span>
            </div>
          )}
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
            <div className="animate-toy-grab-spring drop-shadow-md">
              <ToySvg id={dragging.id as SillyToyItem['id']} />
            </div>
          )}
          {dragging.kind === 'cleanup' && (() => {
            const toy = cleanupToys.find((t) => t.id === dragging.id);
            if (!toy) return null;
            return (
              <div
                className={`animate-toy-grab-spring drop-shadow-md transition-transform ${
                  dragging.snapped ? 'scale-95' : 'scale-105'
                }`}
              >
                <CleanupToyArtwork kind={toy.kind} />
              </div>
            );
          })()}
          {dragging.kind === 'dressup' && (
            <DressUpSvg id={dragging.id as DressUpDragItem['id']} />
          )}
        </div>
      )}

      {/* SMOOTH 60FPS AUTO-FLIGHT OVERLAY FOR QUICK-TAPPED CARE ITEMS */}
      {autoFlight && (
        <div
          aria-hidden="true"
          data-testid="quick-tap-auto-flight"
          data-flight-kind={autoFlight.kind}
          className="fixed z-50 pointer-events-none"
          style={{
            left: autoFlight.x,
            top: autoFlight.y,
            transform: `translate(-50%, -50%) scale(${autoFlight.scale.toFixed(3)}) rotate(${autoFlight.rotationDeg.toFixed(1)}deg)`,
          }}
        >
          {autoFlight.kind === 'food' && <FoodArtwork id={autoFlight.id} />}
          {autoFlight.kind === 'sponge' && (
            <svg viewBox="0 0 56 44" className="w-16 h-14 drop-shadow-md">
              <rect x="4" y="8" width="48" height="28" rx="10" fill="#FFE066" stroke="#2D231E" strokeWidth="3.2" />
              <circle cx="16" cy="18" r="3" fill="#E8A525" />
              <circle cx="29" cy="26" r="3.5" fill="#E8A525" />
              <circle cx="40" cy="18" r="2.8" fill="#E8A525" />
              <circle cx="44" cy="9" r="6" fill="#FFFFFF" stroke="#7AD7F0" strokeWidth="2.2" />
              <circle cx="13" cy="8" r="5" fill="#FFFFFF" stroke="#7AD7F0" strokeWidth="2.2" />
            </svg>
          )}
          {autoFlight.kind === 'wand' && (
            <svg viewBox="0 0 56 52" className="w-16 h-15 drop-shadow-md">
              <path d="M10 44 L27 25" stroke="#9D7DE0" strokeWidth="6" strokeLinecap="round" />
              <path d="M10 44 L27 25" stroke="#2D231E" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="35" cy="17" r="12" fill="#E3F7FC" fillOpacity="0.82" stroke="#FF8DA1" strokeWidth="4" />
              <circle cx="35" cy="17" r="12" fill="none" stroke="#2D231E" strokeWidth="1.8" />
              <ellipse cx="31" cy="12" rx="3.4" ry="2" transform="rotate(-25 31 12)" fill="#FFFFFF" />
            </svg>
          )}
          {autoFlight.kind === 'duck' && (
            <svg viewBox="0 0 48 44" className="w-16 h-14 drop-shadow-md">
              <path d="M8 28 C8 20, 18 20, 24 22 C31 24, 38 21, 40 28 C40 36, 32 39, 22 39 C12 39, 8 35, 8 28 Z" fill="#FFD43B" stroke="#2D231E" strokeWidth="2.8" />
              <circle cx="30" cy="16" r="9" fill="#FFD43B" stroke="#2D231E" strokeWidth="2.8" />
              <path d="M38 15 L45 17 L38 20 Z" fill="#F4715E" stroke="#2D231E" strokeWidth="2.2" strokeLinejoin="round" />
              <circle cx="32" cy="14" r="2" fill="#2D231E" />
            </svg>
          )}
          {autoFlight.kind === 'shape' && (
            <ShapeSvg
              id={autoFlight.id as ShapeItem['id']}
              color={
                currentShapes.find((s) => s.id === autoFlight.id)?.color ??
                '#F5B83D'
              }
            />
          )}
          {autoFlight.kind === 'cleanup' && autoFlight.cleanupKind && (
            <div className="drop-shadow-md">
              <CleanupToyArtwork kind={autoFlight.cleanupKind} />
            </div>
          )}
          {autoFlight.kind === 'dressup' && (
            <DressUpSvg id={autoFlight.id as DressUpDragItem['id']} />
          )}
        </div>
      )}
    </>
  );
};
