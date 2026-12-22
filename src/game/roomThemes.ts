import type { PetId, RoomScene } from './petEngine';

export const ALL_ROOM_SCENES: readonly RoomScene[] = [
  'living',
  'kitchen',
  'bath',
  'night',
  'nursery',
] as const;

export type RoomPetThemeId = PetId;

export const ALL_PET_THEME_IDS: readonly RoomPetThemeId[] = [
  'pip',
  'mochi',
  'biscuit',
  'luma',
  'puddle',
] as const;

export type PosterMotif = 'acorn' | 'carrot' | 'paw' | 'star' | 'rainbow';
export type RugPattern = 'braided' | 'scallop' | 'gingham' | 'starry' | 'striped';
export type FloatingPropStyle = 'sparkle' | 'petal' | 'heart' | 'moon' | 'bubble';

export interface RoomSectionTheme {
  id: RoomScene;
  label: string;
  alt: string;
  fallbackGradient: string;
  vignetteGradient: string;
  floorColor: string;
  wallBandColor: string;
  propIds: readonly string[];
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
    propIds: ['living-lamp', 'living-pillow', 'living-butterfly'],
  },
  kitchen: {
    id: 'kitchen',
    label: 'Cozy Kitchen',
    alt: 'Sunny storybook cottage kitchen with fruit bowl, kettle, and wall clock',
    fallbackGradient:
      'linear-gradient(180deg, #FFF7DF 0%, #FCEBD0 55%, #E7C38E 56%, #D7A86E 100%)',
    vignetteGradient:
      'radial-gradient(circle at 50% 48%, rgba(255,250,238,0) 50%, rgba(74,47,24,0.14) 100%)',
    floorColor: '#DDA96B',
    wallBandColor: '#A9D6CC',
    propIds: ['kitchen-fruit', 'kitchen-kettle', 'kitchen-clock'],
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
    propIds: ['bath-duck', 'bath-faucet', 'bath-bubbles'],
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
    propIds: ['bed-toggle', 'night-moon', 'night-lamp'],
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
};

export interface RoomThemePackVisual {
  filterOverlay: string;
  bannerTint: string;
  sparkleColor: string;
}

const ROOM_THEME_PACK_VISUALS: Record<string, RoomThemePackVisual> = {
  classic_cottage: {
    filterOverlay: 'transparent',
    bannerTint: 'rgba(255, 248, 225, 0)',
    sparkleColor: '#FFD44A',
  },
  pastel_cloud: {
    filterOverlay:
      'linear-gradient(180deg, rgba(255,214,232,0.22) 0%, rgba(226,242,255,0.16) 100%)',
    bannerTint: 'rgba(244, 138, 158, 0.14)',
    sparkleColor: '#FFB5C5',
  },
  rainbow_meadow: {
    filterOverlay:
      'linear-gradient(135deg, rgba(255,236,179,0.2) 0%, rgba(168,238,196,0.2) 50%, rgba(180,232,255,0.2) 100%)',
    bannerTint: 'rgba(88, 196, 114, 0.14)',
    sparkleColor: '#58C472',
  },
  starlight_palace: {
    filterOverlay:
      'radial-gradient(circle at 50% 20%, rgba(255,230,130,0.22) 0%, rgba(139,114,214,0.2) 100%)',
    bannerTint: 'rgba(139, 114, 214, 0.16)',
    sparkleColor: '#FFE066',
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
