import type { CareMeters, PetEmotion } from './petEngine';

export type ActiveMode = 'feed' | 'bath' | 'tickle' | 'play';

export type TickleSpotId = 'belly' | 'ears' | 'nose' | 'paws' | 'head';

export type CompanionCue =
  | 'jump_happy'
  | 'giggle'
  | 'yawn'
  | 'dance'
  | 'eat'
  | 'wash'
  | 'sleep'
  | 'play'
  | 'wave'
  | 'ear_flop'
  | 'nose_boop'
  | 'paw_dance'
  | 'purr'
  | 'rainbow_celebrate'
  | 'toy_flip'
  | 'chilly_shiver'
  | 'dance_twirl'
  | 'dance_hop'
  | 'dance_toot'
  | 'dust_puff';

export type DancePadId = 'twirl' | 'hop' | 'toot';

export type GentleNudgeKind = 'hungry' | 'bath';

export interface LocalVoiceReply {
  text: string;
  emotion: PetEmotion;
  cue: CompanionCue;
  suggestedMode?: ActiveMode;
}

export const NUDGE_FEED_MIN_MS = 45_000;
export const NUDGE_FEED_MAX_MS = 75_000;
export const NUDGE_BATH_MIN_MS = 60_000;
export const NUDGE_BATH_MAX_MS = 95_000;
export const NUDGE_COOLDOWN_MS = 35_000;

const GREETING_REPLIES = [
  'Hiya bestie! My ears are doing a happy wiggle-waggle for you!',
  'Hello, hello! Yay, I am so bouncy-happy to hear your sweet voice!',
  'Peek-a-boo, hi! Wanna nom snacks, make bubbles, or tickle my tummy?',
];

const HUNGRY_REPLIES = [
  'Yum-yum-yummy in my tummy! Drag a tasty treat right to my mouth!',
  'Nom-nom-nom! Ooh, cupcake, waffle, or chilly rainbow ice cream please!',
  'My tummy went rumble-grumble! Snack time is the best time!',
];

const BATH_REPLIES = [
  'Splishy-splashy bubble time! Let us scrub and pop shiny bubbles!',
  'Hehe, squeaky-clean soapy foam and my quacky rubber duck!',
  'Pop-pop-splash! Make me super duper sparkly clean!',
];

const TICKLE_REPLIES = [
  'Hee-hee, my belly is doing the wiggle-jiggles! Tap my funny spots!',
  'Boop-a-doop! Try tapping my wiggly nose or my floppy ears!',
  'Giggle-giggle time! Tap my tummy, nose, ears, or dancey paws!',
];

const PLAY_REPLIES = [
  'Zoom-zoom, playtime! Let us match shapes, dance, or wear sparkly wings!',
  'Woohoo! Toss a bouncy ball or tap a silly dance pad with me!',
  'Yippee! Let us play shapes, silly hats, and party dance!',
];

const LOVE_REPLIES = [
  'Aww, snuggly-wuggly! I love you to the moon and bouncy back!',
  'Big squishy hug! You are the sweetest best friend ever!',
  'My heart is doing flippy-flops! Thank you, bestie!',
];

const SILLY_REPLIES = [
  'Boing-a-boing! You are the silliest giggle-bug ever!',
  'Wiggle-waggle, flip-flop! Watch my fluffy ears go boing!',
  'Hee-hee-hee! That tickles my funny bone!',
];

const ANIMAL_REPLIES = [
  'Woof-meow-quack! I am a goofy little fuzzball!',
  'Quack-quack, tweet-tweet! Can you make a silly animal sound too?',
  'Moo-baa-roar! Hehe, my rubber duck says quack-a-doodle!',
];

const GENERAL_REPLIES = [
  'Ooh-la-la! Tell me more, I love your cheerful voice!',
  'Yippee-yay! Talking with you makes my tail go swish-swash!',
  'Hee-hee, that sounds super-duper fun! What should we play next?',
  'Boop-a-doop! My paws are bouncing just for you!',
  'Awesome-possum! Let us snack, splash, tickle, or dance!',
];

const TICKLE_COMBO_LINES = [
  'Rainbow giggle-splosion! Hee-hee-hee, you are the tickle superstar!',
  'Whoa-nelly! Five super tickles! My tummy is giggling rainbows!',
  'Wiggle-jiggle party! Rainbow confetti everywhere!',
];

const HUNGRY_NUDGE_LINES = [
  'Uh oh, my tummy went rumble-grumble! Can we get a yummy snack?',
  'Rumble-tumble! Ooh, a sweet cupcake or chilly ice cream sounds yum-yum!',
  'Peep-peep, hungry tummy! Wanna drag me a yummy treat?',
];

const BATH_NUDGE_LINES = [
  'Whoopsie, I got a tiny bit messy! Wanna make splishy bubbles?',
  'Poof-poof, dusty paws! Let us have a splishy-splashy bubble bath!',
  'Hehe, tiny mud smudge! Wanna scrub and pop shiny bubbles with me?',
];

let replyTurnCounter = 0;

function pickRotating<T>(list: readonly T[], offset = 0): T {
  const idx = (replyTurnCounter + offset) % list.length;
  replyTurnCounter += 1;
  return list[idx];
}

/**
 * Generates an instant, whimsical, 100% local toddler-friendly spoken reply with zero API calls.
 */
export function generateLocalReply(
  rawSpoken: string,
  petName: string,
  meters: CareMeters
): LocalVoiceReply {
  const text = rawSpoken.toLowerCase().trim();

  if (/\b(hi|hello|hey|morning|pip|good\s*morning|peek)\b/.test(text)) {
    return {
      text: pickRotating(GREETING_REPLIES),
      emotion: 'excited',
      cue: 'wave',
    };
  }

  if (/\b(eat|food|snack|hungry|yummy|cupcake|waffle|apple|milk|ice\s*cream|nom)\b/.test(text)) {
    return {
      text: pickRotating(HUNGRY_REPLIES),
      emotion: 'hungry',
      cue: 'eat',
      suggestedMode: 'feed',
    };
  }

  if (/\b(bath|wash|bubble|soap|water|clean|duck|splash|dirty|wand)\b/.test(text)) {
    return {
      text: pickRotating(BATH_REPLIES),
      emotion: 'excited',
      cue: 'wash',
      suggestedMode: 'bath',
    };
  }

  if (/\b(tickle|boop|nose|belly|tummy|ear|paws|feet|laugh|giggle|haha|hehe)\b/.test(text)) {
    return {
      text: pickRotating(TICKLE_REPLIES),
      emotion: 'silly',
      cue: 'giggle',
      suggestedMode: 'tickle',
    };
  }

  if (/\b(play|ball|toy|hat|crown|bow|shape|star|heart|game|dance|jump|wing|wand|music)\b/.test(text)) {
    return {
      text: pickRotating(PLAY_REPLIES),
      emotion: 'excited',
      cue: 'play',
      suggestedMode: 'play',
    };
  }

  if (/\b(love|cute|hug|kiss|sweet|best|friend|good\s*boy|good\s*girl)\b/.test(text)) {
    return {
      text: pickRotating(LOVE_REPLIES),
      emotion: 'happy',
      cue: 'purr',
    };
  }

  if (/\b(silly|funny|joke|poop|boing|crazy|goofy|woohoo|yay|toot)\b/.test(text)) {
    return {
      text: pickRotating(SILLY_REPLIES),
      emotion: 'silly',
      cue: 'ear_flop',
    };
  }

  if (/\b(dog|cat|duck|cow|lion|roar|meow|woof|quack|moo|dino|butterfly)\b/.test(text)) {
    return {
      text: pickRotating(ANIMAL_REPLIES),
      emotion: 'silly',
      cue: 'jump_happy',
    };
  }

  // Gentle meter-aware nudges if a care need is low
  if (meters.hunger < 30) {
    return {
      text: `Uh oh, ${petName}'s tummy went rumble-grumble! Can we get a yummy snack?`,
      emotion: 'hungry',
      cue: 'eat',
      suggestedMode: 'feed',
    };
  }

  if (meters.hygiene < 30) {
    return {
      text: 'Whoopsie, I got a tiny bit messy! Wanna make splishy bubbles?',
      emotion: 'silly',
      cue: 'wash',
      suggestedMode: 'bath',
    };
  }

  return {
    text: pickRotating(GENERAL_REPLIES),
    emotion: 'happy',
    cue: 'jump_happy',
  };
}

export function getTickleReaction(spot: TickleSpotId): {
  spoken: string;
  emotion: PetEmotion;
  cue: CompanionCue;
  coins: number;
} {
  switch (spot) {
    case 'belly':
      return {
        spoken: 'Hee-hee, my belly is doing the wiggle-jiggles!',
        emotion: 'silly',
        cue: 'giggle',
        coins: 5,
      };
    case 'ears':
      return {
        spoken: 'Boing-a-boing! Floppy-woppy ears!',
        emotion: 'excited',
        cue: 'ear_flop',
        coins: 5,
      };
    case 'nose':
      return {
        spoken: 'Boop-a-doop! Ah-choo!',
        emotion: 'silly',
        cue: 'nose_boop',
        coins: 5,
      };
    case 'paws':
      return {
        spoken: 'Tippy-tappy dancey feet!',
        emotion: 'excited',
        cue: 'paw_dance',
        coins: 5,
      };
    case 'head':
      return {
        spoken: 'Purr-purr! Cozy-wozy head pats!',
        emotion: 'happy',
        cue: 'purr',
        coins: 5,
      };
  }
}

export function getTickleComboLine(comboNumber: number): string {
  return TICKLE_COMBO_LINES[comboNumber % TICKLE_COMBO_LINES.length];
}

export function getFeedReaction(foodName: string): string {
  const lower = foodName.toLowerCase();
  if (lower.includes('ice cream')) return 'Brrr, chilly yummy! Rainbow brain-freeze wiggle!';
  if (lower.includes('cupcake')) return 'Yum-yum-yummy in my tummy! Sweetest cupcake!';
  if (lower.includes('waffle')) return 'Crunch-munch honey waffle! So yummy!';
  if (lower.includes('apple')) return 'Snap-crunch! Juicy-woocy crisp apple!';
  if (lower.includes('milk')) return 'Slurp-slurp, ah! Cozy warm milk!';
  return `Yum-yum-yummy in my tummy! That ${foodName} was magic!`;
}

export function getDressUpReaction(itemName: string): string {
  const lower = itemName.toLowerCase();
  if (lower.includes('wing')) return 'Flutter-flutter! Look at my sparkly butterfly wings!';
  if (lower.includes('wand')) return 'Bibbidi-boop! Magic star wand sparkles!';
  if (lower.includes('party')) return 'Toot-toot! Silly party hat time!';
  if (lower.includes('crown')) return 'Ooh-la-la! Sparkly royal crown!';
  if (lower.includes('bow')) return 'Aww, look at my bouncy-cute bow!';
  if (lower.includes('shades') || lower.includes('sunglass')) {
    return 'Super-duper cool sunny shades!';
  }
  return `Yippee! I love my sparkly ${itemName}!`;
}

export function getDancePartyReaction(pad: DancePadId): {
  spoken: string;
  cue: CompanionCue;
  emotion: PetEmotion;
} {
  switch (pad) {
    case 'twirl':
      return {
        spoken: 'Wheee! Spinny-winny twirl dance!',
        cue: 'dance_twirl',
        emotion: 'excited',
      };
    case 'hop':
      return {
        spoken: 'Boing-boing-hop! Bouncy star jump!',
        cue: 'dance_hop',
        emotion: 'excited',
      };
    case 'toot':
      return {
        spoken: 'Toot-a-loot! Silly party horn confetti!',
        cue: 'dance_toot',
        emotion: 'silly',
      };
  }
}

export function pickRandomNudgeIntervalMs(
  minMs: number,
  maxMs: number,
  rng: () => number = Math.random
): number {
  const clamped = Math.max(0, Math.min(1, rng()));
  return Math.round(minMs + clamped * (maxMs - minMs));
}

export interface GentleNudgeCheckInput {
  now: number;
  lastFedAt: number;
  lastBathedAt: number;
  lastNudgeAt: number;
  feedIntervalMs: number;
  bathIntervalMs: number;
  isIdle: boolean;
  activeNudge: GentleNudgeKind | null;
}

/**
 * Pure check deciding whether a gentle Hungry or Bath nudge should trigger right now.
 * Enforces idle safety and at least a 35s cooldown between any two nudges.
 */
export function evaluateGentleNudge(
  input: GentleNudgeCheckInput
): GentleNudgeKind | null {
  if (!input.isIdle || input.activeNudge !== null) return null;
  if (input.lastNudgeAt > 0 && input.now - input.lastNudgeAt < NUDGE_COOLDOWN_MS) {
    return null;
  }

  const fedElapsed = input.now - input.lastFedAt;
  const bathElapsed = input.now - input.lastBathedAt;
  const hungryDue = fedElapsed >= input.feedIntervalMs;
  const bathDue = bathElapsed >= input.bathIntervalMs;

  if (hungryDue && bathDue) {
    return fedElapsed - input.feedIntervalMs >= bathElapsed - input.bathIntervalMs
      ? 'hungry'
      : 'bath';
  }
  if (hungryDue) return 'hungry';
  if (bathDue) return 'bath';
  return null;
}

export function getGentleNudgeLine(kind: GentleNudgeKind): string {
  return kind === 'hungry'
    ? pickRotating(HUNGRY_NUDGE_LINES)
    : pickRotating(BATH_NUDGE_LINES);
}

/**
 * Picks the warmest, brightest, most expressive English SpeechSynthesisVoice available.
 * Prefers Google US English, Samantha, Aria, Karen, and natural female voices.
 */
export function selectBestWarmEnglishVoice(
  voices: readonly SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;
  const english = voices.filter((v) =>
    v.lang.toLowerCase().startsWith('en')
  );
  const pool = english.length > 0 ? english : voices;

  const preferredPatterns = [
    /google us english/i,
    /samantha/i,
    /aria/i,
    /karen/i,
    /jenny/i,
    /moira/i,
    /tessa/i,
    /natural/i,
    /enhanced/i,
    /female/i,
  ];

  for (const pattern of preferredPatterns) {
    const match = pool.find((v) => pattern.test(v.name));
    if (match) return match;
  }

  return pool.find((v) => v.default) ?? pool[0] ?? null;
}

/**
 * Estimates a safe watchdog timeout (ms) in case a mobile browser skips utterance.onend.
 */
export function estimateSpeechWatchdogMs(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.min(9500, Math.max(1800, words * 490 + 1100));
}
