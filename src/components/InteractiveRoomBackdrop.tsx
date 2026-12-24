import React, { useEffect, useRef, useState } from 'react';
import {
  FUN_SHOP_CATALOG,
  type FunUpgradeId,
  type RoomScene,
} from '../game/petEngine';
import type { CompanionCue } from '../game/localCompanion';
import { soundFx } from '../game/soundFx';
import {
  BEDROOM_DAY_NIGHT_CONFIG,
  STARLOW_COLOR_MODES,
  getBedroomVariantConfig,
  getNextStarlowColor,
  getRoomThemePackVisual,
  getStarlowColorMode,
  resolveCombinedRoomTheme,
  type AmbientParticlePreset,
  type RugPattern,
  type StarlowColorId,
} from '../game/roomThemes';
import livingRoomWebp from '../assets/images/pip_living_room.webp';
import bathRoomWebp from '../assets/images/pip_bath_room.webp';
import nightRoomWebp from '../assets/images/pip_night_room.webp';

export interface InteractiveRoomBackdropProps {
  room: RoomScene;
  petId: string;
  activeRoomTheme?: string;
  unlockedFunIds?: readonly string[];
  highlightedHotspotId?: string | null;
  bedtimeMode: boolean;
  waterOn?: boolean;
  starGlowActive?: boolean;
  starDanceToken?: number;
  interactive?: boolean;
  onToggleBedtime?: () => void;
  onToggleWater?: () => void;
  onPropReact?: (message: string, cue?: CompanionCue, hotspotId?: string) => void;
  onShopToyTap?: (toyId: FunUpgradeId, clientX: number, clientY: number) => void;
  onFishbowlFeed?: (clientX: number, clientY: number) => void;
}

const WEBP_ROOM_IMAGES: Partial<Record<RoomScene, string>> = {
  living: livingRoomWebp,
  bath: bathRoomWebp,
  night: nightRoomWebp,
};

function PetThemedRug({
  pattern,
  primary,
  secondary,
}: {
  pattern: RugPattern;
  primary: string;
  secondary: string;
}) {
  return (
    <svg
      viewBox="0 0 280 76"
      className="w-[240px] sm:w-[320px] h-16 sm:h-20 opacity-85"
      aria-hidden="true"
    >
      <ellipse cx="140" cy="40" rx="126" ry="26" fill={primary} stroke="#2D231E" strokeWidth="3" strokeOpacity="0.4" />
      <ellipse cx="140" cy="40" rx="96" ry="18" fill={secondary} opacity="0.85" />
      {pattern === 'braided' && (
        <ellipse cx="140" cy="40" rx="64" ry="11" fill="none" stroke={primary} strokeWidth="5" strokeDasharray="10 6" />
      )}
      {pattern === 'scallop' && (
        <ellipse cx="140" cy="40" rx="108" ry="21" fill="none" stroke={secondary} strokeWidth="4" strokeDasharray="4 8" strokeLinecap="round" />
      )}
      {pattern === 'gingham' && (
        <path d="M72 40 H208 M140 22 V58" stroke={primary} strokeWidth="5" strokeLinecap="round" opacity="0.55" />
      )}
      {pattern === 'starry' && (
        <>
          <circle cx="96" cy="40" r="4" fill={primary} />
          <circle cx="140" cy="40" r="5" fill={primary} />
          <circle cx="184" cy="40" r="4" fill={primary} />
        </>
      )}
      {pattern === 'striped' && (
        <>
          <path d="M62 34 H218" stroke={primary} strokeWidth="4" strokeLinecap="round" opacity="0.65" />
          <path d="M62 46 H218" stroke={primary} strokeWidth="4" strokeLinecap="round" opacity="0.65" />
        </>
      )}
      {pattern === 'dots' && (
        <>
          <circle cx="90" cy="36" r="4" fill={primary} />
          <circle cx="140" cy="34" r="4.5" fill={primary} />
          <circle cx="190" cy="36" r="4" fill={primary} />
          <circle cx="115" cy="46" r="3.5" fill={primary} />
          <circle cx="165" cy="46" r="3.5" fill={primary} />
        </>
      )}
    </svg>
  );
}

function AmbientRoomParticles({
  particles,
}: {
  particles: readonly AmbientParticlePreset[];
}) {
  const calmParticles = particles.slice(0, 4);
  return (
    <div
      aria-hidden="true"
      data-testid="room-ambient-particles"
      className="pointer-events-none absolute inset-0 z-2 overflow-hidden opacity-75"
    >
      {calmParticles.map((p) => {
        const baseStyle: React.CSSProperties = {
          left: `${p.leftPct}%`,
          top: `${p.topPct}%`,
          animationDelay: `${p.delaySec}s`,
          animationDuration: `${p.durationSec}s`,
        };

        if (p.kind === 'shooting_star') {
          return (
            <span
              key={p.id}
              style={{
                ...baseStyle,
                width: `${p.sizePx}px`,
                background: `linear-gradient(90deg, rgba(255,255,255,0) 0%, ${p.color} 100%)`,
              }}
              className="absolute h-[2.5px] rounded-full animate-shooting-star"
            />
          );
        }

        if (p.kind === 'water_ripple') {
          return (
            <span
              key={p.id}
              style={{
                ...baseStyle,
                width: `${p.sizePx}px`,
                height: `${Math.round(p.sizePx * 0.36)}px`,
                borderColor: p.color,
              }}
              className="absolute rounded-full border-2 opacity-60 animate-water-ripple"
            />
          );
        }

        if (p.kind === 'steam_wisp') {
          return (
            <span
              key={p.id}
              style={{
                ...baseStyle,
                color: p.color,
                fontSize: `${p.sizePx}px`,
              }}
              className="absolute font-bold leading-none animate-steam-rise"
            >
              ∿
            </span>
          );
        }

        if (p.kind === 'bath_bubble') {
          return (
            <span
              key={p.id}
              style={{
                ...baseStyle,
                width: `${p.sizePx}px`,
                height: `${p.sizePx}px`,
                backgroundColor: p.color,
                borderColor: '#4CC2E0',
              }}
              className="absolute rounded-full border-[1.5px] opacity-80 animate-ambient-drift"
            />
          );
        }

        if (p.kind === 'pastel_feather') {
          return (
            <span
              key={p.id}
              style={{
                ...baseStyle,
                color: p.color,
                fontSize: `${p.sizePx}px`,
              }}
              className="absolute leading-none animate-ambient-drift"
            >
              ❦
            </span>
          );
        }

        if (
          p.kind === 'constellation_star' ||
          p.kind === 'tile_glint' ||
          p.kind === 'counter_gleam' ||
          p.kind === 'star_dust'
        ) {
          return (
            <span
              key={p.id}
              style={{
                ...baseStyle,
                color: p.color,
                fontSize: `${p.sizePx}px`,
              }}
              className="absolute leading-none animate-spot-twinkle"
            >
              ✦
            </span>
          );
        }

        return (
          <span
            key={p.id}
            style={{
              ...baseStyle,
              width: `${p.sizePx}px`,
              height: `${p.sizePx}px`,
              backgroundColor: p.color,
            }}
            className="absolute rounded-full animate-ambient-drift"
          />
        );
      })}
    </div>
  );
}

export const InteractiveRoomBackdrop: React.FC<InteractiveRoomBackdropProps> = ({
  room,
  petId,
  activeRoomTheme = 'classic_cottage',
  bedtimeMode,
  waterOn = false,
  starGlowActive = false,
  starDanceToken = 0,
  interactive = true,
  unlockedFunIds = [],
  highlightedHotspotId = null,
  onToggleBedtime,
  onToggleWater,
  onPropReact,
  onShopToyTap,
  onFishbowlFeed,
}) => {
  const { section, overlay } = resolveCombinedRoomTheme(room, petId);
  const bedroomVariant = getBedroomVariantConfig(bedtimeMode);
  const themePackVisual = getRoomThemePackVisual(activeRoomTheme);
  const [imageErrorMap, setImageErrorMap] = useState<Record<string, boolean>>({});
  const [starlowColor, setStarlowColor] = useState<StarlowColorId>('amber');
  const [starlowPuff, setStarlowPuff] = useState(false);
  const [bubblesPopped, setBubblesPopped] = useState(false);
  const [bubblePopStep, setBubblePopStep] = useState(0);
  const [cookieCrumbsBurst, setCookieCrumbsBurst] = useState(false);
  const [duckSplashBurst, setDuckSplashBurst] = useState(false);
  const [windowSunburst, setWindowSunburst] = useState(false);
  const [activePropPulse, setActivePropPulse] = useState<string | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) {
        window.clearTimeout(id);
      }
      timersRef.current = [];
    };
  }, []);

  const scheduleTimeout = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  };

  const pulseProp = (propKey: string, durationMs = 700) => {
    setActivePropPulse(propKey);
    scheduleTimeout(() => {
      setActivePropPulse((curr) => (curr === propKey ? null : curr));
    }, durationMs);
  };

  const effectiveStarlowId: StarlowColorId =
    starGlowActive && starlowColor === 'off' ? 'amber' : starlowColor;
  const effectiveStarlow = getStarlowColorMode(effectiveStarlowId);
  const ambientParticles =
    room === 'living' && !bedtimeMode
      ? section.ambientParticles
      : room === 'night'
        ? BEDROOM_DAY_NIGHT_CONFIG.night.ambientParticles
        : section.ambientParticles;

  const webpSrc = WEBP_ROOM_IMAGES[room];
  const propPointerClass = interactive ? 'pointer-events-auto' : 'pointer-events-none';

  return (
    <div
      data-testid="interactive-room-backdrop"
      data-room-scene={room}
      data-pet-theme={overlay.petId}
      data-room-pack={activeRoomTheme}
      className="absolute inset-0 z-0 overflow-hidden select-none"
      style={{ background: section.fallbackGradient }}
    >
      {themePackVisual.filterOverlay !== 'transparent' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-1"
          style={{ background: themePackVisual.filterOverlay }}
        />
      )}
      {/* 1. Base Room Artwork (Optimized WebP or Layered Storybook Kitchen/Nursery SVG) */}
      {webpSrc && !imageErrorMap[room] ? (
        <img
          src={webpSrc}
          alt={section.alt}
          referrerPolicy="no-referrer"
          onError={() =>
            setImageErrorMap((prev) => ({ ...prev, [room]: true }))
          }
          className="w-full h-full object-cover object-center pointer-events-none"
        />
      ) : room === 'kitchen' ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex flex-col justify-between"
        >
          {/* Upper Sunny Kitchen Wall & Arched Window */}
          <div
            className="relative h-[60%] w-full flex items-center justify-center border-b-[6px] border-[#C99B68]"
            style={{ backgroundColor: '#FFF5DC' }}
          >
            {/* Cozy Kitchen Shelf & Pastel Spice Jars */}
            <div className="hidden sm:flex absolute left-[6%] top-[28%] flex-col items-center">
              <div className="flex items-end gap-1.5 px-2">
                <div className="w-4 h-6 rounded-t-md bg-[#F48A77] border-2 border-[#2D231E]" />
                <div className="w-4 h-7 rounded-t-md bg-[#64D2C7] border-2 border-[#2D231E]" />
                <div className="w-4 h-5 rounded-t-md bg-[#FFD44A] border-2 border-[#2D231E]" />
              </div>
              <div className="w-24 h-2.5 rounded-full bg-[#B9804D] border-2 border-[#2D231E]" />
            </div>

            {/* Wainscoting / Tiled Backsplash & Counter Gleam */}
            <div
              className="absolute bottom-0 inset-x-0 h-[36%] opacity-85 border-t-4 border-[#97C4BA]"
              style={{
                backgroundColor: section.wallBandColor,
                backgroundImage:
                  'linear-gradient(90deg, rgba(255,255,255,0.35) 1px, transparent 1px), linear-gradient(rgba(255,255,255,0.35) 1px, transparent 1px)',
                backgroundSize: '36px 28px',
              }}
            />
            <div
              className="absolute bottom-0 inset-x-0 h-3 opacity-65"
              style={{
                background:
                  'linear-gradient(90deg, rgba(255,255,255,0.15) 0%, rgba(255,253,247,0.8) 50%, rgba(255,255,255,0.15) 100%)',
              }}
            />
            {/* Sunny Kitchen Window */}
            <div className="relative z-10 w-44 h-44 sm:w-64 sm:h-56 rounded-t-full bg-[#BCEBFA] border-[6px] border-[#A77142] shadow-inner overflow-hidden -mt-6">
              <div className="absolute inset-x-0 bottom-0 h-14 bg-[#98D977] rounded-t-[50%]" />
              <div className="absolute top-5 left-7 w-12 h-6 rounded-full bg-white/85" />
              <div className="absolute top-10 right-8 w-14 h-7 rounded-full bg-white/80" />
              <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-1.5 bg-[#A77142]" />
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1.5 bg-[#A77142]" />
            </div>
          </div>
          {/* Warm Kitchen Wood Plank Floor */}
          <div
            className="h-[40%] w-full"
            style={{
              backgroundColor: section.floorColor,
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(128,79,36,0.12) 0px, rgba(128,79,36,0.12) 2px, transparent 2px, transparent 76px)',
            }}
          />
        </div>
      ) : room === 'nursery' ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex flex-col justify-between"
        >
          <div
            className="relative h-[62%] w-full flex items-center justify-center border-b-[6px] border-[#D7A984]"
            style={{
              backgroundColor: '#FFF0E6',
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(255,255,255,0.28) 0px, rgba(255,255,255,0.28) 28px, transparent 28px, transparent 56px)',
            }}
          >
            <div
              className="absolute bottom-0 inset-x-0 h-[34%] opacity-80 border-t-4 border-[#E5B8C0]"
              style={{ backgroundColor: section.wallBandColor }}
            />
            <div className="relative z-10 w-44 h-44 sm:w-60 sm:h-52 rounded-t-full bg-[#DCEEFF] border-[6px] border-[#C99B72] overflow-hidden -mt-4">
              <div className="absolute top-6 left-8 w-14 h-7 rounded-full bg-white/85" />
              <div className="absolute top-12 right-8 w-12 h-6 rounded-full bg-white/75" />
              <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-1.5 bg-[#C99B72]" />
            </div>
            {/* Softly Rocking Nursery Crib Silhouette */}
            <svg
              viewBox="0 0 110 72"
              className="hidden sm:block absolute right-[6%] bottom-2 w-28 h-20 opacity-85 origin-bottom animate-crib-rock"
              aria-hidden="true"
            >
              <rect x="14" y="16" width="82" height="36" rx="8" fill="#FFFDF7" stroke="#C99B72" strokeWidth="3.5" />
              <path d="M28 16 V52 M44 16 V52 M66 16 V52 M82 16 V52" stroke="#C99B72" strokeWidth="2.8" />
              <path d="M12 58 Q55 70 98 58" fill="none" stroke="#9E6236" strokeWidth="4" strokeLinecap="round" />
            </svg>
          </div>
          <div
            className="h-[38%] w-full"
            style={{ backgroundColor: section.floorColor }}
          />
        </div>
      ) : null}

      {/* 1b. Room-Specific Lightweight GPU-Safe Ambient Layers */}
      {room === 'living' && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-1 overflow-hidden">
          {/* Diagonal Sunbeam Rays */}
          <div
            className="absolute -top-12 left-[14%] w-36 sm:w-52 h-[120%] opacity-25 rotate-[18deg]"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,244,180,0.75) 0%, rgba(255,244,180,0) 78%)',
            }}
          />
          <div
            className="absolute -top-12 right-[18%] w-28 sm:w-40 h-[115%] opacity-20 rotate-[18deg]"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,248,205,0.7) 0%, rgba(255,248,205,0) 75%)',
            }}
          />
          {/* Gently Swaying Warm Golden Curtains */}
          <div
            className="hidden sm:block absolute top-0 left-0 w-16 h-48 rounded-br-[42px] opacity-55 origin-top animate-gentle-sway border-r-4"
            style={{
              backgroundColor: bedroomVariant.curtainPrimary,
              borderColor: bedroomVariant.curtainTrim,
            }}
          />
          <div
            className="hidden sm:block absolute top-0 right-0 w-16 h-48 rounded-bl-[42px] opacity-55 origin-top animate-gentle-sway border-l-4"
            style={{
              backgroundColor: bedroomVariant.curtainPrimary,
              borderColor: bedroomVariant.curtainTrim,
              animationDelay: '1.1s',
            }}
          />
        </div>
      )}

      {room === 'bath' && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[14%] h-[24%] z-1 overflow-hidden">
          <div
            className="w-full h-full opacity-35 animate-water-ripple"
            style={{
              background:
                'radial-gradient(ellipse at 50% 50%, rgba(255,255,255,0.55) 0%, rgba(142,213,232,0.18) 55%, rgba(142,213,232,0) 80%)',
            }}
          />
        </div>
      )}

      {room === 'night' && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-1 overflow-hidden">
          {/* Layered Twilight Curtains */}
          <div
            className="hidden sm:block absolute top-0 left-0 w-16 h-52 rounded-br-[44px] opacity-70 origin-top animate-gentle-sway border-r-4"
            style={{
              backgroundColor: BEDROOM_DAY_NIGHT_CONFIG.night.curtainPrimary,
              borderColor: BEDROOM_DAY_NIGHT_CONFIG.night.curtainTrim,
            }}
          />
          <div
            className="hidden sm:block absolute top-0 right-0 w-16 h-52 rounded-bl-[44px] opacity-70 origin-top animate-gentle-sway border-l-4"
            style={{
              backgroundColor: BEDROOM_DAY_NIGHT_CONFIG.night.curtainPrimary,
              borderColor: BEDROOM_DAY_NIGHT_CONFIG.night.curtainTrim,
              animationDelay: '1.3s',
            }}
          />
          {/* Subtle Starlow Bedside Glow */}
          {effectiveStarlow.veilGradient !== 'transparent' && (
            <div
              className="absolute inset-0 transition-opacity duration-500"
              style={{
                background: effectiveStarlow.veilGradient,
                opacity: starGlowActive ? 1 : 0.72,
              }}
            />
          )}
        </div>
      )}

      {room === 'nursery' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[2%] sm:left-[6%] bottom-[22%] w-32 h-32 rounded-full opacity-55 z-1 animate-water-ripple"
          style={{
            background:
              'radial-gradient(circle, rgba(255,224,130,0.68) 0%, rgba(255,224,130,0) 70%)',
          }}
        />
      )}

      <AmbientRoomParticles particles={ambientParticles} />

      {/* 2. Clean Per-Animal Theme Overlay (Wall Hue & Gently Interactive Floor Rug) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ backgroundColor: overlay.wallHueTint }}
      >
        {/* Softly Interactive Floor Rug Landmark */}
        <button
          type="button"
          data-testid="room-prop-floor-rug"
          aria-label="Tap cozy floor rug"
          onClick={() => {
            soundFx.unlock();
            soundFx.playBoing();
            pulseProp('floor-rug', 650);
            onPropReact?.('Boing-boing! Soft cozy rug!', 'jump_happy');
          }}
          className={`${propPointerClass} absolute bottom-[18%] sm:bottom-[19%] left-1/2 -translate-x-1/2 rounded-full cursor-pointer transition-transform duration-200 hover:scale-[1.03] active:scale-95 ${
            activePropPulse === 'floor-rug' ? 'scale-105' : 'scale-100'
          }`}
        >
          <PetThemedRug
            pattern={overlay.rugPattern}
            primary={overlay.rugPrimary}
            secondary={overlay.rugSecondary}
          />
        </button>
      </div>

      {/* 3. INTERACTIVE CARTOON PROPS (Strictly Behind z-10 Pet Rig & z-25/30 Trays) */}

      {/* === BATH TIME PROPS === */}
      {room === 'bath' && (
        <>
          <button
            type="button"
            data-testid="room-prop-bath-duck"
            aria-label="Tap rubber duck"
            onClick={() => {
              soundFx.unlock();
              soundFx.playDuckQuack();
              pulseProp('bath-duck');
              setDuckSplashBurst(true);
              scheduleTimeout(() => setDuckSplashBurst(false), 700);
              onPropReact?.('Quack-quack! Splashy rubber ducky!', 'wash');
            }}
            className={`${propPointerClass} absolute left-[4%] sm:left-[8%] bottom-[28%] w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95 ${
              activePropPulse === 'bath-duck' ? '-translate-y-4 scale-110' : ''
            }`}
          >
            {duckSplashBurst && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-3 text-xs font-black text-[#4CC2E0] animate-sparkle-pop"
              >
                💧 ✦ 💧
              </span>
            )}
            <svg viewBox="0 0 64 58" className="w-14 h-12 sm:w-16 sm:h-14 drop-shadow-md" aria-hidden="true">
              <path d="M10 36 C10 26, 22 26, 30 29 C40 31, 48 27, 52 36 C52 46, 42 50, 28 50 C16 50, 10 45, 10 36 Z" fill="#FFD43B" stroke="#2D231E" strokeWidth="3" />
              <circle cx="38" cy="21" r="11" fill="#FFD43B" stroke="#2D231E" strokeWidth="3" />
              <path d="M48 19 L58 22 L48 26 Z" fill="#F4715E" stroke="#2D231E" strokeWidth="2.4" strokeLinejoin="round" />
              <circle cx="40.5" cy="18.5" r="2.3" fill="#2D231E" />
            </svg>
          </button>

          <button
            type="button"
            data-testid="room-prop-bath-faucet"
            aria-label="Toggle bath faucet water"
            aria-pressed={waterOn}
            onClick={() => {
              soundFx.unlock();
              soundFx.playPop(1.15);
              pulseProp('bath-faucet');
              onToggleWater?.();
            }}
            className={`${propPointerClass} absolute right-[4%] sm:right-[8%] top-[24%] w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-[#FFFDF7]/85 hover:bg-[#FFFDF7] border-2 border-[#2D231E] shadow-md flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-transform ${
              activePropPulse === 'bath-faucet' ? 'scale-110' : ''
            }`}
          >
            {waterOn && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-2.5 text-xs text-white animate-steam-rise"
              >
                ☁
              </span>
            )}
            <svg viewBox="0 0 56 50" className="w-11 h-10" aria-hidden="true">
              <path d="M12 18 H34 C40 18, 44 22, 44 28 V32 H34 V27 H12 Z" fill="#9BD7E6" stroke="#2D231E" strokeWidth="2.6" strokeLinejoin="round" />
              <rect x="16" y="10" width="14" height="6" rx="3" fill="#F4715E" stroke="#2D231E" strokeWidth="2.2" />
              {waterOn ? (
                <path d="M36 35 V45 M42 35 V47" stroke="#38B6D8" strokeWidth="3" strokeLinecap="round" />
              ) : (
                <circle cx="39" cy="39" r="2.2" fill="#38B6D8" className="animate-spot-twinkle" />
              )}
            </svg>
          </button>

          <button
            type="button"
            data-testid="room-prop-bath-bubbles"
            aria-label="Pop soap bubbles"
            onClick={() => {
              soundFx.unlock();
              const nextStep = (bubblePopStep + 1) % 5;
              setBubblePopStep(nextStep);
              soundFx.playPop(1 + nextStep * 0.14);
              setBubblesPopped(true);
              pulseProp('bath-bubbles', 1200);
              scheduleTimeout(() => setBubblesPopped(false), 1200);
              onPropReact?.('Pop-pop! Sparkly soap bubbles!', 'wash');
            }}
            className={`${propPointerClass} absolute right-[5%] sm:right-[10%] bottom-[30%] w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-all ${
              bubblesPopped ? 'scale-125 opacity-25' : 'scale-100 opacity-100 hover:scale-105'
            }`}
          >
            <svg viewBox="0 0 64 64" className="w-14 h-14 drop-shadow-sm" aria-hidden="true">
              <circle cx="26" cy="36" r="15" fill="#E6FBFF" fillOpacity="0.88" stroke="#4CC2E0" strokeWidth="2.6" />
              <circle cx="44" cy="24" r="10" fill="#FFE8F6" fillOpacity="0.85" stroke="#FF9ED2" strokeWidth="2.4" />
              <circle cx="43" cy="44" r="7" fill="#FFFDF7" fillOpacity="0.9" stroke="#4CC2E0" strokeWidth="2" />
              <path d="M20 29 Q24 25 28 27" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            </svg>
          </button>
        </>
      )}

      {/* === LIVING / PLAY ROOM LANDMARKS (Clean Window + Cozy Toy Box + Floor Rug) === */}
      {room === 'living' && (
        <>
          {/* Large Sunlit Window Landmark */}
          <button
            type="button"
            data-testid="room-prop-living-window"
            aria-label="Tap sunny window"
            onClick={() => {
              soundFx.unlock();
              soundFx.playSparkleChime();
              setWindowSunburst(true);
              pulseProp('living-window', 850);
              scheduleTimeout(() => setWindowSunburst(false), 850);
              onPropReact?.('Peek-a-boo sunshine through the window!', 'wave');
            }}
            className={`${propPointerClass} absolute left-1/2 -translate-x-1/2 top-[15%] w-[36%] max-w-[360px] h-[24%] rounded-t-[140px] rounded-b-2xl flex items-start justify-center pt-3 cursor-pointer transition-all duration-300 ${
              windowSunburst
                ? 'bg-[#FFF7CC]/35 ring-2 ring-[#FFD44A]/60'
                : 'bg-transparent hover:bg-[#FFF7CC]/15'
            }`}
          >
            {windowSunburst && (
              <span
                aria-hidden="true"
                className="pointer-events-none text-2xl font-black text-[#FFD44A] drop-shadow animate-sparkle-pop"
              >
                ✦ ☀ ✦
              </span>
            )}
          </button>

          {/* Large Cozy Toy Box Landmark */}
          <button
            type="button"
            data-testid="room-prop-living-toybox"
            aria-label="Tap cozy toy box"
            onClick={() => {
              soundFx.unlock();
              soundFx.playBoing();
              pulseProp('living-toybox', 750);
              onPropReact?.('Yay! Let’s play with our toys!', 'jump_happy');
            }}
            className={`${propPointerClass} absolute left-[4%] sm:left-[8%] bottom-[27%] w-22 h-20 sm:w-28 sm:h-24 rounded-3xl flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform ${
              activePropPulse === 'living-toybox' ? '-translate-y-2 scale-108' : ''
            }`}
          >
            {activePropPulse === 'living-toybox' && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-3 text-base font-black text-[#FFD44A] animate-sparkle-pop"
              >
                ✦ ★ ✦
              </span>
            )}
            <svg viewBox="0 0 96 80" className="w-20 h-18 sm:w-24 sm:h-20 drop-shadow-md" aria-hidden="true">
              <rect x="10" y="16" width="76" height="14" rx="6" fill="#F4715E" stroke="#2D231E" strokeWidth="3" />
              <rect x="12" y="28" width="72" height="44" rx="12" fill="#F5B83D" stroke="#2D231E" strokeWidth="3.2" />
              <path d="M48 38 L51.5 45.5 L60 46.5 L53.5 52 L55.5 60 L48 56 L40.5 60 L42.5 52 L36 46.5 L44.5 45.5 Z" fill="#FFF7CC" stroke="#2D231E" strokeWidth="2.2" strokeLinejoin="round" />
            </svg>
          </button>
        </>
      )}

      {/* === KITCHEN / FEED LANDMARKS (Sunny Window + Fruit Bowl + Floor Rug) === */}
      {room === 'kitchen' && (
        <>
          <button
            type="button"
            data-testid="room-prop-kitchen-window"
            aria-label="Tap sunny kitchen window"
            onClick={() => {
              soundFx.unlock();
              soundFx.playSparkleChime();
              setWindowSunburst(true);
              pulseProp('kitchen-window', 850);
              scheduleTimeout(() => setWindowSunburst(false), 850);
              onPropReact?.('Sunny skies for yummy snack time!', 'wave');
            }}
            className={`${propPointerClass} absolute left-1/2 -translate-x-1/2 top-[15%] w-[30%] max-w-[300px] h-[22%] rounded-t-[130px] rounded-b-2xl flex items-start justify-center pt-2 cursor-pointer transition-all duration-300 ${
              windowSunburst
                ? 'bg-[#FFF7CC]/35 ring-2 ring-[#FFD44A]/60'
                : 'bg-transparent hover:bg-[#FFF7CC]/15'
            }`}
          >
            {windowSunburst && (
              <span
                aria-hidden="true"
                className="pointer-events-none text-2xl font-black text-[#FFD44A] drop-shadow animate-sparkle-pop"
              >
                ✦ ☀ ✦
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="room-prop-kitchen-fruit"
            aria-label="Tap kitchen fruit bowl"
            onClick={() => {
              soundFx.unlock();
              soundFx.playGiggle();
              setCookieCrumbsBurst(true);
              pulseProp('kitchen-fruit');
              scheduleTimeout(() => setCookieCrumbsBurst(false), 700);
              onPropReact?.('Yummy! Sweet fresh fruit bowl!', 'giggle');
            }}
            className={`${propPointerClass} absolute left-[4%] sm:left-[9%] bottom-[29%] w-20 h-18 sm:w-24 sm:h-22 rounded-3xl flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform ${
              activePropPulse === 'kitchen-fruit' ? 'animate-snap-wiggle' : ''
            }`}
          >
            {cookieCrumbsBurst && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-3 text-sm font-black text-[#FFD44A] animate-crumb-burst"
              >
                ✦ ★ ✦
              </span>
            )}
            <svg viewBox="0 0 72 58" className="w-18 h-16 drop-shadow-md" aria-hidden="true">
              <circle cx="26" cy="22" r="9" fill="#F4715E" stroke="#2D231E" strokeWidth="2.4" />
              <circle cx="44" cy="21" r="8.5" fill="#58C472" stroke="#2D231E" strokeWidth="2.4" />
              <path d="M30 14 Q36 8 42 15" fill="none" stroke="#FFD44A" strokeWidth="5" strokeLinecap="round" />
              <path d="M12 28 H60 C58 44, 48 50, 36 50 C24 50, 14 44, 12 28 Z" fill="#FFE8A3" stroke="#2D231E" strokeWidth="2.8" />
            </svg>
          </button>
        </>
      )}

      {/* === BEDROOM / NIGHT LANDMARKS (Starry Window Moon + Starlow Night Lamp + Wake-Up Bed) === */}
      {room === 'night' && (
        <>
          <button
            type="button"
            data-testid="room-prop-night-moon"
            aria-label="Tap starry night window and moon"
            onClick={() => {
              soundFx.unlock();
              soundFx.playSparkleChime();
              pulseProp('night-moon');
              onPropReact?.('Twinkle, twinkle! Sleepy starry moon!', 'yawn');
            }}
            className={`${propPointerClass} absolute right-[6%] sm:right-[12%] top-[20%] w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center cursor-pointer hover:scale-110 active:scale-95 transition-transform ${
              activePropPulse === 'night-moon' ? 'scale-115' : ''
            }`}
          >
            <svg viewBox="0 0 64 64" className="w-16 h-16 drop-shadow-[0_0_14px_rgba(255,224,130,0.8)]" aria-hidden="true">
              <path
                d="M36 10 A20 20 0 1 0 52 44 A15 15 0 1 1 36 10 Z"
                fill="#FFE082"
                stroke="#2D231E"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <circle cx="48" cy="18" r="3.2" fill="#FFF7C2" />
            </svg>
          </button>

          {/* Starlow Nightlight / Star Friend */}
          <button
            type="button"
            data-testid="room-prop-night-lamp"
            data-starlow-color={effectiveStarlow.id}
            aria-label={`Tap Starlow nightlight (${effectiveStarlow.label})`}
            aria-pressed={effectiveStarlow.id !== 'off'}
            onClick={() => {
              soundFx.unlock();
              const nextColor = getNextStarlowColor(starlowColor);
              const nextIdx = STARLOW_COLOR_MODES.findIndex(
                (m) => m.id === nextColor
              );
              const nextMode = getStarlowColorMode(nextColor);
              setStarlowColor(nextColor);
              setStarlowPuff(true);
              soundFx.playStarlowChime(nextIdx >= 0 ? nextIdx : 0);
              pulseProp('night-lamp');
              scheduleTimeout(() => setStarlowPuff(false), 700);
              onPropReact?.(nextMode.reactionLine, 'purr');
            }}
            className={`${propPointerClass} absolute left-[4%] sm:left-[7%] bottom-[28%] w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform ${
              activePropPulse === 'night-lamp' ? 'scale-115' : ''
            }`}
          >
            {starlowPuff && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-3 text-base text-[#FFE082] animate-sparkle-pop"
              >
                ✦ ★ ✦
              </span>
            )}
            <svg viewBox="0 0 64 64" className="w-18 h-18 drop-shadow-md" aria-hidden="true">
              {effectiveStarlow.id !== 'off' && (
                <circle
                  cx="32"
                  cy="28"
                  r={starGlowActive ? 27 : 23}
                  fill={effectiveStarlow.glowColor}
                  className="animate-spot-twinkle"
                />
              )}
              <path
                d="M32 8 L37.8 20.5 L51 22 L41 31 L43.8 44 L32 37.5 L20.2 44 L23 31 L13 22 L26.2 20.5 Z"
                fill={effectiveStarlow.starFill}
                stroke="#2D231E"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              {/* Starlow cozy face */}
              <circle cx="27.5" cy="27" r="1.8" fill="#2D231E" />
              <circle cx="36.5" cy="27" r="1.8" fill="#2D231E" />
              <ellipse cx="24.5" cy="30" rx="2.3" ry="1.4" fill={effectiveStarlow.cheekColor} opacity="0.85" />
              <ellipse cx="39.5" cy="30" rx="2.3" ry="1.4" fill={effectiveStarlow.cheekColor} opacity="0.85" />
              <path d="M29.5 31 Q32 33.5 34.5 31" fill="none" stroke="#2D231E" strokeWidth="1.8" strokeLinecap="round" />
              <rect x="22" y="48" width="20" height="6" rx="3" fill="#9E6236" stroke="#2D231E" strokeWidth="2" />
            </svg>
          </button>

          {/* Tappable Glowing Bed in Nighttime Room (Connected to Day/Night Switch) */}
          <button
            type="button"
            data-testid="room-bed-toggle"
            aria-pressed={bedtimeMode}
            aria-label="Tap cozy bed to wake up for Daytime"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleBedtime?.();
            }}
            className={`${propPointerClass} absolute top-[42%] sm:top-[48%] right-2 sm:right-5 -translate-y-1/2 flex flex-col items-center justify-center gap-0.5 min-w-[76px] min-h-[76px] sm:min-w-[92px] sm:min-h-[92px] px-2.5 py-2 rounded-[26px] border-[3px] border-[#2D231E] bg-[#2C335E]/95 text-[#FFE89E] ring-4 ring-[#FFE082]/70 shadow-[0_4px_0_#2D231E,0_0_24px_rgba(255,224,130,0.68)] hover:bg-[#374074] active:scale-95 transition-all cursor-pointer touch-manipulation select-none`}
          >
            <svg viewBox="0 0 64 52" className="w-11 h-9 sm:w-13 sm:h-10 shrink-0" aria-hidden="true">
              <rect x="6" y="14" width="10" height="28" rx="4" fill="#9E6236" stroke="#2D231E" strokeWidth="2.5" />
              <rect x="50" y="22" width="8" height="20" rx="3" fill="#9E6236" stroke="#2D231E" strokeWidth="2.5" />
              <ellipse cx="21" cy="24" rx="8" ry="5" fill="#FFFDF7" stroke="#2D231E" strokeWidth="2.2" />
              <path d="M16 25 H52 C54 25, 56 27, 56 30 V37 H16 Z" fill="#6B77D8" stroke="#2D231E" strokeWidth="2.5" strokeLinejoin="round" />
              <rect x="9" y="38" width="46" height="5" rx="2" fill="#C68642" stroke="#2D231E" strokeWidth="2.2" />
              <circle cx="48" cy="11" r="7.5" fill="#FFD44A" stroke="#2D231E" strokeWidth="2" />
            </svg>
            <span className="font-display text-[11px] sm:text-xs font-extrabold leading-none">
              Wake Up
            </span>
          </button>
        </>
      )}

      {/* === NURSERY LANDMARKS (Egg Nest + Wind Chime Mobile) === */}
      {room === 'nursery' && (
        <>
          <button
            type="button"
            data-testid="room-prop-nursery-nest"
            aria-label="Tap warm egg nest"
            onClick={() => {
              soundFx.unlock();
              soundFx.playPurr();
              pulseProp('nursery-nest');
              onPropReact?.('Cozy warm nest! Waiting for a mystery egg!', 'purr');
            }}
            className={`${propPointerClass} absolute left-[6%] sm:left-[10%] bottom-[28%] w-18 h-16 sm:w-22 sm:h-20 rounded-full flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform ${
              activePropPulse === 'nursery-nest' ? 'animate-snap-wiggle' : ''
            }`}
          >
            <svg viewBox="0 0 72 52" className="w-16 h-12 drop-shadow-md" aria-hidden="true">
              <ellipse cx="36" cy="34" rx="28" ry="12" fill="#C68642" stroke="#2D231E" strokeWidth="2.8" />
              <ellipse cx="36" cy="30" rx="22" ry="8" fill="#E6B274" />
              <path d="M16 32 Q36 42 56 32" stroke="#8C5828" strokeWidth="2.4" fill="none" />
            </svg>
          </button>

          <button
            type="button"
            data-testid="room-prop-nursery-mobile"
            aria-label="Tap swaying mobile wind chime"
            onClick={() => {
              soundFx.unlock();
              soundFx.playTwinkleThreeNote();
              pulseProp('nursery-mobile');
              onPropReact?.('Ding-a-ling! Soft twinkle wind chime!', 'wave');
            }}
            className={`${propPointerClass} absolute right-[8%] sm:right-[12%] top-[22%] w-18 h-18 rounded-3xl flex items-center justify-center cursor-pointer origin-top animate-gentle-sway hover:scale-105 active:scale-95 transition-transform ${
              activePropPulse === 'nursery-mobile' ? 'rotate-6 scale-110' : ''
            }`}
          >
            <svg viewBox="0 0 64 64" className="w-14 h-14 drop-shadow-sm" aria-hidden="true">
              <path d="M32 4 V18 M14 18 H50" stroke="#9E6236" strokeWidth="3" strokeLinecap="round" />
              <path d="M16 18 V32 M32 18 V38 M48 18 V30" stroke="#2D231E" strokeWidth="1.8" />
              <circle cx="16" cy="34" r="6" fill="#FFD44A" stroke="#2D231E" strokeWidth="2" />
              <circle cx="32" cy="40" r="7" fill="#FF9ED2" stroke="#2D231E" strokeWidth="2" />
              <circle cx="48" cy="32" r="5.5" fill="#7BE3D9" stroke="#2D231E" strokeWidth="2" />
            </svg>
          </button>
        </>
      )}

      {/* === INTERACTIVE ROOM THEME LANDMARK (Unique to Cozy Cottage / Cloud Castle / Rainbow Meadow / Starlight Palace) === */}
      {!bedtimeMode && room !== 'night' && room !== 'nursery' && (
        <button
          type="button"
          data-testid="room-theme-landmark"
          data-room-hotspot="true"
          data-hotspot-id={themePackVisual.landmark.id}
          aria-label={`Tap ${themePackVisual.landmark.label}`}
          onClick={() => {
            soundFx.unlock();
            if (activeRoomTheme === 'pastel_cloud') {
              soundFx.playTwinkleThreeNote();
            } else if (activeRoomTheme === 'rainbow_meadow') {
              soundFx.playSparkleChime();
            } else if (activeRoomTheme === 'starlight_palace' || activeRoomTheme === 'golden_palace') {
              soundFx.playRainbowTreatSfx();
            } else {
              soundFx.playStarlowChime(2);
            }
            pulseProp(themePackVisual.landmark.id);
            onPropReact?.(
              themePackVisual.landmark.spoken,
              themePackVisual.landmark.cue,
              themePackVisual.landmark.id
            );
          }}
          className={`${propPointerClass} absolute left-[15%] sm:left-[18%] top-[20%] sm:top-[21%] min-w-[60px] min-h-[60px] w-16 h-16 sm:w-20 sm:h-20 rounded-[22px] bg-[#FFFDF7]/88 border-[2.5px] border-[#2D231E] shadow-[0_4px_0_rgba(45,35,30,0.22)] flex flex-col items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform ${
            activePropPulse === themePackVisual.landmark.id ? 'animate-tactile-squish' : ''
          } ${
            highlightedHotspotId === themePackVisual.landmark.id
              ? 'ring-4 ring-[#FFD44A]/85 animate-gold-hint-outline'
              : ''
          }`}
        >
          {activePropPulse === themePackVisual.landmark.id && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-4 text-base text-[#FFD44A] animate-sparkle-pop"
            >
              ✦ ★ ✦
            </span>
          )}
          <svg viewBox="0 0 56 56" className="w-11 h-11 sm:w-13 sm:h-13" aria-hidden="true">
            {activeRoomTheme === 'pastel_cloud' ? (
              <>
                <path d="M10 38 C8 31, 15 27, 20 29 C23 22, 34 22, 37 29 C43 27, 48 32, 46 39 C45 43, 12 43, 10 38 Z" fill="#FFFDF7" stroke="#2D231E" strokeWidth="2.5" />
                <path d="M21 35 C21 20, 31 12, 40 14 C37 22, 37 29, 39 35" fill="none" stroke="#F5B83D" strokeWidth="3.2" strokeLinecap="round" />
                <path d="M26 20 V34 M31 18 V34 M36 18 V34" stroke="#F48A9E" strokeWidth="1.8" />
              </>
            ) : activeRoomTheme === 'rainbow_meadow' ? (
              <>
                <circle cx="28" cy="28" r="14" fill="#FFD44A" stroke="#2D231E" strokeWidth="2.5" />
                <circle cx="28" cy="11" r="6" fill="#FF8DA1" stroke="#2D231E" strokeWidth="2" />
                <circle cx="44" cy="22" r="6" fill="#58C472" stroke="#2D231E" strokeWidth="2" />
                <circle cx="40" cy="40" r="6" fill="#4CC2E0" stroke="#2D231E" strokeWidth="2" />
                <circle cx="16" cy="40" r="6" fill="#9D7DE0" stroke="#2D231E" strokeWidth="2" />
                <circle cx="12" cy="22" r="6" fill="#FF9E64" stroke="#2D231E" strokeWidth="2" />
                <circle cx="25" cy="26" r="1.8" fill="#2D231E" />
                <circle cx="31" cy="26" r="1.8" fill="#2D231E" />
                <path d="M24 31 Q28 34 32 31" fill="none" stroke="#2D231E" strokeWidth="2" strokeLinecap="round" />
              </>
            ) : activeRoomTheme === 'starlight_palace' ? (
              <>
                <path d="M28 7 L33 20 L47 22 L36 31 L39 45 L28 37 L17 45 L20 31 L9 22 L23 20 Z" fill="#FFE066" stroke="#2D231E" strokeWidth="2.6" strokeLinejoin="round" />
                <circle cx="28" cy="27" r="5" fill="#C7A8FF" stroke="#2D231E" strokeWidth="2" />
              </>
            ) : activeRoomTheme === 'golden_palace' ? (
              <>
                <circle cx="28" cy="22" r="11" fill="#FFD44A" stroke="#2D231E" strokeWidth="2.5" />
                <path d="M28 5 V9 M13 22 H9 M47 22 H43 M17 11 L14 8 M39 11 L42 8" stroke="#E89B1C" strokeWidth="2.6" strokeLinecap="round" />
                <path d="M20 35 V47 M28 34 V50 M36 35 V47" stroke="#F5B83D" strokeWidth="3.5" strokeLinecap="round" />
                <circle cx="25" cy="21" r="1.6" fill="#2D231E" />
                <circle cx="31" cy="21" r="1.6" fill="#2D231E" />
                <path d="M25 25 Q28 28 31 25" fill="none" stroke="#2D231E" strokeWidth="1.8" strokeLinecap="round" />
              </>
            ) : (
              <>
                <path d="M12 26 L28 12 L44 26 V44 H12 Z" fill="#FFE5B8" stroke="#2D231E" strokeWidth="2.5" strokeLinejoin="round" />
                <path d="M9 27 L28 10 L47 27" fill="none" stroke="#F4715E" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="28" cy="29" r="5" fill="#4A2E20" />
                <circle cx="28" cy="42" r="4" fill="#FFD44A" stroke="#2D231E" strokeWidth="2" />
              </>
            )}
          </svg>
        </button>
      )}

      {/* === CLICKABLE DAYTIME "FEED FISHY" FISHBOWL HOTSPOT === */}
      {!bedtimeMode && room !== 'night' && room !== 'nursery' && (
        <button
          type="button"
          data-testid="room-prop-fishbowl"
          data-room-hotspot="true"
          data-hotspot-id="room-prop-fishbowl"
          aria-label="Feed Fishy in the fishbowl for bonus coins"
          onClick={(e) => {
            soundFx.unlock();
            soundFx.playPop(1.25);
            soundFx.playSparkleChime();
            pulseProp('fishbowl', 750);
            const rect = e.currentTarget.getBoundingClientRect();
            const cx = e.clientX || rect.left + rect.width / 2;
            const cy = e.clientY || rect.top + rect.height / 2;
            onFishbowlFeed?.(cx, cy);
          }}
          className={`${propPointerClass} absolute right-[13%] sm:right-[17%] bottom-[27%] min-w-[56px] min-h-[56px] w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#E8FAFF]/90 hover:bg-[#F2FDFF] border-[2.5px] border-[#2D231E] shadow-[0_4px_0_rgba(45,35,30,0.22)] flex flex-col items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform ${
            activePropPulse === 'fishbowl' ? 'animate-tactile-squish' : ''
          }`}
        >
          {activePropPulse === 'fishbowl' && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-4 text-sm font-black text-[#4CC2E0] animate-sparkle-pop"
            >
              🫧 ✦ 🫧
            </span>
          )}
          <svg viewBox="0 0 64 60" className="w-13 h-12 sm:w-15 sm:h-14" aria-hidden="true">
            {/* Glass Fishbowl */}
            <ellipse cx="32" cy="52" rx="16" ry="4.5" fill="#C68642" stroke="#2D231E" strokeWidth="2" />
            <circle cx="32" cy="31" r="21" fill="#CFF5FF" stroke="#2D231E" strokeWidth="2.6" />
            <path d="M13 32 Q32 27 51 32 C49 44, 41 51, 32 51 C23 51, 15 44, 13 32 Z" fill="#82DCF5" opacity="0.82" />
            {/* Cute Little Goldfish */}
            <path d="M19 35 L13 30 L13 40 Z" fill="#FF8552" stroke="#2D231E" strokeWidth="1.8" strokeLinejoin="round" />
            <ellipse cx="29" cy="35" rx="10" ry="6.5" fill="#FFA447" stroke="#2D231E" strokeWidth="2.2" />
            <circle cx="34" cy="33.5" r="1.8" fill="#2D231E" />
            <path d="M26 30 Q30 25 33 29" fill="#FF8552" stroke="#2D231E" strokeWidth="1.6" strokeLinejoin="round" />
            {/* Tiny Bubbles */}
            <circle cx="42" cy="25" r="2.6" fill="#FFFFFF" stroke="#4CC2E0" strokeWidth="1.4" />
            <circle cx="45" cy="19" r="1.8" fill="#FFFFFF" stroke="#4CC2E0" strokeWidth="1.2" />
            {/* Glass Rim */}
            <ellipse cx="32" cy="11" rx="11" ry="3.2" fill="#E9FAFF" stroke="#2D231E" strokeWidth="2.2" />
          </svg>
        </button>
      )}

      {/* === INTERACTIVE OWNED SHOP TOYS IN ROOM (Alive & Tappable!) === */}
      {!bedtimeMode &&
        room !== 'night' &&
        room !== 'nursery' &&
        unlockedFunIds &&
        unlockedFunIds.length > 0 && (
          <div
            data-testid="room-shop-toys-shelf"
            className="pointer-events-none absolute right-[13%] sm:right-[16%] top-[20%] sm:top-[21%] z-10 flex flex-row gap-2"
          >
            {FUN_SHOP_CATALOG.filter((item) => unlockedFunIds.includes(item.id))
              .slice(0, 3)
              .map((toy) => (
                <button
                  key={toy.id}
                  type="button"
                  data-testid={`room-toy-${toy.id}`}
                  data-room-hotspot="true"
                  data-hotspot-id={`toy-${toy.id}`}
                  aria-label={`Play with ${toy.label}`}
                  onClick={(e) => {
                    pulseProp(`toy-${toy.id}`);
                    onShopToyTap?.(toy.id, e.clientX, e.clientY);
                  }}
                  className={`${propPointerClass} relative min-w-[54px] min-h-[54px] w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#FFFDF7]/92 border-[2.5px] border-[#2D231E] shadow-[0_4px_0_rgba(45,35,30,0.22)] flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform ${
                    activePropPulse === `toy-${toy.id}` ? 'animate-tactile-squish' : ''
                  } ${
                    highlightedHotspotId === `toy-${toy.id}`
                      ? 'ring-4 ring-[#FFD44A]/85 animate-gold-hint-outline'
                      : ''
                  }`}
                >
                  {activePropPulse === `toy-${toy.id}` && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-3 text-sm text-[#FFD44A] animate-sparkle-pop"
                    >
                      ✦ ★
                    </span>
                  )}
                  <svg viewBox="0 0 48 48" className="w-10 h-10 sm:w-11 sm:h-11" aria-hidden="true">
                    {toy.id === 'giggle_maracas' ? (
                      <>
                        <rect x="20" y="26" width="6" height="15" rx="3" fill="#F5B83D" stroke="#2D231E" strokeWidth="2.2" />
                        <ellipse cx="23" cy="17" rx="10" ry="11" fill="#F4715E" stroke="#2D231E" strokeWidth="2.4" />
                        <path d="M13 17 H33" stroke="#FFE066" strokeWidth="3.5" />
                      </>
                    ) : toy.id === 'squeaky_duck_toy' ? (
                      <>
                        <path d="M9 30 C9 22, 18 22, 24 24 C31 26, 37 23, 39 30 C39 37, 31 40, 22 40 C13 40, 9 36, 9 30 Z" fill="#FFD43B" stroke="#2D231E" strokeWidth="2.4" />
                        <circle cx="29" cy="18" r="8" fill="#FFD43B" stroke="#2D231E" strokeWidth="2.4" />
                        <path d="M36 17 L43 19 L36 22 Z" fill="#F4715E" stroke="#2D231E" strokeWidth="2" />
                        <circle cx="31" cy="16" r="1.8" fill="#2D231E" />
                      </>
                    ) : toy.id === 'sparkle_treats' ? (
                      <>
                        <rect x="13" y="15" width="22" height="25" rx="7" fill="#FFF4CC" stroke="#2D231E" strokeWidth="2.4" />
                        <rect x="15" y="9" width="18" height="6" rx="3" fill="#F4715E" stroke="#2D231E" strokeWidth="2.2" />
                        <path d="M24 20 L26.5 25 L32 26 L28 29.5 L29 35 L24 32 L19 35 L20 29.5 L16 26 L21.5 25 Z" fill="#FFD44A" stroke="#2D231E" strokeWidth="1.6" />
                      </>
                    ) : toy.id === 'disco_wand' ? (
                      <>
                        <path d="M11 39 L24 24" stroke="#9D7DE0" strokeWidth="5" strokeLinecap="round" />
                        <circle cx="30" cy="17" r="10" fill="#E3F7FC" stroke="#FF8DA1" strokeWidth="3.2" />
                        <circle cx="30" cy="17" r="10" fill="none" stroke="#2D231E" strokeWidth="1.6" />
                      </>
                    ) : toy.id === 'rainbow_trail' ? (
                      <>
                        <path d="M24 26 V42" stroke="#C9831B" strokeWidth="3.8" strokeLinecap="round" />
                        <circle cx="24" cy="22" r="11" fill="#FF9ED6" stroke="#2D231E" strokeWidth="2.4" />
                        <path d="M24 11 V33 M13 22 H35" stroke="#FFE066" strokeWidth="3" />
                        <circle cx="24" cy="22" r="4" fill="#FFFDF7" stroke="#2D231E" strokeWidth="2" />
                      </>
                    ) : toy.id === 'golden_star_wand' ? (
                      <>
                        <path d="M10 40 L25 25" stroke="#D9821E" strokeWidth="5" strokeLinecap="round" />
                        <path d="M30 7 L33 15 L42 16 L35 21 L37 29 L30 25 L23 29 L25 21 L18 16 L27 15 Z" fill="#FFD44A" stroke="#2D231E" strokeWidth="2.2" strokeLinejoin="round" />
                      </>
                    ) : (
                      <>
                        <rect x="10" y="21" width="28" height="19" rx="8" fill="#9D7DE0" stroke="#2D231E" strokeWidth="2.4" />
                        <circle cx="24" cy="30" r="6" fill="#E3FAFF" stroke="#2D231E" strokeWidth="2" />
                        <circle cx="36" cy="13" r="4.5" fill="#B8F0FF" stroke="#2D231E" strokeWidth="1.8" />
                        <circle cx="24" cy="11" r="3.5" fill="#FFE8F6" stroke="#2D231E" strokeWidth="1.6" />
                      </>
                    )}
                  </svg>
                </button>
              ))}
          </div>
        )}

      {/* 4. Soft Room Vignette + Bedtime Veil + Magical Room-Wide Star Dance Wave */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: section.vignetteGradient }}
      />
      {bedtimeMode && (
        <div
          aria-hidden="true"
          data-testid="bedtime-ambient-veil"
          className="pointer-events-none absolute inset-0 bg-[#141938]/24 transition-opacity duration-500"
        />
      )}
      {bedtimeMode && starGlowActive && (
        <div
          key={`star-dance-${starDanceToken}`}
          aria-hidden="true"
          data-testid="bedtime-star-glow-overlay"
          className="pointer-events-none fixed inset-0 z-15 overflow-hidden"
        >
          {[
            { left: '6%', top: '16%', size: 28, color: '#FFE066', anim: 'animate-star-dance-swirl', delay: '0s', dur: '4.1s', shape: 'five' },
            { left: '12%', top: '34%', size: 22, color: '#FFF6CC', anim: 'animate-star-dance-arc', delay: '0.18s', dur: '4.6s', shape: 'four' },
            { left: '18%', top: '62%', size: 30, color: '#FFD480', anim: 'animate-star-dance-float', delay: '0.32s', dur: '3.9s', shape: 'five' },
            { left: '24%', top: '22%', size: 20, color: '#D8C8FF', anim: 'animate-star-dance-swirl', delay: '0.12s', dur: '4.4s', shape: 'four' },
            { left: '29%', top: '46%', size: 26, color: '#FFE8A3', anim: 'animate-star-dance-arc', delay: '0.45s', dur: '4.9s', shape: 'five' },
            { left: '34%', top: '14%', size: 18, color: '#B8F0FF', anim: 'animate-star-dance-float', delay: '0.24s', dur: '3.8s', shape: 'four' },
            { left: '39%', top: '70%', size: 24, color: '#FFD1E8', anim: 'animate-star-dance-swirl', delay: '0.52s', dur: '4.5s', shape: 'five' },
            { left: '44%', top: '26%', size: 32, color: '#FFE066', anim: 'animate-star-dance-float', delay: '0.08s', dur: '4.2s', shape: 'five' },
            { left: '50%', top: '16%', size: 22, color: '#FFFDF0', anim: 'animate-star-dance-arc', delay: '0.38s', dur: '4.7s', shape: 'four' },
            { left: '55%', top: '58%', size: 26, color: '#C7B8FF', anim: 'animate-star-dance-swirl', delay: '0.22s', dur: '4.3s', shape: 'five' },
            { left: '60%', top: '32%', size: 20, color: '#FFE082', anim: 'animate-star-dance-float', delay: '0.6s', dur: '3.7s', shape: 'four' },
            { left: '66%', top: '18%', size: 30, color: '#FFD44A', anim: 'animate-star-dance-arc', delay: '0.14s', dur: '4.8s', shape: 'five' },
            { left: '71%', top: '48%', size: 24, color: '#FFF6D1', anim: 'animate-star-dance-swirl', delay: '0.42s', dur: '4.1s', shape: 'four' },
            { left: '76%', top: '26%', size: 28, color: '#FFD1EC', anim: 'animate-star-dance-float', delay: '0.28s', dur: '4.0s', shape: 'five' },
            { left: '82%', top: '64%', size: 22, color: '#FFE066', anim: 'animate-star-dance-arc', delay: '0.5s', dur: '4.6s', shape: 'four' },
            { left: '88%', top: '20%', size: 32, color: '#FFF3B0', anim: 'animate-star-dance-swirl', delay: '0.05s', dur: '4.3s', shape: 'five' },
            { left: '92%', top: '44%', size: 20, color: '#B8F0FF', anim: 'animate-star-dance-float', delay: '0.35s', dur: '3.9s', shape: 'four' },
            { left: '9%', top: '50%', size: 20, color: '#FFD8EB', anim: 'animate-star-dance-float', delay: '0.66s', dur: '4.2s', shape: 'four' },
            { left: '21%', top: '76%', size: 26, color: '#FFE066', anim: 'animate-star-dance-arc', delay: '0.16s', dur: '4.5s', shape: 'five' },
            { left: '32%', top: '38%', size: 18, color: '#FFFDF5', anim: 'animate-star-dance-swirl', delay: '0.72s', dur: '4.0s', shape: 'four' },
            { left: '47%', top: '42%', size: 22, color: '#FFE8A3', anim: 'animate-star-dance-swirl', delay: '0.3s', dur: '4.4s', shape: 'five' },
            { left: '58%', top: '74%', size: 28, color: '#FFD44A', anim: 'animate-star-dance-float', delay: '0.48s', dur: '3.8s', shape: 'five' },
            { left: '68%', top: '62%', size: 20, color: '#D8C8FF', anim: 'animate-star-dance-arc', delay: '0.62s', dur: '4.7s', shape: 'four' },
            { left: '79%', top: '38%', size: 26, color: '#FFF3B0', anim: 'animate-star-dance-swirl', delay: '0.2s', dur: '4.2s', shape: 'five' },
            { left: '86%', top: '54%', size: 18, color: '#FFD1E8', anim: 'animate-star-dance-float', delay: '0.56s', dur: '3.9s', shape: 'four' },
            { left: '15%', top: '24%', size: 24, color: '#B8F0FF', anim: 'animate-star-dance-arc', delay: '0.4s', dur: '4.6s', shape: 'five' },
          ].map((star, idx) => (
            <svg
              key={idx}
              viewBox="0 0 32 32"
              width={star.size}
              height={star.size}
              data-testid="dancing-bedtime-star"
              style={{
                left: star.left,
                top: star.top,
                animationDelay: star.delay,
                animationDuration: star.dur,
              }}
              className={`absolute ${star.anim} drop-shadow-[0_0_8px_rgba(255,229,127,0.92)]`}
            >
              {star.shape === 'five' ? (
                <path
                  d="M16 2 L19.8 11.2 L29.6 12 L22.2 18.4 L24.5 28 L16 22.8 L7.5 28 L9.8 18.4 L2.4 12 L12.2 11.2 Z"
                  fill={star.color}
                  stroke="#FFFDF7"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
              ) : (
                <path
                  d="M16 2 Q17.6 14.4 30 16 Q17.6 17.6 16 30 Q14.4 17.6 2 16 Q14.4 14.4 16 2 Z"
                  fill={star.color}
                />
              )}
            </svg>
          ))}
        </div>
      )}
    </div>
  );
};
