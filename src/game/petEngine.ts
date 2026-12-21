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

export type RoomScene = 'living' | 'bath' | 'night';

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

export interface PetSaveState {
  petName: string;
  meters: CareMeters;
  coins: number;
  ownedAccessories: string[];
  equippedAccessories: Partial<Record<AccessorySlot, string>>;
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
    cost: 50,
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
        'Short, cheerful spoken response for Evie (1-2 sentences, under 30 words, plain text with no emojis or markdown).',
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
    totalInteractions: 0,
    lastSavedAt: now,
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

export function applyCareAction(
  meters: CareMeters,
  action: CareActionType,
  snack?: SnackItem
): CareActionResult {
  switch (action) {
    case 'feed': {
      const hBoost = snack ? snack.hungerBoost : 24;
      const hapBoost = snack ? snack.happinessBoost : 8;
      return {
        meters: {
          ...meters,
          hunger: clampMeter(meters.hunger + hBoost),
          happiness: clampMeter(meters.happiness + hapBoost),
        },
        coinsEarned: 4,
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
        coinsEarned: 4,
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
        coinsEarned: 5,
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
        coinsEarned: 4,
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
        coinsEarned: 5,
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
        coinsEarned: 3,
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
        coinsEarned: 2,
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
        coinsEarned: 2,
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
        coinsEarned: 6,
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

  // Keep reply extra short and snappy (under 30 words)
  const words = noMarkdown.split(' ').filter(Boolean);
  if (words.length <= 30) return noMarkdown;
  const trimmed = words.slice(0, 29).join(' ');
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

export function buildPetSystemPrompt(petName: string): string {
  const safeName = sanitizePetName(petName);
  return `You are ${safeName}, Evie's playful, kind, and curious virtual pet companion in a Talking Angela-style interactive game.

VOICE & PERSONALITY
- Speak warmly, playfully, and naturally like a friendly cartoon pet talking directly to Evie.
- Keep every reply extra short and punchy: 1 to 2 sentences max (under 30 words) so voice replies sound instant, snappy, and lively.
- Use cheerful, simple, kid-friendly language. Lightly mirror Evie's excitement, jokes, or mood.
- Avoid markdown, emojis, stage directions, or asterisks inside "replyText" (put feelings and actions in "emotion" and "animationCue" instead).

UI & INTERACTION AWARENESS
- Evie talks to you by tapping the big center microphone button once and speaking, and it automatically resets after each new voice reply. If she seems quiet or unsure how to talk, gently invite her to tap the big center button.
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

export function getActivityDisplayLabel(activity: SuggestedActivity): string {
  switch (activity) {
    case 'feed':
      return 'Grab a Snack';
    case 'wash':
      return 'Quick Wash';
    case 'bath':
      return 'Bubble Bath';
    case 'nap':
      return 'Cozy Sleep';
    case 'play':
      return 'Play Time';
    case 'bubble_pop':
      return 'Play Bubble Pop';
    case 'memory_match':
      return 'Play Memory Match';
    case 'rhythm_dance':
      return 'Rhythm Dance';
    case 'story':
      return 'Story & Riddle';
    default:
      return '';
  }
}
