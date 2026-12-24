import React, { useEffect, useRef } from 'react';
import type {
  AccessorySlot,
  PetEmotion,
  PetId,
  RoomScene,
  SnackItem,
  SpeciesToyId,
} from '../game/petEngine';
import type {
  ActiveMode,
  CompanionCue,
  GentleNudgeKind,
  TickleSpotId,
} from '../game/localCompanion';
import { FoodArtwork, ToySvg, type SillyToyItem } from './DraggableCareTools';
import { SpeciesThoughtBubble } from './SpeciesThoughtBubble';

interface PetPalette {
  furLight: string;
  furMid: string;
  furDark: string;
  bellyLight: string;
  bellyDark: string;
  earInnerTop: string;
  earInnerBot: string;
  foot: string;
  footPad: string;
  tuft: string;
  muzzle: string;
  cheek: string;
  nose: string;
  noseHighlight: string;
  eyelid: string;
}

const PET_PALETTES: Record<PetId, PetPalette> = {
  pip: {
    furLight: '#FFB97A',
    furMid: '#F59656',
    furDark: '#E1793B',
    bellyLight: '#FFFDF7',
    bellyDark: '#FCE9CD',
    earInnerTop: '#FFC1B8',
    earInnerBot: '#F59387',
    foot: '#F59656',
    footPad: '#FFF3DC',
    tuft: '#FFB97A',
    muzzle: '#FFF8EC',
    cheek: '#F88B83',
    nose: '#4A2B22',
    noseHighlight: '#9E6E60',
    eyelid: '#F59656',
  },
  mochi: {
    furLight: '#FFF8F2',
    furMid: '#FFE6D4',
    furDark: '#F5C8AE',
    bellyLight: '#FFFFFF',
    bellyDark: '#FFF2EB',
    earInnerTop: '#FFD2DD',
    earInnerBot: '#FF9FB5',
    foot: '#FFE6D4',
    footPad: '#FFD8E2',
    tuft: '#FFF5EB',
    muzzle: '#FFFFFF',
    cheek: '#FF99B0',
    nose: '#F48A9E',
    noseHighlight: '#FFC4D0',
    eyelid: '#FFE6D4',
  },
  biscuit: {
    furLight: '#FFD98E',
    furMid: '#F0B65E',
    furDark: '#D28B34',
    bellyLight: '#FFFDF6',
    bellyDark: '#FCEAC2',
    earInnerTop: '#C97E36',
    earInnerBot: '#A86223',
    foot: '#E3A148',
    footPad: '#FFF4DC',
    tuft: '#FFD98E',
    muzzle: '#FFF9E8',
    cheek: '#F48E7E',
    nose: '#3A261B',
    noseHighlight: '#8A6450',
    eyelid: '#F0B65E',
  },
  luma: {
    furLight: '#F7EEFF',
    furMid: '#E3CEFB',
    furDark: '#C3A3EE',
    bellyLight: '#FFFFFF',
    bellyDark: '#F4E8FF',
    earInnerTop: '#FFD1EC',
    earInnerBot: '#FF9ED6',
    foot: '#D4B6F7',
    footPad: '#FFE8F6',
    tuft: '#FFB8E2',
    muzzle: '#FFFDFB',
    cheek: '#FF96CE',
    nose: '#9D6EC8',
    noseHighlight: '#D5B8F5',
    eyelid: '#E3CEFB',
  },
  puddle: {
    furLight: '#C89B78',
    furMid: '#A67856',
    furDark: '#855A3C',
    bellyLight: '#FFF6E8',
    bellyDark: '#F3DFC6',
    earInnerTop: '#F0C7A8',
    earInnerBot: '#D6A17D',
    foot: '#956847',
    footPad: '#FFEBD4',
    tuft: '#C89B78',
    muzzle: '#FFF5E4',
    cheek: '#F79D8A',
    nose: '#3A261B',
    noseHighlight: '#8C6A58',
    eyelid: '#A67856',
  },
  clover: {
    furLight: '#FFFFFF',
    furMid: '#F6F5F0',
    furDark: '#E2DFD6',
    bellyLight: '#FFFFFF',
    bellyDark: '#EFECE4',
    earInnerTop: '#4A4644',
    earInnerBot: '#2E2B2A',
    foot: '#2E2B2A',
    footPad: '#FFD8E2',
    tuft: '#2E2B2A',
    muzzle: '#FFFFFF',
    cheek: '#FF9EB5',
    nose: '#2D231E',
    noseHighlight: '#6E6662',
    eyelid: '#F6F5F0',
  },
};

export type EatingBiteStage = 0 | 1 | 2 | 3;

export interface ActiveEatingFood {
  id: number;
  snack: SnackItem;
  biteStage: EatingBiteStage;
  isFavorite?: boolean;
}

export type PlayedToyVariant = 'bounce' | 'toss' | 'cuddle';

export interface ActivePlayedToy {
  id: SpeciesToyId;
  variant: PlayedToyVariant;
  key: number;
  settled?: boolean;
  tapToken?: number;
}

export interface BathSmudge {
  id: string;
  /** SVG coordinates inside 400x410 viewBox */
  x: number;
  y: number;
  r: number;
  cleaned: boolean;
}

export interface BathFoamSpot {
  id: string;
  x: number;
  y: number;
  r: number;
}

interface PipCharacterRigProps {
  petId?: PetId;
  petName: string;
  emotion: PetEmotion;
  animationCue: CompanionCue;
  cueToken: number;
  isSpeaking: boolean;
  mouthAmplitudeRef?: React.RefObject<number | null>;
  isListening?: boolean;
  isThinking?: boolean;
  isDanceParty?: boolean;
  danceBeatStep?: number;
  isHidingPeekaboo?: boolean;
  isNapping: boolean;
  bedtimeMode?: boolean;
  room: RoomScene;
  activeMode?: ActiveMode;
  equippedAccessories: Partial<Record<AccessorySlot, string>>;
  interactive: boolean;
  isFoodHovering?: boolean;
  isAccessoryHovering?: boolean;
  isToyHovering?: boolean;
  activeEatingFood?: ActiveEatingFood | null;
  activePlayedToy?: ActivePlayedToy | null;
  bathSmudges?: BathSmudge[];
  bathFoamSpots?: BathFoamSpot[];
  waterOn?: boolean;
  activeNudge?: GentleNudgeKind | null;
  cravedSnack?: SnackItem | null;
  onTapToInterrupt?: () => void;
  onTickleSpot?: (spot: TickleSpotId, clientX: number, clientY: number) => void;
  onTapPlayedToy?: (
    toy: ActivePlayedToy,
    clientX: number,
    clientY: number
  ) => void;
  onHeadPat?: () => void;
  onNoseBoop?: () => void;
  onBellyTickle?: () => void;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  rot: number;
  vrot: number;
  kind:
    | 'heart'
    | 'sparkle'
    | 'bubble'
    | 'zzz'
    | 'note'
    | 'crumb'
    | 'feather'
    | 'confetti'
    | 'water';
  color: string;
}

const PARTICLE_POOL_SIZE = 72;

export const PipCharacterRig: React.FC<PipCharacterRigProps> = ({
  petId = 'pip',
  petName,
  emotion,
  animationCue,
  cueToken,
  isSpeaking,
  mouthAmplitudeRef,
  isListening = false,
  isThinking = false,
  isDanceParty = false,
  danceBeatStep = 0,
  isHidingPeekaboo = false,
  isNapping,
  bedtimeMode = false,
  room,
  activeMode = 'feed',
  equippedAccessories,
  interactive,
  isFoodHovering = false,
  isAccessoryHovering = false,
  isToyHovering = false,
  activeEatingFood = null,
  activePlayedToy = null,
  bathSmudges = [],
  bathFoamSpots = [],
  waterOn = false,
  activeNudge = null,
  cravedSnack = null,
  onTapToInterrupt,
  onTickleSpot,
  onTapPlayedToy,
  onHeadPat,
  onNoseBoop,
  onBellyTickle,
}) => {
  const palette = PET_PALETTES[petId] ?? PET_PALETTES.pip;
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Direct SVG bone refs mutated inside 60fps loop (zero React re-renders)
  const bodyGroupRef = useRef<SVGGElement | null>(null);
  const headGroupRef = useRef<SVGGElement | null>(null);
  const leftEarRef = useRef<SVGGElement | null>(null);
  const rightEarRef = useRef<SVGGElement | null>(null);
  const tailGroupRef = useRef<SVGGElement | null>(null);
  const leftArmRef = useRef<SVGGElement | null>(null);
  const rightArmRef = useRef<SVGGElement | null>(null);
  const leftFootRef = useRef<SVGGElement | null>(null);
  const rightFootRef = useRef<SVGGElement | null>(null);
  const pupilsRef = useRef<SVGGElement | null>(null);
  const eyelidsRef = useRef<SVGGElement | null>(null);
  const happyEyesRef = useRef<SVGGElement | null>(null);
  const eyeSparklesRef = useRef<SVGGElement | null>(null);
  const leftCheekRef = useRef<SVGEllipseElement | null>(null);
  const rightCheekRef = useRef<SVGEllipseElement | null>(null);
  const leftBrowRef = useRef<SVGGElement | null>(null);
  const rightBrowRef = useRef<SVGGElement | null>(null);
  const mouthOpenRef = useRef<SVGEllipseElement | null>(null);
  const shadowRef = useRef<SVGEllipseElement | null>(null);

  // Latest prop values kept in ref so RAF loop never tears down
  const propsRef = useRef({
    petId,
    emotion,
    animationCue,
    isSpeaking,
    mouthAmplitudeRef,
    isListening,
    isDanceParty,
    danceBeatStep,
    interactive,
    isNapping,
    bedtimeMode,
    room,
    isFoodHovering,
    isToyHovering,
    activeEatingFood,
    activePlayedToy,
    waterOn,
  });
  propsRef.current = {
    petId,
    emotion,
    animationCue,
    isSpeaking,
    mouthAmplitudeRef,
    isListening,
    isDanceParty,
    danceBeatStep,
    interactive,
    isNapping,
    bedtimeMode,
    room,
    isFoodHovering,
    isToyHovering,
    activeEatingFood,
    activePlayedToy,
    waterOn,
  };

  // Cue timer state in ref
  const animStateRef = useRef({
    activeCue: animationCue as CompanionCue,
    cueElapsed: 99,
    pointerX: 0,
    pointerY: 0,
    lookX: 0,
    lookY: 0,
    nextBlink: 2.6,
    blinkTimer: 0,
    blinkDuration: 0.17,
    doubleBlinkPending: false,
    happyEyeAmount: 0,
    blushAmount: 0,
    curiousAmount: 0,
    smoothedLipSync: 0,
    curiousDir: 1,
    tailPhase: 0,
    tailSpeed: 4.2,
    tailAmp: 9,
    welcomeWaveTimer: 0,
    tapSquishTime: 99,
    isListeningDom: false,
    recentHappyBoostTimer: 0,
    ambientSpawnTimer: 0,
    waterSpawnTimer: 0,
    danceBeatElapsed: 0,
  });

  // Pre-allocated zero-GC particle ring buffer
  const poolRef = useRef<Particle[]>(
    Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 10,
      life: 0,
      maxLife: 1,
      rot: 0,
      vrot: 0,
      kind: 'sparkle',
      color: '#F5B83D',
    }))
  );
  const poolIndexRef = useRef(0);

  const spawnBurst = (
    kind: Particle['kind'],
    count: number,
    originX = 0.5,
    originY = 0.45
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.width;
    const h = canvas.height;
    const palette: Record<Particle['kind'], string[]> = {
      heart: ['#F4715E', '#FF9B8A', '#F76E8E'],
      sparkle: ['#F5B83D', '#FFE07D', '#2BA89E', '#FF9F68'],
      bubble: ['#9AE5F5', '#CBEFFA', '#FFFFFF'],
      zzz: ['#FFF0B8', '#D7D0FF'],
      note: ['#F4715E', '#7E6BC4', '#2BA89E'],
      crumb: ['#E8A525', '#C97B3A', '#F48A77'],
      feather: ['#FFFDF7', '#FFE5B4', '#FFD1DC', '#BEEBF7'],
      confetti: ['#F4715E', '#F5B83D', '#2BA89E', '#7E6BC4', '#FF7BB0', '#58C472'],
      water: ['#7AD7F0', '#B8EEFA', '#FFFFFF'],
    };
    const colors = palette[kind];

    for (let i = 0; i < count; i++) {
      const p = poolRef.current[poolIndexRef.current];
      poolIndexRef.current = (poolIndexRef.current + 1) % PARTICLE_POOL_SIZE;
      const spread =
        kind === 'water'
          ? (Math.random() - 0.5) * w * 0.52
          : (Math.random() - 0.5) * w * 0.36;
      p.active = true;
      p.x = w * originX + spread;
      p.y =
        kind === 'water'
          ? h * 0.08 + Math.random() * 18
          : h * originY + (Math.random() - 0.5) * 32;
      p.vx =
        kind === 'water'
          ? (Math.random() - 0.5) * 20
          : kind === 'confetti'
            ? (Math.random() - 0.5) * 150
            : (Math.random() - 0.5) * 72;
      p.vy =
        kind === 'water'
          ? 240 + Math.random() * 140
          : kind === 'confetti'
            ? -110 - Math.random() * 110
            : kind === 'feather'
              ? -35 - Math.random() * 40
              : kind === 'crumb'
                ? -55 - Math.random() * 60
                : -45 - Math.random() * 75;
      p.size =
        kind === 'bubble'
          ? 10 + Math.random() * 14
          : kind === 'water'
            ? 8 + Math.random() * 6
            : kind === 'feather'
              ? 14 + Math.random() * 7
              : kind === 'confetti'
                ? 8 + Math.random() * 6
                : kind === 'zzz'
                  ? 16 + Math.random() * 8
                  : 10 + Math.random() * 8;
      p.life = 0;
      p.maxLife =
        kind === 'water'
          ? 0.95 + Math.random() * 0.35
          : kind === 'feather'
            ? 1.45 + Math.random() * 0.5
            : kind === 'confetti'
              ? 1.35 + Math.random() * 0.5
              : kind === 'zzz'
                ? 2.1
                : 1.0 + Math.random() * 0.7;
      p.rot = Math.random() * Math.PI * 2;
      p.vrot = (Math.random() - 0.5) * 6;
      p.kind = kind;
      p.color = colors[i % colors.length];
    }
  };

  // Trigger friendly welcome paw-wave on game start or welcome back
  const prevInteractiveRef = useRef(false);
  useEffect(() => {
    if (interactive && !prevInteractiveRef.current) {
      animStateRef.current.welcomeWaveTimer = 1.65;
      animStateRef.current.tapSquishTime = 0;
    }
    prevInteractiveRef.current = interactive;
  }, [interactive]);

  // Passively detect hands-free or Parrot Echo listening state without touching App.tsx
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncListening = () => {
      const voiceEl = document.querySelector('[data-testid="voice-status-indicator"]');
      const echoEl = document.querySelector('[data-testid="parrot-echo-button"]');
      const nextListening =
        voiceEl?.getAttribute('data-voice-status') === 'listening' ||
        echoEl?.getAttribute('data-echo-state') === 'listening';
      const st = animStateRef.current;
      if (nextListening && !st.isListeningDom) {
        st.curiousDir = st.curiousDir >= 0 ? -1 : 1;
      }
      st.isListeningDom = nextListening;
    };

    syncListening();
    const observer = new MutationObserver(syncListening);
    observer.observe(document.body, {
      attributes: true,
      subtree: true,
      attributeFilter: ['data-voice-status', 'data-echo-state'],
    });
    return () => observer.disconnect();
  }, []);

  // Trigger cue animation & synced particles whenever cueToken increments
  useEffect(() => {
    const st = animStateRef.current;
    st.activeCue = animationCue;
    st.cueElapsed = 0;
    st.tapSquishTime = 0;

    if (
      animationCue === 'eat' ||
      animationCue === 'wash' ||
      animationCue === 'jump_happy' ||
      animationCue === 'rainbow_celebrate' ||
      animationCue === 'play' ||
      animationCue === 'toy_flip' ||
      animationCue === 'dance_hop' ||
      animationCue === 'dance_twirl' ||
      animationCue === 'dance_toot' ||
      animationCue === 'wave' ||
      animationCue === 'purr' ||
      animationCue === 'giggle'
    ) {
      st.recentHappyBoostTimer = 3.0;
    }

    if (animationCue === 'jump_happy') {
      spawnBurst('sparkle', 10, 0.5, 0.38);
      spawnBurst('heart', 4, 0.5, 0.36);
    } else if (animationCue === 'giggle') {
      spawnBurst('feather', 9, 0.5, 0.54);
      spawnBurst('heart', 4, 0.5, 0.48);
    } else if (animationCue === 'ear_flop') {
      spawnBurst('sparkle', 9, 0.5, 0.24);
      spawnBurst('note', 6, 0.5, 0.26);
    } else if (animationCue === 'nose_boop') {
      spawnBurst('confetti', 12, 0.5, 0.44);
    } else if (animationCue === 'paw_dance') {
      spawnBurst('sparkle', 10, 0.5, 0.72);
      spawnBurst('note', 5, 0.5, 0.68);
    } else if (animationCue === 'purr') {
      spawnBurst('heart', 10, 0.5, 0.32);
    } else if (animationCue === 'rainbow_celebrate') {
      spawnBurst('confetti', 22, 0.5, 0.42);
      spawnBurst('sparkle', 12, 0.5, 0.34);
    } else if (animationCue === 'toy_flip') {
      spawnBurst('sparkle', 11, 0.5, 0.42);
      spawnBurst('confetti', 8, 0.5, 0.38);
    } else if (animationCue === 'dance') {
      spawnBurst('note', 8, 0.5, 0.35);
      spawnBurst('sparkle', 5, 0.5, 0.45);
    } else if (animationCue === 'eat') {
      spawnBurst('crumb', 9, 0.5, 0.46);
      spawnBurst('heart', 5, 0.5, 0.38);
    } else if (animationCue === 'wash') {
      spawnBurst('bubble', 10, 0.5, 0.44);
      spawnBurst('sparkle', 5, 0.5, 0.38);
    } else if (animationCue === 'yawn' || animationCue === 'sleep') {
      spawnBurst('zzz', 4, 0.62, 0.28);
    } else if (animationCue === 'play') {
      spawnBurst('sparkle', 9, 0.5, 0.36);
      spawnBurst('heart', 5, 0.5, 0.42);
    } else if (animationCue === 'wave') {
      spawnBurst('sparkle', 6, 0.62, 0.42);
    } else if (animationCue === 'chilly_shiver') {
      spawnBurst('sparkle', 14, 0.5, 0.42);
      spawnBurst('confetti', 12, 0.5, 0.36);
    } else if (animationCue === 'dance_twirl') {
      spawnBurst('confetti', 16, 0.5, 0.4);
      spawnBurst('note', 8, 0.5, 0.34);
    } else if (animationCue === 'dance_hop') {
      spawnBurst('sparkle', 12, 0.5, 0.45);
      spawnBurst('note', 8, 0.5, 0.34);
    } else if (animationCue === 'dance_toot') {
      spawnBurst('confetti', 22, 0.5, 0.38);
      spawnBurst('note', 8, 0.5, 0.34);
    } else if (animationCue === 'dust_puff') {
      spawnBurst('crumb', 10, 0.5, 0.68);
    }
  }, [animationCue, cueToken]);

  // Sync multi-step Dance Party beat clock & celebratory floating music notes (zero SVG remounts)
  useEffect(() => {
    if (!isDanceParty) return;
    animStateRef.current.danceBeatElapsed = 0;
    const step = danceBeatStep % 8;
    if (step === 0 || step === 2 || step === 4 || step === 6) {
      spawnBurst('note', 3, step % 4 === 0 ? 0.36 : 0.64, 0.34);
    }
    if (step === 4 || step === 7) {
      spawnBurst('sparkle', 5, 0.5, 0.36);
    }
  }, [isDanceParty, danceBeatStep]);

  // Trigger bite-synced crumbs / cozy milk sparkles / final swallow hearts & sparkles
  useEffect(() => {
    if (!activeEatingFood) return;
    const isWarmMilk = activeEatingFood.snack.id === 'warm_milk';
    const isIceCream = activeEatingFood.snack.id === 'rainbow_ice_cream';
    if (activeEatingFood.biteStage === 1) {
      if (isWarmMilk) {
        spawnBurst('sparkle', 5, 0.5, 0.48);
      } else {
        spawnBurst('crumb', 9, 0.5, 0.5);
      }
    } else if (activeEatingFood.biteStage === 2) {
      if (isWarmMilk) {
        spawnBurst('heart', 4, 0.5, 0.44);
      } else {
        spawnBurst('crumb', 10, 0.5, 0.5);
      }
    } else if (activeEatingFood.biteStage === 3) {
      if (activeEatingFood.isFavorite) {
        spawnBurst('heart', 11, 0.5, 0.36);
        spawnBurst('sparkle', 16, 0.5, 0.4);
        spawnBurst('confetti', 10, 0.5, 0.36);
      } else if (isIceCream) {
        spawnBurst('sparkle', 12, 0.5, 0.42);
        spawnBurst('confetti', 8, 0.5, 0.38);
      } else {
        spawnBurst('heart', 7, 0.5, 0.4);
        spawnBurst('sparkle', 9, 0.5, 0.44);
      }
    }
  }, [activeEatingFood?.id, activeEatingFood?.biteStage, activeEatingFood?.isFavorite]);

  // Trigger synced particles for active on-stage toy play & Tap-Back reactions
  useEffect(() => {
    if (!activePlayedToy) return;
    if (activePlayedToy.variant === 'bounce') {
      spawnBurst('sparkle', 10, 0.5, 0.62);
    } else if (activePlayedToy.variant === 'toss') {
      spawnBurst('sparkle', 14, 0.6, 0.24);
      spawnBurst('confetti', 8, 0.6, 0.28);
    } else if (activePlayedToy.variant === 'cuddle') {
      spawnBurst('heart', 14, 0.5, 0.54);
    }
  }, [activePlayedToy?.key, activePlayedToy?.tapToken]);

  // Global pointer tracking so Pip's eyes gently follow Evie's mouse/touch
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.42;
      const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / 260));
      const ny = Math.max(-1, Math.min(1, (e.clientY - cy) / 220));
      animStateRef.current.pointerX = nx;
      animStateRef.current.pointerY = ny;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, []);

  // Main 60fps decoupled rig & particle loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const resizeCanvas = () => {
      const canvas = canvasRef.current;
      const stage = stageRef.current;
      if (!canvas || !stage) return;
      const rect = stage.getBoundingClientRect();
      canvas.width = Math.min(540, Math.max(240, Math.round(rect.width)));
      canvas.height = Math.min(540, Math.max(240, Math.round(rect.height)));
    };
    resizeCanvas();
    const ro = new ResizeObserver(resizeCanvas);
    if (stageRef.current) ro.observe(stageRef.current);

    let hadParticlesLastFrame = false;

    const drawParticles = (dt: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let anyActive = false;
      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        if (poolRef.current[i].active) {
          anyActive = true;
          break;
        }
      }
      if (!anyActive) {
        if (hadParticlesLastFrame) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          hadParticlesLastFrame = false;
        }
        return;
      }
      hadParticlesLastFrame = true;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        const p = poolRef.current[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        const progress = p.life / p.maxLife;
        const alpha =
          progress < 0.15 ? progress / 0.15 : 1 - (progress - 0.15) / 0.85;

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;

        if (p.kind === 'crumb' || p.kind === 'confetti') {
          p.vy += 220 * dt;
        } else if (p.kind === 'bubble') {
          p.x += Math.sin(p.life * 4.5 + i) * 18 * dt;
        } else if (p.kind === 'feather') {
          p.x += Math.sin(p.life * 5.2 + i) * 32 * dt;
          p.vy += 28 * dt;
        } else if (p.kind === 'water') {
          p.vy += 280 * dt;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.translate(p.x, p.y);

        if (p.kind === 'heart') {
          const s = p.size * 0.55;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, s * 0.8);
          ctx.bezierCurveTo(-s * 1.4, -s * 0.2, -s * 0.8, -s * 1.3, 0, -s * 0.4);
          ctx.bezierCurveTo(s * 0.8, -s * 1.3, s * 1.4, -s * 0.2, 0, s * 0.8);
          ctx.fill();
        } else if (p.kind === 'sparkle') {
          const s = p.size * 0.58;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.quadraticCurveTo(0, 0, s, 0);
          ctx.quadraticCurveTo(0, 0, 0, s);
          ctx.quadraticCurveTo(0, 0, -s, 0);
          ctx.quadraticCurveTo(0, 0, 0, -s);
          ctx.fill();
        } else if (p.kind === 'bubble') {
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.fillStyle = 'rgba(178, 236, 250, 0.38)';
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.beginPath();
          ctx.arc(-p.size * 0.16, -p.size * 0.16, p.size * 0.12, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'feather') {
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.strokeStyle = 'rgba(74, 59, 50, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.55, p.size * 0.22, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (p.kind === 'confetti') {
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.45, -p.size * 0.28, p.size * 0.9, p.size * 0.56);
        } else if (p.kind === 'water') {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 0.65);
          ctx.quadraticCurveTo(p.size * 0.42, p.size * 0.2, 0, p.size * 0.55);
          ctx.quadraticCurveTo(-p.size * 0.42, p.size * 0.2, 0, -p.size * 0.65);
          ctx.fill();
        } else if (p.kind === 'zzz') {
          ctx.font = `700 ${Math.round(p.size)}px Fredoka, sans-serif`;
          ctx.fillStyle = p.color;
          ctx.strokeStyle = 'rgba(45, 35, 30, 0.5)';
          ctx.lineWidth = 2.5;
          ctx.strokeText('z', 0, 0);
          ctx.fillText('z', 0, 0);
        } else if (p.kind === 'note') {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 4, 5.5, 4, -0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(3.5, -10, 2.5, 14);
          ctx.fillRect(3.5, -10, 8, 3);
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.28, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const t = now / 1000;
      const st = animStateRef.current;
      const {
        emotion: emo,
        isSpeaking: speaking,
        isListening: listeningProp,
        interactive: isInteractive,
        isNapping: napping,
        bedtimeMode: isBedtime,
        room: currentRoom,
        isFoodHovering: foodHover,
        isToyHovering: toyHover,
        activeEatingFood: eatingFood,
        activePlayedToy: playedToy,
        waterOn: showering,
      } = propsRef.current;

      st.cueElapsed += dt;
      st.tapSquishTime += dt;
      st.welcomeWaveTimer = Math.max(0, st.welcomeWaveTimer - dt);
      st.recentHappyBoostTimer = Math.max(0, st.recentHappyBoostTimer - dt);

      const listeningNow =
        (listeningProp || st.isListeningDom) &&
        isInteractive &&
        !speaking &&
        !napping;
      const wantCurious =
        listeningNow &&
        !foodHover &&
        !toyHover &&
        !eatingFood &&
        !playedToy &&
        st.cueElapsed >= 1.85;
      st.curiousAmount +=
        ((wantCurious ? 1 : 0) - st.curiousAmount) * Math.min(1, dt * 5);

      // Continuous sparkling water droplets when Bath faucet is ON
      st.waterSpawnTimer += dt;
      if (showering && st.waterSpawnTimer > 0.065) {
        st.waterSpawnTimer = 0;
        spawnBurst('water', 3, 0.5, 0.1);
        if (Math.random() < 0.25) {
          spawnBurst('sparkle', 1, 0.5, 0.45);
        }
      }

      // Ambient room particles
      st.ambientSpawnTimer += dt;
      if (currentRoom === 'bath' && st.ambientSpawnTimer > 0.65) {
        st.ambientSpawnTimer = 0;
        spawnBurst('bubble', 2, 0.5, 0.72);
      } else if (napping && st.ambientSpawnTimer > 1.35) {
        st.ambientSpawnTimer = 0;
        spawnBurst('zzz', 1, 0.62, 0.3);
      } else if (
        isBedtime &&
        !napping &&
        !speaking &&
        !eatingFood &&
        !playedToy &&
        st.ambientSpawnTimer > 2.4
      ) {
        st.ambientSpawnTimer = 0;
        spawnBurst('zzz', 1, 0.62, 0.3);
      }

      // Smooth eye gaze interpolation
      st.lookX += (st.pointerX - st.lookX) * Math.min(1, dt * 8);
      st.lookY += (st.pointerY - st.lookY) * Math.min(1, dt * 8);

      // Natural eye blinks with occasional gentle double-blinks
      st.nextBlink -= dt;
      if (st.nextBlink <= 0) {
        st.blinkTimer = st.blinkDuration;
        if (st.doubleBlinkPending) {
          st.doubleBlinkPending = false;
          st.nextBlink = 3.0 + Math.random() * 2.8;
        } else if (Math.random() < 0.28) {
          st.doubleBlinkPending = true;
          st.nextBlink = 0.28;
        } else {
          st.nextBlink = 2.8 + Math.random() * 2.8;
        }
      }
      if (st.blinkTimer > 0) {
        st.blinkTimer = Math.max(0, st.blinkTimer - dt);
      }
      const blinkAlpha =
        st.blinkTimer > 0
          ? Math.sin((1 - st.blinkTimer / st.blinkDuration) * Math.PI)
          : 0;

      // Base breathing & idle life
      const breathe = Math.sin(t * (napping ? 1.5 : 2.6));
      let bodyY = breathe * (napping ? 2.5 : 3.2);
      let bodyX = 0;
      let bodyRot = 0;
      let scaleX = 1 - breathe * 0.014;
      let scaleY = 1 + breathe * 0.016;
      let headRot =
        Math.sin(t * 1.4) * 2.4 +
        st.lookX * 4 +
        st.curiousAmount * st.curiousDir * (5.5 + Math.sin(t * 1.8) * 0.5);
      let leftEarRot = Math.sin(t * 2.1) * 3.5 + st.curiousAmount * 7;
      let rightEarRot = -Math.sin(t * 2.1 + 0.4) * 3.5 - st.curiousAmount * 7;

      // Smooth continuous tail wag that speeds up when happy, fed, bathed, or playing
      const targetTailSpeed = napping
        ? 1.2
        : emo === 'excited' ||
            foodHover ||
            toyHover ||
            (playedToy && playedToy.variant !== 'cuddle')
          ? 9.8
          : Boolean(eatingFood) ||
              showering ||
              st.recentHappyBoostTimer > 0 ||
              (currentRoom === 'bath' && st.cueElapsed < 2.2)
            ? 8.6
            : playedToy?.variant === 'cuddle' || emo === 'happy'
              ? 5.6
              : 4.2;
      const targetTailAmp = napping
        ? 5
        : emo === 'excited' ||
            foodHover ||
            toyHover ||
            (playedToy && playedToy.variant !== 'cuddle')
          ? 18
          : Boolean(eatingFood) ||
              showering ||
              st.recentHappyBoostTimer > 0 ||
              (currentRoom === 'bath' && st.cueElapsed < 2.2)
            ? 16
            : playedToy?.variant === 'cuddle' || emo === 'happy'
              ? 12
              : 9;
      st.tailSpeed += (targetTailSpeed - st.tailSpeed) * Math.min(1, dt * 5);
      st.tailAmp += (targetTailAmp - st.tailAmp) * Math.min(1, dt * 5);
      st.tailPhase += dt * st.tailSpeed;
      let tailRot = Math.sin(st.tailPhase) * st.tailAmp;

      let leftArmRot = Math.sin(t * 2.4) * 4;
      let rightArmRot = -Math.sin(t * 2.4) * 4;
      let leftFootY = 0;
      let rightFootY = 0;
      const liveAmp = propsRef.current.mouthAmplitudeRef?.current;
      let mouthRy = 0;
      if (typeof liveAmp === 'number' && Number.isFinite(liveAmp)) {
        const clampedAmp = Math.max(0, Math.min(1, liveAmp));
        const rate = clampedAmp > st.smoothedLipSync ? 22 : 12;
        st.smoothedLipSync +=
          (clampedAmp - st.smoothedLipSync) * Math.min(1, dt * rate);
        mouthRy =
          st.smoothedLipSync > 0.03 ? 1.8 + st.smoothedLipSync * 12.2 : 0;
      } else {
        st.smoothedLipSync = 0;
        mouthRy = speaking ? 4.5 + Math.abs(Math.sin(t * 17)) * 7.5 : 0;
      }

      // Food hovering over Pip -> open mouth excitedly!
      if (foodHover) {
        mouthRy = Math.max(mouthRy, 10.5 + Math.sin(t * 10) * 1.8);
        bodyY -= 4;
        leftEarRot += 10;
        rightEarRot -= 10;
        leftArmRot += 18;
        rightArmRot -= 18;
      }

      // Toy hovering nearby -> Pip leans in excitedly!
      if (toyHover) {
        bodyY -= 5.5;
        scaleX = 1.03;
        scaleY = 0.98;
        headRot += Math.sin(t * 8) * 5;
        leftEarRot += 12;
        rightEarRot -= 12;
        leftArmRot += 26;
        rightArmRot -= 26;
      }

      // Active on-stage toy play accents
      if (playedToy) {
        if (playedToy.variant === 'bounce') {
          const hop = Math.abs(Math.sin(t * 8.4));
          bodyY -= hop * 12;
          leftEarRot += hop * 10;
          rightEarRot -= hop * 10;
          leftArmRot += 18 * hop;
          rightArmRot -= 18 * hop;
        } else if (playedToy.variant === 'toss') {
          const wiggle = Math.sin(t * 14);
          leftEarRot += wiggle * 18;
          rightEarRot -= wiggle * 18;
          headRot += wiggle * 5;
        } else if (playedToy.variant === 'cuddle') {
          const sway = Math.sin(t * 4.5);
          headRot += sway * 6.5;
          bodyX += sway * 3.5;
          leftArmRot -= 24;
          rightArmRot += 24;
        }
      }

      // Visible 3-bite eating / cozy warm milk sipping rig accents
      if (eatingFood) {
        const isWarmMilk = eatingFood.snack.id === 'warm_milk';
        if (eatingFood.biteStage === 0) {
          mouthRy = Math.max(mouthRy, isWarmMilk ? 6.5 : 12.2);
          bodyY -= 3.5;
          leftArmRot -= 26;
          rightArmRot += 26;
        } else if (eatingFood.biteStage === 1) {
          const chomp = Math.abs(Math.sin(t * 18));
          mouthRy = Math.max(
            mouthRy,
            isWarmMilk ? 5.2 + Math.sin(t * 10) * 1.3 : 3.5 + chomp * 7.5
          );
          headRot += isWarmMilk ? -4 : Math.sin(t * 16) * 4.5;
          leftArmRot -= 28;
          rightArmRot += 28;
        } else if (eatingFood.biteStage === 2) {
          const chew = Math.sin(t * 22);
          headRot += isWarmMilk ? -6 : chew * 7.5;
          scaleX = 1 + Math.abs(chew) * (isWarmMilk ? 0.025 : 0.055);
          scaleY = 1 - Math.abs(chew) * (isWarmMilk ? 0.02 : 0.045);
          mouthRy = Math.max(
            mouthRy,
            isWarmMilk ? 4.8 + Math.sin(t * 10) * 1.1 : 2.5 + Math.abs(chew) * 5.8
          );
          leftArmRot -= 24;
          rightArmRot += 24;
        }
      }

      // Emotion posture accents
      if (emo === 'sleepy' || napping) {
        leftEarRot -= 16;
        rightEarRot += 16;
        headRot = Math.sin(t * 0.9) * 3.5 + 4;
      } else if (emo === 'excited') {
        bodyY += Math.abs(Math.sin(t * 6.5)) * -5;
        leftEarRot += 8;
        rightEarRot -= 8;
      } else if (emo === 'hungry') {
        leftEarRot -= 8;
        rightEarRot += 8;
      }

      // Multi-step beat-synced real animal dance choreography in Dance Party
      if (propsRef.current.isDanceParty) {
        st.danceBeatElapsed += dt;
        const beatStep = propsRef.current.danceBeatStep % 8;
        const p = Math.min(1, st.danceBeatElapsed / 0.52);
        const arc = Math.sin(p * Math.PI);
        const species = propsRef.current.petId;

        if (beatStep === 0) {
          // 1. Side Sway Left + Wave Right Paw
          bodyX += -18 * arc;
          bodyY -= 9 * arc;
          headRot += -11 * arc;
          leftArmRot += 18 * arc;
          rightArmRot -= 58 * arc;
          leftFootY = -8 * arc;
          tailRot = 24 * arc;
          scaleX = 1 + 0.04 * arc;
          scaleY = 1 - 0.03 * arc;
        } else if (beatStep === 1) {
          // 2. Side Sway Right + Wave Left Paw
          bodyX += 18 * arc;
          bodyY -= 9 * arc;
          headRot += 11 * arc;
          leftArmRot += 58 * arc;
          rightArmRot -= 18 * arc;
          rightFootY = -8 * arc;
          tailRot = -24 * arc;
          scaleX = 1 + 0.04 * arc;
          scaleY = 1 - 0.03 * arc;
        } else if (beatStep === 2) {
          // 3. Double Happy Hop
          const dblHop = Math.abs(Math.sin(p * Math.PI * 2));
          bodyY -= dblHop * 34;
          scaleX = 1 - (dblHop - 0.35) * 0.14;
          scaleY = 1 + (dblHop - 0.35) * 0.16;
          leftFootY = -dblHop * 12;
          rightFootY = -dblHop * 12;
          leftArmRot += 48 * dblHop;
          rightArmRot -= 48 * dblHop;
          leftEarRot += 16 * dblHop;
          rightEarRot -= 16 * dblHop;
        } else if (beatStep === 3) {
          // 4. Ear & Head Wiggle Groove
          const wig = Math.sin(p * Math.PI * 4);
          headRot += wig * 14;
          leftEarRot += wig * 28;
          rightEarRot -= wig * 28;
          bodyX += wig * 7;
          bodyY -= Math.abs(wig) * 8;
          leftArmRot += 30 * arc;
          rightArmRot -= 30 * arc;
          mouthRy = Math.max(mouthRy, 6 * arc);
        } else if (beatStep === 4) {
          // 5. Joyful 360° Spin!
          bodyRot = p * 360;
          bodyY -= arc * 28;
          scaleX = 1 - arc * 0.06;
          scaleY = 1 + arc * 0.08;
          leftArmRot += 52 * arc;
          rightArmRot -= 52 * arc;
          tailRot = 30 * Math.sin(p * Math.PI * 2);
        } else if (beatStep === 5) {
          // 6. Alternating Toe-Tap Groove
          const kick = Math.sin(p * Math.PI * 2);
          leftFootY = Math.min(0, kick * 16);
          rightFootY = Math.min(0, -kick * 16);
          bodyX += kick * 12;
          bodyY -= Math.abs(kick) * 14;
          headRot += kick * 9;
          leftArmRot += 34 + kick * 24;
          rightArmRot += -34 + kick * 24;
          tailRot = kick * 28;
        } else if (beatStep === 6) {
          // 7. Species Signature Flair Move!
          if (species === 'mochi') {
            // Bunny extra-high hop + big ear-flop
            const bHop = Math.abs(Math.sin(p * Math.PI * 2));
            bodyY -= bHop * 42;
            leftEarRot += Math.sin(p * Math.PI * 4) * 38;
            rightEarRot -= Math.sin(p * Math.PI * 4) * 38;
            leftArmRot += 42 * bHop;
            rightArmRot -= 42 * bHop;
          } else if (species === 'biscuit') {
            // Puppy tail-hop & floppy bounce
            const w = Math.sin(p * Math.PI * 4);
            bodyY -= Math.abs(w) * 26;
            bodyX += w * 11;
            tailRot = w * 40;
            leftEarRot += w * 24;
            rightEarRot -= w * 24;
          } else if (species === 'puddle') {
            // Otter flipper spin-shimmy
            bodyRot = Math.sin(p * Math.PI) * 24 * Math.sin(p * Math.PI * 3);
            bodyY -= arc * 22;
            leftArmRot += 62 * arc;
            rightArmRot -= 62 * arc;
          } else if (species === 'clover') {
            // Panda roly-poly belly wiggle
            const belly = Math.sin(p * Math.PI * 3);
            scaleX = 1 + Math.abs(belly) * 0.14;
            scaleY = 1 - Math.abs(belly) * 0.1;
            bodyX += belly * 16;
            headRot += belly * 10;
          } else if (species === 'luma') {
            // Unicorn golden-arc twirl prance
            bodyRot = Math.sin(p * Math.PI) * 360 * (p < 0.95 ? 1 : 0);
            bodyY -= arc * 34;
            leftArmRot += 54 * arc;
            rightArmRot -= 54 * arc;
          } else {
            // Pip fox playful pounce-hop & big swishy tail
            const pounce = Math.abs(Math.sin(p * Math.PI * 2));
            bodyY -= pounce * 36;
            bodyX += Math.sin(p * Math.PI * 2) * 14;
            tailRot = Math.sin(p * Math.PI * 4) * 38;
            leftEarRot += 18 * pounce;
            rightEarRot -= 18 * pounce;
            leftArmRot += 46 * pounce;
            rightArmRot -= 46 * pounce;
          }
        } else {
          // 8. Celebratory Pose Hold!
          const hold = Math.sin(Math.min(1, p * 1.2) * Math.PI);
          bodyY -= 14 * hold;
          scaleX = 1 - 0.04 * hold;
          scaleY = 1 + 0.08 * hold;
          headRot += 8 * hold;
          leftArmRot += 68 * hold;
          rightArmRot -= 68 * hold;
          leftEarRot += 14 * hold;
          rightEarRot -= 14 * hold;
          mouthRy = Math.max(mouthRy, 7.5 * hold);
        }
      }

      // Choreographed animationCue overlays (1.85s duration)
      const cT = st.cueElapsed;
      if (cT < 1.85) {
        const env = Math.sin(Math.min(1, cT / 1.85) * Math.PI);
        switch (st.activeCue) {
          case 'jump_happy':
          case 'rainbow_celebrate': {
            const hop = Math.abs(Math.sin(cT * 6.2));
            bodyY -= hop * 40 * env;
            scaleX = 1 - (hop - 0.35) * 0.16 * env;
            scaleY = 1 + (hop - 0.35) * 0.18 * env;
            leftArmRot += 48 * hop * env;
            rightArmRot -= 48 * hop * env;
            leftEarRot += 16 * hop * env;
            rightEarRot -= 16 * hop * env;
            break;
          }
          case 'giggle': {
            const shake = Math.sin(cT * 26) * env;
            bodyX += shake * 7;
            headRot += shake * 11;
            scaleX = 1 + Math.abs(shake) * 0.1;
            scaleY = 1 - Math.abs(shake) * 0.08;
            leftArmRot += 28 * env;
            rightArmRot -= 28 * env;
            mouthRy = Math.max(mouthRy, 8 * env);
            break;
          }
          case 'ear_flop': {
            const spin = Math.sin(cT * 18) * env;
            leftEarRot += spin * 42;
            rightEarRot -= spin * 42;
            headRot += spin * 14;
            bodyY -= Math.abs(spin) * 12;
            break;
          }
          case 'nose_boop': {
            // Squish bounce + cute sneeze recoil
            const squish = Math.sin(Math.min(1, cT / 0.9) * Math.PI);
            scaleX = 1 + squish * 0.16 * env;
            scaleY = 1 - squish * 0.14 * env;
            headRot -= Math.sin(cT * 14) * 10 * env;
            mouthRy = Math.max(mouthRy, 7.5 * squish);
            break;
          }
          case 'paw_dance': {
            const kick = Math.sin(cT * 16) * env;
            leftFootY = Math.min(0, kick * 18);
            rightFootY = Math.min(0, -kick * 18);
            bodyY -= Math.abs(kick) * 16;
            bodyX += kick * 9;
            leftArmRot = (28 + kick * 24) * env;
            rightArmRot = (-28 + kick * 24) * env;
            break;
          }
          case 'purr': {
            const sway = Math.sin(cT * 6.5) * env;
            headRot += sway * 11;
            bodyX += sway * 4;
            scaleX = 1 + 0.04 * env;
            scaleY = 1 - 0.03 * env;
            leftEarRot -= 10 * env;
            rightEarRot += 10 * env;
            break;
          }
          case 'toy_flip': {
            const progress = Math.min(1, cT / 1.15);
            bodyRot = Math.sin(progress * Math.PI) * 360 * (progress < 1 ? 1 : 0);
            bodyY -= Math.sin(progress * Math.PI) * 44;
            leftArmRot += 45 * env;
            rightArmRot -= 45 * env;
            break;
          }
          case 'yawn': {
            const stretch = Math.sin(Math.min(1, cT / 1.7) * Math.PI);
            scaleY = 1 + stretch * 0.07;
            scaleX = 1 - stretch * 0.05;
            headRot -= stretch * 7;
            leftArmRot += stretch * 36;
            rightArmRot -= stretch * 36;
            mouthRy = Math.max(mouthRy, 11 * stretch);
            break;
          }
          case 'dance': {
            const beat = Math.sin(cT * 10.5);
            bodyX += beat * 14 * env;
            bodyY -= Math.abs(beat) * 14 * env;
            headRot += beat * 11 * env;
            leftArmRot = (32 + beat * 28) * env;
            rightArmRot = (-32 + beat * 28) * env;
            tailRot = beat * 26 * env;
            break;
          }
          case 'eat': {
            const chomp = Math.abs(Math.sin(cT * 14));
            scaleY = 1 - chomp * 0.06 * env;
            scaleX = 1 + chomp * 0.06 * env;
            leftArmRot -= 28 * env;
            rightArmRot += 28 * env;
            mouthRy = Math.max(mouthRy, 2.5 + chomp * 9 * env);
            break;
          }
          case 'wash': {
            const scrub = Math.sin(cT * 16) * env;
            bodyX += scrub * 7;
            headRot += scrub * 10;
            leftArmRot = (26 + scrub * 22) * env;
            rightArmRot = (-26 + scrub * 22) * env;
            scaleX = 1 + Math.abs(scrub) * 0.06;
            scaleY = 1 - Math.abs(scrub) * 0.05;
            break;
          }
          case 'sleep': {
            const snuggle = Math.sin(Math.min(1, cT / 1.8) * Math.PI);
            bodyY += snuggle * 10;
            scaleY = 1 - snuggle * 0.06;
            scaleX = 1 + snuggle * 0.06;
            headRot += snuggle * 9;
            leftEarRot -= snuggle * 18;
            rightEarRot += snuggle * 18;
            break;
          }
          case 'play': {
            const bounce = Math.abs(Math.sin(cT * 7.2));
            const sway = Math.sin(cT * 7.2);
            bodyY -= bounce * 26 * env;
            bodyX += sway * 12 * env;
            headRot += sway * 10 * env;
            leftArmRot = (40 + sway * 18) * env;
            rightArmRot = (-40 + sway * 18) * env;
            tailRot = sway * 28 * env;
            break;
          }
          case 'wave': {
            const waveArc = Math.sin(cT * 15) * env;
            rightArmRot = (-74 + waveArc * 24) * env;
            headRot += 7 * env;
            bodyY -= 6 * env;
            leftEarRot += 6 * env;
            rightEarRot -= 6 * env;
            break;
          }
          case 'chilly_shiver': {
            const shiver = Math.sin(cT * 42) * env;
            bodyX += shiver * 5.5;
            headRot += shiver * 6;
            leftEarRot += shiver * 10;
            rightEarRot -= shiver * 10;
            scaleX = 1 - Math.abs(shiver) * 0.05;
            scaleY = 1 + Math.abs(shiver) * 0.05;
            break;
          }
          case 'dance_twirl': {
            const spinProgress = Math.min(1, cT / 1.35);
            bodyRot = spinProgress < 1 ? spinProgress * 360 : 0;
            bodyY -= Math.sin(spinProgress * Math.PI) * 28;
            leftArmRot += 44 * env;
            rightArmRot -= 44 * env;
            break;
          }
          case 'dance_hop': {
            const bounce = Math.abs(Math.sin(cT * 8.2));
            bodyY -= bounce * 44 * env;
            scaleX = 1 - (bounce - 0.35) * 0.14 * env;
            scaleY = 1 + (bounce - 0.35) * 0.16 * env;
            leftFootY = -bounce * 12 * env;
            rightFootY = -bounce * 12 * env;
            leftArmRot += 52 * bounce * env;
            rightArmRot -= 52 * bounce * env;
            break;
          }
          case 'dance_toot': {
            const toot = Math.sin(cT * 16) * env;
            bodyX += toot * 8;
            headRot += toot * 12;
            scaleX = 1 + 0.08 * env;
            scaleY = 1 - 0.06 * env;
            leftArmRot += 42 * env;
            rightArmRot -= 58 * env;
            mouthRy = Math.max(mouthRy, 9 * env);
            break;
          }
          case 'dust_puff': {
            const puff = Math.sin(cT * 20) * env;
            bodyX += puff * 4;
            leftEarRot -= 12 * env;
            rightEarRot += 12 * env;
            break;
          }
        }
      }

      // Friendly raised-paw welcome wave on game start / welcome back
      if (st.welcomeWaveTimer > 0 && !(cT < 1.85 && st.activeCue === 'wave')) {
        const wEnv = Math.sin((st.welcomeWaveTimer / 1.65) * Math.PI);
        const wArc = Math.sin(t * 15) * wEnv;
        rightArmRot = rightArmRot * (1 - wEnv) + (-72 + wArc * 22) * wEnv;
        headRot += 6 * wEnv;
        bodyY -= 4 * wEnv;
      }

      // Springy bottom-center micro-squish on every tap/hop/pat
      if (st.tapSquishTime < 0.55) {
        const sq =
          Math.exp(-st.tapSquishTime * 6.5) * Math.sin(st.tapSquishTime * 22);
        scaleX *= 1 + sq * 0.1;
        scaleY *= 1 - sq * 0.09;
      }

      // Apply direct SVG transforms (scale pivots at bottom center (200, 348) for plush squash & stretch)
      if (bodyGroupRef.current) {
        bodyGroupRef.current.setAttribute(
          'transform',
          `translate(${(200 + bodyX).toFixed(2)} ${(348 + bodyY).toFixed(2)}) scale(${scaleX.toFixed(3)} ${scaleY.toFixed(3)}) translate(0 -108) rotate(${bodyRot.toFixed(1)}) translate(-200 -240)`
        );
      }
      if (headGroupRef.current) {
        headGroupRef.current.setAttribute(
          'transform',
          `rotate(${headRot.toFixed(2)} 200 185)`
        );
      }
      if (leftEarRef.current) {
        leftEarRef.current.setAttribute(
          'transform',
          `rotate(${leftEarRot.toFixed(2)} 135 120)`
        );
      }
      if (rightEarRef.current) {
        rightEarRef.current.setAttribute(
          'transform',
          `rotate(${rightEarRot.toFixed(2)} 265 120)`
        );
      }
      if (tailGroupRef.current) {
        tailGroupRef.current.setAttribute(
          'transform',
          `rotate(${tailRot.toFixed(2)} 245 275)`
        );
      }
      if (leftArmRef.current) {
        leftArmRef.current.setAttribute(
          'transform',
          `rotate(${leftArmRot.toFixed(2)} 148 232)`
        );
      }
      if (rightArmRef.current) {
        rightArmRef.current.setAttribute(
          'transform',
          `rotate(${rightArmRot.toFixed(2)} 252 232)`
        );
      }
      if (leftFootRef.current) {
        leftFootRef.current.setAttribute(
          'transform',
          `translate(0 ${leftFootY.toFixed(1)})`
        );
      }
      if (rightFootRef.current) {
        rightFootRef.current.setAttribute(
          'transform',
          `translate(0 ${rightFootY.toFixed(1)})`
        );
      }
      if (pupilsRef.current) {
        pupilsRef.current.setAttribute(
          'transform',
          `translate(${(st.lookX * 5.2).toFixed(2)} ${(st.lookY * 3.8).toFixed(2)})`
        );
      }

      // Smooth curved happy eyes (^ ^) during swallow, tickle laugh, bath celebration, cuddle, and welcome
      const wantHappyEyes =
        !napping &&
        (eatingFood?.biteStage === 3 ||
          playedToy?.variant === 'cuddle' ||
          st.welcomeWaveTimer > 0.35 ||
          (cT < 1.45 &&
            (st.activeCue === 'giggle' ||
              st.activeCue === 'purr' ||
              st.activeCue === 'nose_boop' ||
              st.activeCue === 'rainbow_celebrate' ||
              st.activeCue === 'wave')));
      st.happyEyeAmount +=
        ((wantHappyEyes ? 1 : 0) - st.happyEyeAmount) * Math.min(1, dt * 11);

      if (happyEyesRef.current) {
        happyEyesRef.current.setAttribute('opacity', st.happyEyeAmount.toFixed(3));
        happyEyesRef.current.setAttribute(
          'transform',
          `translate(0 ${(-1.8 * st.happyEyeAmount).toFixed(2)})`
        );
      }
      if (eyelidsRef.current) {
        const cozySleepyAlpha =
          emo === 'sleepy'
            ? 0.55
            : isBedtime && !speaking && !eatingFood && !playedToy
              ? 0.36
              : 0;
        const lidAlpha = napping
          ? 1
          : Math.max(blinkAlpha, cozySleepyAlpha) *
            (1 - st.happyEyeAmount);
        eyelidsRef.current.setAttribute('opacity', lidAlpha.toFixed(3));
      }

      // Twinkling eye highlight sparkles during excitement / celebration
      const wantSparkles =
        !napping &&
        st.happyEyeAmount < 0.45 &&
        (emo === 'excited' ||
          foodHover ||
          toyHover ||
          Boolean(playedToy && playedToy.variant !== 'cuddle') ||
          (cT < 1.85 &&
            (st.activeCue === 'jump_happy' ||
              st.activeCue === 'rainbow_celebrate' ||
              st.activeCue === 'play' ||
              st.activeCue === 'dance_hop' ||
              st.activeCue === 'dance_twirl' ||
              st.activeCue === 'dance_toot' ||
              st.activeCue === 'wave' ||
              st.activeCue === 'chilly_shiver')));
      if (eyeSparklesRef.current) {
        const sparkleAlpha = wantSparkles
          ? 0.78 + Math.sin(t * 8.5) * 0.22
          : 0;
        eyeSparklesRef.current.setAttribute('opacity', sparkleAlpha.toFixed(3));
      }

      // Warm cheek blush boost on affection, pats, tickles, cuddles, and compliments
      const wantWarmBlush =
        !napping &&
        (wantHappyEyes ||
          st.tapSquishTime < 0.7 ||
          (cT < 1.75 &&
            (st.activeCue === 'ear_flop' ||
              st.activeCue === 'paw_dance' ||
              st.activeCue === 'jump_happy' ||
              st.activeCue === 'purr' ||
              st.activeCue === 'giggle')));
      st.blushAmount +=
        ((wantWarmBlush ? 1 : 0) - st.blushAmount) * Math.min(1, dt * 6);
      const cheekOpacity = (0.5 + st.blushAmount * 0.36).toFixed(3);
      const cheekScale = (1 + st.blushAmount * 0.18).toFixed(3);
      if (leftCheekRef.current) {
        leftCheekRef.current.setAttribute('opacity', cheekOpacity);
        leftCheekRef.current.setAttribute(
          'transform',
          `translate(145 193) scale(${cheekScale}) translate(-145 -193)`
        );
      }
      if (rightCheekRef.current) {
        rightCheekRef.current.setAttribute('opacity', cheekOpacity);
        rightCheekRef.current.setAttribute(
          'transform',
          `translate(255 193) scale(${cheekScale}) translate(-255 -193)`
        );
      }

      // Gentle floating eyebrows (hover lift, cuddle soften, listening perk, hungry/silly)
      let leftBrowY = 0;
      let rightBrowY = 0;
      let leftBrowRot = 0;
      let rightBrowRot = 0;
      let browOpacity = 0.48;
      if (foodHover || toyHover || eatingFood?.biteStage === 0) {
        leftBrowY = -5.5;
        rightBrowY = -5.5;
        leftBrowRot = -5;
        rightBrowRot = 5;
        browOpacity = 0.92;
      } else if (
        playedToy?.variant === 'cuddle' ||
        (st.activeCue === 'purr' && cT < 1.6)
      ) {
        leftBrowY = 1.5;
        rightBrowY = 1.5;
        leftBrowRot = 5;
        rightBrowRot = -5;
        browOpacity = 0.65;
      } else if (st.curiousAmount > 0.05) {
        leftBrowY = -3.8 * st.curiousAmount;
        rightBrowY = -1.4 * st.curiousAmount;
        leftBrowRot = -4 * st.curiousAmount;
        rightBrowRot = 2 * st.curiousAmount;
        browOpacity = 0.48 + 0.42 * st.curiousAmount;
      } else if (emo === 'hungry') {
        leftBrowY = -1;
        rightBrowY = -1;
        leftBrowRot = 9;
        rightBrowRot = -9;
        browOpacity = 0.9;
      } else if (emo === 'silly') {
        leftBrowY = -4.5;
        rightBrowY = 1.5;
        leftBrowRot = -6;
        rightBrowRot = 4;
        browOpacity = 0.92;
      }
      if (leftBrowRef.current) {
        leftBrowRef.current.setAttribute('opacity', browOpacity.toFixed(3));
        leftBrowRef.current.setAttribute(
          'transform',
          `translate(0 ${leftBrowY.toFixed(2)}) rotate(${leftBrowRot.toFixed(2)} 165 136)`
        );
      }
      if (rightBrowRef.current) {
        rightBrowRef.current.setAttribute('opacity', browOpacity.toFixed(3));
        rightBrowRef.current.setAttribute(
          'transform',
          `translate(0 ${rightBrowY.toFixed(2)}) rotate(${rightBrowRot.toFixed(2)} 235 136)`
        );
      }

      if (mouthOpenRef.current) {
        mouthOpenRef.current.setAttribute('ry', mouthRy.toFixed(2));
        mouthOpenRef.current.setAttribute('opacity', mouthRy > 0.6 ? '1' : '0');
      }
      if (shadowRef.current) {
        const lift = Math.max(0, -bodyY);
        const s = Math.max(0.65, 1 - lift / 95);
        shadowRef.current.setAttribute('rx', (82 * s).toFixed(1));
        shadowRef.current.setAttribute('opacity', (0.28 * s).toFixed(2));
      }

      drawParticles(dt);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const headAccessory = equippedAccessories.head;
  const neckAccessory = equippedAccessories.neck;
  const eyesAccessory = equippedAccessories.eyes;
  const backAccessory = equippedAccessories.back;
  const handAccessory = equippedAccessories.hand;

  const handleSpotClick = (
    spot: TickleSpotId,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    animStateRef.current.tapSquishTime = 0;
    if (isSpeaking && onTapToInterrupt) {
      onTapToInterrupt();
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = e.clientX || rect.left + rect.width / 2;
    const cy = e.clientY || rect.top + rect.height / 2;
    if (onTickleSpot) {
      onTickleSpot(spot, cx, cy);
      return;
    }
    if (spot === 'head') onHeadPat?.();
    else if (spot === 'nose') onNoseBoop?.();
    else if (spot === 'belly') onBellyTickle?.();
  };

  const showTickleCues = interactive && activeMode === 'tickle';

  return (
    <div
      ref={stageRef}
      data-testid="pip-stage"
      data-pet-id={petId}
      data-emotion={emotion}
      data-cue={animationCue}
      data-dance-move={
        isDanceParty
          ? (
              [
                'sway_left',
                'sway_right',
                'double_hop',
                'ear_wiggle',
                'spin_360',
                'toe_tap',
                'species_flair',
                'celebrate_pose',
              ] as const
            )[danceBeatStep % 8]
          : 'none'
      }
      data-voice-ring={
        isSpeaking ? 'speaking' : isThinking ? 'thinking' : isListening ? 'listening' : 'idle'
      }
      className={`relative w-[290px] h-[300px] max-h-[46dvh] sm:w-[375px] sm:h-[385px] sm:max-h-[50dvh] md:w-[425px] md:h-[435px] md:max-h-[54dvh] flex items-center justify-center select-none transition-transform duration-300 ${
        interactive ? 'pointer-events-auto' : 'pointer-events-none'
      } ${isHidingPeekaboo ? 'translate-y-[18%] scale-90 opacity-65' : ''}`}
    >
      {/* Warm Active Voice State Glow Rings (Listening / Speaking Tap-to-Interrupt) */}
      {interactive && isSpeaking && (
        <div
          data-testid="pet-speaking-glow-ring"
          aria-hidden="true"
          className="pointer-events-none absolute inset-[10%] rounded-full border-[4px] border-[#FFD44A]/80 animate-voice-speak-glow z-0"
        />
      )}
      {interactive && !isSpeaking && !isThinking && isListening && (
        <div
          data-testid="pet-listening-ring"
          aria-hidden="true"
          className="pointer-events-none absolute inset-[11%] rounded-full border-[3.5px] border-dashed border-[#4AC8BD]/70 bg-[#B6F3EC]/10 animate-voice-listen-ring z-0"
        />
      )}

      {/* Pooled particle overlay canvas scoped to character stage */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full z-20"
      />

      {/* Bath Showerhead Visual when Water is ON */}
      {room === 'bath' && waterOn && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center animate-pop-in"
        >
          <div className="w-24 h-6 rounded-b-full bg-[#4CC2E0] border-[2.5px] border-[#2D231E] shadow-sm flex items-center justify-around px-3">
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
          </div>
        </div>
      )}

      {/* Species-Tailored Comic Thinking Thought Bubble */}
      <SpeciesThoughtBubble
        petId={petId}
        visible={Boolean(isThinking && !isSpeaking)}
      />

      {/* Gentle Floating Thought-Bubble for Species Favorite-Food Craving / Bath Nudges */}
      {activeNudge && !isThinking && (
        <div
          data-testid="pip-nudge-thought"
          data-nudge-kind={activeNudge}
          data-craved-snack={activeNudge === 'hungry' && cravedSnack ? cravedSnack.id : ''}
          aria-hidden="true"
          className="pointer-events-none absolute top-[6%] right-[2%] sm:right-[4%] z-30 flex flex-col items-center animate-float-gentle"
        >
          <div
            className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#FFFDF7]/96 border-[3px] border-[#2D231E] shadow-[0_5px_0_rgba(45,35,30,0.2)] flex items-center justify-center ${
              activeNudge === 'hungry'
                ? 'ring-4 ring-[#FFD44A]/70 animate-gold-hint-outline'
                : ''
            }`}
          >
            {activeNudge === 'hungry' ? (
              cravedSnack ? (
                <>
                  <FoodArtwork
                    id={cravedSnack.id}
                    className="w-12 h-12 sm:w-14 sm:h-14"
                  />
                  <span className="absolute -top-1.5 -right-1 w-5 h-5 rounded-full bg-[#FFD44A] border-2 border-[#2D231E] text-[10px] font-black text-[#2D231E] flex items-center justify-center shadow-sm">
                    ★
                  </span>
                </>
              ) : (
                <svg viewBox="0 0 64 64" className="w-11 h-11 sm:w-13 sm:h-13">
                  <path d="M16 34 L21 54 H43 L48 34 Z" fill="#F2C27B" stroke="#2D231E" strokeWidth="3.2" strokeLinejoin="round" />
                  <path d="M14 34 C14 21, 24 14, 32 14 C40 14, 50 21, 50 34 Z" fill="#FF8DA1" stroke="#2D231E" strokeWidth="3.2" />
                  <circle cx="32" cy="12" r="5.5" fill="#E94E58" stroke="#2D231E" strokeWidth="2.8" />
                </svg>
              )
            ) : (
              <svg viewBox="0 0 56 52" className="w-11 h-11 sm:w-13 sm:h-13">
                <circle cx="14" cy="14" r="6" fill="#B5EEFA" stroke="#2D231E" strokeWidth="2.2" />
                <circle cx="44" cy="12" r="4.5" fill="#DDF8FF" stroke="#2D231E" strokeWidth="2" />
                <path d="M10 32 C10 24, 20 24, 26 26 C33 28, 40 25, 42 32 C42 40, 34 43, 24 43 C14 43, 10 39, 10 32 Z" fill="#FFD43B" stroke="#2D231E" strokeWidth="2.8" />
                <circle cx="32" cy="20" r="8.5" fill="#FFD43B" stroke="#2D231E" strokeWidth="2.8" />
                <path d="M40 19 L47 21 L40 24 Z" fill="#F4715E" stroke="#2D231E" strokeWidth="2.2" strokeLinejoin="round" />
                <circle cx="34" cy="18" r="2" fill="#2D231E" />
              </svg>
            )}
          </div>
          <div className="-mt-1 -ml-8 flex items-center gap-1">
            <span className="w-3.5 h-3.5 rounded-full bg-[#FFFDF7] border-2 border-[#2D231E]" />
            <span className="w-2 h-2 rounded-full bg-[#FFFDF7] border-2 border-[#2D231E] translate-y-2" />
          </div>
        </div>
      )}

      {/* Character SVG Rig + Drop Zone (steady mount so 60fps dance choreography never resets) */}
      <div
        data-testid="pip-drop-zone"
        className="relative z-10 w-[248px] h-[264px] max-h-[44dvh] sm:w-[312px] sm:h-[330px] sm:max-h-[48dvh] md:w-[356px] md:h-[374px] md:max-h-[52dvh] aspect-[375/395]"
      >
        {/* Glowing Face / Mouth Drop Highlight when hovering food */}
        {isFoodHovering && (
          <div
            data-testid="pip-mouth-highlight"
            aria-hidden="true"
            className="pointer-events-none absolute top-[35%] left-[26%] w-[48%] h-[28%] rounded-full border-4 border-dashed border-[#F5B83D] bg-[#FFF099]/35 animate-pulse z-20"
          />
        )}

        {/* Glowing Head Highlight when hovering Hat / Bow / Shades */}
        {isAccessoryHovering && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[12%] left-[20%] w-[60%] h-[42%] rounded-full border-4 border-dashed border-[#7E6BC4] bg-[#DFD2FF]/30 animate-pulse z-20"
          />
        )}

        {/* Glowing Body Highlight when hovering Silly Toy */}
        {isToyHovering && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[22%] left-[16%] w-[68%] h-[62%] rounded-full border-4 border-dashed border-[#2BA89E] bg-[#A7ECE6]/25 animate-pulse z-20"
          />
        )}

        {/* Active 3-Bite Digital Snack / Warm Milk Sip Anchored Near Pip's Mouth */}
        {activeEatingFood && (() => {
          const isWarmMilk = activeEatingFood.snack.id === 'warm_milk';
          const stage = activeEatingFood.biteStage;
          let transform = 'translate(-50%, -50%) scale(1.06) rotate(-4deg)';
          let opacity = 1;
          let clipPath: string | undefined;

          if (isWarmMilk) {
            if (stage === 0) {
              transform = 'translate(-22%, -42%) rotate(-14deg) scale(1.02)';
            } else if (stage === 1) {
              transform = 'translate(-32%, -52%) rotate(-38deg) scale(0.96)';
            } else if (stage === 2) {
              transform = 'translate(-36%, -56%) rotate(-52deg) scale(0.88)';
              opacity = 0.94;
            } else {
              transform = 'translate(-24%, -40%) rotate(-12deg) scale(0.45)';
              opacity = 0;
            }
          } else {
            if (stage === 0) {
              transform = 'translate(-50%, -46%) scale(1.08) rotate(-4deg)';
            } else if (stage === 1) {
              transform = 'translate(-50%, -50%) scale(0.72) rotate(-14deg)';
              clipPath =
                'polygon(0% 0%, 60% 0%, 54% 18%, 68% 30%, 58% 44%, 100% 42%, 100% 100%, 0% 100%)';
            } else if (stage === 2) {
              transform = 'translate(-50%, -54%) scale(0.42) rotate(12deg)';
              clipPath =
                'polygon(0% 34%, 36% 28%, 48% 44%, 64% 38%, 100% 50%, 100% 100%, 0% 100%)';
              opacity = 0.95;
            } else {
              transform = 'translate(-50%, -62%) scale(0.12) rotate(18deg)';
              opacity = 0;
            }
          }

          return (
            <React.Fragment key={activeEatingFood.id}>
              <div
                data-testid="active-eating-food"
                data-snack-id={activeEatingFood.snack.id}
                data-bite-stage={stage}
                data-is-favorite={activeEatingFood.isFavorite ? 'true' : 'false'}
                aria-hidden="true"
                className="pointer-events-none absolute top-[53%] left-[50%] z-25 transition-all duration-300 ease-out drop-shadow-[0_6px_10px_rgba(45,35,30,0.28)]"
                style={{
                  transform,
                  opacity,
                  clipPath,
                }}
              >
                <FoodArtwork
                  id={activeEatingFood.snack.id}
                  className="w-16 h-16 sm:w-20 sm:h-20"
                />
              </div>
              {stage === 3 && (
                <div
                  data-testid="eating-heart-burst"
                  data-favorite={activeEatingFood.isFavorite ? 'true' : 'false'}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[26%] left-[50%] z-30 flex items-center gap-1.5 animate-favorite-heart-burst"
                >
                  {activeEatingFood.isFavorite && (
                    <span className="text-xl sm:text-2xl text-[#FFD44A] drop-shadow-[0_2px_2px_rgba(45,35,30,0.55)]">
                      ★
                    </span>
                  )}
                  <svg viewBox="0 0 24 24" className="w-7 h-7 sm:w-8 sm:h-8 drop-shadow-sm">
                    <path
                      d="M12 20.5 C12 20.5 3.5 14.8 3.5 8.8 C3.5 5.8 5.8 3.8 8.3 3.8 C10 3.8 11.3 4.8 12 6 C12.7 4.8 14 3.8 15.7 3.8 C18.2 3.8 20.5 5.8 20.5 8.8 C20.5 14.8 12 20.5 12 20.5 Z"
                      fill="#FF6F8F"
                      stroke="#2D231E"
                      strokeWidth="1.8"
                    />
                  </svg>
                  {activeEatingFood.isFavorite && (
                    <span className="text-xl sm:text-2xl text-[#FFD44A] drop-shadow-[0_2px_2px_rgba(45,35,30,0.55)]">
                      ✦
                    </span>
                  )}
                </div>
              )}
            </React.Fragment>
          );
        })()}

        {/* Active On-Stage Toy Play & Tap-Back Room Interaction (bounce, ring toss, or chest cuddle) */}
        {activePlayedToy && (
          <button
            key={activePlayedToy.key}
            type="button"
            data-testid="active-played-toy"
            data-toy-id={activePlayedToy.id}
            data-toy-variant={activePlayedToy.variant}
            data-toy-settled={activePlayedToy.settled ? 'true' : 'false'}
            aria-label={
              activePlayedToy.variant === 'cuddle'
                ? 'Tap plushie for a cozy hug'
                : activePlayedToy.variant === 'toss'
                  ? 'Tap ring for a sparkle spin'
                  : 'Tap bouncy ball to bounce'
            }
            onClick={(e) => {
              e.stopPropagation();
              onTapPlayedToy?.(activePlayedToy, e.clientX, e.clientY);
            }}
            className={`pointer-events-auto touch-manipulation cursor-pointer select-none absolute z-25 drop-shadow-[0_6px_10px_rgba(45,35,30,0.28)] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#FFD44A] ${
              activePlayedToy.settled
                ? activePlayedToy.variant === 'bounce'
                  ? 'bottom-[8%] left-[1%] w-20 h-20 sm:w-24 sm:h-24 p-2 rounded-full flex items-center justify-center bg-[#FFFDF7]/25 hover:bg-[#FFFDF7]/45 active:scale-95 transition-transform'
                  : 'bottom-[8%] right-[1%] w-20 h-20 sm:w-24 sm:h-24 p-2 rounded-full flex items-center justify-center bg-[#FFFDF7]/25 hover:bg-[#FFFDF7]/45 active:scale-95 transition-transform'
                : activePlayedToy.variant === 'bounce'
                  ? 'top-[52%] left-[44%] w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center animate-toy-bounce'
                  : activePlayedToy.variant === 'toss'
                    ? 'top-[46%] left-[46%] w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center animate-toy-toss'
                    : 'top-[58%] left-[42%] w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center animate-toy-cuddle'
            }`}
          >
            <span
              key={`${activePlayedToy.key}-${activePlayedToy.tapToken ?? 0}`}
              className={`relative flex items-center justify-center ${
                (activePlayedToy.tapToken ?? 0) > 0
                  ? activePlayedToy.variant === 'cuddle'
                    ? 'animate-toy-tap-hug'
                    : 'animate-toy-tap-bounce'
                  : ''
              }`}
            >
              <ToySvg
                id={activePlayedToy.id as SillyToyItem['id']}
                className="w-16 h-16 sm:w-20 sm:h-20"
              />
            </span>

            {activePlayedToy.variant === 'cuddle' &&
              (activePlayedToy.tapToken ?? 0) > 0 && (
                <span
                  key={`hearts-${activePlayedToy.tapToken}`}
                  aria-hidden="true"
                  data-testid="plushie-heart-burst"
                  className="pointer-events-none absolute -top-4 inset-x-0 flex items-center justify-center gap-1 animate-plushie-heart-burst"
                >
                  <svg viewBox="0 0 24 24" className="w-5 h-5">
                    <path
                      d="M12 20.5 C12 20.5 3.5 14.8 3.5 8.8 C3.5 5.8 5.8 3.8 8.3 3.8 C10 3.8 11.3 4.8 12 6 C12.7 4.8 14 3.8 15.7 3.8 C18.2 3.8 20.5 5.8 20.5 8.8 C20.5 14.8 12 20.5 12 20.5 Z"
                      fill="#FF6F8F"
                      stroke="#2D231E"
                      strokeWidth="1.8"
                    />
                  </svg>
                  <svg viewBox="0 0 24 24" className="w-6 h-6 -mt-3">
                    <path
                      d="M12 20.5 C12 20.5 3.5 14.8 3.5 8.8 C3.5 5.8 5.8 3.8 8.3 3.8 C10 3.8 11.3 4.8 12 6 C12.7 4.8 14 3.8 15.7 3.8 C18.2 3.8 20.5 5.8 20.5 8.8 C20.5 14.8 12 20.5 12 20.5 Z"
                      fill="#F4715E"
                      stroke="#2D231E"
                      strokeWidth="1.8"
                    />
                  </svg>
                  <svg viewBox="0 0 24 24" className="w-4 h-4">
                    <path
                      d="M12 20.5 C12 20.5 3.5 14.8 3.5 8.8 C3.5 5.8 5.8 3.8 8.3 3.8 C10 3.8 11.3 4.8 12 6 C12.7 4.8 14 3.8 15.7 3.8 C18.2 3.8 20.5 5.8 20.5 8.8 C20.5 14.8 12 20.5 12 20.5 Z"
                      fill="#FFA2B8"
                      stroke="#2D231E"
                      strokeWidth="1.8"
                    />
                  </svg>
                </span>
              )}
            {activePlayedToy.variant !== 'cuddle' &&
              (activePlayedToy.tapToken ?? 0) > 0 && (
                <span
                  key={`sparkles-${activePlayedToy.tapToken}`}
                  aria-hidden="true"
                  data-testid="toy-sparkle-pop"
                  className="pointer-events-none absolute -top-3 inset-x-0 flex items-center justify-center gap-2 animate-sparkle-pop"
                >
                  <span className="text-base sm:text-lg text-[#FFE066] drop-shadow-[0_1px_2px_rgba(45,35,30,0.6)]">
                    ✦
                  </span>
                  <span className="text-lg sm:text-xl text-[#FFFDF7] -mt-2 drop-shadow-[0_1px_2px_rgba(45,35,30,0.6)]">
                    ★
                  </span>
                  <span className="text-base sm:text-lg text-[#64E6DA] drop-shadow-[0_1px_2px_rgba(45,35,30,0.6)]">
                    ✦
                  </span>
                </span>
              )}
          </button>
        )}

        <svg
          viewBox="0 0 400 410"
          shapeRendering="geometricPrecision"
          className="w-full h-full overflow-visible"
          role="img"
          aria-label={`${petName} the virtual pet feeling ${emotion}`}
        >
          <defs>
            <radialGradient id="furMain" cx="45%" cy="35%" r="65%">
              <stop offset="0%" stopColor={palette.furLight} />
              <stop offset="65%" stopColor={palette.furMid} />
              <stop offset="100%" stopColor={palette.furDark} />
            </radialGradient>
            <radialGradient id="furBelly" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor={palette.bellyLight} />
              <stop offset="100%" stopColor={palette.bellyDark} />
            </radialGradient>
            <linearGradient id="earInner" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.earInnerTop} />
              <stop offset="100%" stopColor={palette.earInnerBot} />
            </linearGradient>
            <radialGradient id="eyeIris" cx="45%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#5C3D2E" />
              <stop offset="65%" stopColor="#2E1C14" />
              <stop offset="100%" stopColor="#1B100B" />
            </radialGradient>
          </defs>

          {/* Luma Unicorn Signature Rainbow & Magic Star Dust Aura (Free, Strictly Behind Body) */}
          {petId === 'luma' && (
            <g data-testid="luma-rainbow-aura" opacity="0.88">
              <path
                d="M72 230 A134 134 0 0 1 328 230"
                fill="none"
                stroke="#FF9ED6"
                strokeWidth="7"
                strokeLinecap="round"
                opacity="0.45"
              />
              <path
                d="M84 234 A122 122 0 0 1 316 234"
                fill="none"
                stroke="#FFE066"
                strokeWidth="6"
                strokeLinecap="round"
                opacity="0.45"
              />
              <path
                d="M96 238 A110 110 0 0 1 304 238"
                fill="none"
                stroke="#7BE3D9"
                strokeWidth="5.5"
                strokeLinecap="round"
                opacity="0.45"
              />
              <g className="animate-spot-twinkle">
                <path d="M68 158 l4 8 8 4 -8 4 -4 8 -4 -8 -8 -4 8 -4z" fill="#FFD44A" />
                <path d="M332 146 l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3z" fill="#FF9ED6" />
                <circle cx="92" cy="96" r="4" fill="#FFE066" />
                <circle cx="308" cy="94" r="4" fill="#7BE3D9" />
              </g>
            </g>
          )}

          {/* Soft grounded shadow on rug */}
          <ellipse
            ref={shadowRef}
            cx="200"
            cy="352"
            rx="82"
            ry="18"
            fill="#3B291E"
            opacity="0.28"
          />

          <g ref={bodyGroupRef}>
            {/* Back Accessory: Shimmering Butterfly Wings */}
            {backAccessory === 'butterfly_wings' && (
              <g data-testid="equipped-butterfly-wings">
                <path
                  d="M150 242 C82 178, 42 222, 86 266 C60 290, 88 326, 146 286 Z"
                  fill="#D6B4FF"
                  fillOpacity="0.9"
                  stroke="#3A261B"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <circle cx="102" cy="236" r="14" fill="#FF9ED2" opacity="0.8" />
                <circle cx="106" cy="282" r="9" fill="#FFE07D" opacity="0.9" />
                <path
                  d="M250 242 C318 178, 358 222, 314 266 C340 290, 312 326, 254 286 Z"
                  fill="#D6B4FF"
                  fillOpacity="0.9"
                  stroke="#3A261B"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <circle cx="298" cy="236" r="14" fill="#FF9ED2" opacity="0.8" />
                <circle cx="294" cy="282" r="9" fill="#FFE07D" opacity="0.9" />
              </g>
            )}

            {/* Species-Specific Wagging Tail */}
            <g ref={tailGroupRef}>
              {petId === 'mochi' ? (
                <g>
                  <circle
                    cx="275"
                    cy="274"
                    r="21"
                    fill="#FFFFFF"
                    stroke="#3A261B"
                    strokeWidth="4.2"
                  />
                  <circle cx="285" cy="264" r="12" fill="#FFF4EC" />
                </g>
              ) : petId === 'biscuit' ? (
                <path
                  d="M245 278 C286 278, 314 252, 310 226 C306 210, 288 214, 284 228 C279 245, 266 254, 243 260 Z"
                  fill="#C97E36"
                  stroke="#3A261B"
                  strokeWidth="4.5"
                  strokeLinejoin="round"
                />
              ) : petId === 'luma' ? (
                <g>
                  <path
                    d="M244 278 C288 286, 330 250, 326 206 C322 184, 300 186, 294 206 C288 228, 272 248, 242 256 Z"
                    fill="#FF9ED6"
                    stroke="#3A261B"
                    strokeWidth="4.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M258 266 C292 266, 314 238, 312 204"
                    fill="none"
                    stroke="#FFE066"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M266 254 C290 252, 304 232, 304 208"
                    fill="none"
                    stroke="#7BE3D9"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  <circle cx="314" cy="198" r="5" fill="#FFF7CC" />
                </g>
              ) : petId === 'clover' ? (
                <circle
                  cx="274"
                  cy="274"
                  r="18"
                  fill="#2E2B2A"
                  stroke="#3A261B"
                  strokeWidth="4.2"
                />
              ) : petId === 'puddle' ? (
                <g>
                  <path
                    d="M244 282 C292 290, 326 270, 322 242 C318 222, 296 226, 280 242 C266 254, 254 260, 240 260 Z"
                    fill="url(#furMain)"
                    stroke="#3A261B"
                    strokeWidth="4.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M256 272 C286 274, 306 262, 308 248"
                    fill="none"
                    stroke="#FFEBD4"
                    strokeWidth="5"
                    strokeLinecap="round"
                    opacity="0.85"
                  />
                </g>
              ) : (
                <>
                  <path
                    d="M244 282 C296 292, 336 254, 326 210 C320 185, 294 186, 286 208 C280 225, 272 246, 240 256 Z"
                    fill="url(#furMain)"
                    stroke="#3A261B"
                    strokeWidth="4.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M325 212 C320 189, 296 189, 289 208 C298 214, 314 218, 325 212 Z"
                    fill="#FFF8EB"
                    stroke="#3A261B"
                    strokeWidth="3.5"
                    strokeLinejoin="round"
                  />
                </>
              )}
            </g>

            {/* Little Articulated Feet */}
            <g ref={leftFootRef}>
              <ellipse
                cx="162"
                cy="334"
                rx="28"
                ry="18"
                fill={palette.foot}
                stroke="#3A261B"
                strokeWidth="4.5"
              />
              <ellipse cx="162" cy="338" rx="14" ry="9" fill={palette.footPad} />
            </g>
            <g ref={rightFootRef}>
              <ellipse
                cx="238"
                cy="334"
                rx="28"
                ry="18"
                fill={palette.foot}
                stroke="#3A261B"
                strokeWidth="4.5"
              />
              <ellipse cx="238" cy="338" rx="14" ry="9" fill={palette.footPad} />
            </g>

            {/* Cozy Pear-shaped Torso */}
            <path
              d="M128 268 C126 218, 154 196, 200 196 C246 196, 274 218, 272 268 C270 318, 242 338, 200 338 C158 338, 130 318, 128 268 Z"
              fill="url(#furMain)"
              stroke="#3A261B"
              strokeWidth="4.5"
            />

            {/* Cream Belly Patch */}
            <ellipse
              cx="200"
              cy="280"
              rx="48"
              ry="46"
              fill="url(#furBelly)"
            />

            {/* Left & Right Articulated Paws */}
            <g ref={leftArmRef}>
              <path
                d="M148 232 C116 244, 108 274, 126 286 C140 295, 158 282, 162 260"
                fill={petId === 'clover' ? '#2E2B2A' : 'url(#furMain)'}
                stroke="#3A261B"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="132" cy="276" r="8" fill={palette.footPad} />
            </g>
            <g ref={rightArmRef}>
              <path
                d="M252 232 C284 244, 292 274, 274 286 C260 295, 242 282, 238 260"
                fill={petId === 'clover' ? '#2E2B2A' : 'url(#furMain)'}
                stroke="#3A261B"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="268" cy="276" r="8" fill={palette.footPad} />
              {/* Hand Accessory: Magic Star Wand */}
              {handAccessory === 'magic_wand' && (
                <g data-testid="equipped-magic-wand" transform="translate(274, 272) rotate(22)">
                  <rect
                    x="-3.5"
                    y="-58"
                    width="7"
                    height="62"
                    rx="3.5"
                    fill="#FF94C2"
                    stroke="#3A261B"
                    strokeWidth="3"
                  />
                  <path
                    d="M0 -84 L7 -68 L24 -66 L11 -55 L15 -39 L0 -48 L-15 -39 L-11 -55 L-24 -66 L-7 -68 Z"
                    fill="#FFE066"
                    stroke="#3A261B"
                    strokeWidth="3.2"
                    strokeLinejoin="round"
                  />
                  <circle cx="0" cy="-60" r="4.5" fill="#FFFDF7" />
                </g>
              )}
            </g>

            {/* Neck Accessories */}
            {neckAccessory === 'cozy_scarf' && (
              <g>
                <path
                  d="M146 216 Q200 238 254 216 Q256 236 248 242 Q200 262 152 242 Q144 236 146 216 Z"
                  fill="#2BA89E"
                  stroke="#3A261B"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <path
                  d="M214 238 L228 282 L250 274 L236 232 Z"
                  fill="#238D85"
                  stroke="#3A261B"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
              </g>
            )}

            {neckAccessory === 'daisy_collar' && (
              <g>
                <path
                  d="M150 218 Q200 238 250 218"
                  stroke="#F4715E"
                  strokeWidth="12"
                  strokeLinecap="round"
                  fill="none"
                />
                <circle
                  cx="200"
                  cy="236"
                  r="11"
                  fill="#F5C04B"
                  stroke="#3A261B"
                  strokeWidth="3.5"
                />
              </g>
            )}

            {/* Articulated Head Group */}
            <g ref={headGroupRef}>
              {/* Left Species Ear */}
              <g ref={leftEarRef}>
                {petId === 'mochi' ? (
                  <>
                    <path
                      d="M138 122 C108 58, 128 16, 152 34 C170 48, 174 92, 166 122 Z"
                      fill="url(#furMain)"
                      stroke="#3A261B"
                      strokeWidth="4.5"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M142 110 C124 64, 134 38, 150 48 C161 56, 162 88, 157 110 Z"
                      fill="url(#earInner)"
                    />
                  </>
                ) : petId === 'biscuit' ? (
                  <path
                    d="M128 114 C94 128, 86 196, 118 206 C138 212, 146 174, 142 138 Z"
                    fill="#C97E36"
                    stroke="#3A261B"
                    strokeWidth="4.5"
                    strokeLinejoin="round"
                  />
                ) : petId === 'clover' ? (
                  <>
                    <circle
                      cx="128"
                      cy="108"
                      r="25"
                      fill="#2E2B2A"
                      stroke="#3A261B"
                      strokeWidth="4.5"
                    />
                    <circle cx="130" cy="110" r="11" fill="#4A4644" />
                  </>
                ) : petId === 'puddle' ? (
                  <>
                    <circle
                      cx="126"
                      cy="126"
                      r="22"
                      fill="url(#furMain)"
                      stroke="#3A261B"
                      strokeWidth="4.5"
                    />
                    <circle cx="127" cy="128" r="11" fill="url(#earInner)" />
                  </>
                ) : (
                  <>
                    <path
                      d="M126 140 C102 88, 108 50, 134 52 C158 54, 174 84, 172 122 Z"
                      fill="url(#furMain)"
                      stroke="#3A261B"
                      strokeWidth="4.5"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M132 126 C118 92, 121 70, 136 72 C150 74, 159 94, 158 118 Z"
                      fill="url(#earInner)"
                    />
                  </>
                )}
              </g>

              {/* Right Species Ear */}
              <g ref={rightEarRef}>
                {petId === 'mochi' ? (
                  <>
                    <path
                      d="M262 122 C292 58, 272 16, 248 34 C230 48, 226 92, 234 122 Z"
                      fill="url(#furMain)"
                      stroke="#3A261B"
                      strokeWidth="4.5"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M258 110 C276 64, 266 38, 250 48 C239 56, 238 88, 243 110 Z"
                      fill="url(#earInner)"
                    />
                  </>
                ) : petId === 'biscuit' ? (
                  <path
                    d="M272 114 C306 128, 314 196, 282 206 C262 212, 254 174, 258 138 Z"
                    fill="#C97E36"
                    stroke="#3A261B"
                    strokeWidth="4.5"
                    strokeLinejoin="round"
                  />
                ) : petId === 'clover' ? (
                  <>
                    <circle
                      cx="272"
                      cy="108"
                      r="25"
                      fill="#2E2B2A"
                      stroke="#3A261B"
                      strokeWidth="4.5"
                    />
                    <circle cx="270" cy="110" r="11" fill="#4A4644" />
                  </>
                ) : petId === 'puddle' ? (
                  <>
                    <circle
                      cx="274"
                      cy="126"
                      r="22"
                      fill="url(#furMain)"
                      stroke="#3A261B"
                      strokeWidth="4.5"
                    />
                    <circle cx="273" cy="128" r="11" fill="url(#earInner)" />
                  </>
                ) : (
                  <>
                    <path
                      d="M274 140 C298 88, 292 50, 266 52 C242 54, 226 84, 228 122 Z"
                      fill="url(#furMain)"
                      stroke="#3A261B"
                      strokeWidth="4.5"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M268 126 C282 92, 279 70, 264 72 C250 74, 241 94, 242 118 Z"
                      fill="url(#earInner)"
                    />
                  </>
                )}
              </g>

              {/* Soft Rounded Head + Cheek Tufts (Luma gets gleaming gold outline) */}
              {petId === 'luma' && (
                <path
                  d="M116 170 C114 124, 148 98, 200 98 C252 98, 286 124, 284 170 C292 178, 290 194, 278 202 C266 224, 238 234, 200 234 C162 234, 134 224, 122 202 C110 194, 108 178, 116 170 Z"
                  fill="none"
                  stroke="#FFD44A"
                  strokeWidth="10"
                  strokeLinejoin="round"
                  opacity="0.7"
                />
              )}
              <path
                d="M116 170 C114 124, 148 98, 200 98 C252 98, 286 124, 284 170 C292 178, 290 194, 278 202 C266 224, 238 234, 200 234 C162 234, 134 224, 122 202 C110 194, 108 178, 116 170 Z"
                fill="url(#furMain)"
                stroke={petId === 'luma' ? '#B87412' : '#3A261B'}
                strokeWidth="4.5"
                strokeLinejoin="round"
              />

              {/* Forehead Tuft / Spiraling Gold Unicorn Horn + Rainbow Mane for Luma */}
              {petId === 'luma' ? (
                <g>
                  <path
                    d="M187 102 L200 40 L213 102 Z"
                    fill="#FFD44A"
                    stroke="#3A261B"
                    strokeWidth="4"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M192 88 L208 79 M194 74 L206 67 M196 60 L204 55"
                    stroke="#FFF9D6"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M166 108 Q182 88 198 104 Q214 88 234 108"
                    fill="#FF9ED6"
                    stroke="#3A261B"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M178 106 Q191 95 202 106 Q213 95 224 106"
                    fill="none"
                    stroke="#7BE3D9"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </g>
              ) : (
                <path
                  d="M188 102 Q196 86 206 100 Q214 90 218 104"
                  fill={palette.tuft}
                  stroke="#3A261B"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Soft Cream Cheek / Muzzle Mask */}
              <path
                d="M126 190 C138 172, 166 172, 200 176 C234 172, 262 172, 274 190 C266 218, 238 230, 200 230 C162 230, 134 218, 126 190 Z"
                fill={palette.muzzle}
              />

              {/* Neat Fox Whiskers for Pip */}
              {petId === 'pip' && (
                <g stroke="#3A261B" strokeWidth="2.2" strokeLinecap="round" opacity="0.58">
                  <path d="M126 188 L146 190 M124 197 L146 196" />
                  <path d="M274 188 L254 190 M276 197 L254 196" />
                </g>
              )}

              {/* Cute Otter Whiskers for Puddle */}
              {petId === 'puddle' && (
                <g stroke="#3A261B" strokeWidth="2.4" strokeLinecap="round" opacity="0.65">
                  <path d="M138 196 L156 194 M136 204 L156 201" />
                  <path d="M262 196 L244 194 M264 204 L244 201" />
                </g>
              )}

              {/* Cute Puppy Eye Spot for Biscuit */}
              {petId === 'biscuit' && (
                <ellipse
                  cx="166"
                  cy="164"
                  rx="28"
                  ry="26"
                  fill="#D28B34"
                  opacity="0.58"
                />
              )}

              {/* Bold Panda Eye Patches for Clover */}
              {petId === 'clover' && (
                <g>
                  <ellipse
                    cx="164"
                    cy="167"
                    rx="27"
                    ry="25"
                    transform="rotate(-14 164 167)"
                    fill="#2E2B2A"
                  />
                  <ellipse
                    cx="236"
                    cy="167"
                    rx="27"
                    ry="25"
                    transform="rotate(14 236 167)"
                    fill="#2E2B2A"
                  />
                </g>
              )}

              {/* Starry Cheek Mark for Luma */}
              {petId === 'luma' && (
                <path
                  d="M254 182 l2.5 5 5.5 2 -5.5 2 -2.5 5 -2.5 -5 -5.5 -2 5.5 -2z"
                  fill="#FFD44A"
                  stroke="#B87412"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              )}

              {/* Rosy Cheeks (warm dynamic blush on affection, pats, tickles, cuddles) */}
              <ellipse
                ref={leftCheekRef}
                cx="145"
                cy="193"
                rx="14"
                ry="8.5"
                fill={palette.cheek}
                opacity="0.5"
              />
              <ellipse
                ref={rightCheekRef}
                cx="255"
                cy="193"
                rx="14"
                ry="8.5"
                fill={palette.cheek}
                opacity="0.5"
              />

              {/* Expressive Eyes Base */}
              <g>
                <ellipse
                  cx="166"
                  cy="166"
                  rx="20"
                  ry="22"
                  fill="#FFFFFF"
                  stroke="#3A261B"
                  strokeWidth="3.5"
                />
                <ellipse
                  cx="234"
                  cy="166"
                  rx="20"
                  ry="22"
                  fill="#FFFFFF"
                  stroke="#3A261B"
                  strokeWidth="3.5"
                />

                {/* Tracking Pupils */}
                <g ref={pupilsRef}>
                  <circle cx="166" cy="167" r="13.5" fill="url(#eyeIris)" />
                  <circle cx="161" cy="160" r="5" fill="#FFFFFF" />
                  <circle cx="171" cy="173" r="2.4" fill="#FFFFFF" opacity="0.85" />

                  <circle cx="234" cy="167" r="13.5" fill="url(#eyeIris)" />
                  <circle cx="229" cy="160" r="5" fill="#FFFFFF" />
                  <circle cx="239" cy="173" r="2.4" fill="#FFFFFF" opacity="0.85" />

                  {/* Twinkling Eye Highlight Sparkles during excitement / celebration */}
                  <g ref={eyeSparklesRef} opacity="0">
                    <path
                      d="M166 159 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2z"
                      fill="#FFF099"
                    />
                    <circle cx="173" cy="160" r="1.8" fill="#FFFFFF" />
                    <path
                      d="M234 159 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2z"
                      fill="#FFF099"
                    />
                    <circle cx="241" cy="160" r="1.8" fill="#FFFFFF" />
                  </g>
                </g>

                {/* Soft Eyelids for Natural Blinks / Sleepy */}
                <g ref={eyelidsRef} opacity="0">
                  <ellipse cx="166" cy="166" rx="21.5" ry="23.5" fill={palette.eyelid} />
                  <path
                    d="M148 166 Q166 173 184 166"
                    stroke="#3A261B"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <ellipse cx="234" cy="166" rx="21.5" ry="23.5" fill={palette.eyelid} />
                  <path
                    d="M216 166 Q234 173 252 166"
                    stroke="#3A261B"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                </g>

                {/* Curved Happy Eyes / Joy Squints (^ ^) */}
                <g ref={happyEyesRef} data-testid="pip-happy-eyes" opacity="0">
                  <ellipse cx="166" cy="166" rx="21.5" ry="23.5" fill={palette.eyelid} />
                  <path
                    d="M147 171 Q166 147 185 171"
                    stroke="#3A261B"
                    strokeWidth="4.6"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M145 166 L149 169"
                    stroke="#3A261B"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <ellipse cx="234" cy="166" rx="21.5" ry="23.5" fill={palette.eyelid} />
                  <path
                    d="M215 171 Q234 147 253 171"
                    stroke="#3A261B"
                    strokeWidth="4.6"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M255 166 L251 169"
                    stroke="#3A261B"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </g>
              </g>

              {/* Gentle Floating Eyebrows (eager lift, cuddle soften, listening perk) */}
              <g
                ref={leftBrowRef}
                opacity="0.48"
                stroke="#3A261B"
                strokeWidth="3.6"
                strokeLinecap="round"
                fill="none"
              >
                <path d="M149 138 Q166 131 181 138" />
              </g>
              <g
                ref={rightBrowRef}
                opacity="0.48"
                stroke="#3A261B"
                strokeWidth="3.6"
                strokeLinecap="round"
                fill="none"
              >
                <path d="M219 138 Q234 131 251 138" />
              </g>

              {/* Cute Button Nose */}
              <path
                d="M192 184 Q200 179 208 184 Q208 193 200 195 Q192 193 192 184 Z"
                fill={palette.nose}
              />
              <ellipse cx="198" cy="184" rx="3" ry="1.6" fill={palette.noseHighlight} opacity="0.65" />

              {/* Smile + Species Tooth/Tongue Details + Dynamic Lip-Sync */}
              {petId === 'mochi' && emotion !== 'hungry' && !isFoodHovering && (
                <rect
                  x="195"
                  y="202"
                  width="10"
                  height="6"
                  rx="2"
                  fill="#FFFFFF"
                  stroke="#3A261B"
                  strokeWidth="2.2"
                />
              )}
              {petId === 'biscuit' && emotion !== 'hungry' && emotion !== 'silly' && !isFoodHovering && (
                <path
                  d="M195 204 Q200 216 206 204 Z"
                  fill="#FF8B94"
                  stroke="#3A261B"
                  strokeWidth="2.2"
                />
              )}
              <path
                d={
                  emotion === 'hungry'
                    ? 'M188 205 Q200 199 212 205'
                    : 'M185 198 Q193 208 200 200 Q207 208 215 198'
                }
                stroke="#3A261B"
                strokeWidth="3.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              {emotion === 'silly' && !isFoodHovering && (
                <path
                  d="M195 204 Q200 220 207 204 Z"
                  fill="#F4715E"
                  stroke="#3A261B"
                  strokeWidth="2.6"
                />
              )}
              <ellipse
                ref={mouthOpenRef}
                cx="200"
                cy="206"
                rx="11"
                ry="0"
                fill="#D95D5B"
                stroke="#3A261B"
                strokeWidth="3.2"
                opacity="0"
              />

              {/* Eye Accessory: Sunglasses */}
              {eyesAccessory === 'sunny_shades' && (
                <g>
                  <circle
                    cx="166"
                    cy="166"
                    r="23"
                    fill="rgba(54, 34, 24, 0.82)"
                    stroke="#E89B2D"
                    strokeWidth="4.5"
                  />
                  <circle
                    cx="234"
                    cy="166"
                    r="23"
                    fill="rgba(54, 34, 24, 0.82)"
                    stroke="#E89B2D"
                    strokeWidth="4.5"
                  />
                  <path d="M189 164 Q200 158 211 164" stroke="#E89B2D" strokeWidth="4.5" fill="none" />
                  <path d="M154 156 L166 149" stroke="#FFFDF7" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
                  <path d="M222 156 L234 149" stroke="#FFFDF7" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
                </g>
              )}

              {/* Head Accessories: Bow, Crown, Party Hat, Wizard Hat */}
              {headAccessory === 'berry_bow' && (
                <g transform="translate(132, 92) rotate(-18)">
                  <path
                    d="M0 0 C-22 -16, -26 14, 0 6 C26 14, 22 -16, 0 0 Z"
                    fill="#F4715E"
                    stroke="#3A261B"
                    strokeWidth="3.6"
                    strokeLinejoin="round"
                  />
                  <circle cx="0" cy="3" r="6.5" fill="#FF9E8E" stroke="#3A261B" strokeWidth="3.2" />
                </g>
              )}

              {headAccessory === 'starry_crown' && (
                <g transform="translate(200, 92)">
                  <path
                    d="M-32 8 L-38 -24 L-14 -6 L0 -32 L14 -6 L38 -24 L32 8 Z"
                    fill="#F5C04B"
                    stroke="#3A261B"
                    strokeWidth="4"
                    strokeLinejoin="round"
                  />
                  <circle cx="0" cy="-8" r="5" fill="#F4715E" stroke="#3A261B" strokeWidth="2.2" />
                  <circle cx="-18" cy="-2" r="3.5" fill="#2BA89E" />
                  <circle cx="18" cy="-2" r="3.5" fill="#2BA89E" />
                </g>
              )}

              {headAccessory === 'party_hat' && (
                <g transform="translate(200, 95) rotate(-6)">
                  <path
                    d="M-32 8 L0 -68 L32 8 Z"
                    fill="#FF6B9D"
                    stroke="#3A261B"
                    strokeWidth="4"
                    strokeLinejoin="round"
                  />
                  <path d="M-21 -16 L21 -16" stroke="#F5C04B" strokeWidth="7" strokeLinecap="round" />
                  <path d="M-12 -38 L12 -38" stroke="#53D2DC" strokeWidth="6" strokeLinecap="round" />
                  <circle cx="0" cy="-70" r="10" fill="#F5C04B" stroke="#3A261B" strokeWidth="3.5" />
                </g>
              )}

              {headAccessory === 'wizard_hat' && (
                <g transform="translate(200, 94) rotate(-5)">
                  <ellipse cx="0" cy="8" rx="58" ry="13" fill="#7E6BC4" stroke="#3A261B" strokeWidth="4" />
                  <path
                    d="M-36 6 L4 -74 L38 6 Z"
                    fill="#7E6BC4"
                    stroke="#3A261B"
                    strokeWidth="4"
                    strokeLinejoin="round"
                  />
                  <path d="M-28 2 Q0 10 28 2" stroke="#F5C04B" strokeWidth="6" fill="none" />
                  <circle cx="2" cy="-32" r="4.5" fill="#FFF099" />
                </g>
              )}
            </g>

            {/* BATH MODE: Soft Removable Dirt Smudges on Pip */}
            {(room === 'bath' || activeMode === 'bath') &&
              bathSmudges.map(
                (smudge) =>
                  !smudge.cleaned && (
                    <g
                      key={smudge.id}
                      data-testid={`bath-smudge-${smudge.id}`}
                      opacity="0.72"
                    >
                      <ellipse
                        cx={smudge.x}
                        cy={smudge.y}
                        rx={smudge.r}
                        ry={smudge.r * 0.72}
                        fill="#8E6342"
                      />
                      <circle
                        cx={smudge.x + smudge.r * 0.55}
                        cy={smudge.y - smudge.r * 0.35}
                        r={smudge.r * 0.42}
                        fill="#A1744F"
                      />
                    </g>
                  )
              )}

            {/* BATH MODE: Fluffy Soapy Foam Puffs Built by Scrubbing */}
            {(room === 'bath' || activeMode === 'bath') &&
              bathFoamSpots.map((foam) => (
                <g key={foam.id} data-testid={`bath-foam-${foam.id}`}>
                  <circle
                    cx={foam.x}
                    cy={foam.y}
                    r={foam.r}
                    fill="#FFFFFF"
                    fillOpacity="0.92"
                    stroke="#9AE5F5"
                    strokeWidth="2.8"
                  />
                  <circle
                    cx={foam.x - foam.r * 0.55}
                    cy={foam.y + foam.r * 0.25}
                    r={foam.r * 0.65}
                    fill="#FFFFFF"
                    fillOpacity="0.9"
                    stroke="#9AE5F5"
                    strokeWidth="2.2"
                  />
                  <circle
                    cx={foam.x + foam.r * 0.52}
                    cy={foam.y + foam.r * 0.2}
                    r={foam.r * 0.58}
                    fill="#EBFBFF"
                    fillOpacity="0.92"
                  />
                </g>
              ))}
          </g>
        </svg>

        {/* Accessible direct tactile touch/click zones on Pip (all 5 Tickle spots!) */}
        {interactive && (
          <>
            {/* Ears spot */}
            <button
              type="button"
              data-testid="tickle-spot-ears"
              onClick={(e) => handleSpotClick('ears', e)}
              aria-label={`Tickle ${petName}'s ears`}
              title="Tap ears"
              className="absolute top-[11%] left-[21%] w-[58%] h-[16%] rounded-full cursor-pointer bg-transparent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#F5A623] flex items-center justify-between px-4"
            >
              {showTickleCues && (
                <>
                  <span className="w-5 h-5 rounded-full bg-[#FFE07D]/90 border-2 border-[#2D231E] animate-spot-twinkle shadow-sm" />
                  <span className="w-5 h-5 rounded-full bg-[#FFE07D]/90 border-2 border-[#2D231E] animate-spot-twinkle shadow-sm" />
                </>
              )}
            </button>

            {/* Chin / Head spot */}
            <button
              type="button"
              data-testid="tickle-spot-head"
              onClick={(e) => handleSpotClick('head', e)}
              aria-label={`Pat ${petName}'s head`}
              title="Tap head"
              className="absolute top-[25%] left-[30%] w-[40%] h-[14%] rounded-full cursor-pointer bg-transparent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#F5A623] flex items-center justify-center"
            >
              {showTickleCues && (
                <span className="w-5 h-5 rounded-full bg-[#FFB4A8]/90 border-2 border-[#2D231E] animate-spot-twinkle shadow-sm" />
              )}
            </button>

            {/* Nose spot */}
            <button
              type="button"
              data-testid="tickle-spot-nose"
              onClick={(e) => handleSpotClick('nose', e)}
              aria-label={`Boop ${petName}'s nose`}
              title="Boop nose"
              className="absolute top-[41%] left-[40%] w-[20%] h-[12%] rounded-full cursor-pointer bg-transparent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#F4715E] flex items-center justify-center"
            >
              {showTickleCues && (
                <span className="w-5 h-5 rounded-full bg-[#F4715E]/90 border-2 border-[#2D231E] animate-spot-twinkle shadow-sm" />
              )}
            </button>

            {/* Belly spot */}
            <button
              type="button"
              data-testid="tickle-spot-belly"
              onClick={(e) => handleSpotClick('belly', e)}
              aria-label={`Tickle ${petName}'s tummy`}
              title="Tickle belly"
              className="absolute top-[55%] left-[30%] w-[40%] h-[23%] rounded-full cursor-pointer bg-transparent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#2BA89E] flex items-center justify-center"
            >
              {showTickleCues && (
                <span className="w-6 h-6 rounded-full bg-[#7BE3D9]/90 border-2 border-[#2D231E] animate-spot-twinkle shadow-sm" />
              )}
            </button>

            {/* Paws / Feet spot */}
            <button
              type="button"
              data-testid="tickle-spot-paws"
              onClick={(e) => handleSpotClick('paws', e)}
              aria-label={`Tickle ${petName}'s paws`}
              title="Tickle paws"
              className="absolute top-[78%] left-[26%] w-[48%] h-[14%] rounded-full cursor-pointer bg-transparent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#7E6BC4] flex items-center justify-around"
            >
              {showTickleCues && (
                <>
                  <span className="w-5 h-5 rounded-full bg-[#CBB9FF]/90 border-2 border-[#2D231E] animate-spot-twinkle shadow-sm" />
                  <span className="w-5 h-5 rounded-full bg-[#CBB9FF]/90 border-2 border-[#2D231E] animate-spot-twinkle shadow-sm" />
                </>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
};
