import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Maximize2,
  Minimize2,
  Pencil,
  RotateCcw,
  Settings,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  MYSTERY_PET_CATALOG,
  getNextLockedPetTarget,
  type PetId,
} from '../game/petEngine';
import type { ActiveMode } from '../game/localCompanion';
import {
  PARENT_SETTINGS_HOLD_MS,
  cancelPressHold,
  createIdlePressHold,
  evaluatePressHold,
  exitDocumentFullscreen,
  getFullscreenElement,
  isFullscreenSupported,
  requestDocumentFullscreen,
  startPressHold,
} from '../game/phase6Helpers';
import {
  GamepadHudIcon,
  HungerIcon,
  HygieneIcon,
  SoundOffIcon,
  SoundOnIcon,
} from './HudIcons';

const PARENT_EXIT_HOLD_MS = 1800;

export type VoiceStatus =
  | 'listening'
  | 'thinking'
  | 'talking'
  | 'muted'
  | 'unavailable';
export type ParrotEchoState = 'idle' | 'listening' | 'talking';

interface CareHudAndDockProps {
  petName: string;
  activePetId?: string;
  coins: number;
  unlockedPetIds?: readonly string[];
  shopHasAffordable?: boolean;
  activeMode: ActiveMode;
  shimmerMode?: ActiveMode | null;
  muted: boolean;
  speechText: string;
  voiceStatus: VoiceStatus;
  voiceNotice?: string | null;
  parrotEchoState?: ParrotEchoState;
  parrotEchoLevel?: number;
  hasEchoReplay?: boolean;
  parrotMicFallback?: boolean;
  tickleProgress?: number;
  petAnchoredCorner?: boolean;
  fullscreenLockEnabled?: boolean;
  onSelectMode: (mode: ActiveMode) => void;
  onToggleMute: () => void;
  onTapVoiceStatus?: () => void;
  onToggleParrotEcho?: () => void;
  onReplayParrotEcho?: () => void;
  onOpenShop?: () => void;
  onQuickSwitchPet?: (petId: PetId) => void;
  onOpenParentControls?: () => void;
  onParentExitHoldComplete: () => void;
  onOpenRename: () => void;
  children?: React.ReactNode;
}

function TickleFeatherIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M19.5 4.5C15 4.5 10.2 7.5 7.5 12.2c-1.4 2.4-2.1 4.8-2.3 7.3 2.5-.2 4.9-.9 7.3-2.3 4.7-2.7 7.7-7.5 7-12.7z"
        fill="#FFF0B8"
        stroke="#2D231E"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M4.5 19.5L16 8"
        stroke="#2D231E"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M11 13l3.5.5M13.5 10.5l3 .3M8.8 15.2l3.4.6"
        stroke="#F4715E"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function VoiceStatusIndicator({
  status,
  notice,
  onTap,
}: {
  status: VoiceStatus;
  notice?: string | null;
  onTap?: () => void;
}) {
  const isListening = status === 'listening';
  const isThinking = status === 'thinking';
  const isTalking = status === 'talking';
  const isMuted = status === 'muted';
  const isInteractive = Boolean(onTap && (isTalking || isThinking || isListening));

  const label = isTalking
    ? 'Tap to Talk'
    : isThinking
      ? 'Thinking...'
      : isListening
        ? 'Listening'
        : isMuted
          ? 'Muted'
          : notice || 'Mic Off';

  const dotClass = isTalking
    ? 'bg-[#F4715E] shadow-[0_0_0_4px_rgba(244,113,94,0.34)] animate-pulse'
    : isThinking
      ? 'bg-[#F5B83D] shadow-[0_0_0_4px_rgba(245,184,61,0.34)] animate-bounce'
      : isListening
        ? 'bg-[#2BA89E] shadow-[0_0_0_4px_rgba(43,168,158,0.34)] animate-pulse'
        : 'bg-[#A89A8E]';

  const pillRingClass = isTalking
    ? 'bg-[#FFF5E8] border-[#F4715E] animate-voice-speak-glow cursor-pointer hover:bg-[#FFEBD6] active:scale-95'
    : isThinking
      ? 'bg-[#FFF9E6] border-[#E89B1C] ring-2 ring-[#FFD44A]/65 cursor-pointer active:scale-95'
      : isListening
        ? 'bg-[#ECFCF9] border-[#2BA89E] ring-2 ring-[#4AC8BD]/55 cursor-pointer active:scale-95'
        : 'bg-[#FFFDF7]/92 border-[#2D231E]/85';

  return (
    <button
      type="button"
      disabled={!isInteractive}
      onClick={(e) => {
        e.currentTarget.blur();
        onTap?.();
      }}
      role="status"
      aria-live="polite"
      aria-label={
        isTalking
          ? 'Pet is speaking. Tap to interrupt and talk now.'
          : isThinking
            ? 'Pet is thinking. Tap to cancel.'
            : label
      }
      data-testid="voice-status-indicator"
      data-voice-status={status}
      className={`select-none inline-flex items-center gap-1.5 min-h-[42px] px-2.5 sm:px-3 py-1 rounded-full border-2 shadow-sm text-xs font-display font-extrabold text-[#2D231E] transition-all duration-150 ${pillRingClass} ${
        isInteractive ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotClass}`} />
      <svg
        viewBox="0 0 20 20"
        className="w-4 h-4 shrink-0 text-[#2D231E]"
        aria-hidden="true"
      >
        {isTalking ? (
          <path
            d="M4 8v4M7.5 5.5v9M11 4v12M14.5 6.5v7M17.5 8.5v3"
            stroke="#F4715E"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        ) : isThinking ? (
          <>
            <circle cx="5.5" cy="10" r="2" fill="#E89B1C" />
            <circle cx="10" cy="10" r="2" fill="#F4715E" />
            <circle cx="14.5" cy="10" r="2" fill="#2BA89E" />
          </>
        ) : isListening ? (
          <>
            <rect
              x="7.2"
              y="3"
              width="5.6"
              height="8.5"
              rx="2.8"
              fill="#2BA89E"
              stroke="#2D231E"
              strokeWidth="1.5"
            />
            <path
              d="M5 9.8a5 5 0 0 0 10 0M10 14.8v2.5M7.5 17.3h5"
              fill="none"
              stroke="#2D231E"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </>
        ) : (
          <path
            d="M4 10h12"
            stroke="#8B7C70"
            strokeWidth="2"
            strokeLinecap="round"
          />
        )}
      </svg>
      <span className="hidden sm:inline whitespace-nowrap">{label}</span>
    </button>
  );
}

const DOCK_BUTTONS: ReadonlyArray<{
  mode: ActiveMode;
  label: string;
  activeBg: string;
  idleBg: string;
  ringColor: string;
  renderIcon: (className: string) => React.ReactNode;
}> = [
  {
    mode: 'feed',
    label: 'Feed',
    activeBg: 'bg-[#F4715E] text-[#FFFDF7]',
    idleBg: 'bg-[#FFE7E0] text-[#2D231E] hover:bg-[#FFD8CC]',
    ringColor: 'ring-[#F4715E]/40',
    renderIcon: (cls) => <HungerIcon className={cls} />,
  },
  {
    mode: 'bath',
    label: 'Bath',
    activeBg: 'bg-[#2BA89E] text-[#FFFDF7]',
    idleBg: 'bg-[#DAF5F8] text-[#2D231E] hover:bg-[#C4EEF4]',
    ringColor: 'ring-[#2BA89E]/40',
    renderIcon: (cls) => <HygieneIcon className={cls} />,
  },
  {
    mode: 'tickle',
    label: 'Tickle',
    activeBg: 'bg-[#F5B83D] text-[#2D231E]',
    idleBg: 'bg-[#FFF3CC] text-[#2D231E] hover:bg-[#FFE9A6]',
    ringColor: 'ring-[#F5B83D]/50',
    renderIcon: (cls) => <TickleFeatherIcon className={cls} />,
  },
  {
    mode: 'play',
    label: 'Play',
    activeBg: 'bg-[#8B72D6] text-[#FFFDF7]',
    idleBg: 'bg-[#EDE6FF] text-[#2D231E] hover:bg-[#DFD3FF]',
    ringColor: 'ring-[#8B72D6]/40',
    renderIcon: (cls) => <GamepadHudIcon className={cls} />,
  },
];

export const CareHudAndDock: React.FC<CareHudAndDockProps> = ({
  petName,
  activePetId = 'pip',
  coins,
  unlockedPetIds = ['pip'],
  shopHasAffordable = false,
  activeMode,
  shimmerMode = null,
  muted,
  speechText,
  voiceStatus,
  voiceNotice,
  parrotEchoState = 'idle',
  parrotEchoLevel = 0,
  hasEchoReplay = false,
  parrotMicFallback = false,
  tickleProgress = 0,
  petAnchoredCorner = false,
  fullscreenLockEnabled = true,
  onSelectMode,
  onToggleMute,
  onTapVoiceStatus,
  onToggleParrotEcho,
  onReplayParrotEcho,
  onOpenShop,
  onQuickSwitchPet,
  onOpenParentControls,
  onParentExitHoldComplete,
  onOpenRename,
  children,
}) => {
  // Parent 1.8s corner X hold-to-exit state
  const [exitProgress, setExitProgress] = useState(0);
  const [exitHint, setExitHint] = useState(false);
  const [coinBump, setCoinBump] = useState(false);
  const prevCoinsRef = useRef(coins);

  // Fullscreen state + 1.8s hold-to-exit lock state (gracefully hidden if unsupported)
  const [fullscreenSupported] = useState(() => isFullscreenSupported());
  const [isFullscreen, setIsFullscreen] = useState(() =>
    Boolean(getFullscreenElement())
  );
  const [fsExitProgress, setFsExitProgress] = useState(0);
  const [fsExitHint, setFsExitHint] = useState(false);
  const fsHoldStartRef = useRef<number | null>(null);
  const fsHoldRafRef = useRef<number | null>(null);
  const fsHoldTriggeredRef = useRef(false);
  const fsHintTimeoutRef = useRef<number | null>(null);

  // Parent / Dev Controls 5,000 ms press-and-hold state
  const [parentHoldProgress, setParentHoldProgress] = useState(0);
  const parentHoldStateRef = useRef(createIdlePressHold());
  const parentHoldRafRef = useRef<number | null>(null);

  const holdStartRef = useRef<number | null>(null);
  const holdRafRef = useRef<number | null>(null);
  const holdTriggeredRef = useRef(false);
  const hintTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncFullscreen = () => {
      setIsFullscreen(Boolean(getFullscreenElement()));
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  useEffect(() => {
    if (coins > prevCoinsRef.current) {
      setCoinBump(true);
      const t = window.setTimeout(() => setCoinBump(false), 320);
      prevCoinsRef.current = coins;
      return () => window.clearTimeout(t);
    }
    prevCoinsRef.current = coins;
  }, [coins]);

  const cancelParentHold = () => {
    if (parentHoldRafRef.current !== null) {
      cancelAnimationFrame(parentHoldRafRef.current);
      parentHoldRafRef.current = null;
    }
    parentHoldStateRef.current = cancelPressHold();
    setParentHoldProgress(0);
  };

  const startParentHold = () => {
    cancelParentHold();
    parentHoldStateRef.current = startPressHold(performance.now());

    const step = (now: number) => {
      const res = evaluatePressHold(
        parentHoldStateRef.current,
        now,
        PARENT_SETTINGS_HOLD_MS
      );
      parentHoldStateRef.current = res.nextState;
      setParentHoldProgress(res.progress);

      if (res.shouldTrigger) {
        parentHoldRafRef.current = null;
        setParentHoldProgress(0);
        onOpenParentControls?.();
        return;
      }

      if (parentHoldStateRef.current.active) {
        parentHoldRafRef.current = requestAnimationFrame(step);
      } else {
        parentHoldRafRef.current = null;
      }
    };

    parentHoldRafRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleWindowBlur = () => cancelParentHold();
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('blur', handleWindowBlur);
      cancelParentHold();
    };
  }, []);

  const cancelExitHold = (showShortTapHint: boolean) => {
    if (holdRafRef.current !== null) {
      cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    const wasHolding = holdStartRef.current !== null;
    holdStartRef.current = null;
    setExitProgress(0);

    if (showShortTapHint && wasHolding && !holdTriggeredRef.current) {
      setExitHint(true);
      if (hintTimeoutRef.current) clearTimeout(hintTimeoutRef.current);
      hintTimeoutRef.current = window.setTimeout(() => setExitHint(false), 2000);
    }
    holdTriggeredRef.current = false;
  };

  const startExitHold = () => {
    cancelExitHold(false);
    holdStartRef.current = performance.now();
    holdTriggeredRef.current = false;

    const step = (now: number) => {
      if (holdStartRef.current === null) return;
      const elapsed = now - holdStartRef.current;
      const ratio = Math.min(1, elapsed / PARENT_EXIT_HOLD_MS);
      setExitProgress(ratio);

      if (ratio >= 1) {
        holdTriggeredRef.current = true;
        holdStartRef.current = null;
        holdRafRef.current = null;
        setExitProgress(0);
        setExitHint(false);
        onParentExitHoldComplete();
        return;
      }
      holdRafRef.current = requestAnimationFrame(step);
    };

    holdRafRef.current = requestAnimationFrame(step);
  };

  const cancelFullscreenExitHold = (showShortTapHint: boolean) => {
    if (fsHoldRafRef.current !== null) {
      cancelAnimationFrame(fsHoldRafRef.current);
      fsHoldRafRef.current = null;
    }
    const wasHolding = fsHoldStartRef.current !== null;
    fsHoldStartRef.current = null;
    setFsExitProgress(0);

    if (showShortTapHint && wasHolding && !fsHoldTriggeredRef.current) {
      setFsExitHint(true);
      if (fsHintTimeoutRef.current !== null) {
        clearTimeout(fsHintTimeoutRef.current);
      }
      fsHintTimeoutRef.current = window.setTimeout(
        () => setFsExitHint(false),
        2200
      );
    }
    fsHoldTriggeredRef.current = false;
  };

  const startFullscreenExitHold = () => {
    cancelFullscreenExitHold(false);
    fsHoldStartRef.current = performance.now();
    fsHoldTriggeredRef.current = false;

    const step = (now: number) => {
      if (fsHoldStartRef.current === null) return;
      const elapsed = now - fsHoldStartRef.current;
      const ratio = Math.min(1, elapsed / PARENT_EXIT_HOLD_MS);
      setFsExitProgress(ratio);

      if (ratio >= 1) {
        fsHoldTriggeredRef.current = true;
        fsHoldStartRef.current = null;
        fsHoldRafRef.current = null;
        setFsExitProgress(0);
        setFsExitHint(false);
        void exitDocumentFullscreen().then(() => setIsFullscreen(false));
        return;
      }
      fsHoldRafRef.current = requestAnimationFrame(step);
    };

    fsHoldRafRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    return () => {
      if (holdRafRef.current !== null) cancelAnimationFrame(holdRafRef.current);
      if (hintTimeoutRef.current !== null) clearTimeout(hintTimeoutRef.current);
      if (fsHoldRafRef.current !== null) cancelAnimationFrame(fsHoldRafRef.current);
      if (fsHintTimeoutRef.current !== null) clearTimeout(fsHintTimeoutRef.current);
    };
  }, []);

  const ringCircumference = 2 * Math.PI * 16;
  const nextLockedPet = getNextLockedPetTarget(unlockedPetIds);
  const coinMilestoneTarget = nextLockedPet ? nextLockedPet.cost : 0;
  const isCoinJarFull = !nextLockedPet || coins >= nextLockedPet.cost;
  const canHatchNext = Boolean(nextLockedPet && coins >= nextLockedPet.cost);
  const coinJarFillHeight = !nextLockedPet
    ? 20
    : coins <= 0
      ? 3
      : Math.max(
          4,
          Math.min(
            20,
            (Math.min(coins, coinMilestoneTarget) / coinMilestoneTarget) * 20
          )
        );

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between p-1.5 sm:p-2.5">
      {/* TOP PERIMETER HUD (Uncrowded single row: Shop/Voice on left, compact utilities on right) */}
      <div className="flex items-center justify-between gap-2 pointer-events-none">
        {/* Top-Left: Prominent Joyful Shop / Coin Jar + Compact Voice Dot + Name Pill */}
        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto min-w-0">
          {/* Prominent Joyful Shop / Coin Jar Button (pulses gold whenever any shop item is affordable) */}
          <button
            type="button"
            data-testid="coin-counter"
            data-jar-full={isCoinJarFull ? 'true' : 'false'}
            data-can-hatch={canHatchNext ? 'true' : 'false'}
            data-shop-affordable={shopHasAffordable || canHatchNext ? 'true' : 'false'}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenShop?.();
            }}
            aria-label={`${coins} coins. Open Pet Shop`}
            title={
              canHatchNext && nextLockedPet
                ? `Open Pet Shop — ready to hatch ${nextLockedPet.eggLabel}!`
                : shopHasAffordable
                  ? 'Open Pet Shop — new unlock ready!'
                  : 'Open Pet Shop'
            }
            className={`relative flex items-center gap-2 min-h-[56px] px-3 sm:px-4 py-1.5 rounded-[24px] backdrop-blur-[2px] border-[3px] border-[#2D231E] font-display font-extrabold text-[#B87412] tabular-nums whitespace-nowrap transition-all duration-200 cursor-pointer active:scale-95 ${
              shopHasAffordable || isCoinJarFull
                ? 'bg-[#FFF5CC]/98 ring-4 ring-[#FFD44A]/80 hover:bg-[#FFEFA8] animate-gold-shop-pulse'
                : 'bg-[#FFFDF7]/96 shadow-[0_4px_0_#2D231E] hover:bg-[#FFF5D6]'
            } ${coinBump ? 'scale-110 bg-[#FFF4CC]' : 'scale-100'}`}
          >
            <svg viewBox="0 0 28 32" className="w-7 h-8 shrink-0" aria-hidden="true">
              <defs>
                <clipPath id="coinJarClip">
                  <rect x="4" y="8" width="20" height="21" rx="6" />
                </clipPath>
              </defs>
              {/* Jar lid */}
              <rect x="7" y="2" width="14" height="5" rx="2" fill="#F4715E" stroke="#2D231E" strokeWidth="2" />
              {/* Glass jar body */}
              <rect x="4" y="7" width="20" height="22" rx="6" fill="#FFF9E6" stroke="#2D231E" strokeWidth="2.2" />
              {/* Golden star-coin liquid fill progressing smoothly toward next Mystery Egg */}
              <g clipPath="url(#coinJarClip)">
                <rect
                  data-testid="coin-jar-fill"
                  x="4"
                  y={29 - coinJarFillHeight}
                  width="20"
                  height="22"
                  fill={shopHasAffordable || isCoinJarFull ? '#FFCC33' : '#FFD44A'}
                />
                <path
                  d="M14 14 L15.4 17.2 L18.8 17.6 L16.2 19.8 L17 23 L14 21.3 L11 23 L11.8 19.8 L9.2 17.6 L12.6 17.2 Z"
                  fill="#FFF9D6"
                  stroke="#C97B12"
                  strokeWidth="0.9"
                />
              </g>
              {/* Glass shine highlight */}
              <path d="M8 11 V23" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
            </svg>
            <span data-testid="hud-coin-value" className="text-base sm:text-xl leading-none">
              {coins}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FFD44A] border-2 border-[#2D231E] text-xs sm:text-sm font-extrabold text-[#2D231E] shadow-[0_2px_0_rgba(45,35,30,0.2)]">
              <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true" />
              <span>Shop</span>
            </span>
            {(shopHasAffordable || canHatchNext) && (
              <span
                aria-hidden="true"
                data-testid="shop-affordable-badge"
                className="pointer-events-none absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#F4715E] border-2 border-[#2D231E] text-xs font-black text-white flex items-center justify-center shadow-sm animate-bounce"
              >
                ★
              </span>
            )}
            {coinBump && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-2 -right-1 text-[#F5B83D] text-xs font-black animate-ping"
              >
                ★
              </span>
            )}
          </button>

          <VoiceStatusIndicator
            status={voiceStatus}
            notice={voiceNotice}
            onTap={onTapVoiceStatus}
          />

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenRename();
            }}
            aria-label={`Rename ${petName}`}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-[#FFFDF7]/95 backdrop-blur-[2px] border-2 border-[#2D231E] shadow-[0_2px_0_rgba(45,35,30,0.16)] font-display font-bold text-[#2D231E] hover:bg-[#FAF1E1] active:scale-95 transition-all duration-150 cursor-pointer whitespace-nowrap"
          >
            <span>{petName}</span>
            <Pencil className="w-3.5 h-3.5 text-[#6B574A]" aria-hidden="true" />
          </button>

          {unlockedPetIds.length > 1 && onQuickSwitchPet && (() => {
            const idx = unlockedPetIds.indexOf(activePetId);
            const nextId = unlockedPetIds[
              (idx >= 0 ? idx + 1 : 0) % unlockedPetIds.length
            ] as PetId;
            const nextDef = MYSTERY_PET_CATALOG.find((p) => p.id === nextId);
            const nextLabel = nextDef?.name ?? 'Next';
            return (
              <button
                type="button"
                data-testid="quick-pet-switcher"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onQuickSwitchPet(nextId);
                }}
                aria-label={`Switch to ${nextLabel}`}
                title={`Switch to ${nextLabel}`}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-2xl bg-[#E6FAF7]/95 backdrop-blur-[2px] border-2 border-[#2D231E] shadow-[0_2px_0_rgba(45,35,30,0.16)] font-display text-xs sm:text-sm font-extrabold text-[#1F7A72] hover:bg-[#D2F4EF] active:scale-95 transition-all duration-150 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{nextLabel}</span>
              </button>
            );
          })()}
        </div>

        {/* Top-Right: Compact Mute, Fullscreen, 5s Parent Gear, 1.8s Exit X */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            title="Mute [M]"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-[#FFFDF7]/95 backdrop-blur-[2px] border-2 border-[#2D231E] shadow-[0_2px_0_rgba(45,35,30,0.16)] flex items-center justify-center hover:bg-[#FAF1E1] active:scale-95 transition-all duration-150 cursor-pointer shrink-0"
          >
            {muted ? (
              <SoundOffIcon className="w-5 h-5" />
            ) : (
              <SoundOnIcon className="w-5 h-5" />
            )}
          </button>

          {/* Fullscreen Toggle with 1.8s Hold-to-Exit Lock when Fullscreen Lock is enabled */}
          {fullscreenSupported && (
            <div className="relative">
              <button
                type="button"
                tabIndex={-1}
                data-testid="fullscreen-toggle-button"
                data-fullscreen-locked={
                  isFullscreen && fullscreenLockEnabled ? 'true' : 'false'
                }
                aria-pressed={isFullscreen}
                onPointerDown={(e) => {
                  if (isFullscreen && fullscreenLockEnabled) {
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                    startFullscreenExitHold();
                  }
                }}
                onPointerUp={() => {
                  if (isFullscreen && fullscreenLockEnabled) {
                    cancelFullscreenExitHold(true);
                  }
                }}
                onPointerCancel={() => {
                  if (isFullscreen && fullscreenLockEnabled) {
                    cancelFullscreenExitHold(false);
                  }
                }}
                onPointerLeave={() => {
                  if (fsHoldStartRef.current !== null) {
                    cancelFullscreenExitHold(true);
                  }
                }}
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (!isFullscreen) {
                    void requestDocumentFullscreen().then((entered) => {
                      if (entered) setIsFullscreen(true);
                    });
                  } else if (!fullscreenLockEnabled) {
                    void exitDocumentFullscreen().then(() =>
                      setIsFullscreen(false)
                    );
                  }
                }}
                onContextMenu={(e) => e.preventDefault()}
                aria-label={
                  isFullscreen
                    ? fullscreenLockEnabled
                      ? 'Hold for 1.8 seconds to exit fullscreen'
                      : 'Exit fullscreen'
                    : 'Enter fullscreen'
                }
                title={
                  isFullscreen
                    ? fullscreenLockEnabled
                      ? 'Hold 1.8s to exit fullscreen'
                      : 'Exit fullscreen'
                    : 'Enter fullscreen'
                }
                className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-[#FFFDF7]/95 backdrop-blur-[2px] border-2 border-[#2D231E] shadow-[0_2px_0_rgba(45,35,30,0.16)] flex items-center justify-center hover:bg-[#FAF1E1] active:scale-95 transition-all duration-150 cursor-pointer shrink-0 touch-none"
              >
                {isFullscreen && fullscreenLockEnabled && (
                  <svg
                    viewBox="0 0 38 38"
                    data-testid="fullscreen-exit-progress-ring"
                    className="pointer-events-none absolute inset-0 w-full h-full -rotate-90"
                    aria-hidden="true"
                  >
                    <circle
                      cx="19"
                      cy="19"
                      r="16"
                      fill="none"
                      stroke="#F5A623"
                      strokeWidth="3.5"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={
                        ringCircumference * (1 - fsExitProgress)
                      }
                      strokeLinecap="round"
                    />
                  </svg>
                )}
                {isFullscreen ? (
                  <Minimize2
                    className="w-4 h-4 sm:w-5 sm:h-5 text-[#2D231E] relative z-10"
                    aria-hidden="true"
                  />
                ) : (
                  <Maximize2
                    className="w-4 h-4 sm:w-5 sm:h-5 text-[#2D231E] relative z-10"
                    aria-hidden="true"
                  />
                )}
              </button>

              {fsExitHint && (
                <div
                  role="status"
                  data-testid="fullscreen-exit-hold-hint"
                  className="absolute right-0 top-12 px-3 py-1.5 rounded-xl bg-[#2D231E] text-[#FFFDF7] text-xs font-semibold whitespace-nowrap shadow-md animate-pop-in z-20"
                >
                  Hold 1.8s to exit fullscreen
                </div>
              )}
            </div>
          )}

          {/* Discreet Toddler-Safe Parent / Dev Controls Gear (5,000 ms press-and-hold) */}
          <button
            type="button"
            tabIndex={-1}
            data-testid="parent-controls-hold-button"
            aria-label="Hold for 5 seconds for Parent Controls"
            title="Parent Controls: hold for 5 seconds"
            onPointerDown={() => startParentHold()}
            onPointerUp={() => cancelParentHold()}
            onPointerCancel={() => cancelParentHold()}
            onPointerLeave={() => cancelParentHold()}
            onContextMenu={(e) => e.preventDefault()}
            className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#FFFDF7]/95 backdrop-blur-[2px] border-2 border-[#2D231E] shadow-[0_2px_0_rgba(45,35,30,0.16)] flex items-center justify-center hover:bg-[#FAF1E1] active:scale-95 transition-all duration-150 cursor-pointer shrink-0 touch-none"
          >
            <svg
              viewBox="0 0 38 38"
              className="pointer-events-none absolute inset-0 w-full h-full -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="19"
                cy="19"
                r="16"
                fill="none"
                stroke="#2BA89E"
                strokeWidth="3.5"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringCircumference * (1 - parentHoldProgress)}
                strokeLinecap="round"
              />
            </svg>
            <Settings
              className="w-4 h-4 text-[#2D231E] relative z-10"
              aria-hidden="true"
            />
          </button>

          {/* Toddler-safe Parent Hold-to-Exit Corner X (1.8 seconds) */}
          <div className="relative">
            <button
              type="button"
              tabIndex={-1}
              data-testid="parent-exit-button"
              aria-label="Hold for 1.8 seconds to exit"
              title="Parent exit: hold for 1.8 seconds"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture?.(e.pointerId);
                startExitHold();
              }}
              onPointerUp={() => cancelExitHold(true)}
              onPointerCancel={() => cancelExitHold(false)}
              onPointerLeave={() => {
                if (holdStartRef.current !== null) cancelExitHold(true);
              }}
              onContextMenu={(e) => e.preventDefault()}
              className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#FFFDF7]/95 backdrop-blur-[2px] border-2 border-[#2D231E] shadow-[0_2px_0_rgba(45,35,30,0.16)] flex items-center justify-center hover:bg-[#FAF1E1] active:scale-95 transition-all duration-150 cursor-pointer shrink-0 touch-none"
            >
              <svg
                viewBox="0 0 38 38"
                className="pointer-events-none absolute inset-0 w-full h-full -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="19"
                  cy="19"
                  r="16"
                  fill="none"
                  stroke="#F4715E"
                  strokeWidth="3.5"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringCircumference * (1 - exitProgress)}
                  strokeLinecap="round"
                />
              </svg>
              <X
                className="w-4 h-4 text-[#2D231E] relative z-10"
                aria-hidden="true"
              />
            </button>

            {exitHint && (
              <div
                role="status"
                data-testid="exit-hold-hint"
                className="absolute right-0 top-12 px-3 py-1.5 rounded-xl bg-[#2D231E] text-[#FFFDF7] text-xs font-semibold whitespace-nowrap shadow-md animate-pop-in"
              >
                Hold X for 1.8s to exit
              </div>
            )}
          </div>
        </div>
      </div>

      {/* BRIEF FRIENDLY CAPTION BUBBLE ABOVE PIP */}
      <div className="flex-1 flex flex-col items-center justify-start pt-0.5 sm:pt-1 pointer-events-none">
        <div
          data-testid="pet-speech-bubble"
          className="relative max-w-[90vw] sm:max-w-md px-3.5 sm:px-5 py-1.5 sm:py-2 rounded-3xl bg-[#FFFDF7]/95 backdrop-blur-[2px] border-[2.5px] border-[#2D231E] shadow-[0_4px_0_rgba(45,35,30,0.2)] animate-pop-in text-center"
        >
          <div
            aria-hidden="true"
            className="hidden sm:block absolute left-1/2 -bottom-[9px] -translate-x-1/2 w-3.5 h-3.5 bg-[#FFFDF7] border-r-[2.5px] border-b-[2.5px] border-[#2D231E] rotate-45"
          />
          <p className="font-display text-xs sm:text-base font-semibold text-[#2D231E] leading-snug">
            {speechText}
          </p>
        </div>

        {/* Gentle 5-tickle rainbow progress dots in Tickle mode */}
        {activeMode === 'tickle' && (
          <div
            data-testid="tickle-combo-meter"
            className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFDF7]/94 backdrop-blur-[2px] border-2 border-[#2D231E] shadow-sm"
          >
            <span className="font-display text-[11px] font-bold text-[#6B574A]">
              Tap Pip!
            </span>
            {[0, 1, 2, 3, 4].map((idx) => {
              const filled = idx < tickleProgress;
              const colors = [
                '#F4715E',
                '#F5B83D',
                '#58C472',
                '#38B6D8',
                '#8B72D6',
              ];
              return (
                <span
                  key={idx}
                  className="w-3 h-3 rounded-full border border-[#2D231E] transition-transform duration-200"
                  style={{
                    backgroundColor: filled ? colors[idx] : '#EDE4D3',
                    transform: filled ? 'scale(1.15)' : 'scale(0.95)',
                  }}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* SIDE-STAGE PARROT ECHO TOGGLE BUTTON (88x88 / 104x104 toddler tap target, clears anchored pose & dock) */}
      {onToggleParrotEcho && (() => {
        const clampedLevel = Math.max(
          0,
          Math.min(1, Number.isFinite(parrotEchoLevel) ? parrotEchoLevel : 0)
        );
        const isEchoActive = parrotEchoState !== 'idle';
        const ringScale = 1 + clampedLevel * 0.24;
        const ringOpacity = 0.38 + clampedLevel * 0.58;
        return (
          <div
            className={`fixed left-2 sm:left-5 -translate-y-1/2 z-30 pointer-events-auto flex flex-col items-center gap-2 transition-[top] duration-300 ${
              petAnchoredCorner
                ? 'top-[58%] sm:top-[56%]'
                : 'top-[46%] sm:top-[48%]'
            }`}
          >
            {/* Gentle Icon-Only Mic Fallback Cue (no scary text or jargon) */}
            {parrotMicFallback && (
              <div
                role="status"
                aria-label="Microphone unavailable, tap and play"
                data-testid="parrot-mic-fallback-cue"
                className="pointer-events-none flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#FFFDF7]/96 border-[2.5px] border-[#2D231E] shadow-[0_3px_0_rgba(45,35,30,0.2)] animate-pop-in"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
                  <rect x="9" y="3" width="6" height="10" rx="3" fill="#EDE4D3" stroke="#2D231E" strokeWidth="1.8" />
                  <path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6" fill="none" stroke="#2D231E" strokeWidth="1.8" strokeLinecap="round" />
                  <path d="M4 20L20 4" stroke="#F4715E" strokeWidth="2.4" strokeLinecap="round" />
                </svg>
                <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
                  <circle cx="12" cy="14" r="5" fill="#FFD44A" stroke="#2D231E" strokeWidth="1.8" />
                  <circle cx="7" cy="8" r="2" fill="#FFD44A" stroke="#2D231E" strokeWidth="1.5" />
                  <circle cx="12" cy="6.5" r="2" fill="#FFD44A" stroke="#2D231E" strokeWidth="1.5" />
                  <circle cx="17" cy="8" r="2" fill="#FFD44A" stroke="#2D231E" strokeWidth="1.5" />
                </svg>
              </div>
            )}

            <button
              type="button"
              data-testid="parrot-echo-button"
              data-echo-state={parrotEchoState}
              data-echo-level={clampedLevel.toFixed(2)}
              aria-pressed={isEchoActive}
              aria-label={
                parrotEchoState === 'idle'
                  ? `Start Parrot Echo so ${petName} copies your voice`
                  : 'Stop Parrot Echo'
              }
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleParrotEcho();
              }}
              className={`relative flex flex-col items-center justify-center gap-1 min-w-[88px] min-h-[88px] sm:min-w-[104px] sm:min-h-[104px] px-2.5 py-2.5 rounded-[30px] border-[3px] border-[#2D231E] font-display text-xs sm:text-base font-extrabold cursor-pointer touch-manipulation select-none active:scale-95 transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5A623] ${
                parrotEchoState === 'listening'
                  ? 'bg-[#2BA89E] text-[#FFFDF7] ring-[6px] ring-[#64E6DA]/90 shadow-[0_5px_0_#2D231E,0_0_32px_rgba(43,168,158,0.88)]'
                  : parrotEchoState === 'talking'
                    ? 'bg-[#F4715E] text-[#FFFDF7] ring-[6px] ring-[#FFE066]/95 shadow-[0_5px_0_#2D231E,0_0_34px_rgba(244,113,94,0.9)] animate-bounce'
                    : 'bg-[#FFF4D6]/96 text-[#2D231E] shadow-[0_5px_0_#2D231E,0_0_18px_rgba(245,184,61,0.5)] hover:bg-[#FFEBB3] hover:-translate-y-0.5'
              }`}
            >
              {/* Real-Time Amplitude-Synced Listening / Talking Soundwave Ring */}
              {isEchoActive && (
                <span
                  aria-hidden="true"
                  data-testid="parrot-echo-amplitude-ring"
                  className={`pointer-events-none absolute -inset-2 rounded-[36px] border-[4px] transition-transform duration-75 ${
                    parrotEchoState === 'listening'
                      ? 'border-[#64E6DA] bg-[#64E6DA]/18'
                      : 'border-[#FFE066] bg-[#FFE066]/20'
                  }`}
                  style={{
                    transform: `scale(${ringScale.toFixed(3)})`,
                    opacity: ringOpacity.toFixed(2),
                  }}
                />
              )}
              {parrotEchoState === 'listening' && (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-2 rounded-[36px] border-[4px] border-[#64E6DA] opacity-75 animate-ping"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-1 rounded-[32px] bg-[#64E6DA]/25 animate-pulse"
                  />
                </>
              )}
              {parrotEchoState === 'talking' && (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-2 rounded-[36px] border-[4px] border-[#FFE066] opacity-80 animate-ping"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-1 rounded-[32px] bg-[#FFE066]/25 animate-pulse"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-2.5 -right-1.5 text-[#FFE066] text-base font-black drop-shadow-sm"
                  >
                    ✦
                  </span>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-2 -left-1.5 text-[#FFE066] text-sm font-black drop-shadow-sm"
                  >
                    ★
                  </span>
                </>
              )}
              {/* Live 3-bar Soundwave Equalizer Badge */}
              {isEchoActive && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1.5 right-2 flex items-end gap-[2px] h-3.5 z-10"
                >
                  {[0.55, 1, 0.7].map((weight, idx) => {
                    const barHeight = Math.max(
                      3,
                      Math.round(3 + clampedLevel * weight * 11)
                    );
                    return (
                      <span
                        key={idx}
                        className={`w-[3px] rounded-full transition-[height] duration-75 ${
                          parrotEchoState === 'listening'
                            ? 'bg-[#C7FFF8]'
                            : 'bg-[#FFE066]'
                        }`}
                        style={{ height: `${barHeight}px` }}
                      />
                    );
                  })}
                </span>
              )}
              {/* Playful Parrot & Soundwave Icon */}
              <svg
                viewBox="0 0 40 40"
                className="w-11 h-11 sm:w-12 sm:h-12 shrink-0 relative z-10"
                aria-hidden="true"
              >
                {/* Parrot head & body */}
                <path
                  d="M12 31 C11 22, 13 13, 20 11 C25 9.5, 29 13, 28 19 C27 25, 23 30, 17 32 Z"
                  fill="#58C472"
                  stroke="#2D231E"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                {/* Wing */}
                <path
                  d="M15 21 C18 19, 23 20, 22 26 C20 29, 16 28, 15 25 Z"
                  fill="#38B6D8"
                  stroke="#2D231E"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                {/* Crest feather */}
                <path
                  d="M17 11 C16 7, 20 6, 22 9"
                  fill="#F4715E"
                  stroke="#2D231E"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                {/* Beak */}
                <path
                  d="M27 14 C31 14, 32 17, 28 19 Z"
                  fill="#FFD44A"
                  stroke="#2D231E"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                {/* Eye */}
                <circle cx="22.5" cy="14.5" r="2" fill="#2D231E" />
                <circle cx="23.1" cy="13.9" r="0.7" fill="#FFFFFF" />
                {/* Echo sound waves */}
                <path
                  d="M32 12 C34.5 14, 34.5 19, 32 21"
                  fill="none"
                  stroke={parrotEchoState === 'idle' ? '#2BA89E' : '#FFFDF7'}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path
                  d="M35 9.5 C38.5 13, 38.5 20, 35 23.5"
                  fill="none"
                  stroke={parrotEchoState === 'idle' ? '#F4715E' : '#FFE066'}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
              <span className="relative z-10 leading-none tracking-tight">
                {parrotEchoState === 'idle'
                  ? 'Echo!'
                  : parrotEchoState === 'listening'
                    ? 'Listening!'
                    : 'Talking!'}
              </span>
            </button>

            {/* One-Tap Silly Replay Mini Button (repeats last clip with goofy pitch hop) */}
            {hasEchoReplay && parrotEchoState === 'idle' && onReplayParrotEcho && (
              <button
                type="button"
                data-testid="parrot-echo-replay-button"
                aria-label="Replay last funny voice echo"
                title="Replay silly echo!"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onReplayParrotEcho();
                }}
                className="relative flex items-center justify-center gap-1 min-w-[52px] min-h-[52px] px-2.5 py-1.5 rounded-full bg-[#FFE9A6] hover:bg-[#FFD966] text-[#2D231E] border-[3px] border-[#2D231E] shadow-[0_3px_0_#2D231E] active:scale-95 transition-all cursor-pointer touch-manipulation select-none animate-pop-in"
              >
                <RotateCcw className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span aria-hidden="true" className="text-xs font-black text-[#F4715E]">
                  ✦
                </span>
              </button>
            )}
          </div>
        );
      })()}

      {/* BOTTOM ACTIVITY TOOLS SLOT + SIMPLIFIED 4-BUTTON TODDLER DOCK */}
      <div className="flex flex-col items-center gap-1 sm:gap-1.5 pointer-events-none pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {/* Mode-specific interactive tools (Feed / Bath / Play) */}
        {children}

        {/* STRICTLY 4 GIANT CHUNKY CANDY-PILL TODDLER BUTTONS: Feed, Bath, Tickle, Play */}
        <nav
          aria-label="Care modes"
          data-testid="bottom-dock"
          className="pointer-events-auto w-full max-w-lg sm:max-w-xl mx-auto rounded-[28px] sm:rounded-[30px] bg-[#FFFDF7]/96 backdrop-blur-[2px] border-[3px] border-[#2D231E] shadow-[0_6px_0_rgba(45,35,30,0.3)] p-1.5"
        >
          <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
            {DOCK_BUTTONS.map((btn) => {
              const isActive = activeMode === btn.mode;
              const isShimmering = shimmerMode === btn.mode && !isActive;
              return (
                <button
                  key={btn.mode}
                  type="button"
                  data-testid={`dock-btn-${btn.mode}`}
                  data-nudge-shimmer={isShimmering ? 'true' : 'false'}
                  aria-pressed={isActive}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectMode(btn.mode);
                  }}
                  className={`relative overflow-hidden flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 min-h-[56px] sm:min-h-[66px] px-1.5 sm:px-3.5 py-1 sm:py-1.5 rounded-[22px] sm:rounded-[24px] font-display text-xs sm:text-base font-bold border-[3px] border-[#2D231E] transition-all duration-150 cursor-pointer touch-manipulation select-none active:scale-95 active:translate-y-[2px] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5A623] ${
                    isActive
                      ? `${btn.activeBg} -translate-y-1 shadow-[0_5px_0_#2D231E] ring-4 ${btn.ringColor}`
                      : `${btn.idleBg} shadow-[0_4px_0_#2D231E] hover:-translate-y-0.5`
                  } ${
                    isShimmering
                      ? 'animate-nudge-shimmer ring-4 ring-[#FFD44A]/70'
                      : ''
                  }`}
                >
                  {/* Soft candy-pill top gloss highlight */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1 left-3 right-3 h-2 rounded-full bg-white/40"
                  />
                  <span
                    className={`relative z-10 transition-transform duration-150 ${
                      isActive ? 'scale-115' : 'scale-100'
                    }`}
                  >
                    {btn.renderIcon('w-7 h-7 sm:w-8 sm:h-8 shrink-0')}
                  </span>
                  <span className="relative z-10 leading-none tracking-tight">
                    {btn.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
};
