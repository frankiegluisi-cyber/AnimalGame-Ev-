import React, { useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Moon,
  Pencil,
  Settings,
  ShoppingBag,
  Sun,
  X,
} from 'lucide-react';
import { getNextLockedPetTarget, type CareMeters } from '../game/petEngine';
import type { ActiveMode } from '../game/localCompanion';
import {
  PARENT_SETTINGS_HOLD_MS,
  cancelPressHold,
  createIdlePressHold,
  evaluatePressHold,
  getFullscreenElement,
  isFullscreenSupported,
  startPressHold,
  toggleDocumentFullscreen,
} from '../game/phase6Helpers';
import {
  EnergyIcon,
  GamepadHudIcon,
  HappinessIcon,
  HungerIcon,
  HygieneIcon,
  SoundOffIcon,
  SoundOnIcon,
} from './HudIcons';

const PARENT_EXIT_HOLD_MS = 1800;

export type VoiceStatus = 'listening' | 'talking' | 'muted' | 'unavailable';
export type ParrotEchoState = 'idle' | 'listening' | 'talking';

interface CareHudAndDockProps {
  petName: string;
  meters: CareMeters;
  coins: number;
  unlockedPetIds?: readonly string[];
  activeMode: ActiveMode;
  shimmerMode?: ActiveMode | null;
  muted: boolean;
  bedtimeMode?: boolean;
  speechText: string;
  voiceStatus: VoiceStatus;
  voiceNotice?: string | null;
  parrotEchoState?: ParrotEchoState;
  tickleProgress?: number;
  onSelectMode: (mode: ActiveMode) => void;
  onToggleMute: () => void;
  onToggleBedtime?: () => void;
  onToggleParrotEcho?: () => void;
  onOpenShop?: () => void;
  onOpenParentControls?: () => void;
  onParentExitHoldComplete: () => void;
  onOpenRename: () => void;
  children?: React.ReactNode;
}

interface MeterBarProps {
  label: string;
  value: number;
  barColor: string;
  icon: React.ReactNode;
}

function MeterBar({ label, value, barColor, icon }: MeterBarProps) {
  const isLow = value < 30;
  return (
    <div
      className={`flex items-center gap-1 sm:gap-2 px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-2xl border-2 backdrop-blur-[2px] shadow-[0_2px_0_rgba(45,35,30,0.16)] transition-colors ${
        isLow
          ? 'bg-[#FFF0EC]/96 border-[#D9534F]'
          : 'bg-[#FFFDF7]/95 border-[#2D231E]'
      }`}
      aria-label={`${label}: ${value} percent${isLow ? ', needs care' : ''}`}
    >
      <div className="shrink-0">{icon}</div>
      <div className="min-w-[48px] sm:min-w-[74px]">
        <div className="flex items-center justify-between gap-1.5 text-[10px] sm:text-[11px] font-bold leading-none text-[#2D231E]">
          <span>{label}</span>
          <span className={`tabular-nums ${isLow ? 'text-[#C93C38]' : ''}`}>
            {value}%
          </span>
        </div>
        <div className="mt-1 h-2 w-full rounded-full bg-[#E8DEC8] overflow-hidden border border-[#2D231E]/25">
          <div
            className="h-full rounded-full transition-transform duration-300 origin-left"
            style={{
              backgroundColor: isLow ? '#E0524D' : barColor,
              transform: `scaleX(${Math.max(0.03, value / 100)})`,
            }}
          />
        </div>
      </div>
    </div>
  );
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
}: {
  status: VoiceStatus;
  notice?: string | null;
}) {
  const isListening = status === 'listening';
  const isTalking = status === 'talking';
  const isMuted = status === 'muted';

  const label = isTalking
    ? 'Talking'
    : isListening
      ? 'Listening'
      : isMuted
        ? 'Muted'
        : notice || 'Mic Off';

  const dotClass = isTalking
    ? 'bg-[#F4715E] shadow-[0_0_0_4px_rgba(244,113,94,0.28)] animate-pulse'
    : isListening
      ? 'bg-[#2BA89E] shadow-[0_0_0_4px_rgba(43,168,158,0.28)] animate-pulse'
      : 'bg-[#A89A8E]';

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="voice-status-indicator"
      data-voice-status={status}
      className="pointer-events-none select-none inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFFDF7]/92 border-2 border-[#2D231E]/85 shadow-sm text-[11px] font-display font-bold text-[#2D231E]"
    >
      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotClass}`} />
      <svg
        viewBox="0 0 20 20"
        className="w-3.5 h-3.5 shrink-0 text-[#2D231E]"
        aria-hidden="true"
      >
        {isTalking ? (
          <>
            <path
              d="M4 8v4M7.5 5.5v9M11 4v12M14.5 6.5v7M17.5 8.5v3"
              stroke="#F4715E"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </>
        ) : isListening ? (
          <>
            <path
              d="M7.5 14.5c0 1.4 1 2.2 2.1 2.2 1.1 0 1.9-.7 2.2-1.8.4-1.3 1.4-2 2.2-3 1.1-1.3 1.5-2.6 1.5-4.1A5.2 5.2 0 0 0 5.3 6.2"
              fill="none"
              stroke="#2BA89E"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
            <path
              d="M8.5 8.2a2.2 2.2 0 0 1 3.7 1.6c0 1-.8 1.5-1.3 2.2"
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
      <span className="whitespace-nowrap">{label}</span>
    </div>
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
  meters,
  coins,
  unlockedPetIds = ['pip'],
  activeMode,
  shimmerMode = null,
  muted,
  bedtimeMode = false,
  speechText,
  voiceStatus,
  voiceNotice,
  parrotEchoState = 'idle',
  tickleProgress = 0,
  onSelectMode,
  onToggleMute,
  onToggleBedtime,
  onToggleParrotEcho,
  onOpenShop,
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

  // Fullscreen state (gracefully hidden if unsupported)
  const [fullscreenSupported] = useState(() => isFullscreenSupported());
  const [isFullscreen, setIsFullscreen] = useState(() =>
    Boolean(getFullscreenElement())
  );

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

  useEffect(() => {
    return () => {
      if (holdRafRef.current !== null) cancelAnimationFrame(holdRafRef.current);
      if (hintTimeoutRef.current !== null) clearTimeout(hintTimeoutRef.current);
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
      {/* TOP PERIMETER HUD */}
      <div className="flex flex-wrap items-start justify-between gap-1.5 sm:gap-2 pointer-events-none">
        {/* Left: 4 Care Meters */}
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 pointer-events-auto">
          <MeterBar
            label="Hunger"
            value={meters.hunger}
            barColor="#F48A77"
            icon={<HungerIcon className="w-4 h-4 sm:w-5 sm:h-5" />}
          />
          <MeterBar
            label="Happy"
            value={meters.happiness}
            barColor="#F4715E"
            icon={<HappinessIcon className="w-4 h-4 sm:w-5 sm:h-5" />}
          />
          <MeterBar
            label="Energy"
            value={meters.energy}
            barColor="#F5B83D"
            icon={<EnergyIcon className="w-4 h-4 sm:w-5 sm:h-5" />}
          />
          <MeterBar
            label="Clean"
            value={meters.hygiene}
            barColor="#2BA89E"
            icon={<HygieneIcon className="w-4 h-4 sm:w-5 sm:h-5" />}
          />
        </div>

        {/* Right: Voice Dot, Name Tag, Coin Jar/Shop, Bedtime, Mute, Fullscreen, Parent Gear (5s), Exit X (1.8s) */}
        <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-1.5 pointer-events-auto">
          <VoiceStatusIndicator status={voiceStatus} notice={voiceNotice} />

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

          {/* Visual Star / Coin Jar Milestone Badge — taps directly into the Mystery Pet Shop */}
          <button
            type="button"
            data-testid="coin-counter"
            data-jar-full={isCoinJarFull ? 'true' : 'false'}
            data-can-hatch={canHatchNext ? 'true' : 'false'}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenShop?.();
            }}
            aria-label={`${coins} coins. Open Pet Shop`}
            title={
              canHatchNext && nextLockedPet
                ? `Open Pet Shop — ready to hatch ${nextLockedPet.eggLabel}!`
                : 'Open Pet Shop'
            }
            className={`relative flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-2xl backdrop-blur-[2px] border-[2.5px] border-[#2D231E] font-display font-bold text-[#B87412] tabular-nums whitespace-nowrap transition-all duration-200 cursor-pointer active:scale-95 ${
              isCoinJarFull
                ? 'bg-[#FFF6D6]/98 shadow-[0_3px_0_rgba(45,35,30,0.22),0_0_16px_rgba(255,212,74,0.8)] ring-2 ring-[#FFD44A]/80 hover:bg-[#FFF0BD]'
                : 'bg-[#FFFDF7]/96 shadow-[0_3px_0_rgba(45,35,30,0.2)] hover:bg-[#FFF5D6]'
            } ${coinBump ? 'scale-115 bg-[#FFF4CC]' : 'scale-100'}`}
          >
            <svg viewBox="0 0 28 32" className="w-6 h-7 shrink-0" aria-hidden="true">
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
                  fill={isCoinJarFull ? '#FFCC33' : '#FFD44A'}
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
            <span className="text-sm sm:text-base">{coins}</span>
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg bg-[#FFE8A3] border border-[#2D231E]/40 text-[10px] sm:text-[11px] font-extrabold text-[#2D231E]">
              <ShoppingBag className="w-3 h-3" aria-hidden="true" />
              <span>Shop</span>
            </span>
            {canHatchNext && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#F4715E] border-2 border-[#2D231E] text-[9px] font-black text-white flex items-center justify-center animate-bounce"
              >
                !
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

          {/* Bedtime Wind-Down Moon/Sun Toggle */}
          <button
            type="button"
            tabIndex={-1}
            data-testid="bedtime-toggle-button"
            aria-pressed={bedtimeMode}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleBedtime?.();
            }}
            aria-label={
              bedtimeMode
                ? 'Switch to daytime room'
                : 'Switch to Bedtime Wind-Down mode'
            }
            title={bedtimeMode ? 'Daytime mode' : 'Bedtime Wind-Down mode'}
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-2xl backdrop-blur-[2px] border-2 border-[#2D231E] shadow-[0_2px_0_rgba(45,35,30,0.16)] flex items-center justify-center active:scale-95 transition-all duration-150 cursor-pointer shrink-0 ${
              bedtimeMode
                ? 'bg-[#2C335E] text-[#FFE89E] hover:bg-[#374074]'
                : 'bg-[#FFFDF7]/95 text-[#2D231E] hover:bg-[#FAF1E1]'
            }`}
          >
            {bedtimeMode ? (
              <Sun className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            )}
          </button>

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

          {/* Standalone Fullscreen Toggle (gracefully hidden if unsupported) */}
          {fullscreenSupported && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="fullscreen-toggle-button"
              aria-pressed={isFullscreen}
              onClick={(e) => {
                e.currentTarget.blur();
                void toggleDocumentFullscreen().then((next) =>
                  setIsFullscreen(next)
                );
              }}
              aria-label={
                isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'
              }
              title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-[#FFFDF7]/95 backdrop-blur-[2px] border-2 border-[#2D231E] shadow-[0_2px_0_rgba(45,35,30,0.16)] flex items-center justify-center hover:bg-[#FAF1E1] active:scale-95 transition-all duration-150 cursor-pointer shrink-0"
            >
              {isFullscreen ? (
                <Minimize2
                  className="w-4 h-4 sm:w-5 sm:h-5 text-[#2D231E]"
                  aria-hidden="true"
                />
              ) : (
                <Maximize2
                  className="w-4 h-4 sm:w-5 sm:h-5 text-[#2D231E]"
                  aria-hidden="true"
                />
              )}
            </button>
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

      {/* SIDE-STAGE PARROT ECHO TOGGLE BUTTON (68x68+ tap target, never crowds Pip's ears or dock) */}
      {onToggleParrotEcho && (
        <div className="fixed left-2.5 sm:left-5 top-[46%] -translate-y-1/2 z-30 pointer-events-auto">
          <button
            type="button"
            data-testid="parrot-echo-button"
            data-echo-state={parrotEchoState}
            aria-pressed={parrotEchoState !== 'idle'}
            aria-label={
              parrotEchoState === 'idle'
                ? `Start Parrot Echo so ${petName} copies your voice`
                : 'Stop Parrot Echo'
            }
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleParrotEcho();
            }}
            className={`relative flex flex-col items-center justify-center gap-0.5 min-w-[68px] min-h-[68px] sm:min-w-[78px] sm:min-h-[78px] px-2 py-2 rounded-[26px] border-[3px] border-[#2D231E] font-display text-xs sm:text-sm font-extrabold cursor-pointer touch-manipulation select-none active:scale-95 transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5A623] ${
              parrotEchoState === 'listening'
                ? 'bg-[#2BA89E] text-[#FFFDF7] ring-4 ring-[#64E6DA]/80 shadow-[0_4px_0_#2D231E,0_0_22px_rgba(43,168,158,0.72)]'
                : parrotEchoState === 'talking'
                  ? 'bg-[#F4715E] text-[#FFFDF7] ring-4 ring-[#FFE066]/85 shadow-[0_4px_0_#2D231E,0_0_24px_rgba(244,113,94,0.75)] animate-bounce'
                  : 'bg-[#FFF4D6]/96 text-[#2D231E] shadow-[0_4px_0_#2D231E,0_0_16px_rgba(245,184,61,0.45)] hover:bg-[#FFEBB3] hover:-translate-y-0.5'
            }`}
          >
            {parrotEchoState === 'listening' && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1.5 rounded-[30px] border-[3px] border-[#64E6DA] opacity-75 animate-ping"
              />
            )}
            {parrotEchoState === 'talking' && (
              <>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-2 -right-1 text-[#FFE066] text-sm font-black drop-shadow-sm"
                >
                  ✦
                </span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-1.5 -left-1 text-[#FFE066] text-xs font-black drop-shadow-sm"
                >
                  ★
                </span>
              </>
            )}
            {/* Playful Parrot & Soundwave Icon */}
            <svg
              viewBox="0 0 40 40"
              className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 relative z-10"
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
              {parrotEchoState === 'idle' ? 'Echo!' : 'Stop!'}
            </span>
          </button>
        </div>
      )}

      {/* BOTTOM ACTIVITY TOOLS SLOT + SIMPLIFIED 4-BUTTON TODDLER DOCK */}
      <div className="flex flex-col items-center gap-1 sm:gap-1.5 pointer-events-none">
        {/* Mode-specific interactive tools (Feed / Bath / Play) */}
        {children}

        {/* STRICTLY 4 GIANT CHUNKY CANDY-PILL TODDLER BUTTONS: Feed, Bath, Tickle, Play */}
        <nav
          aria-label="Care modes"
          data-testid="bottom-dock"
          className="pointer-events-auto w-full max-w-xl rounded-[30px] sm:rounded-[32px] bg-[#FFFDF7]/96 backdrop-blur-[2px] border-[3px] border-[#2D231E] shadow-[0_7px_0_rgba(45,35,30,0.3)] p-1.5 sm:p-2"
        >
          <div className="grid grid-cols-4 gap-1.5 sm:gap-3">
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
                  className={`relative overflow-hidden flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 min-h-[62px] sm:min-h-[72px] px-1.5 sm:px-3.5 py-1.5 sm:py-2 rounded-[24px] sm:rounded-[26px] font-display text-xs sm:text-base font-bold border-[3px] border-[#2D231E] transition-all duration-150 cursor-pointer touch-manipulation select-none active:scale-95 active:translate-y-[2px] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5A623] ${
                    isActive
                      ? `${btn.activeBg} -translate-y-1.5 shadow-[0_6px_0_#2D231E] ring-4 ${btn.ringColor}`
                      : `${btn.idleBg} shadow-[0_4px_0_#2D231E] hover:-translate-y-0.5`
                  } ${isShimmering ? 'animate-nudge-shimmer' : ''}`}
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
