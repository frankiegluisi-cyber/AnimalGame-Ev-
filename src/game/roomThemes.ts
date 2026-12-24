import type { PetId, RoomScene } from './petEngine';
import type { CompanionCue } from './localCompanion';

export const ALL_ROOM_SCENES: readonly RoomScene[] = [
  'living',
  'kitchen',
  'bath',
  'night',
  'nursery',
] as const;

export const MAX_AMBIENT_PARTICLES_PER_ROOM = 18;

export type RoomPetThemeId = PetId;

export const ALL_PET_THEME_IDS: readonly RoomPetThemeId[] = [
  'pip',
  'mochi',
  'biscuit',
  'puddle',
  'clover',
  'luma',
] as const;

export type PosterMotif = 'acorn' | 'carrot' | 'paw' | 'star' | 'rainbow' | 'bamboo';
export type RugPattern = 'braided' | 'scallop' | 'gingham' | 'starry' | 'striped' | 'dots';
export type FloatingPropStyle = 'sparkle' | 'petal' | 'heart' | 'moon' | 'bubble' | 'leaf';

export type AmbientParticleKind =
  | 'sunbeam_mote'
  | 'dandelion_fluff'
  | 'steam_wisp'
  | 'counter_gleam'
  | 'bath_bubble'
  | 'water_ripple'
  | 'tile_glint'
  | 'constellation_star'
  | 'firefly_orb'
  | 'shooting_star'
  | 'pastel_feather'
  | 'star_dust';

export interface AmbientParticlePreset {
  id: string;
  kind: AmbientParticleKind;
  leftPct: number;
  topPct: number;
  sizePx: number;
  delaySec: number;
  durationSec: number;
  color: string;
}

export interface RoomPropMetadata {
  id: string;
  testId: string;
  label: string;
  cue: CompanionCue;
}

export type StarlowColorId = 'amber' | 'lavender' | 'rose' | 'aqua' | 'off';

export interface StarlowColorMode {
  id: StarlowColorId;
  label: string;
  starFill: string;
  cheekColor: string;
  glowColor: string;
  veilGradient: string;
  reactionLine: string;
}

export const STARLOW_COLOR_MODES: readonly StarlowColorMode[] = [
  {
    id: 'amber',
    label: 'Warm Amber',
    starFill: '#FFD44A',
    cheekColor: '#FF9E8A',
    glowColor: 'rgba(255, 224, 130, 0.52)',
    veilGradient:
      'radial-gradient(circle at 12% 70%, rgba(255, 224, 130, 0.24) 0%, rgba(255, 224, 130, 0) 58%)',
    reactionLine: 'Starlow glows warm golden amber!',
  },
  {
    id: 'lavender',
    label: 'Dreamy Lavender',
    starFill: '#CBB8FF',
    cheekColor: '#FF9ED2',
    glowColor: 'rgba(190, 165, 255, 0.52)',
    veilGradient:
      'radial-gradient(circle at 12% 70%, rgba(190, 165, 255, 0.24) 0%, rgba(190, 165, 255, 0) 58%)',
    reactionLine: 'Starlow shimmers dreamy lavender!',
  },
  {
    id: 'rose',
    label: 'Soft Rose',
    starFill: '#FFB5C8',
    cheekColor: '#FF7EA5',
    glowColor: 'rgba(255, 175, 200, 0.5)',
    veilGradient:
      'radial-gradient(circle at 12% 70%, rgba(255, 175, 200, 0.22) 0%, rgba(255, 175, 200, 0) 58%)',
    reactionLine: 'Starlow blushes cozy rose-pink!',
  },
  {
    id: 'aqua',
    label: 'Moonlit Aqua',
    starFill: '#8CEAE4',
    cheekColor: '#FFB5C8',
    glowColor: 'rgba(140, 234, 228, 0.48)',
    veilGradient:
      'radial-gradient(circle at 12% 70%, rgba(140, 234, 228, 0.22) 0%, rgba(140, 234, 228, 0) 58%)',
    reactionLine: 'Starlow twinkles moonlit aqua!',
  },
  {
    id: 'off',
    label: 'Sleepy Off',
    starFill: '#8A93B8',
    cheekColor: '#7680A6',
    glowColor: 'rgba(138, 147, 184, 0)',
    veilGradient: 'transparent',
    reactionLine: 'Starlow rests softly for sleepy moonlight.',
  },
] as const;

export function getStarlowColorMode(id: StarlowColorId): StarlowColorMode {
  return (
    STARLOW_COLOR_MODES.find((mode) => mode.id === id) ?? STARLOW_COLOR_MODES[0]
  );
}

export function getNextStarlowColor(current: StarlowColorId): StarlowColorId {
  const idx = STARLOW_COLOR_MODES.findIndex((mode) => mode.id === current);
  if (idx < 0) return 'amber';
  return STARLOW_COLOR_MODES[(idx + 1) % STARLOW_COLOR_MODES.length].id;
}

export type BedroomVariant = 'day' | 'night';

export interface BedroomVariantConfig {
  variant: BedroomVariant;
  label: string;
  curtainPrimary: string;
  curtainTrim: string;
  windowSkyGradient: string;
  ambientParticles: readonly AmbientParticlePreset[];
  propIds: readonly string[];
}

export const BEDROOM_DAY_NIGHT_CONFIG: Record<
  BedroomVariant,
  BedroomVariantConfig
> = {
  day: {
    variant: 'day',
    label: 'Sunny Daytime Bedroom',
    curtainPrimary: '#FFE29A',
    curtainTrim: '#F5B83D',
    windowSkyGradient: 'linear-gradient(180deg, #9EE3FA 0%, #DFF7FF 100%)',
    ambientParticles: [
      { id: 'day-mote-1', kind: 'sunbeam_mote', leftPct: 24, topPct: 22, sizePx: 8, delaySec: 0, durationSec: 4.1, color: '#FFF4B8' },
      { id: 'day-mote-2', kind: 'sunbeam_mote', leftPct: 38, topPct: 34, sizePx: 6, delaySec: 0.9, durationSec: 4.5, color: '#FFE885' },
      { id: 'day-mote-3', kind: 'sunbeam_mote', leftPct: 58, topPct: 26, sizePx: 7, delaySec: 1.4, durationSec: 4.2, color: '#FFF9D6' },
      { id: 'day-fluff-1', kind: 'dandelion_fluff', leftPct: 30, topPct: 44, sizePx: 12, delaySec: 0.3, durationSec: 4.8, color: '#FFFDF7' },
      { id: 'day-fluff-2', kind: 'dandelion_fluff', leftPct: 70, topPct: 36, sizePx: 11, delaySec: 1.8, durationSec: 4.4, color: '#FFFDF7' },
      { id: 'day-fluff-3', kind: 'dandelion_fluff', leftPct: 80, topPct: 24, sizePx: 10, delaySec: 2.3, durationSec: 4.9, color: '#FFF9D6' },
    ],
    propIds: ['living-birds', 'bed-toggle'],
  },
  night: {
    variant: 'night',
    label: 'Cozy Starry Night Bedroom',
    curtainPrimary: '#333C6E',
    curtainTrim: '#6974B8',
    windowSkyGradient: 'linear-gradient(180deg, #1E244A 0%, #374178 100%)',
    ambientParticles: [
      { id: 'night-star-1', kind: 'constellation_star', leftPct: 14, topPct: 15, sizePx: 11, delaySec: 0, durationSec: 2.8, color: '#FFE885' },
      { id: 'night-star-2', kind: 'constellation_star', leftPct: 26, topPct: 20, sizePx: 9, delaySec: 0.6, durationSec: 3.1, color: '#FFF7CC' },
      { id: 'night-star-3', kind: 'constellation_star', leftPct: 68, topPct: 14, sizePx: 11, delaySec: 0.3, durationSec: 2.9, color: '#FFE885' },
      { id: 'night-star-4', kind: 'constellation_star', leftPct: 80, topPct: 22, sizePx: 9, delaySec: 1.1, durationSec: 3.3, color: '#FFF7CC' },
      { id: 'night-star-5', kind: 'constellation_star', leftPct: 50, topPct: 12, sizePx: 8, delaySec: 1.5, durationSec: 3.0, color: '#DCE8FF' },
      { id: 'night-orb-1', kind: 'firefly_orb', leftPct: 20, topPct: 48, sizePx: 10, delaySec: 0.2, durationSec: 4.4, color: '#FFE082' },
      { id: 'night-orb-2', kind: 'firefly_orb', leftPct: 34, topPct: 36, sizePx: 8, delaySec: 1.2, durationSec: 4.8, color: '#A5F0E8' },
      { id: 'night-orb-3', kind: 'firefly_orb', leftPct: 74, topPct: 44, sizePx: 10, delaySec: 0.7, durationSec: 4.2, color: '#FFE082' },
      { id: 'night-orb-4', kind: 'firefly_orb', leftPct: 84, topPct: 56, sizePx: 9, delaySec: 1.9, durationSec: 4.6, color: '#D3C4FF' },
      { id: 'night-orb-5', kind: 'firefly_orb', leftPct: 12, topPct: 62, sizePx: 8, delaySec: 2.4, durationSec: 4.3, color: '#FFD4E5' },
      { id: 'night-shoot-1', kind: 'shooting_star', leftPct: 22, topPct: 14, sizePx: 28, delaySec: 1.0, durationSec: 8.5, color: '#FFF4B8' },
    ],
    propIds: [
      'bed-toggle',
      'night-moon',
      'night-lamp',
      'night-constellation',
      'night-blanket',
    ],
  },
};

export function getBedroomVariantConfig(
  bedtimeMode: boolean
): BedroomVariantConfig {
  return bedtimeMode
    ? BEDROOM_DAY_NIGHT_CONFIG.night
    : BEDROOM_DAY_NIGHT_CONFIG.day;
}

export interface RoomSectionTheme {
  id: RoomScene;
  label: string;
  alt: string;
  fallbackGradient: string;
  vignetteGradient: string;
  floorColor: string;
  wallBandColor: string;
  propIds: readonly string[];
  props: readonly RoomPropMetadata[];
  ambientParticles: readonly AmbientParticlePreset[];
}

export interface PetRoomOverlayTheme {
  petId: RoomPetThemeId;
  wallHueTint: string;
  trimAccent: string;
  secondaryAccent: string;
  posterMotif: PosterMotif;
  rugPattern: RugPattern;
  rugPrimary: string;
  rugSecondary: string;
  floatingPropStyle: FloatingPropStyle;
}

export const ROOM_SECTION_THEMES: Record<RoomScene, RoomSectionTheme> = {
  living: {
    id: 'living',
    label: 'Play & Living Room',
    alt: 'Warm sunlit storybook cottage living room',
    fallbackGradient:
      'radial-gradient(circle at 50% 35%, #FFF8E1 0%, #EFE2C6 65%, #D8C19B 100%)',
    vignetteGradient:
      'radial-gradient(circle at 50% 48%, rgba(255,250,238,0) 48%, rgba(58,41,28,0.16) 100%)',
    floorColor: '#E5C392',
    wallBandColor: '#C5D8BE',
    propIds: [
      'living-lamp',
      'living-pillow',
      'living-butterfly',
      'living-plant',
      'living-clock',
      'living-prism',
      'living-birds',
    ],
    props: [
      { id: 'living-lamp', testId: 'room-prop-living-lamp', label: 'Cozy Fairy Lamp', cue: 'wave' },
      { id: 'living-pillow', testId: 'room-prop-living-pillow', label: 'Floor Pillow', cue: 'jump_happy' },
      { id: 'living-butterfly', testId: 'room-prop-living-butterfly', label: 'Window Butterfly', cue: 'jump_happy' },
      { id: 'living-plant', testId: 'room-prop-living-plant', label: 'Sprouting Plant', cue: 'giggle' },
      { id: 'living-clock', testId: 'room-prop-living-clock', label: 'Cuckoo Clock', cue: 'ear_flop' },
      { id: 'living-prism', testId: 'room-prop-living-prism', label: 'Rainbow Prism', cue: 'rainbow_celebrate' },
      { id: 'living-birds', testId: 'room-prop-living-birds', label: 'Sunny Window Birds', cue: 'wave' },
    ],
    ambientParticles: [
      { id: 'liv-mote-1', kind: 'sunbeam_mote', leftPct: 20, topPct: 18, sizePx: 8, delaySec: 0, durationSec: 4.0, color: '#FFF6C4' },
      { id: 'liv-mote-2', kind: 'sunbeam_mote', leftPct: 32, topPct: 28, sizePx: 6, delaySec: 0.7, durationSec: 4.4, color: '#FFE885' },
      { id: 'liv-mote-3', kind: 'sunbeam_mote', leftPct: 44, topPct: 20, sizePx: 7, delaySec: 1.3, durationSec: 3.9, color: '#FFFDF7' },
      { id: 'liv-mote-4', kind: 'sunbeam_mote', leftPct: 62, topPct: 25, sizePx: 9, delaySec: 0.4, durationSec: 4.6, color: '#FFF6C4' },
      { id: 'liv-mote-5', kind: 'sunbeam_mote', leftPct: 74, topPct: 35, sizePx: 6, delaySec: 1.8, durationSec: 4.2, color: '#FFE885' },
      { id: 'liv-mote-6', kind: 'sunbeam_mote', leftPct: 28, topPct: 44, sizePx: 7, delaySec: 2.1, durationSec: 4.5, color: '#FFF9D6' },
      { id: 'liv-fluff-1', kind: 'dandelion_fluff', leftPct: 25, topPct: 36, sizePx: 11, delaySec: 0.2, durationSec: 4.7, color: '#FFFDF7' },
      { id: 'liv-fluff-2', kind: 'dandelion_fluff', leftPct: 66, topPct: 42, sizePx: 10, delaySec: 1.5, durationSec: 4.3, color: '#FFFDF7' },
      { id: 'liv-fluff-3', kind: 'dandelion_fluff', leftPct: 82, topPct: 28, sizePx: 11, delaySec: 2.2, durationSec: 4.9, color: '#FFF9D6' },
      { id: 'liv-fluff-4', kind: 'dandelion_fluff', leftPct: 16, topPct: 50, sizePx: 9, delaySec: 1.0, durationSec: 4.1, color: '#FFFDF7' },
    ],
  },
  kitchen: {
    id: 'kitchen',
    label: 'Cozy Kitchen',
    alt: 'Sunny storybook cottage kitchen with fruit bowl, kettle, toaster, and wall clock',
    fallbackGradient:
      'linear-gradient(180deg, #FFF7DF 0%, #FCEBD0 55%, #E7C38E 56%, #D7A86E 100%)',
    vignetteGradient:
      'radial-gradient(circle at 50% 48%, rgba(255,250,238,0) 50%, rgba(74,47,24,0.14) 100%)',
    floorColor: '#DDA96B',
    wallBandColor: '#A9D6CC',
    propIds: [
      'kitchen-fruit',
      'kitchen-kettle',
      'kitchen-clock',
      'kitchen-toaster',
      'kitchen-pendant',
    ],
    props: [
      { id: 'kitchen-fruit', testId: 'room-prop-kitchen-fruit', label: 'Fruit & Cookie Jar', cue: 'giggle' },
      { id: 'kitchen-kettle', testId: 'room-prop-kitchen-kettle', label: 'Whistling Kettle', cue: 'eat' },
      { id: 'kitchen-clock', testId: 'room-prop-kitchen-clock', label: 'Kitchen Wall Clock', cue: 'wave' },
      { id: 'kitchen-toaster', testId: 'room-prop-kitchen-toaster', label: 'Pop-Up Toaster', cue: 'eat' },
      { id: 'kitchen-pendant', testId: 'room-prop-kitchen-pendant', label: 'Pendant Lamp', cue: 'wave' },
    ],
    ambientParticles: [
      { id: 'kit-steam-1', kind: 'steam_wisp', leftPct: 79, topPct: 60, sizePx: 14, delaySec: 0, durationSec: 3.1, color: '#FFFFFF' },
      { id: 'kit-steam-2', kind: 'steam_wisp', leftPct: 81, topPct: 58, sizePx: 12, delaySec: 1.0, durationSec: 3.4, color: '#FFF9EC' },
      { id: 'kit-steam-3', kind: 'steam_wisp', leftPct: 77, topPct: 62, sizePx: 11, delaySec: 1.9, durationSec: 3.0, color: '#FFFFFF' },
      { id: 'kit-gleam-1', kind: 'counter_gleam', leftPct: 16, topPct: 56, sizePx: 11, delaySec: 0.3, durationSec: 2.8, color: '#FFF6B8' },
      { id: 'kit-gleam-2', kind: 'counter_gleam', leftPct: 32, topPct: 54, sizePx: 9, delaySec: 1.4, durationSec: 3.0, color: '#FFFFFF' },
      { id: 'kit-gleam-3', kind: 'counter_gleam', leftPct: 64, topPct: 55, sizePx: 10, delaySec: 0.8, durationSec: 2.9, color: '#FFF6B8' },
      { id: 'kit-gleam-4', kind: 'counter_gleam', leftPct: 48, topPct: 24, sizePx: 9, delaySec: 2.0, durationSec: 3.2, color: '#FFE885' },
      { id: 'kit-gleam-5', kind: 'counter_gleam', leftPct: 88, topPct: 48, sizePx: 10, delaySec: 1.1, durationSec: 2.7, color: '#FFFFFF' },
    ],
  },
  bath: {
    id: 'bath',
    label: 'Bubble Bath Room',
    alt: 'Sunny storybook cottage bubble bathroom',
    fallbackGradient:
      'radial-gradient(circle at 50% 30%, #E3F7FC 0%, #B8E3EE 65%, #8EC6D6 100%)',
    vignetteGradient:
      'radial-gradient(circle at 50% 48%, rgba(240,252,255,0) 50%, rgba(33,96,116,0.15) 100%)',
    floorColor: '#B5E3EE',
    wallBandColor: '#8ED5E8',
    propIds: ['bath-duck', 'bath-faucet', 'bath-bubbles', 'bath-tile'],
    props: [
      { id: 'bath-duck', testId: 'room-prop-bath-duck', label: 'Rubber Ducky', cue: 'wash' },
      { id: 'bath-faucet', testId: 'room-prop-bath-faucet', label: 'Warm Faucet', cue: 'wash' },
      { id: 'bath-bubbles', testId: 'room-prop-bath-bubbles', label: 'Iridescent Bubbles', cue: 'wash' },
      { id: 'bath-tile', testId: 'room-prop-bath-tile', label: 'Rainbow Tile Glint', cue: 'rainbow_celebrate' },
    ],
    ambientParticles: [
      { id: 'bath-bub-1', kind: 'bath_bubble', leftPct: 14, topPct: 58, sizePx: 14, delaySec: 0, durationSec: 4.1, color: '#E6FBFF' },
      { id: 'bath-bub-2', kind: 'bath_bubble', leftPct: 26, topPct: 44, sizePx: 10, delaySec: 0.9, durationSec: 4.5, color: '#D8F5FF' },
      { id: 'bath-bub-3', kind: 'bath_bubble', leftPct: 74, topPct: 48, sizePx: 12, delaySec: 0.4, durationSec: 4.0, color: '#FFE8F6' },
      { id: 'bath-bub-4', kind: 'bath_bubble', leftPct: 86, topPct: 60, sizePx: 15, delaySec: 1.5, durationSec: 4.4, color: '#E6FBFF' },
      { id: 'bath-rip-1', kind: 'water_ripple', leftPct: 22, topPct: 68, sizePx: 42, delaySec: 0, durationSec: 3.6, color: '#FFFFFF' },
      { id: 'bath-rip-2', kind: 'water_ripple', leftPct: 52, topPct: 70, sizePx: 48, delaySec: 1.1, durationSec: 3.8, color: '#E6FBFF' },
      { id: 'bath-rip-3', kind: 'water_ripple', leftPct: 78, topPct: 67, sizePx: 40, delaySec: 1.8, durationSec: 3.5, color: '#FFFFFF' },
      { id: 'bath-glint-1', kind: 'tile_glint', leftPct: 18, topPct: 28, sizePx: 11, delaySec: 0.3, durationSec: 2.9, color: '#FFFFFF' },
      { id: 'bath-glint-2', kind: 'tile_glint', leftPct: 68, topPct: 24, sizePx: 10, delaySec: 1.4, durationSec: 3.1, color: '#FFE8F6' },
      { id: 'bath-glint-3', kind: 'tile_glint', leftPct: 84, topPct: 36, sizePx: 9, delaySec: 2.0, durationSec: 2.7, color: '#D8F5FF' },
    ],
  },
  night: {
    id: 'night',
    label: 'Starry Bedroom',
    alt: 'Cozy starry twilight storybook bedroom',
    fallbackGradient:
      'radial-gradient(circle at 50% 30%, #3E4678 0%, #272D54 65%, #1A1F3C 100%)',
    vignetteGradient:
      'radial-gradient(circle at 50% 48%, rgba(25,30,60,0.08) 0%, rgba(16,20,44,0.42) 100%)',
    floorColor: '#2E345D',
    wallBandColor: '#48528B',
    propIds: [
      'bed-toggle',
      'night-moon',
      'night-lamp',
      'night-constellation',
      'night-blanket',
    ],
    props: [
      { id: 'bed-toggle', testId: 'room-bed-toggle', label: 'Cozy Bed Toggle', cue: 'yawn' },
      { id: 'night-moon', testId: 'room-prop-night-moon', label: 'Sleepy Moon', cue: 'yawn' },
      { id: 'night-lamp', testId: 'room-prop-night-lamp', label: 'Starlow Nightlight', cue: 'purr' },
      { id: 'night-constellation', testId: 'room-prop-night-constellation', label: 'Constellation Stars', cue: 'sleep' },
      { id: 'night-blanket', testId: 'room-prop-night-blanket', label: 'Tuck-In Quilt', cue: 'yawn' },
    ],
    ambientParticles: BEDROOM_DAY_NIGHT_CONFIG.night.ambientParticles,
  },
  nursery: {
    id: 'nursery',
    label: 'Hatching Nursery',
    alt: 'Warm pastel storybook egg nursery with swaying stars and bunting flags',
    fallbackGradient:
      'linear-gradient(180deg, #FFF3E8 0%, #FBE5D8 58%, #E6C7A8 59%, #D7AF88 100%)',
    vignetteGradient:
      'radial-gradient(circle at 50% 48%, rgba(255,248,240,0) 50%, rgba(82,53,36,0.14) 100%)',
    floorColor: '#DFBA92',
    wallBandColor: '#F7D2D8',
    propIds: ['nursery-nest', 'nursery-mobile', 'nursery-bunting'],
    props: [
      { id: 'nursery-nest', testId: 'room-prop-nursery-nest', label: 'Warm Egg Nest', cue: 'purr' },
      { id: 'nursery-mobile', testId: 'room-prop-nursery-mobile', label: 'Twinkle Mobile', cue: 'wave' },
      { id: 'nursery-bunting', testId: 'room-prop-nursery-bunting', label: 'Pastel Bunting', cue: 'jump_happy' },
    ],
    ambientParticles: [
      { id: 'nur-feather-1', kind: 'pastel_feather', leftPct: 16, topPct: 30, sizePx: 14, delaySec: 0, durationSec: 4.5, color: '#FFB5C8' },
      { id: 'nur-feather-2', kind: 'pastel_feather', leftPct: 30, topPct: 48, sizePx: 12, delaySec: 1.1, durationSec: 4.8, color: '#FFE29A' },
      { id: 'nur-feather-3', kind: 'pastel_feather', leftPct: 72, topPct: 38, sizePx: 13, delaySec: 0.6, durationSec: 4.2, color: '#A5E8E2' },
      { id: 'nur-feather-4', kind: 'pastel_feather', leftPct: 84, topPct: 52, sizePx: 11, delaySec: 1.9, durationSec: 4.6, color: '#D3C4FF' },
      { id: 'nur-dust-1', kind: 'star_dust', leftPct: 22, topPct: 20, sizePx: 10, delaySec: 0.2, durationSec: 3.1, color: '#FFD44A' },
      { id: 'nur-dust-2', kind: 'star_dust', leftPct: 44, topPct: 18, sizePx: 9, delaySec: 1.3, durationSec: 3.4, color: '#FF9ED2' },
      { id: 'nur-dust-3', kind: 'star_dust', leftPct: 60, topPct: 22, sizePx: 11, delaySec: 0.8, durationSec: 3.0, color: '#7BE3D9' },
      { id: 'nur-dust-4', kind: 'star_dust', leftPct: 78, topPct: 18, sizePx: 9, delaySec: 1.7, durationSec: 3.3, color: '#FFD44A' },
      { id: 'nur-dust-5', kind: 'star_dust', leftPct: 14, topPct: 62, sizePx: 10, delaySec: 2.2, durationSec: 3.2, color: '#FFE29A' },
      { id: 'nur-dust-6', kind: 'star_dust', leftPct: 88, topPct: 28, sizePx: 8, delaySec: 0.5, durationSec: 3.5, color: '#FFB5C8' },
    ],
  },
};

export const PET_ROOM_OVERLAYS: Record<RoomPetThemeId, PetRoomOverlayTheme> = {
  pip: {
    petId: 'pip',
    wallHueTint: 'rgba(245, 150, 86, 0.08)',
    trimAccent: '#F4715E',
    secondaryAccent: '#FFD44A',
    posterMotif: 'acorn',
    rugPattern: 'braided',
    rugPrimary: '#F7B08A',
    rugSecondary: '#FFF4D6',
    floatingPropStyle: 'sparkle',
  },
  mochi: {
    petId: 'mochi',
    wallHueTint: 'rgba(255, 175, 200, 0.10)',
    trimAccent: '#F48A9E',
    secondaryAccent: '#FFE2B8',
    posterMotif: 'carrot',
    rugPattern: 'scallop',
    rugPrimary: '#FFC5D5',
    rugSecondary: '#FFF7F0',
    floatingPropStyle: 'petal',
  },
  biscuit: {
    petId: 'biscuit',
    wallHueTint: 'rgba(245, 196, 114, 0.10)',
    trimAccent: '#DF9C4A',
    secondaryAccent: '#6EC8BE',
    posterMotif: 'paw',
    rugPattern: 'gingham',
    rugPrimary: '#F5C472',
    rugSecondary: '#E7F6F4',
    floatingPropStyle: 'heart',
  },
  luma: {
    petId: 'luma',
    wallHueTint: 'rgba(139, 114, 214, 0.10)',
    trimAccent: '#8B72D6',
    secondaryAccent: '#FFE066',
    posterMotif: 'star',
    rugPattern: 'starry',
    rugPrimary: '#C6B7F5',
    rugSecondary: '#FFF7CC',
    floatingPropStyle: 'moon',
  },
  puddle: {
    petId: 'puddle',
    wallHueTint: 'rgba(83, 210, 220, 0.10)',
    trimAccent: '#38B6D8',
    secondaryAccent: '#FF9ED2',
    posterMotif: 'rainbow',
    rugPattern: 'striped',
    rugPrimary: '#9FE6F2',
    rugSecondary: '#FFE3F0',
    floatingPropStyle: 'bubble',
  },
  clover: {
    petId: 'clover',
    wallHueTint: 'rgba(128, 224, 168, 0.10)',
    trimAccent: '#4BA87A',
    secondaryAccent: '#FFE066',
    posterMotif: 'bamboo',
    rugPattern: 'dots',
    rugPrimary: '#A8E6C3',
    rugSecondary: '#FFFDF7',
    floatingPropStyle: 'leaf',
  },
};

export interface RoomThemeLandmarkVisual {
  id: string;
  label: string;
  cue: CompanionCue;
  spoken: string;
  accent: string;
}

export interface RoomThemePackVisual {
  filterOverlay: string;
  bannerTint: string;
  sparkleColor: string;
  landmark: RoomThemeLandmarkVisual;
}

const ROOM_THEME_PACK_VISUALS: Record<string, RoomThemePackVisual> = {
  classic_cottage: {
    filterOverlay: 'transparent',
    bannerTint: 'rgba(255, 248, 225, 0)',
    sparkleColor: '#FFD44A',
    landmark: {
      id: 'landmark-cottage-bell',
      label: 'Sunlit Birdhouse Bell',
      cue: 'wave',
      spoken: 'Ding-a-ling! Tweet-tweet from the cozy cottage bell!',
      accent: '#F59656',
    },
  },
  pastel_cloud: {
    filterOverlay:
      'linear-gradient(180deg, rgba(255,214,232,0.22) 0%, rgba(226,242,255,0.16) 100%)',
    bannerTint: 'rgba(244, 138, 158, 0.14)',
    sparkleColor: '#FFB5C5',
    landmark: {
      id: 'landmark-cloud-harp',
      label: 'Bouncy Cloud Harp',
      cue: 'dance_twirl',
      spoken: 'Plink-plonk! Dreamy cloud harp sparkles!',
      accent: '#F48A9E',
    },
  },
  rainbow_meadow: {
    filterOverlay:
      'linear-gradient(135deg, rgba(255,236,179,0.2) 0%, rgba(168,238,196,0.2) 50%, rgba(180,232,255,0.2) 100%)',
    bannerTint: 'rgba(88, 196, 114, 0.14)',
    sparkleColor: '#58C472',
    landmark: {
      id: 'landmark-meadow-flower',
      label: 'Singing Sun Flower',
      cue: 'jump_happy',
      spoken: 'Bloom-bloom! The singing rainbow flower danced for you!',
      accent: '#58C472',
    },
  },
  starlight_palace: {
    filterOverlay:
      'radial-gradient(circle at 50% 20%, rgba(255,230,130,0.22) 0%, rgba(139,114,214,0.2) 100%)',
    bannerTint: 'rgba(139, 114, 214, 0.16)',
    sparkleColor: '#FFE066',
    landmark: {
      id: 'landmark-palace-crystal',
      label: 'Wishing Crystal Chime',
      cue: 'rainbow_celebrate',
      spoken: 'Shimmer-shime! Make a sparkly starlight wish!',
      accent: '#8B72D6',
    },
  },
  golden_palace: {
    filterOverlay:
      'radial-gradient(circle at 50% 16%, rgba(255,226,112,0.28) 0%, rgba(245,184,61,0.16) 55%, rgba(255,244,204,0.1) 100%)',
    bannerTint: 'rgba(245, 184, 61, 0.2)',
    sparkleColor: '#FFD44A',
    landmark: {
      id: 'landmark-golden-sun-chime',
      label: 'Golden Sun Chime',
      cue: 'rainbow_celebrate',
      spoken: 'Ding-dong-shimmer! Royal Golden Sun Chime sparkles everywhere!',
      accent: '#F5B83D',
    },
  },
};

export function getRoomThemePackVisual(
  activeRoomTheme?: string
): RoomThemePackVisual {
  if (activeRoomTheme && activeRoomTheme in ROOM_THEME_PACK_VISUALS) {
    return ROOM_THEME_PACK_VISUALS[activeRoomTheme];
  }
  return ROOM_THEME_PACK_VISUALS.classic_cottage;
}

export function getRoomSectionTheme(room: RoomScene): RoomSectionTheme {
  return ROOM_SECTION_THEMES[room] ?? ROOM_SECTION_THEMES.living;
}

export function getPetRoomOverlay(petId?: string): PetRoomOverlayTheme {
  if (petId && petId in PET_ROOM_OVERLAYS) {
    return PET_ROOM_OVERLAYS[petId as RoomPetThemeId];
  }
  return PET_ROOM_OVERLAYS.pip;
}

export function resolveCombinedRoomTheme(
  room: RoomScene,
  petId?: string
): {
  section: RoomSectionTheme;
  overlay: PetRoomOverlayTheme;
} {
  return {
    section: getRoomSectionTheme(room),
    overlay: getPetRoomOverlay(petId),
  };
}
