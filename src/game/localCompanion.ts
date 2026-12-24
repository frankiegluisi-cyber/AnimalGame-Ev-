import type { CareMeters, CareNudgeFrequency, PetEmotion } from './petEngine';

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

export const NUDGE_FEED_MIN_MS = 120_000;
export const NUDGE_FEED_MAX_MS = 165_000;
export const NUDGE_BATH_MIN_MS = 150_000;
export const NUDGE_BATH_MAX_MS = 195_000;
export const NUDGE_COOLDOWN_MS = 120_000;
export const NUDGE_QUIET_AFTER_SPEECH_MS = 30_000;
export const NUDGE_AUTO_FADE_MS = 7_000;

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
  'Hey, want to grab something to eat?',
  'Ooh, a sweet cupcake or chilly ice cream sounds yummy!',
  'Want to drag me a yummy treat when you are ready?',
];

const BATH_NUDGE_LINES = [
  'Hey, want to splash in some bubbles soon?',
  'Ooh, we could play with shiny bath bubbles!',
  'Want to scrub and pop some bubbles together?',
];

let replyTurnCounter = 0;
const RECENT_LOCAL_REPLY_LIMIT = 4;
const recentLocalReplies: string[] = [];

function recordRecentReply(line: string): string {
  recentLocalReplies.push(line);
  if (recentLocalReplies.length > RECENT_LOCAL_REPLY_LIMIT) {
    recentLocalReplies.shift();
  }
  return line;
}

function pickRotating<T>(list: readonly T[], offset = 0): T {
  const idx = (replyTurnCounter + offset) % list.length;
  replyTurnCounter += 1;
  return list[idx];
}

function pickFreshReply(list: readonly string[], offset = 0): string {
  const len = list.length;
  if (len === 0) return '';
  const start = (replyTurnCounter + offset) % len;
  for (let step = 0; step < len; step += 1) {
    const candidate = list[(start + step) % len];
    if (!recentLocalReplies.includes(candidate)) {
      replyTurnCounter = start + step + 1;
      return recordRecentReply(candidate);
    }
  }
  // All items in a small list were recently used — pick the least-recently-used candidate
  let oldestIdx = start;
  let oldestRank = Number.POSITIVE_INFINITY;
  for (let i = 0; i < len; i += 1) {
    const rank = recentLocalReplies.lastIndexOf(list[i]);
    if (rank < oldestRank) {
      oldestRank = rank;
      oldestIdx = i;
    }
  }
  replyTurnCounter = oldestIdx + 1;
  return recordRecentReply(list[oldestIdx]);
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
      text: pickFreshReply(GREETING_REPLIES),
      emotion: 'excited',
      cue: 'wave',
    };
  }

  if (/\b(eat|food|snack|hungry|yummy|cupcake|waffle|apple|milk|ice\s*cream|nom)\b/.test(text)) {
    return {
      text: pickFreshReply(HUNGRY_REPLIES),
      emotion: 'hungry',
      cue: 'eat',
      suggestedMode: 'feed',
    };
  }

  if (/\b(bath|wash|bubble|soap|water|clean|duck|splash|dirty|wand)\b/.test(text)) {
    return {
      text: pickFreshReply(BATH_REPLIES),
      emotion: 'excited',
      cue: 'wash',
      suggestedMode: 'bath',
    };
  }

  if (/\b(tickle|boop|nose|belly|tummy|ear|paws|feet|laugh|giggle|haha|hehe)\b/.test(text)) {
    return {
      text: pickFreshReply(TICKLE_REPLIES),
      emotion: 'silly',
      cue: 'giggle',
      suggestedMode: 'tickle',
    };
  }

  if (/\b(play|ball|toy|hat|crown|bow|shape|star|heart|game|dance|jump|wing|wand|music)\b/.test(text)) {
    return {
      text: pickFreshReply(PLAY_REPLIES),
      emotion: 'excited',
      cue: 'play',
      suggestedMode: 'play',
    };
  }

  if (/\b(love|cute|hug|kiss|sweet|best|friend|good\s*boy|good\s*girl)\b/.test(text)) {
    return {
      text: pickFreshReply(LOVE_REPLIES),
      emotion: 'happy',
      cue: 'purr',
    };
  }

  if (/\b(silly|funny|joke|poop|boing|crazy|goofy|woohoo|yay|toot)\b/.test(text)) {
    return {
      text: pickFreshReply(SILLY_REPLIES),
      emotion: 'silly',
      cue: 'ear_flop',
    };
  }

  if (/\b(dog|cat|duck|cow|lion|roar|meow|woof|quack|moo|dino|butterfly)\b/.test(text)) {
    return {
      text: pickFreshReply(ANIMAL_REPLIES),
      emotion: 'silly',
      cue: 'jump_happy',
    };
  }

  // Gentle meter-aware nudges if a care need is low
  if (meters.hunger < 30) {
    const hungryPrompt = `Uh oh, ${petName}'s tummy went rumble-grumble! Can we get a yummy snack?`;
    if (!recentLocalReplies.includes(hungryPrompt)) {
      return {
        text: recordRecentReply(hungryPrompt),
        emotion: 'hungry',
        cue: 'eat',
        suggestedMode: 'feed',
      };
    }
  }

  if (meters.hygiene < 30) {
    const bathPrompt = 'Whoopsie, I got a tiny bit messy! Wanna make splishy bubbles?';
    if (!recentLocalReplies.includes(bathPrompt)) {
      return {
        text: recordRecentReply(bathPrompt),
        emotion: 'silly',
        cue: 'wash',
        suggestedMode: 'bath',
      };
    }
  }

  return {
    text: pickFreshReply(GENERAL_REPLIES),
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
        coins: 6,
      };
    case 'ears':
      return {
        spoken: 'Boing-a-boing! Floppy-woppy ears!',
        emotion: 'excited',
        cue: 'ear_flop',
        coins: 6,
      };
    case 'nose':
      return {
        spoken: 'Boop-a-doop! Ah-choo!',
        emotion: 'silly',
        cue: 'nose_boop',
        coins: 6,
      };
    case 'paws':
      return {
        spoken: 'Tippy-tappy dancey feet!',
        emotion: 'excited',
        cue: 'paw_dance',
        coins: 6,
      };
    case 'head':
      return {
        spoken: 'Purr-purr! Cozy-wozy head pats!',
        emotion: 'happy',
        cue: 'purr',
        coins: 6,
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
  lastSpeechOrReplyAt?: number;
  isUserSpeaking?: boolean;
  quietAfterSpeechMs?: number;
  lastNudgeKind?: GentleNudgeKind | null;
  nudgeFrequency?: CareNudgeFrequency;
}

/**
 * Pure check deciding whether a gentle Hungry or Bath nudge should trigger right now.
 * Enforces idle safety, post-speech quiet window, long cooldowns, and Parent Care Nudge Frequency
 * so the pet gives at most 1 gentle suggestion, waits quietly, and never nags back-to-back.
 */
export function evaluateGentleNudge(
  input: GentleNudgeCheckInput
): GentleNudgeKind | null {
  const frequency = input.nudgeFrequency ?? 'normal';
  if (frequency === 'off') {
    return null;
  }

  if (!input.isIdle || input.activeNudge !== null || input.isUserSpeaking) {
    return null;
  }

  const multiplier = frequency === 'rarely' ? 2 : 1;
  const quietMs = (input.quietAfterSpeechMs ?? NUDGE_QUIET_AFTER_SPEECH_MS) * multiplier;
  if (
    typeof input.lastSpeechOrReplyAt === 'number' &&
    input.lastSpeechOrReplyAt > 0 &&
    input.now - input.lastSpeechOrReplyAt < quietMs
  ) {
    return null;
  }

  const cooldownMs = NUDGE_COOLDOWN_MS * multiplier;
  if (input.lastNudgeAt > 0 && input.now - input.lastNudgeAt < cooldownMs) {
    return null;
  }

  const effectiveFeedInterval = input.feedIntervalMs * multiplier;
  const effectiveBathInterval = input.bathIntervalMs * multiplier;
  const fedElapsed = input.now - input.lastFedAt;
  const bathElapsed = input.now - input.lastBathedAt;
  const hungryDue = fedElapsed >= effectiveFeedInterval;
  const bathDue = bathElapsed >= effectiveBathInterval;

  if (hungryDue && bathDue) {
    if (input.lastNudgeKind === 'hungry') return 'bath';
    if (input.lastNudgeKind === 'bath') return 'hungry';
    return fedElapsed - effectiveFeedInterval >= bathElapsed - effectiveBathInterval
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

export type SpeechMood =
  | 'excited'
  | 'celebrate'
  | 'giggle'
  | 'happy'
  | 'playful'
  | 'yummy'
  | 'silly'
  | 'gentle'
  | 'cozy'
  | 'curious';

export interface SpeechProsody {
  pitch: number;
  rate: number;
}

const MODERN_EXPRESSIVE_VOICE_RE =
  /natural|neural|enhanced|premium|aria|jenny|ava|emma|samantha|karen|moira|tessa|libby/i;
const LEGACY_GOOGLE_US_RE = /google us english/i;
const SECONDARY_EN_LOCALES = ['en-gb', 'en-au', 'en-ca'];

/**
 * Picks the warmest, most expressive English SpeechSynthesisVoice available.
 * Ranking order:
 * 1. Modern expressive English voices (en-US first, then en-GB/en-AU/en-CA, then other en-*).
 * 2. Standard en-US (then other en-*) local/system voices.
 * 3. Legacy "Google US English" only as a fallback if none of the above exist.
 */
export function selectBestWarmEnglishVoice(
  voices: readonly SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;

  const normalizeLang = (v: SpeechSynthesisVoice) =>
    (v.lang || '').toLowerCase().replace('_', '-');

  const english = voices.filter((v) => normalizeLang(v).startsWith('en'));
  const pool = english.length > 0 ? english : voices;

  const isEnUs = (v: SpeechSynthesisVoice) => normalizeLang(v).startsWith('en-us');
  const findBySecondaryLocale = (list: readonly SpeechSynthesisVoice[]) => {
    for (const prefix of SECONDARY_EN_LOCALES) {
      const match = list.find((v) => normalizeLang(v).startsWith(prefix));
      if (match) return match;
    }
    return undefined;
  };
  const isModernExpressive = (v: SpeechSynthesisVoice) =>
    MODERN_EXPRESSIVE_VOICE_RE.test(v.name || '');
  const isLegacyGoogleUs = (v: SpeechSynthesisVoice) =>
    LEGACY_GOOGLE_US_RE.test(v.name || '');

  // Tier 1: Modern expressive voices (en-US -> en-GB/en-AU/en-CA -> any English)
  const expressivePool = pool.filter(
    (v) => isModernExpressive(v) && !isLegacyGoogleUs(v)
  );
  if (expressivePool.length > 0) {
    return (
      expressivePool.find(isEnUs) ??
      findBySecondaryLocale(expressivePool) ??
      expressivePool[0]
    );
  }

  // Tier 2: Standard en-US (then other English) local/system voices (excluding legacy Google US)
  const standardPool = pool.filter((v) => !isLegacyGoogleUs(v));
  const enUsStandard = standardPool.filter(isEnUs);
  if (enUsStandard.length > 0) {
    return (
      enUsStandard.find((v) => v.localService === true && v.default) ??
      enUsStandard.find((v) => v.localService === true) ??
      enUsStandard.find((v) => v.default) ??
      enUsStandard[0]
    );
  }

  const otherEnglishLocal = standardPool.filter(
    (v) => normalizeLang(v).startsWith('en') && v.localService !== false
  );
  if (otherEnglishLocal.length > 0) {
    return (
      findBySecondaryLocale(otherEnglishLocal) ??
      otherEnglishLocal.find((v) => v.default) ??
      otherEnglishLocal[0]
    );
  }

  // Tier 3: Legacy Google US English fallback only when Tiers 1 & 2 are unavailable
  const legacyGoogle = pool.find(isLegacyGoogleUs);
  if (legacyGoogle) return legacyGoogle;

  return pool.find((v) => v.default) ?? pool[0] ?? null;
}

/**
 * Computes lively, toddler-friendly pitch & rate prosody from emotion/mood
 * with subtle +/- 0.03 micro-variation so repeated lines never sound robotic.
 */
export function computeExpressiveProsody(
  mood: SpeechMood | PetEmotion = 'happy',
  rng: () => number = Math.random,
  voiceProfile?: { pitchOffset?: number; rateOffset?: number }
): SpeechProsody {
  const jitter = (amplitude: number) => {
    const unit = Math.max(0, Math.min(1, rng())) * 2 - 1; // -1..+1
    return unit * amplitude;
  };
  const round3 = (n: number) => Math.round(n * 1000) / 1000;
  const clamp = (n: number, min: number, max: number) =>
    Math.max(min, Math.min(max, n));
  const pitchOffset = voiceProfile?.pitchOffset ?? 0;
  const rateOffset = voiceProfile?.rateOffset ?? 0;

  let base: SpeechProsody;
  switch (mood) {
    case 'excited':
    case 'celebrate':
    case 'giggle':
      base = {
        pitch: 1.25 + jitter(0.03), // 1.22–1.28
        rate: 1.025 + jitter(0.025), // 1.00–1.05
      };
      break;
    case 'yummy':
    case 'silly':
    case 'hungry':
      base = {
        pitch: 1.2 + jitter(0.03), // 1.17–1.23 (within 1.16–1.24)
        rate: 0.95 + jitter(0.03), // 0.92–0.98
      };
      break;
    case 'gentle':
    case 'cozy':
    case 'curious':
    case 'sleepy':
      base = {
        pitch: 1.075 + jitter(0.025), // 1.05–1.10
        rate: 0.905 + jitter(0.025), // 0.88–0.93
      };
      break;
    case 'happy':
    case 'playful':
    default:
      base = {
        pitch: 1.15 + jitter(0.03), // 1.12–1.18
        rate: 0.975 + jitter(0.025), // 0.95–1.00
      };
      break;
  }

  return {
    pitch: round3(clamp(base.pitch + pitchOffset, 0.94, 1.32)),
    rate: round3(clamp(base.rate + rateOffset, 0.86, 1.08)),
  };
}

/**
 * Breaks long multi-sentence replies naturally on sentence punctuation so browser TTS
 * breathes between sentences, while keeping short replies as one snappy utterance.
 */
export function splitSpeechIntoPhrases(text: string): string[] {
  const cleaned = text.trim();
  if (!cleaned) return [];
  if (cleaned.length <= 68) return [cleaned];

  const sentences = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (sentences.length <= 1) return [cleaned];

  // Merge ultra-short trailing/leading exclamations (< 12 chars) if more than 2 parts
  const chunks: string[] = [];
  for (const sentence of sentences) {
    if (chunks.length > 0 && sentence.length < 12) {
      chunks[chunks.length - 1] = `${chunks[chunks.length - 1]} ${sentence}`;
    } else {
      chunks.push(sentence);
    }
  }
  return chunks;
}

/**
 * Estimates a safe watchdog timeout (ms) in case a mobile browser skips utterance.onend.
 */
export function estimateSpeechWatchdogMs(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.min(9500, Math.max(1800, words * 490 + 1100));
}
