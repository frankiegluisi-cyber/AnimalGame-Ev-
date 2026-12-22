import React, { useEffect, useRef, useState } from 'react';
import type { RoomScene } from '../game/petEngine';
import type { CompanionCue } from '../game/localCompanion';
import { soundFx } from '../game/soundFx';
import {
  getRoomThemePackVisual,
  resolveCombinedRoomTheme,
  type FloatingPropStyle,
  type PosterMotif,
  type RugPattern,
} from '../game/roomThemes';
import livingRoomWebp from '../assets/images/pip_living_room.webp';
import bathRoomWebp from '../assets/images/pip_bath_room.webp';
import nightRoomWebp from '../assets/images/pip_night_room.webp';

export interface InteractiveRoomBackdropProps {
  room: RoomScene;
  petId: string;
  activeRoomTheme?: string;
  bedtimeMode: boolean;
  waterOn?: boolean;
  starGlowActive?: boolean;
  interactive?: boolean;
  onToggleBedtime?: () => void;
  onToggleWater?: () => void;
  onPropReact?: (message: string, cue?: CompanionCue) => void;
}

const WEBP_ROOM_IMAGES: Partial<Record<RoomScene, string>> = {
  living: livingRoomWebp,
  bath: bathRoomWebp,
  night: nightRoomWebp,
};

function PetPosterMotif({
  motif,
  accent,
  secondary,
}: {
  motif: PosterMotif;
  accent: string;
  secondary: string;
}) {
  return (
    <svg viewBox="0 0 48 48" className="w-8 h-8 sm:w-10 sm:h-10" aria-hidden="true">
      {motif === 'acorn' && (
        <>
          <path d="M16 22 C16 32, 22 39, 24 41 C26 39, 32 32, 32 22 Z" fill={accent} stroke="#2D231E" strokeWidth="2.4" />
          <path d="M13 22 C13 15, 35 15, 35 22 Z" fill="#9E6236" stroke="#2D231E" strokeWidth="2.4" />
          <path d="M24 15 V10" stroke="#2D231E" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      {motif === 'carrot' && (
        <>
          <path d="M20 18 L28 18 L24 41 Z" fill={accent} stroke="#2D231E" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M24 18 C20 11, 16 12, 19 17 M24 18 C24 10, 26 10, 24 17 M24 18 C28 11, 32 12, 29 17" fill="none" stroke="#58C472" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      {motif === 'paw' && (
        <>
          <ellipse cx="24" cy="30" rx="8" ry="6.5" fill={accent} stroke="#2D231E" strokeWidth="2.2" />
          <circle cx="15" cy="20" r="3.2" fill={secondary} stroke="#2D231E" strokeWidth="2" />
          <circle cx="21" cy="16" r="3.2" fill={secondary} stroke="#2D231E" strokeWidth="2" />
          <circle cx="27" cy="16" r="3.2" fill={secondary} stroke="#2D231E" strokeWidth="2" />
          <circle cx="33" cy="20" r="3.2" fill={secondary} stroke="#2D231E" strokeWidth="2" />
        </>
      )}
      {motif === 'star' && (
        <path
          d="M24 8 L28.5 18.5 L40 19.5 L31 27 L33.8 38 L24 32 L14.2 38 L17 27 L8 19.5 L19.5 18.5 Z"
          fill={secondary}
          stroke="#2D231E"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      )}
      {motif === 'rainbow' && (
        <>
          <path d="M8 33 A16 16 0 0 1 40 33" fill="none" stroke="#F4715E" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M12 33 A12 12 0 0 1 36 33" fill="none" stroke="#FFD44A" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M16 33 A8 8 0 0 1 32 33" fill="none" stroke={accent} strokeWidth="4.5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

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
    </svg>
  );
}

function FloatingMotifGlyph({ style, accent }: { style: FloatingPropStyle; accent: string }) {
  if (style === 'heart') return <span style={{ color: accent }}>♥</span>;
  if (style === 'petal') return <span style={{ color: accent }}>✿</span>;
  if (style === 'moon') return <span style={{ color: accent }}>☾</span>;
  if (style === 'bubble') return <span style={{ color: accent }}>○</span>;
  return <span style={{ color: accent }}>✦</span>;
}

export const InteractiveRoomBackdrop: React.FC<InteractiveRoomBackdropProps> = ({
  room,
  petId,
  activeRoomTheme = 'classic_cottage',
  bedtimeMode,
  waterOn = false,
  starGlowActive = false,
  interactive = true,
  onToggleBedtime,
  onToggleWater,
  onPropReact,
}) => {
  const { section, overlay } = resolveCombinedRoomTheme(room, petId);
  const themePackVisual = getRoomThemePackVisual(activeRoomTheme);
  const [imageErrorMap, setImageErrorMap] = useState<Record<string, boolean>>({});
  const [fairyLightsOn, setFairyLightsOn] = useState(true);
  const [nightLightOn, setNightLightOn] = useState(true);
  const [bubblesPopped, setBubblesPopped] = useState(false);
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

  const pulseProp = (propKey: string, durationMs = 700) => {
    setActivePropPulse(propKey);
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      setActivePropPulse((curr) => (curr === propKey ? null : curr));
    }, durationMs);
    timersRef.current.push(id);
  };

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
            {/* Wainscoting / Tiled Backsplash */}
            <div
              className="absolute bottom-0 inset-x-0 h-[36%] opacity-85 border-t-4 border-[#97C4BA]"
              style={{
                backgroundColor: section.wallBandColor,
                backgroundImage:
                  'linear-gradient(90deg, rgba(255,255,255,0.35) 1px, transparent 1px), linear-gradient(rgba(255,255,255,0.35) 1px, transparent 1px)',
                backgroundSize: '36px 28px',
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
            style={{ backgroundColor: '#FFF0E6' }}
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
          </div>
          <div
            className="h-[38%] w-full"
            style={{ backgroundColor: section.floorColor }}
          />
        </div>
      ) : null}

      {/* 2. Per-Animal Theme Overlay (Wall Hue, Framed Motif Poster, Floor Rug, Floating Motifs) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ backgroundColor: overlay.wallHueTint }}
      >
        {/* Framed Pet-Themed Poster on Left Wall */}
        <div
          className="hidden sm:flex absolute left-[5%] top-[18%] w-16 h-18 rounded-2xl bg-[#FFFDF7]/92 border-[3px] shadow-md items-center justify-center"
          style={{ borderColor: overlay.trimAccent }}
        >
          <PetPosterMotif
            motif={overlay.posterMotif}
            accent={overlay.trimAccent}
            secondary={overlay.secondaryAccent}
          />
        </div>

        {/* Per-Animal Floor Rug Accent */}
        <div className="absolute bottom-[18%] sm:bottom-[19%] left-1/2 -translate-x-1/2">
          <PetThemedRug
            pattern={overlay.rugPattern}
            primary={overlay.rugPrimary}
            secondary={overlay.rugSecondary}
          />
        </div>

        {/* Gentle Ambient Floating Motifs */}
        <div className="absolute left-[18%] top-[24%] text-lg opacity-65 animate-float-gentle">
          <FloatingMotifGlyph style={overlay.floatingPropStyle} accent={overlay.trimAccent} />
        </div>
        <div
          className="absolute right-[19%] top-[22%] text-xl opacity-65 animate-float-gentle"
          style={{ animationDelay: '0.7s' }}
        >
          <FloatingMotifGlyph style={overlay.floatingPropStyle} accent={overlay.secondaryAccent} />
        </div>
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
              soundFx.playSqueak();
              pulseProp('bath-duck');
              onPropReact?.('Quack-quack! Splashy rubber ducky!', 'wash');
            }}
            className={`${propPointerClass} absolute left-[4%] sm:left-[8%] bottom-[28%] w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95 ${
              activePropPulse === 'bath-duck' ? '-translate-y-4 scale-110' : ''
            }`}
          >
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
            className={`${propPointerClass} absolute right-[4%] sm:right-[8%] top-[24%] w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-[#FFFDF7]/80 hover:bg-[#FFFDF7] border-2 border-[#2D231E] shadow-md flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-transform ${
              activePropPulse === 'bath-faucet' ? 'scale-110' : ''
            }`}
          >
            <svg viewBox="0 0 56 50" className="w-11 h-10" aria-hidden="true">
              <path d="M12 18 H34 C40 18, 44 22, 44 28 V32 H34 V27 H12 Z" fill="#9BD7E6" stroke="#2D231E" strokeWidth="2.6" strokeLinejoin="round" />
              <rect x="16" y="10" width="14" height="6" rx="3" fill="#F4715E" stroke="#2D231E" strokeWidth="2.2" />
              {waterOn && (
                <path d="M36 35 V45 M42 35 V47" stroke="#38B6D8" strokeWidth="3" strokeLinecap="round" />
              )}
            </svg>
          </button>

          <button
            type="button"
            data-testid="room-prop-bath-bubbles"
            aria-label="Pop soap bubbles"
            onClick={() => {
              soundFx.unlock();
              soundFx.playPop(1.3);
              setBubblesPopped(true);
              pulseProp('bath-bubbles', 1400);
              const t = window.setTimeout(() => {
                timersRef.current = timersRef.current.filter((x) => x !== t);
                setBubblesPopped(false);
              }, 1400);
              timersRef.current.push(t);
              onPropReact?.('Pop-pop! Sparkly soap bubbles!', 'wash');
            }}
            className={`${propPointerClass} absolute right-[5%] sm:right-[10%] bottom-[30%] w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-all ${
              bubblesPopped ? 'scale-125 opacity-25' : 'scale-100 opacity-100 hover:scale-105'
            }`}
          >
            <svg viewBox="0 0 64 64" className="w-14 h-14 drop-shadow-sm" aria-hidden="true">
              <circle cx="26" cy="36" r="15" fill="#E6FBFF" fillOpacity="0.88" stroke="#4CC2E0" strokeWidth="2.6" />
              <circle cx="44" cy="24" r="10" fill="#E6FBFF" fillOpacity="0.88" stroke="#4CC2E0" strokeWidth="2.4" />
              <circle cx="43" cy="44" r="7" fill="#FFFDF7" fillOpacity="0.9" stroke="#4CC2E0" strokeWidth="2" />
              <path d="M20 29 Q24 25 28 27" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            </svg>
          </button>
        </>
      )}

      {/* === LIVING / PLAY ROOM PROPS === */}
      {room === 'living' && (
        <>
          <button
            type="button"
            data-testid="room-prop-living-lamp"
            aria-label="Toggle cozy fairy lights"
            aria-pressed={fairyLightsOn}
            onClick={() => {
              soundFx.unlock();
              soundFx.playSparkleChime();
              setFairyLightsOn((v) => !v);
              pulseProp('living-lamp');
              onPropReact?.('Twinkle-glow! Warm fairy lamp lights!', 'wave');
            }}
            className={`${propPointerClass} absolute left-[3%] sm:left-[7%] bottom-[30%] w-16 h-20 sm:w-20 sm:h-24 rounded-3xl flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform ${
              activePropPulse === 'living-lamp' ? 'scale-110' : ''
            }`}
          >
            <svg viewBox="0 0 64 76" className="w-14 h-16 drop-shadow-md" aria-hidden="true">
              {fairyLightsOn && (
                <circle cx="32" cy="24" r="24" fill="#FFE885" opacity="0.45" />
              )}
              <path d="M16 34 L22 14 H42 L48 34 Z" fill={fairyLightsOn ? '#FFE066' : '#E6DFD3'} stroke="#2D231E" strokeWidth="2.8" strokeLinejoin="round" />
              <rect x="29" y="34" width="6" height="24" fill="#9E6236" stroke="#2D231E" strokeWidth="2.4" />
              <ellipse cx="32" cy="60" rx="14" ry="5" fill="#9E6236" stroke="#2D231E" strokeWidth="2.4" />
            </svg>
          </button>

          <button
            type="button"
            data-testid="room-prop-living-pillow"
            aria-label="Bounce cozy floor pillow"
            onClick={() => {
              soundFx.unlock();
              soundFx.playBoing();
              pulseProp('living-pillow');
              onPropReact?.('Boing-boing! Squishy floor pillow!', 'jump_happy');
            }}
            className={`${propPointerClass} absolute right-[15%] sm:right-[19%] bottom-[26%] w-16 h-14 sm:w-20 sm:h-16 rounded-2xl flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform ${
              activePropPulse === 'living-pillow' ? '-translate-y-4 scale-110' : ''
            }`}
          >
            <svg viewBox="0 0 64 48" className="w-14 h-11 drop-shadow-sm" aria-hidden="true">
              <rect x="8" y="10" width="48" height="30" rx="12" fill={overlay.rugPrimary} stroke="#2D231E" strokeWidth="2.8" />
              <path d="M18 25 Q32 30 46 25" stroke="#FFFDF7" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.7" />
            </svg>
          </button>

          <button
            type="button"
            data-testid="room-prop-living-butterfly"
            aria-label="Tap fluttering window butterfly"
            onClick={() => {
              soundFx.unlock();
              soundFx.playWandShimmer();
              pulseProp('living-butterfly');
              onPropReact?.('Flutter-flutter! Hello pretty butterfly!', 'happy' as unknown as CompanionCue);
            }}
            className={`${propPointerClass} absolute right-[6%] sm:right-[11%] top-[23%] w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center cursor-pointer hover:scale-110 active:scale-95 transition-transform ${
              activePropPulse === 'living-butterfly' ? '-translate-y-3 rotate-12 scale-115' : ''
            }`}
          >
            <svg viewBox="0 0 56 48" className="w-12 h-10 drop-shadow-sm" aria-hidden="true">
              <path d="M26 24 C10 8, 4 22, 16 29 C8 36, 16 42, 26 32 Z" fill="#FF9ED2" stroke="#2D231E" strokeWidth="2.4" />
              <path d="M30 24 C46 8, 52 22, 40 29 C48 36, 40 42, 30 32 Z" fill="#FFE066" stroke="#2D231E" strokeWidth="2.4" />
              <rect x="26" y="18" width="4" height="18" rx="2" fill="#2D231E" />
            </svg>
          </button>
        </>
      )}

      {/* === KITCHEN / FEED PROPS === */}
      {room === 'kitchen' && (
        <>
          <button
            type="button"
            data-testid="room-prop-kitchen-fruit"
            aria-label="Tap kitchen fruit bowl"
            onClick={() => {
              soundFx.unlock();
              soundFx.playPop(1.1);
              pulseProp('kitchen-fruit');
              onPropReact?.('Yum-yum! Fresh apples and sunny bananas!', 'eat');
            }}
            className={`${propPointerClass} absolute left-[4%] sm:left-[9%] bottom-[29%] w-18 h-16 sm:w-22 sm:h-20 rounded-3xl flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform ${
              activePropPulse === 'kitchen-fruit' ? 'animate-snap-wiggle' : ''
            }`}
          >
            <svg viewBox="0 0 72 58" className="w-16 h-14 drop-shadow-md" aria-hidden="true">
              <circle cx="26" cy="22" r="9" fill="#F4715E" stroke="#2D231E" strokeWidth="2.4" />
              <circle cx="44" cy="21" r="8.5" fill="#58C472" stroke="#2D231E" strokeWidth="2.4" />
              <path d="M30 14 Q36 8 42 15" fill="none" stroke="#FFD44A" strokeWidth="5" strokeLinecap="round" />
              <path d="M12 28 H60 C58 44, 48 50, 36 50 C24 50, 14 44, 12 28 Z" fill="#FFE8A3" stroke="#2D231E" strokeWidth="2.8" />
            </svg>
          </button>

          <button
            type="button"
            data-testid="room-prop-kitchen-kettle"
            aria-label="Tap whistling tea kettle"
            onClick={() => {
              soundFx.unlock();
              soundFx.playSqueak();
              soundFx.playDustPuff();
              pulseProp('kitchen-kettle', 900);
              onPropReact?.('Toot-puff! Cozy warm milk kettle!', 'eat');
            }}
            className={`${propPointerClass} absolute right-[15%] sm:right-[18%] bottom-[31%] w-16 h-16 sm:w-20 sm:h-20 rounded-3xl flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform ${
              activePropPulse === 'kitchen-kettle' ? '-translate-y-2 scale-110' : ''
            }`}
          >
            {activePropPulse === 'kitchen-kettle' && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-5 text-lg text-white drop-shadow-sm animate-sparkle-pop"
              >
                ☁ ✦
              </span>
            )}
            <svg viewBox="0 0 64 58" className="w-14 h-13 drop-shadow-md" aria-hidden="true">
              <path d="M18 22 C18 14, 44 14, 44 22 L48 44 H14 Z" fill="#64D2C7" stroke="#2D231E" strokeWidth="2.8" strokeLinejoin="round" />
              <path d="M22 14 C22 6, 40 6, 40 14" fill="none" stroke="#2D231E" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M44 28 L55 21 L53 31 Z" fill="#64D2C7" stroke="#2D231E" strokeWidth="2.4" strokeLinejoin="round" />
            </svg>
          </button>

          <button
            type="button"
            data-testid="room-prop-kitchen-clock"
            aria-label="Tap cozy kitchen wall clock"
            onClick={() => {
              soundFx.unlock();
              soundFx.playSparkleChime();
              pulseProp('kitchen-clock');
              onPropReact?.('Tick-tock chime! Snack o’clock!', 'wave');
            }}
            className={`${propPointerClass} absolute right-[5%] sm:right-[10%] top-[23%] w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform ${
              activePropPulse === 'kitchen-clock' ? 'animate-snap-wiggle' : ''
            }`}
          >
            <svg viewBox="0 0 56 56" className="w-13 h-13 drop-shadow-md" aria-hidden="true">
              <circle cx="28" cy="28" r="22" fill="#FFFDF7" stroke="#9E6236" strokeWidth="4.5" />
              <circle cx="28" cy="28" r="22" fill="none" stroke="#2D231E" strokeWidth="2" />
              <path d="M28 28 V16 M28 28 L36 32" stroke="#2D231E" strokeWidth="2.8" strokeLinecap="round" />
              <circle cx="28" cy="28" r="2.5" fill="#F4715E" />
            </svg>
          </button>
        </>
      )}

      {/* === BEDROOM / NIGHT PROPS === */}
      {room === 'night' && (
        <>
          <button
            type="button"
            data-testid="room-prop-night-moon"
            aria-label="Tap twinkling moon and stars"
            onClick={() => {
              soundFx.unlock();
              soundFx.playSparkleChime();
              pulseProp('night-moon');
              onPropReact?.('Twinkle, twinkle! Sleepy starry moon!', 'yawn');
            }}
            className={`${propPointerClass} absolute right-[6%] sm:right-[12%] top-[20%] w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center cursor-pointer hover:scale-110 active:scale-95 transition-transform ${
              activePropPulse === 'night-moon' ? 'scale-120' : ''
            }`}
          >
            <svg viewBox="0 0 64 64" className="w-14 h-14 drop-shadow-[0_0_12px_rgba(255,224,130,0.75)]" aria-hidden="true">
              <path
                d="M36 10 A20 20 0 1 0 52 44 A15 15 0 1 1 36 10 Z"
                fill="#FFE082"
                stroke="#2D231E"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <circle cx="48" cy="18" r="3" fill="#FFF7C2" />
            </svg>
          </button>

          <button
            type="button"
            data-testid="room-prop-night-lamp"
            aria-label="Toggle cozy nightlight"
            aria-pressed={nightLightOn}
            onClick={() => {
              soundFx.unlock();
              soundFx.playSoftClick();
              setNightLightOn((v) => !v);
              pulseProp('night-lamp');
              onPropReact?.(
                nightLightOn
                  ? 'Soft moonlight glow!'
                  : 'Warm cozy nightlight ON!',
                'purr'
              );
            }}
            className={`${propPointerClass} absolute left-[4%] sm:left-[7%] bottom-[28%] w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform ${
              activePropPulse === 'night-lamp' ? 'scale-110' : ''
            }`}
          >
            <svg viewBox="0 0 56 56" className="w-13 h-13" aria-hidden="true">
              {nightLightOn && (
                <circle cx="28" cy="26" r="22" fill="#FFE082" opacity="0.4" />
              )}
              <path
                d="M31 11 A14 14 0 1 0 42 36 A11 11 0 1 1 31 11 Z"
                fill={nightLightOn ? '#FFD44A' : '#8A93B8'}
                stroke="#2D231E"
                strokeWidth="2.5"
              />
              <rect x="22" y="42" width="12" height="5" rx="2" fill="#9E6236" stroke="#2D231E" strokeWidth="2" />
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
            className={`${propPointerClass} absolute right-[3%] sm:right-[7%] top-[56%] -translate-y-1/2 flex flex-col items-center justify-center gap-0.5 min-w-[76px] min-h-[76px] sm:min-w-[92px] sm:min-h-[92px] px-2.5 py-2 rounded-[26px] border-[3px] border-[#2D231E] bg-[#2C335E]/95 text-[#FFE89E] ring-4 ring-[#FFE082]/70 shadow-[0_4px_0_#2D231E,0_0_24px_rgba(255,224,130,0.68)] hover:bg-[#374074] active:scale-95 transition-all cursor-pointer touch-manipulation select-none`}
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

      {/* === NURSERY PROPS (Ready for Stage 4 Egg Hatching) === */}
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
            aria-label="Tap swaying mobile stars"
            onClick={() => {
              soundFx.unlock();
              soundFx.playLullaby();
              pulseProp('nursery-mobile');
              onPropReact?.('Ding-a-ling! Swaying nursery stars!', 'wave');
            }}
            className={`${propPointerClass} absolute right-[8%] sm:right-[12%] top-[22%] w-18 h-18 rounded-3xl flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform ${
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

          <button
            type="button"
            data-testid="room-prop-nursery-bunting"
            aria-label="Tap pastel bunting flags"
            onClick={() => {
              soundFx.unlock();
              soundFx.playSparkleChime();
              pulseProp('nursery-bunting');
              onPropReact?.('Yay! Party bunting flags!', 'jump_happy');
            }}
            className={`${propPointerClass} absolute left-[18%] top-[16%] w-28 h-12 rounded-2xl flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform ${
              activePropPulse === 'nursery-bunting' ? '-translate-y-1 scale-105' : ''
            }`}
          >
            <svg viewBox="0 0 110 36" className="w-26 h-9" aria-hidden="true">
              <path d="M4 6 Q55 18 106 6" stroke="#2D231E" strokeWidth="2" fill="none" />
              <path d="M14 9 L22 26 L30 11 Z" fill="#FF9EB5" stroke="#2D231E" strokeWidth="1.8" />
              <path d="M44 12 L52 29 L60 13 Z" fill="#FFD44A" stroke="#2D231E" strokeWidth="1.8" />
              <path d="M74 11 L82 26 L90 9 Z" fill="#7BE3D9" stroke="#2D231E" strokeWidth="1.8" />
            </svg>
          </button>
        </>
      )}

      {/* 4. Soft Room Vignette + Bedtime Veil + Star Glow Overlay */}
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
          aria-hidden="true"
          data-testid="bedtime-star-glow-overlay"
          className="pointer-events-none fixed inset-0 z-15 overflow-hidden"
        >
          {[
            { left: '14%', top: '18%', delay: '0s' },
            { left: '28%', top: '26%', delay: '0.2s' },
            { left: '72%', top: '22%', delay: '0.1s' },
            { left: '84%', top: '34%', delay: '0.35s' },
            { left: '20%', top: '48%', delay: '0.15s' },
            { left: '76%', top: '52%', delay: '0.28s' },
          ].map((star, idx) => (
            <span
              key={idx}
              style={{ left: star.left, top: star.top, animationDelay: star.delay }}
              className="absolute text-2xl sm:text-3xl text-[#FFE57F] drop-shadow-[0_0_10px_rgba(255,229,127,0.95)] animate-spot-twinkle"
            >
              ✦
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
