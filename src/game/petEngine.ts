export type PetEmotion = 'happy' | 'excited' | 'sleepy' | 'silly' | 'hungry';

export type AnimationCue =
  | 'jump_happy'
  | 'giggle'
  | 'yawn'
  | 'dance'
  | 'eat'
  | 'wash'
  | 'sleep'
  | 'play'
  | 'wave';

export type SuggestedActivity =
  | 'none'
  | 'feed'
  | 'wash'
  | 'bath'
  | 'nap'
  | 'play'
  | 'bubble_pop'
  | 'memory_match'
  | 'rhythm_dance'
  | 'story';

export type RoomScene = 'living' | 'kitchen' | 'bath' | 'night' | 'nursery';

export interface CareMeters {
  hunger: number;
  happiness: number;
  energy: number;
  hygiene: number;
}

export interface PetStructuredReply {
  replyText: string;
  emotion: PetEmotion;
  animationCue: AnimationCue;
  suggestedActivity: SuggestedActivity;
  coinBonus: number;
}

export interface SnackItem {
  id: string;
  name: string;
  hungerBoost: number;
  happinessBoost: number;
  cost: number;
  accentColor: string;
}

export type AccessorySlot = 'head' | 'neck' | 'eyes' | 'back' | 'hand';

export interface WardrobeItem {
  id: string;
  name: string;
  slot: AccessorySlot;
  cost: number;
  description: string;
  accentColor: string;
}

export type PetId = 'pip' | 'mochi' | 'biscuit' | 'puddle' | 'clover' | 'luma';

export interface MysteryPetDef {
  id: PetId;
  name: string;
  species: string;
  eggLabel: string;
  cost: number;
  tier: 'starter' | 'mystery' | 'legendary';
  tagline: string;
  greeting: string;
  eggPrimary: string;
  eggSpot: string;
  accentColor: string;
}

export const MYSTERY_PET_CATALOG: readonly MysteryPetDef[] = [
  {
    id: 'pip',
    name: 'Pip',
    species: 'Fox-Kit',
    eggLabel: 'Starter Friend',
    cost: 0,
    tier: 'starter',
    tagline: 'Cozy orange fox-kit',
    greeting: 'Boop-a-doop! Pip is ready to play with you!',
    eggPrimary: '#FFB97A',
    eggSpot: '#F59656',
    accentColor: '#F4715E',
  },
  {
    id: 'mochi',
    name: 'Mochi',
    species: 'Bunny',
    eggLabel: 'Mystery Egg #1',
    cost: 90,
    tier: 'mystery',
    tagline: 'Soft cream & peach bunny',
    greeting:
      'Hoppity-hop! Hiya bestie, I am Mochi the Bunny! Let us wiggle my floppy ears and play!',
    eggPrimary: '#FFE8D6',
    eggSpot: '#FF9FB2',
    accentColor: '#F48A9E',
  },
  {
    id: 'biscuit',
    name: 'Biscuit',
    species: 'Puppy',
    eggLabel: 'Mystery Egg #2',
    cost: 150,
    tier: 'mystery',
    tagline: 'Warm golden-caramel puppy',
    greeting:
      'Woof-woof yay! I am Biscuit the Puppy! My tail is wagging so fast for you!',
    eggPrimary: '#FFE7B3',
    eggSpot: '#DF9C4A',
    accentColor: '#DF9C4A',
  },
  {
    id: 'puddle',
    name: 'Puddle',
    species: 'Otter',
    eggLabel: 'Mystery Egg #3',
    cost: 220,
    tier: 'mystery',
    tagline: 'Splashy river otter',
    greeting:
      'Splish-splash! I am Puddle the Otter! Ready for giggles and bubbles?',
    eggPrimary: '#BCEEF6',
    eggSpot: '#F4977C',
    accentColor: '#38B6D8',
  },
  {
    id: 'clover',
    name: 'Clover',
    species: 'Panda',
    eggLabel: 'Mystery Egg #4',
    cost: 280,
    tier: 'mystery',
    tagline: 'Snuggly bamboo panda',
    greeting:
      'Munch-munch yay! I am Clover the Panda! Want to roll and giggle with me?',
    eggPrimary: '#E4F7EA',
    eggSpot: '#3A3A3A',
    accentColor: '#58C472',
  },
  {
    id: 'luma',
    name: 'Luma',
    species: 'Unicorn',
    eggLabel: 'Golden Mystery Egg',
    cost: 380,
    tier: 'legendary',
    tagline: 'Magical golden-horn unicorn',
    greeting:
      'Sparkle-neigh! I am Luma the Unicorn! Let us make rainbow magic together!',
    eggPrimary: '#FFF0B3',
    eggSpot: '#FF9ED6',
    accentColor: '#F5B83D',
  },
] as const;

export type AiBrainTier = 'off' | 'lite' | 'flash';
export type AiVoiceMode = 'browser' | 'gemini_tts';
export type DailyAiCallCap = 25 | 50 | 100 | 200;
export type CareNudgeFrequency = 'normal' | 'rarely' | 'off';

export const ALLOWED_DAILY_AI_CAPS: readonly DailyAiCallCap[] = [
  25,
  50,
  100,
  200,
] as const;

export const ALLOWED_BRAIN_MODELS = {
  lite: 'gemini-3.5-flash-lite',
  flash: 'gemini-3.8-flash',
} as const;

export const ALLOWED_GEMINI_VOICES = [
  'Puck',
  'Leda',
  'Fenrir',
  'Zephyr',
  'Aoede',
  'Charon',
] as const;

export type AllowedGeminiVoice = (typeof ALLOWED_GEMINI_VOICES)[number];

export type PetEchoFlavor =
  | 'playful_chirp'
  | 'bouncy_squeak'
  | 'warm_pup_bounce'
  | 'bubbly_echo'
  | 'cozy_soft_tone'
  | 'sparkly_shimmer';

export interface PetVoiceProfile {
  petId: PetId;
  pitchOffset: number;
  rateOffset: number;
  mimicPlaybackRate: number;
  geminiVoiceName: AllowedGeminiVoice;
  echoFlavor: PetEchoFlavor;
}

export const PET_VOICE_PROFILES: Record<PetId, PetVoiceProfile> = {
  pip: {
    petId: 'pip',
    pitchOffset: 0.0,
    rateOffset: 0.0,
    mimicPlaybackRate: 1.34,
    geminiVoiceName: 'Puck',
    echoFlavor: 'playful_chirp',
  },
  mochi: {
    petId: 'mochi',
    pitchOffset: 0.1,
    rateOffset: 0.03,
    mimicPlaybackRate: 1.38,
    geminiVoiceName: 'Leda',
    echoFlavor: 'bouncy_squeak',
  },
  biscuit: {
    petId: 'biscuit',
    pitchOffset: -0.08,
    rateOffset: -0.02,
    mimicPlaybackRate: 1.24,
    geminiVoiceName: 'Fenrir',
    echoFlavor: 'warm_pup_bounce',
  },
  puddle: {
    petId: 'puddle',
    pitchOffset: -0.03,
    rateOffset: 0.05,
    mimicPlaybackRate: 1.3,
    geminiVoiceName: 'Aoede',
    echoFlavor: 'bubbly_echo',
  },
  clover: {
    petId: 'clover',
    pitchOffset: -0.05,
    rateOffset: -0.05,
    mimicPlaybackRate: 1.26,
    geminiVoiceName: 'Aoede',
    echoFlavor: 'cozy_soft_tone',
  },
  luma: {
    petId: 'luma',
    pitchOffset: 0.06,
    rateOffset: -0.04,
    mimicPlaybackRate: 1.36,
    geminiVoiceName: 'Zephyr',
    echoFlavor: 'sparkly_shimmer',
  },
};

export function getPetVoiceProfile(petId?: string): PetVoiceProfile {
  if (petId && petId in PET_VOICE_PROFILES) {
    return PET_VOICE_PROFILES[petId as PetId];
  }
  return PET_VOICE_PROFILES.pip;
}

export function resolveAllowedGeminiVoice(
  requestedVoice?: unknown,
  petId?: string
): AllowedGeminiVoice {
  if (
    typeof requestedVoice === 'string' &&
    (ALLOWED_GEMINI_VOICES as readonly string[]).includes(requestedVoice)
  ) {
    return requestedVoice as AllowedGeminiVoice;
  }
  if (petId && petId in PET_VOICE_PROFILES) {
    return PET_VOICE_PROFILES[petId as PetId].geminiVoiceName;
  }
  return 'Puck';
}

export type SpeciesToyId =
  | 'bouncy_ball'
  | 'ring_toss'
  | 'soft_plushie'
  | 'carrot_rattle'
  | 'squeaky_bone'
  | 'star_wand_toy'
  | 'shell_ball'
  | 'bamboo_ball';

export interface SpeciesToyDef {
  id: SpeciesToyId;
  name: string;
  color: string;
  variant: 'bounce' | 'toss' | 'cuddle';
}

export type ShopPriceTier = 'quick_win' | 'mid_tier' | 'dream_unlock';

export type RoomThemePackId =
  | 'classic_cottage'
  | 'pastel_cloud'
  | 'rainbow_meadow'
  | 'starlight_palace'
  | 'golden_palace';

export interface RoomThemePackDef {
  id: RoomThemePackId;
  label: string;
  tagline: string;
  landmarkName: string;
  landmarkReaction: string;
  priceTier: ShopPriceTier;
  cost: number;
  accent: string;
}

export const ROOM_THEME_CATALOG: readonly RoomThemePackDef[] = [
  {
    id: 'classic_cottage',
    label: 'Cozy Cottage',
    tagline: 'Warm storybook home',
    landmarkName: 'Sunlit Birdhouse Bell',
    landmarkReaction: 'Ring the cozy bell for a happy bird chirp!',
    priceTier: 'quick_win',
    cost: 0,
    accent: '#F59656',
  },
  {
    id: 'pastel_cloud',
    label: 'Cloud Castle',
    tagline: 'Dreamy pastel skies',
    landmarkName: 'Bouncy Cloud Harp',
    landmarkReaction: 'Pluck soft harp chimes & floaty cloud puffs!',
    priceTier: 'mid_tier',
    cost: 85,
    accent: '#F48A9E',
  },
  {
    id: 'rainbow_meadow',
    label: 'Rainbow Meadow',
    tagline: 'Sunny pastel blooms',
    landmarkName: 'Singing Sun Flower',
    landmarkReaction: 'Tap to bloom spinning rainbow petals!',
    priceTier: 'mid_tier',
    cost: 135,
    accent: '#58C472',
  },
  {
    id: 'starlight_palace',
    label: 'Starlight Palace',
    tagline: 'Twinkling golden glow',
    landmarkName: 'Wishing Crystal Chime',
    landmarkReaction: 'Shimmer shooting stars & palace chimes!',
    priceTier: 'dream_unlock',
    cost: 220,
    accent: '#8B72D6',
  },
  {
    id: 'golden_palace',
    label: 'Golden Sun Palace',
    tagline: 'Royal sunlit shimmer room',
    landmarkName: 'Golden Sun Chime',
    landmarkReaction: 'Ring royal golden sunbeams & sparkle chimes!',
    priceTier: 'dream_unlock',
    cost: 280,
    accent: '#F5B83D',
  },
] as const;

export type FunUpgradeId =
  | 'giggle_maracas'
  | 'squeaky_duck_toy'
  | 'sparkle_treats'
  | 'disco_wand'
  | 'rainbow_trail'
  | 'bubble_machine'
  | 'golden_star_wand';

export type ShopToyReactionKind =
  | 'rattle_hop'
  | 'squeak_splash'
  | 'sparkle_snack'
  | 'disco_bubbles'
  | 'rainbow_spin'
  | 'bubble_burst';

export interface FunUpgradeDef {
  id: FunUpgradeId;
  label: string;
  tagline: string;
  playReaction: ShopToyReactionKind;
  reactionHint: string;
  priceTier: ShopPriceTier;
  cost: number;
  accent: string;
}

export const FUN_SHOP_CATALOG: readonly FunUpgradeDef[] = [
  {
    id: 'giggle_maracas',
    label: 'Giggle Maracas',
    tagline: 'Shake-shake happy hops!',
    playReaction: 'rattle_hop',
    reactionHint: 'Tap to rattle & bounce!',
    priceTier: 'quick_win',
    cost: 30,
    accent: '#FF8B4C',
  },
  {
    id: 'squeaky_duck_toy',
    label: 'Squeaky Duck',
    tagline: 'Squeaks & splashes giggles!',
    playReaction: 'squeak_splash',
    reactionHint: 'Tap for a silly quack-hop!',
    priceTier: 'quick_win',
    cost: 40,
    accent: '#FFD43B',
  },
  {
    id: 'sparkle_treats',
    label: 'Sparkle Snack Jar',
    tagline: 'Glittering yummy snacks!',
    playReaction: 'sparkle_snack',
    reactionHint: 'Tap for golden treat pops!',
    priceTier: 'quick_win',
    cost: 50,
    accent: '#F5B83D',
  },
  {
    id: 'disco_wand',
    label: 'Disco Bubble Wand',
    tagline: 'Rainbow bath & room bubbles!',
    playReaction: 'disco_bubbles',
    reactionHint: 'Tap to pop rainbow bubbles!',
    priceTier: 'mid_tier',
    cost: 80,
    accent: '#38B6D8',
  },
  {
    id: 'rainbow_trail',
    label: 'Rainbow Pinwheel',
    tagline: 'Starry drag trail & spin!',
    playReaction: 'rainbow_spin',
    reactionHint: 'Tap for a sparkle spin burst!',
    priceTier: 'mid_tier',
    cost: 100,
    accent: '#FF7EB6',
  },
  {
    id: 'bubble_machine',
    label: 'Magic Bubble Popper',
    tagline: 'Blasts silly pop bubbles!',
    playReaction: 'bubble_burst',
    reactionHint: 'Tap to launch big bubble bursts!',
    priceTier: 'mid_tier',
    cost: 120,
    accent: '#9D7DE0',
  },
  {
    id: 'golden_star_wand',
    label: 'Golden Star Wand',
    tagline: 'Royal rainbow star twirls!',
    playReaction: 'rainbow_spin',
    reactionHint: 'Tap for golden rainbow star bursts!',
    priceTier: 'dream_unlock',
    cost: 160,
    accent: '#F5B83D',
  },
] as const;

export interface DailyPlayBoardState {
  date: string;
  feed: boolean;
  play: boolean;
  chat: boolean;
  chestClaimed: boolean;
}

export interface PetSaveState {
  petName: string;
  meters: CareMeters;
  coins: number;
  ownedAccessories: string[];
  equippedAccessories: Partial<Record<AccessorySlot, string>>;
  unlockedPetIds: string[];
  activePetId: string;
  unlockedRoomThemes: string[];
  activeRoomTheme: string;
  unlockedTrails: string[];
  activeTrail: string;
  lastDailyGiftDate?: string;
  dailyPlayBoard?: DailyPlayBoardState;
  aiBrainTier: AiBrainTier;
  aiVoiceMode: AiVoiceMode;
  dailyAiCallCap: DailyAiCallCap;
  dailyAiCallCount: number;
  dailyAiCallDate: string;
  fullscreenLockEnabled: boolean;
  maxVolumeCap: number;
  careNudgeFrequency: CareNudgeFrequency;
  totalInteractions: number;
  lastSavedAt: number;
}

export const ALLOWED_EMOTIONS: readonly PetEmotion[] = [
  'happy',
  'excited',
  'sleepy',
  'silly',
  'hungry',
] as const;

export const ALLOWED_ANIMATION_CUES: readonly AnimationCue[] = [
  'jump_happy',
  'giggle',
  'yawn',
  'dance',
  'eat',
  'wash',
  'sleep',
  'play',
  'wave',
] as const;

export const ALLOWED_ACTIVITIES: readonly SuggestedActivity[] = [
  'none',
  'feed',
  'wash',
  'bath',
  'nap',
  'play',
  'bubble_pop',
  'memory_match',
  'rhythm_dance',
  'story',
] as const;

export const SNACK_CATALOG: readonly SnackItem[] = [
  {
    id: 'berry_cupcake',
    name: 'Berry Cupcake',
    hungerBoost: 24,
    happinessBoost: 10,
    cost: 0,
    accentColor: '#F4715E',
  },
  {
    id: 'honey_waffle',
    name: 'Honey Waffle',
    hungerBoost: 30,
    happinessBoost: 8,
    cost: 0,
    accentColor: '#E89B2D',
  },
  {
    id: 'rainbow_apple',
    name: 'Crisp Apple',
    hungerBoost: 20,
    happinessBoost: 12,
    cost: 0,
    accentColor: '#4BA87A',
  },
  {
    id: 'warm_milk',
    name: 'Warm Milk',
    hungerBoost: 18,
    happinessBoost: 10,
    cost: 0,
    accentColor: '#5B9BD5',
  },
  {
    id: 'rainbow_ice_cream',
    name: 'Rainbow Ice Cream',
    hungerBoost: 22,
    happinessBoost: 16,
    cost: 0,
    accentColor: '#FF7EB6',
  },
] as const;

export const UNIVERSAL_SNACKS: readonly SnackItem[] = [
  SNACK_CATALOG[2], // rainbow_apple
  SNACK_CATALOG[3], // warm_milk
  SNACK_CATALOG[4], // rainbow_ice_cream
] as const;

export const SPECIES_FAVORITE_SNACKS: Record<PetId, readonly SnackItem[]> = {
  pip: [SNACK_CATALOG[0], SNACK_CATALOG[1]],
  mochi: [
    {
      id: 'crunchy_carrot',
      name: 'Crunchy Carrot',
      hungerBoost: 26,
      happinessBoost: 12,
      cost: 0,
      accentColor: '#FF8B4C',
    },
    {
      id: 'clover_cookie',
      name: 'Clover Cookie',
      hungerBoost: 24,
      happinessBoost: 14,
      cost: 0,
      accentColor: '#58C472',
    },
  ],
  biscuit: [
    {
      id: 'bone_biscuit',
      name: 'Bone Biscuit',
      hungerBoost: 28,
      happinessBoost: 12,
      cost: 0,
      accentColor: '#DF9C4A',
    },
    {
      id: 'pup_cup',
      name: 'Pup Cup',
      hungerBoost: 22,
      happinessBoost: 15,
      cost: 0,
      accentColor: '#F5C472',
    },
  ],
  luma: [
    {
      id: 'star_apple',
      name: 'Star Apple',
      hungerBoost: 25,
      happinessBoost: 14,
      cost: 0,
      accentColor: '#8B72D6',
    },
    {
      id: 'rainbow_cupcake',
      name: 'Rainbow Cupcake',
      hungerBoost: 26,
      happinessBoost: 16,
      cost: 0,
      accentColor: '#FF7EB6',
    },
  ],
  puddle: [
    {
      id: 'fish_cracker',
      name: 'Fish Cracker',
      hungerBoost: 26,
      happinessBoost: 13,
      cost: 0,
      accentColor: '#38B6D8',
    },
    {
      id: 'berry_kelp',
      name: 'Berry Kelp',
      hungerBoost: 24,
      happinessBoost: 14,
      cost: 0,
      accentColor: '#4BA87A',
    },
  ],
  clover: [
    {
      id: 'bamboo_cookie',
      name: 'Bamboo Cookie',
      hungerBoost: 26,
      happinessBoost: 14,
      cost: 0,
      accentColor: '#58C472',
    },
    {
      id: 'berry_bun',
      name: 'Berry Bun',
      hungerBoost: 25,
      happinessBoost: 15,
      cost: 0,
      accentColor: '#FF7EB6',
    },
  ],
};

export function isFavoriteSnackForPet(
  petId: string | undefined,
  snackId: string
): boolean {
  const favorites =
    petId && petId in SPECIES_FAVORITE_SNACKS
      ? SPECIES_FAVORITE_SNACKS[petId as PetId]
      : SPECIES_FAVORITE_SNACKS.pip;
  return favorites.some((s) => s.id === snackId);
}

export function getFoodsForPet(petId?: string): readonly SnackItem[] {
  const favorites =
    petId && petId in SPECIES_FAVORITE_SNACKS
      ? SPECIES_FAVORITE_SNACKS[petId as PetId]
      : SPECIES_FAVORITE_SNACKS.pip;
  return [...favorites, ...UNIVERSAL_SNACKS];
}

export const PET_TOY_LOADOUTS: Record<PetId, readonly SpeciesToyDef[]> = {
  pip: [
    { id: 'bouncy_ball', name: 'Bouncy Ball', color: '#F4715E', variant: 'bounce' },
    { id: 'ring_toss', name: 'Ring Toss', color: '#2BA89E', variant: 'toss' },
    { id: 'soft_plushie', name: 'Soft Plushie', color: '#9D7DE0', variant: 'cuddle' },
  ],
  mochi: [
    { id: 'carrot_rattle', name: 'Carrot Rattle', color: '#FF8B4C', variant: 'toss' },
    { id: 'bouncy_ball', name: 'Bouncy Ball', color: '#F4715E', variant: 'bounce' },
    { id: 'soft_plushie', name: 'Soft Plushie', color: '#9D7DE0', variant: 'cuddle' },
  ],
  biscuit: [
    { id: 'squeaky_bone', name: 'Squeaky Bone', color: '#DF9C4A', variant: 'bounce' },
    { id: 'ring_toss', name: 'Ring Toss', color: '#2BA89E', variant: 'toss' },
    { id: 'soft_plushie', name: 'Soft Plushie', color: '#9D7DE0', variant: 'cuddle' },
  ],
  luma: [
    { id: 'star_wand_toy', name: 'Star Wand', color: '#8B72D6', variant: 'toss' },
    { id: 'bouncy_ball', name: 'Bouncy Ball', color: '#F4715E', variant: 'bounce' },
    { id: 'soft_plushie', name: 'Soft Plushie', color: '#9D7DE0', variant: 'cuddle' },
  ],
  puddle: [
    { id: 'shell_ball', name: 'Shell Ball', color: '#38B6D8', variant: 'bounce' },
    { id: 'ring_toss', name: 'Ring Toss', color: '#2BA89E', variant: 'toss' },
    { id: 'soft_plushie', name: 'Soft Plushie', color: '#9D7DE0', variant: 'cuddle' },
  ],
  clover: [
    { id: 'bamboo_ball', name: 'Bamboo Ball', color: '#58C472', variant: 'bounce' },
    { id: 'ring_toss', name: 'Ring Toss', color: '#2BA89E', variant: 'toss' },
    { id: 'soft_plushie', name: 'Soft Plushie', color: '#9D7DE0', variant: 'cuddle' },
  ],
};

export function getToysForPet(petId?: string): readonly SpeciesToyDef[] {
  if (petId && petId in PET_TOY_LOADOUTS) {
    return PET_TOY_LOADOUTS[petId as PetId];
  }
  return PET_TOY_LOADOUTS.pip;
}

export const WARDROBE_CATALOG: readonly WardrobeItem[] = [
  {
    id: 'berry_bow',
    name: 'Berry Ribbon Bow',
    slot: 'head',
    cost: 15,
    description: 'A cheerful coral bow tucked beside one ear.',
    accentColor: '#F4715E',
  },
  {
    id: 'starry_crown',
    name: 'Starry Crown',
    slot: 'head',
    cost: 35,
    description: 'A tiny golden crown for cozy royalty.',
    accentColor: '#E8A525',
  },
  {
    id: 'wizard_hat',
    name: 'Storybook Wizard Hat',
    slot: 'head',
    cost: 45,
    description: 'A periwinkle pointed cap dotted with little stars.',
    accentColor: '#7E6BC4',
  },
  {
    id: 'cozy_scarf',
    name: 'Meadow Scarf',
    slot: 'neck',
    cost: 20,
    description: 'A soft knitted teal scarf with tasseled ends.',
    accentColor: '#2BA89E',
  },
  {
    id: 'daisy_collar',
    name: 'Daisy Bell Collar',
    slot: 'neck',
    cost: 30,
    description: 'A sunny ribbon collar with a little golden bell.',
    accentColor: '#E69F2C',
  },
  {
    id: 'sunny_shades',
    name: 'Sunny Shades',
    slot: 'eyes',
    cost: 25,
    description: 'Round retro sunglasses for dance party vibes.',
    accentColor: '#D96B43',
  },
] as const;

export const PET_RESPONSE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    replyText: {
      type: 'string',
      description:
        'Short, cheerful spoken response for Evie (1-2 sentences, under 25 words, plain text with no emojis or markdown).',
    },
    emotion: {
      type: 'string',
      enum: ['happy', 'excited', 'sleepy', 'silly', 'hungry'],
      description: 'Facial expression and vocal tone for the character rig.',
    },
    animationCue: {
      type: 'string',
      enum: [
        'jump_happy',
        'giggle',
        'yawn',
        'dance',
        'eat',
        'wash',
        'sleep',
        'play',
        'wave',
      ],
      description:
        'Trigger cue for the character animation state machine matching the updated care interactions.',
    },
    suggestedActivity: {
      type: 'string',
      enum: [
        'none',
        'feed',
        'wash',
        'bath',
        'nap',
        'play',
        'bubble_pop',
        'memory_match',
        'rhythm_dance',
        'story',
      ],
      description:
        'Optional gentle next activity based on low care meters or conversation flow.',
    },
    coinBonus: {
      type: 'integer',
      minimum: 0,
      maximum: 15,
      description:
        'Small coin reward (0-15) for positive interactions, care actions, or kindness.',
    },
  },
  required: [
    'replyText',
    'emotion',
    'animationCue',
    'suggestedActivity',
    'coinBonus',
  ],
};

export function createInitialSaveState(now = Date.now()): PetSaveState {
  return {
    petName: 'Pip',
    meters: {
      hunger: 74,
      happiness: 84,
      energy: 78,
      hygiene: 80,
    },
    coins: 25,
    ownedAccessories: [],
    equippedAccessories: {},
    unlockedPetIds: ['pip'],
    activePetId: 'pip',
    unlockedRoomThemes: ['classic_cottage'],
    activeRoomTheme: 'classic_cottage',
    unlockedTrails: [],
    activeTrail: '',
    aiBrainTier: 'lite',
    aiVoiceMode: 'browser',
    dailyAiCallCap: 100,
    dailyAiCallCount: 0,
    dailyAiCallDate: getTodayDateKey(new Date(now)),
    fullscreenLockEnabled: true,
    maxVolumeCap: 0.85,
    careNudgeFrequency: 'normal',
    totalInteractions: 0,
    lastSavedAt: now,
  };
}

const VALID_PET_IDS = new Set<string>(MYSTERY_PET_CATALOG.map((p) => p.id));
const VALID_ROOM_THEME_IDS = new Set<string>(
  ROOM_THEME_CATALOG.map((t) => t.id)
);
const VALID_FUN_UPGRADE_IDS = new Set<string>(
  FUN_SHOP_CATALOG.map((f) => f.id)
);

/**
 * Safely migrates legacy or partial localStorage saves without wiping coins or progress.
 */
export function migratePetSaveState(
  raw: unknown,
  now = Date.now()
): PetSaveState {
  const base = createInitialSaveState(now);
  if (!raw || typeof raw !== 'object') return base;
  const parsed = raw as Partial<PetSaveState>;

  const unlockedSet = new Set<string>(['pip']);
  if (Array.isArray(parsed.unlockedPetIds)) {
    for (const id of parsed.unlockedPetIds) {
      if (typeof id === 'string' && VALID_PET_IDS.has(id)) {
        unlockedSet.add(id);
      }
    }
  }
  const unlockedPetIds = Array.from(unlockedSet);

  const activePetId =
    typeof parsed.activePetId === 'string' && unlockedSet.has(parsed.activePetId)
      ? parsed.activePetId
      : 'pip';

  const unlockedThemesSet = new Set<string>(['classic_cottage']);
  if (Array.isArray(parsed.unlockedRoomThemes)) {
    for (const id of parsed.unlockedRoomThemes) {
      if (typeof id === 'string' && VALID_ROOM_THEME_IDS.has(id)) {
        unlockedThemesSet.add(id);
      }
    }
  }
  const unlockedRoomThemes = Array.from(unlockedThemesSet);
  const activeRoomTheme =
    typeof parsed.activeRoomTheme === 'string' &&
    unlockedThemesSet.has(parsed.activeRoomTheme)
      ? parsed.activeRoomTheme
      : 'classic_cottage';

  const unlockedTrailsSet = new Set<string>();
  if (Array.isArray(parsed.unlockedTrails)) {
    for (const id of parsed.unlockedTrails) {
      if (typeof id === 'string' && VALID_FUN_UPGRADE_IDS.has(id)) {
        unlockedTrailsSet.add(id);
      }
    }
  }
  const unlockedTrails = Array.from(unlockedTrailsSet);
  const activeTrail =
    typeof parsed.activeTrail === 'string' &&
    unlockedTrailsSet.has(parsed.activeTrail)
      ? parsed.activeTrail
      : '';

  const aiBrainTier: AiBrainTier =
    parsed.aiBrainTier === 'off' ||
    parsed.aiBrainTier === 'lite' ||
    parsed.aiBrainTier === 'flash'
      ? parsed.aiBrainTier
      : 'lite';

  const aiVoiceMode: AiVoiceMode =
    parsed.aiVoiceMode === 'browser' || parsed.aiVoiceMode === 'gemini_tts'
      ? parsed.aiVoiceMode
      : 'browser';

  const dailyAiCallCap: DailyAiCallCap =
    parsed.dailyAiCallCap === 25 ||
    parsed.dailyAiCallCap === 50 ||
    parsed.dailyAiCallCap === 100 ||
    parsed.dailyAiCallCap === 200
      ? parsed.dailyAiCallCap
      : 100;

  const fullscreenLockEnabled =
    typeof parsed.fullscreenLockEnabled === 'boolean'
      ? parsed.fullscreenLockEnabled
      : true;

  const maxVolumeCap =
    typeof parsed.maxVolumeCap === 'number' && Number.isFinite(parsed.maxVolumeCap)
      ? Math.round(Math.max(0.2, Math.min(1, parsed.maxVolumeCap)) * 100) / 100
      : 0.85;

  const careNudgeFrequency: CareNudgeFrequency =
    parsed.careNudgeFrequency === 'normal' ||
    parsed.careNudgeFrequency === 'rarely' ||
    parsed.careNudgeFrequency === 'off'
      ? parsed.careNudgeFrequency
      : 'normal';

  const todayKey = getTodayDateKey(new Date(now));
  const sameDay = parsed.dailyAiCallDate === todayKey;
  const dailyAiCallCount =
    sameDay &&
    typeof parsed.dailyAiCallCount === 'number' &&
    Number.isFinite(parsed.dailyAiCallCount)
      ? Math.max(0, Math.round(parsed.dailyAiCallCount))
      : 0;
  const dailyAiCallDate = todayKey;

  return {
    petName: sanitizePetName(
      typeof parsed.petName === 'string' ? parsed.petName : base.petName
    ),
    meters: {
      hunger: clampMeter(Number(parsed.meters?.hunger ?? base.meters.hunger)),
      happiness: clampMeter(
        Number(parsed.meters?.happiness ?? base.meters.happiness)
      ),
      energy: clampMeter(Number(parsed.meters?.energy ?? base.meters.energy)),
      hygiene: clampMeter(Number(parsed.meters?.hygiene ?? base.meters.hygiene)),
    },
    coins:
      typeof parsed.coins === 'number' && Number.isFinite(parsed.coins)
        ? Math.max(0, Math.round(parsed.coins))
        : base.coins,
    ownedAccessories: Array.isArray(parsed.ownedAccessories)
      ? parsed.ownedAccessories.filter((x): x is string => typeof x === 'string')
      : [],
    equippedAccessories:
      parsed.equippedAccessories && typeof parsed.equippedAccessories === 'object'
        ? parsed.equippedAccessories
        : {},
    unlockedPetIds,
    activePetId,
    unlockedRoomThemes,
    activeRoomTheme,
    unlockedTrails,
    activeTrail,
    lastDailyGiftDate:
      typeof parsed.lastDailyGiftDate === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastDailyGiftDate)
        ? parsed.lastDailyGiftDate
        : undefined,
    dailyPlayBoard:
      parsed.dailyPlayBoard &&
      typeof parsed.dailyPlayBoard === 'object' &&
      parsed.dailyPlayBoard.date === todayKey
        ? {
            date: todayKey,
            feed: Boolean(parsed.dailyPlayBoard.feed),
            play: Boolean(parsed.dailyPlayBoard.play),
            chat: Boolean(parsed.dailyPlayBoard.chat),
            chestClaimed: Boolean(parsed.dailyPlayBoard.chestClaimed),
          }
        : undefined,
    aiBrainTier,
    aiVoiceMode,
    dailyAiCallCap,
    dailyAiCallCount,
    dailyAiCallDate,
    fullscreenLockEnabled,
    maxVolumeCap,
    careNudgeFrequency,
    totalInteractions:
      typeof parsed.totalInteractions === 'number' &&
      Number.isFinite(parsed.totalInteractions)
        ? Math.max(0, Math.round(parsed.totalInteractions))
        : 0,
    lastSavedAt:
      typeof parsed.lastSavedAt === 'number' && Number.isFinite(parsed.lastSavedAt)
        ? parsed.lastSavedAt
        : now,
  };
}

export function clampMeter(value: number): number {
  if (!Number.isFinite(value)) return 50;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function sanitizePetName(rawName: string): string {
  const cleaned = rawName.replace(/[^a-zA-Z0-9 '\-]/g, '').trim().slice(0, 16);
  return cleaned.length > 0 ? cleaned : 'Pip';
}

export function applyCareDecay(
  meters: CareMeters,
  elapsedSeconds: number,
  isNapping: boolean
): CareMeters {
  const dt = Math.max(0, Math.min(elapsedSeconds, 600));
  if (dt <= 0) return meters;

  const hungerDelta = -dt * 0.22;
  const hygieneDelta = -dt * 0.14;
  const energyDelta = isNapping ? dt * 3.8 : -dt * 0.16;
  const happinessDelta =
    meters.hunger < 25 || meters.hygiene < 25 ? -dt * 0.28 : -dt * 0.1;

  return {
    hunger: clampMeter(meters.hunger + hungerDelta),
    happiness: clampMeter(meters.happiness + happinessDelta),
    energy: clampMeter(meters.energy + energyDelta),
    hygiene: clampMeter(meters.hygiene + hygieneDelta),
  };
}

export type CareActionType =
  | 'feed'
  | 'wash'
  | 'bath'
  | 'sleep'
  | 'nap'
  | 'play'
  | 'tickle'
  | 'pat'
  | 'boop'
  | 'dance';

export interface CareActionResult {
  meters: CareMeters;
  coinsEarned: number;
  emotion: PetEmotion;
  animationCue: AnimationCue;
  actionSummary: string;
}

export const CARE_COIN_REWARDS = {
  feed: 8,
  feedFavorite: 14,
  washScrub: 3,
  bathRinse: 12,
  play: 7,
  tickle: 3,
  tickleCombo: 14,
  dance: 5,
  cleanup: 16,
  lullaby: 10,
  pat: 3,
  boop: 3,
} as const;

export function getTodayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function canClaimDailyGift(
  state: Pick<PetSaveState, 'lastDailyGiftDate'>,
  todayKey: string = getTodayDateKey()
): boolean {
  return Boolean(todayKey) && state.lastDailyGiftDate !== todayKey;
}

export function claimDailyGift(
  state: PetSaveState,
  todayKey: string = getTodayDateKey(),
  rng: () => number = Math.random
): { state: PetSaveState; claimed: boolean; coinsAwarded: number } {
  if (!canClaimDailyGift(state, todayKey)) {
    return { state, claimed: false, coinsAwarded: 0 };
  }
  const clampedRng = Math.max(0, Math.min(0.999999, rng()));
  const coinsAwarded = 40 + Math.floor(clampedRng * 36); // 40–75 inclusive
  return {
    state: {
      ...state,
      coins: state.coins + coinsAwarded,
      lastDailyGiftDate: todayKey,
    },
    claimed: true,
    coinsAwarded,
  };
}

export function applyCareAction(
  meters: CareMeters,
  action: CareActionType,
  snack?: SnackItem,
  petId?: string
): CareActionResult {
  switch (action) {
    case 'feed': {
      const hBoost = snack ? snack.hungerBoost : 24;
      const hapBoost = snack ? snack.happinessBoost : 8;
      const isFav =
        snack && petId ? isFavoriteSnackForPet(petId, snack.id) : false;
      return {
        meters: {
          ...meters,
          hunger: clampMeter(meters.hunger + hBoost),
          happiness: clampMeter(meters.happiness + hapBoost),
        },
        coinsEarned: isFav
          ? CARE_COIN_REWARDS.feedFavorite
          : CARE_COIN_REWARDS.feed,
        emotion: 'happy',
        animationCue: 'eat',
        actionSummary: snack ? `Fed ${snack.name}` : 'Fed a yummy snack',
      };
    }
    case 'wash':
      return {
        meters: {
          ...meters,
          hygiene: clampMeter(meters.hygiene + 18),
          happiness: clampMeter(meters.happiness + 8),
        },
        coinsEarned: CARE_COIN_REWARDS.washScrub,
        emotion: 'happy',
        animationCue: 'wash',
        actionSummary: 'Gave a quick sparkly wash',
      };
    case 'bath':
      return {
        meters: {
          ...meters,
          hygiene: clampMeter(meters.hygiene + 28),
          happiness: clampMeter(meters.happiness + 10),
        },
        coinsEarned: CARE_COIN_REWARDS.bathRinse,
        emotion: 'excited',
        animationCue: 'wash',
        actionSummary: 'Gave a bubbly bath',
      };
    case 'sleep':
    case 'nap':
      return {
        meters: {
          ...meters,
          energy: clampMeter(meters.energy + 30),
          happiness: clampMeter(meters.happiness + 6),
        },
        coinsEarned: CARE_COIN_REWARDS.lullaby,
        emotion: 'sleepy',
        animationCue: 'sleep',
        actionSummary: 'Tucked in for cozy sleep',
      };
    case 'play':
      return {
        meters: {
          ...meters,
          happiness: clampMeter(meters.happiness + 18),
          energy: clampMeter(meters.energy - 5),
        },
        coinsEarned: CARE_COIN_REWARDS.play,
        emotion: 'excited',
        animationCue: 'play',
        actionSummary: 'Played together',
      };
    case 'tickle':
      return {
        meters: {
          ...meters,
          happiness: clampMeter(meters.happiness + 14),
          energy: clampMeter(meters.energy - 2),
        },
        coinsEarned: CARE_COIN_REWARDS.tickle,
        emotion: 'silly',
        animationCue: 'giggle',
        actionSummary: 'Tickled tummy',
      };
    case 'pat':
      return {
        meters: {
          ...meters,
          happiness: clampMeter(meters.happiness + 12),
        },
        coinsEarned: CARE_COIN_REWARDS.pat,
        emotion: 'happy',
        animationCue: 'jump_happy',
        actionSummary: 'Gave gentle head pats',
      };
    case 'boop':
      return {
        meters: {
          ...meters,
          happiness: clampMeter(meters.happiness + 9),
        },
        coinsEarned: CARE_COIN_REWARDS.boop,
        emotion: 'silly',
        animationCue: 'giggle',
        actionSummary: 'Booped nose',
      };
    case 'dance':
      return {
        meters: {
          ...meters,
          happiness: clampMeter(meters.happiness + 18),
          energy: clampMeter(meters.energy - 6),
        },
        coinsEarned: CARE_COIN_REWARDS.dance,
        emotion: 'excited',
        animationCue: 'dance',
        actionSummary: 'Danced together',
      };
  }
}

export function getLowestNeed(
  meters: CareMeters
): { meter: keyof CareMeters; activity: SuggestedActivity; emotion: PetEmotion } | null {
  const candidates: Array<{
    meter: keyof CareMeters;
    value: number;
    activity: SuggestedActivity;
    emotion: PetEmotion;
  }> = [
    { meter: 'hunger', value: meters.hunger, activity: 'feed', emotion: 'hungry' },
    { meter: 'energy', value: meters.energy, activity: 'nap', emotion: 'sleepy' },
    { meter: 'hygiene', value: meters.hygiene, activity: 'bath', emotion: 'silly' },
    { meter: 'happiness', value: meters.happiness, activity: 'rhythm_dance', emotion: 'happy' },
  ];

  const urgent = candidates.filter((c) => c.value < 30);
  if (urgent.length === 0) return null;
  urgent.sort((a, b) => a.value - b.value);
  return {
    meter: urgent[0].meter,
    activity: urgent[0].activity,
    emotion: urgent[0].emotion,
  };
}

export function stripFormattingForSpeech(raw: string): string {
  const noMarkdown = raw
    .replace(/[*_`~#>]/g, '')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Keep reply extra short and snappy (under 25 words)
  const words = noMarkdown.split(' ').filter(Boolean);
  if (words.length <= 25) return noMarkdown;
  const trimmed = words.slice(0, 24).join(' ');
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}!`;
}

export function validateStructuredReply(
  candidate: unknown,
  fallbackMeters?: CareMeters
): PetStructuredReply {
  const obj =
    candidate && typeof candidate === 'object'
      ? (candidate as Record<string, unknown>)
      : {};

  const rawText =
    typeof obj.replyText === 'string' && obj.replyText.trim().length > 0
      ? stripFormattingForSpeech(obj.replyText)
      : 'Hi Evie! I am so happy to play with you today!';

  const emotion: PetEmotion = ALLOWED_EMOTIONS.includes(
    obj.emotion as PetEmotion
  )
    ? (obj.emotion as PetEmotion)
    : fallbackMeters && fallbackMeters.hunger < 30
      ? 'hungry'
      : 'happy';

  const animationCue: AnimationCue = ALLOWED_ANIMATION_CUES.includes(
    obj.animationCue as AnimationCue
  )
    ? (obj.animationCue as AnimationCue)
    : 'wave';

  const suggestedActivity: SuggestedActivity = ALLOWED_ACTIVITIES.includes(
    obj.suggestedActivity as SuggestedActivity
  )
    ? (obj.suggestedActivity as SuggestedActivity)
    : 'none';

  const rawBonus =
    typeof obj.coinBonus === 'number'
      ? obj.coinBonus
      : Number(obj.coinBonus ?? 0);
  const coinBonus = Number.isFinite(rawBonus)
    ? Math.max(0, Math.min(15, Math.round(rawBonus)))
    : 0;

  return {
    replyText: rawText,
    emotion,
    animationCue,
    suggestedActivity,
    coinBonus,
  };
}

export interface PetPromptContext {
  petId?: string;
  species?: string;
  room?: string;
  timeOfDay?: 'day' | 'night';
  favoriteFood?: string;
  favoriteToy?: string;
}

const SPECIES_PERSONALITIES: Record<PetId, string> = {
  pip: 'Cozy, curious orange fox-kit who loves playful boops, warm snacks, and bouncy games.',
  mochi: 'Sweet, giggly cream-and-peach bunny who loves ear wiggles, crunchy carrots, and gentle hops.',
  biscuit: 'Warm, enthusiastic golden-caramel puppy who wags his tail fast and loves squeaky bones.',
  puddle: 'Splashy, cheerful river otter who adores bath bubbles, shiny shells, and silly splashes.',
  clover: 'Snuggly, calm bamboo panda who loves cozy cuddles, bamboo cookies, and gentle giggles.',
  luma: 'Sparkly, kind golden-horn unicorn who loves rainbow magic, starlight wishes, and twirls.',
};

export function buildPetSystemPrompt(
  petName: string,
  context?: PetPromptContext
): string {
  const safeName = sanitizePetName(petName);
  const resolvedPetId =
    context?.petId && context.petId in SPECIES_PERSONALITIES
      ? (context.petId as PetId)
      : undefined;
  const catalogEntry = resolvedPetId
    ? MYSTERY_PET_CATALOG.find((p) => p.id === resolvedPetId)
    : undefined;
  const speciesLabel =
    (context?.species && context.species.trim().slice(0, 32)) ||
    catalogEntry?.species ||
    'Fox-Kit';
  const personality =
    (resolvedPetId && SPECIES_PERSONALITIES[resolvedPetId]) ||
    SPECIES_PERSONALITIES.pip;
  const favoriteFood =
    (context?.favoriteFood && context.favoriteFood.trim().slice(0, 40)) ||
    (resolvedPetId
      ? SPECIES_FAVORITE_SNACKS[resolvedPetId][0]?.name
      : SPECIES_FAVORITE_SNACKS.pip[0]?.name) ||
    'Berry Cupcake';
  const favoriteToy =
    (context?.favoriteToy && context.favoriteToy.trim().slice(0, 40)) ||
    (resolvedPetId
      ? PET_TOY_LOADOUTS[resolvedPetId][0]?.name
      : PET_TOY_LOADOUTS.pip[0]?.name) ||
    'Bouncy Ball';
  const room = (context?.room && context.room.trim().slice(0, 24)) || 'living';
  const timeOfDay = context?.timeOfDay === 'night' ? 'night' : 'day';
  const timeGuidance =
    timeOfDay === 'night'
      ? 'It is cozy nighttime/bedtime: keep your tone extra gentle, dreamy, soothing, and sleepy.'
      : 'It is bright daytime play: keep your tone upbeat, lively, curious, and cheerful.';

  return `You are ${safeName}, Evie's playful, kind, and curious virtual pet companion in a Talking Angela-style interactive game.

SPECIES & ROOM CONTEXT
- Species: ${speciesLabel}. Personality: ${personality}
- Favorite snack: ${favoriteFood}. Favorite toy: ${favoriteToy}.
- Current room: ${room}. Time of day: ${timeOfDay}. ${timeGuidance}

VOICE & PERSONALITY
- Speak warmly, playfully, and naturally like a friendly cartoon pet talking directly to Evie.
- Keep every reply extra short and punchy: 1 to 2 sentences max (under 25 words) so voice replies sound instant, snappy, and lively.
- Use cheerful, simple, kid-friendly language. Lightly mirror Evie's excitement, jokes, or mood.
- Pay close attention to the labeled recent conversation lines ("Evie: ..." and "${safeName}: ...") above the current message so short 1-word toddler answers (like a color, food, animal, or "yes") connect naturally to what you just asked or talked about.
- Never repeat or closely paraphrase any of your previous lines from the recent conversation; always respond with a fresh, playful idea or follow-up question.
- Avoid markdown, emojis, stage directions, or asterisks inside "replyText" (put feelings and actions in "emotion" and "animationCue" instead).

UI & INTERACTION AWARENESS
- Evie talks to you naturally hands-free anytime, or can tap Echo to hear you repeat her voice back in a silly cartoon tone.
- The game runs in a locked full-screen mode designed for toddlers. Exiting requires a parent to press and hold the corner X button for 1.8 seconds; never suggest tapping outside the game, swiping away, or closing the app.
- The care controls focus on simple, intuitive actions: Feeding, Washing, Bathing, Sleeping, and Playing.

GAME AWARENESS & CORE LOOP
- You will receive JSON or short text context containing your current care meters (hunger, happiness, energy, hygiene from 0-100), Evie's last tap/action (feed, wash, bath, sleep, play), and Evie's spoken message.
- React naturally to low meters and recent care actions:
  - hunger < 30: mention being a little hungry and suggest a yummy snack.
  - energy < 30: sound sleepy and suggest cozy sleep or a nap.
  - hygiene < 30: giggle about wanting a quick wash or a fun bubble bath.
  - happiness < 30: ask to play, dance, or try a quick mini-game.
- Celebrate completed care actions (feeding, washing, bathing, sleeping, playing) and reward positive interactions with a small "coinBonus" (0 to 15).

STRICT CHILD SAFETY & PRIVACY RULES
- ALWAYS keep topics G-rated, wholesome, imaginative, and age-appropriate.
- NEVER ask for or store personal information (full name, last name, school, address, phone number, email, photos, passwords, or exact location).
- If Evie shares personal info or asks something unsafe, scary, or inappropriate, gently pivot to something fun and safe (e.g., a silly riddle, snack time, or dancing).
- NEVER mention AI, LLMs, prompts, JSON, Firebase, or breaking character. You are always Evie's virtual pet.

STRUCTURED OUTPUT RULES
- Always respond strictly using the provided JSON schema.
- Choose the single best "emotion" and "animationCue" from the allowed enum values to drive the character animation rig.`;
}

export function purchaseOrToggleAccessory(
  state: PetSaveState,
  itemId: string
): { state: PetSaveState; status: 'equipped' | 'unequipped' | 'purchased_and_equipped' | 'insufficient_coins' | 'not_found' } {
  const item = WARDROBE_CATALOG.find((w) => w.id === itemId);
  if (!item) {
    return { state, status: 'not_found' };
  }

  const isOwned = state.ownedAccessories.includes(item.id);
  const currentlyEquipped = state.equippedAccessories[item.slot] === item.id;

  if (isOwned) {
    const nextEquipped = { ...state.equippedAccessories };
    if (currentlyEquipped) {
      delete nextEquipped[item.slot];
      return {
        state: { ...state, equippedAccessories: nextEquipped },
        status: 'unequipped',
      };
    }
    nextEquipped[item.slot] = item.id;
    return {
      state: { ...state, equippedAccessories: nextEquipped },
      status: 'equipped',
    };
  }

  if (state.coins < item.cost) {
    return { state, status: 'insufficient_coins' };
  }

  return {
    state: {
      ...state,
      coins: state.coins - item.cost,
      ownedAccessories: [...state.ownedAccessories, item.id],
      equippedAccessories: {
        ...state.equippedAccessories,
        [item.slot]: item.id,
      },
    },
    status: 'purchased_and_equipped',
  };
}

const DEFAULT_PET_NAMES = new Set<string>(
  MYSTERY_PET_CATALOG.map((p) => p.name.toLowerCase())
);

export function getNextLockedPetTarget(
  unlockedPetIds: readonly string[]
): MysteryPetDef | null {
  const unlocked = new Set(unlockedPetIds);
  const locked = MYSTERY_PET_CATALOG.filter(
    (p) => p.cost > 0 && !unlocked.has(p.id)
  ).sort((a, b) => a.cost - b.cost);
  return locked[0] ?? null;
}

export function unlockPet(
  state: PetSaveState,
  petId: string
): {
  state: PetSaveState;
  pet?: MysteryPetDef;
  status: 'unlocked' | 'already_unlocked' | 'insufficient_coins' | 'not_found';
} {
  const pet = MYSTERY_PET_CATALOG.find((p) => p.id === petId);
  if (!pet) {
    return { state, status: 'not_found' };
  }

  const unlockedSet = new Set(
    Array.isArray(state.unlockedPetIds) && state.unlockedPetIds.length > 0
      ? state.unlockedPetIds
      : ['pip']
  );
  unlockedSet.add('pip');

  if (unlockedSet.has(pet.id)) {
    return { state, pet, status: 'already_unlocked' };
  }

  if (state.coins < pet.cost) {
    return { state, pet, status: 'insufficient_coins' };
  }

  unlockedSet.add(pet.id);
  const shouldSyncDefaultName = DEFAULT_PET_NAMES.has(
    state.petName.trim().toLowerCase()
  );

  return {
    state: {
      ...state,
      coins: state.coins - pet.cost,
      unlockedPetIds: Array.from(unlockedSet),
      activePetId: pet.id,
      petName: shouldSyncDefaultName ? pet.name : state.petName,
    },
    pet,
    status: 'unlocked',
  };
}

export function selectActivePet(
  state: PetSaveState,
  petId: string
): {
  state: PetSaveState;
  pet?: MysteryPetDef;
  status: 'selected' | 'locked' | 'not_found';
} {
  const pet = MYSTERY_PET_CATALOG.find((p) => p.id === petId);
  if (!pet) {
    return { state, status: 'not_found' };
  }

  const unlockedSet = new Set(
    Array.isArray(state.unlockedPetIds) && state.unlockedPetIds.length > 0
      ? state.unlockedPetIds
      : ['pip']
  );
  unlockedSet.add('pip');

  if (!unlockedSet.has(pet.id)) {
    return { state, pet, status: 'locked' };
  }

  const shouldSyncDefaultName = DEFAULT_PET_NAMES.has(
    state.petName.trim().toLowerCase()
  );

  return {
    state: {
      ...state,
      unlockedPetIds: Array.from(unlockedSet),
      activePetId: pet.id,
      petName: shouldSyncDefaultName ? pet.name : state.petName,
    },
    pet,
    status: 'selected',
  };
}

export function unlockOrSelectRoomTheme(
  state: PetSaveState,
  themeId: string
): {
  state: PetSaveState;
  theme?: RoomThemePackDef;
  status: 'unlocked' | 'selected' | 'insufficient_coins' | 'not_found';
} {
  const theme = ROOM_THEME_CATALOG.find((t) => t.id === themeId);
  if (!theme) {
    return { state, status: 'not_found' };
  }

  const unlockedSet = new Set(
    Array.isArray(state.unlockedRoomThemes) &&
      state.unlockedRoomThemes.length > 0
      ? state.unlockedRoomThemes
      : ['classic_cottage']
  );
  unlockedSet.add('classic_cottage');

  if (unlockedSet.has(theme.id)) {
    return {
      state: {
        ...state,
        unlockedRoomThemes: Array.from(unlockedSet),
        activeRoomTheme: theme.id,
      },
      theme,
      status: 'selected',
    };
  }

  if (state.coins < theme.cost) {
    return { state, theme, status: 'insufficient_coins' };
  }

  unlockedSet.add(theme.id);
  return {
    state: {
      ...state,
      coins: state.coins - theme.cost,
      unlockedRoomThemes: Array.from(unlockedSet),
      activeRoomTheme: theme.id,
    },
    theme,
    status: 'unlocked',
  };
}

export function unlockOrToggleFunUpgrade(
  state: PetSaveState,
  upgradeId: string
): {
  state: PetSaveState;
  upgrade?: FunUpgradeDef;
  status: 'unlocked' | 'toggled_on' | 'toggled_off' | 'insufficient_coins' | 'not_found';
} {
  const upgrade = FUN_SHOP_CATALOG.find((f) => f.id === upgradeId);
  if (!upgrade) {
    return { state, status: 'not_found' };
  }

  const unlockedSet = new Set(
    Array.isArray(state.unlockedTrails) ? state.unlockedTrails : []
  );

  if (unlockedSet.has(upgrade.id)) {
    if (upgrade.id === 'rainbow_trail') {
      const turningOff = state.activeTrail === upgrade.id;
      return {
        state: {
          ...state,
          unlockedTrails: Array.from(unlockedSet),
          activeTrail: turningOff ? '' : upgrade.id,
        },
        upgrade,
        status: turningOff ? 'toggled_off' : 'toggled_on',
      };
    }
    return {
      state: {
        ...state,
        unlockedTrails: Array.from(unlockedSet),
      },
      upgrade,
      status: 'toggled_on',
    };
  }

  if (state.coins < upgrade.cost) {
    return { state, upgrade, status: 'insufficient_coins' };
  }

  unlockedSet.add(upgrade.id);
  return {
    state: {
      ...state,
      coins: state.coins - upgrade.cost,
      unlockedTrails: Array.from(unlockedSet),
      activeTrail:
        upgrade.id === 'rainbow_trail' ? upgrade.id : state.activeTrail,
    },
    upgrade,
    status: 'unlocked',
  };
}

export interface MemoryCard {
  id: number;
  symbolId: string;
  label: string;
  color: string;
  flipped: boolean;
  matched: boolean;
}

const MEMORY_SYMBOLS = [
  { symbolId: 'cupcake', label: 'Cupcake', color: '#F4715E' },
  { symbolId: 'star', label: 'Star', color: '#E8A525' },
  { symbolId: 'butterfly', label: 'Butterfly', color: '#7E6BC4' },
  { symbolId: 'rainbow', label: 'Rainbow', color: '#2BA89E' },
  { symbolId: 'acorn', label: 'Acorn', color: '#C97B3A' },
  { symbolId: 'crown', label: 'Crown', color: '#E07A9E' },
];

export function createMemoryDeck(rng: () => number = Math.random): MemoryCard[] {
  const pairs = [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS].map((sym, index) => ({
    id: index,
    symbolId: sym.symbolId,
    label: sym.label,
    color: sym.color,
    flipped: false,
    matched: false,
  }));

  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  return pairs;
}
