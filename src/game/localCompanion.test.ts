import test from 'node:test';
import assert from 'node:assert/strict';
import {
  estimateSpeechWatchdogMs,
  evaluateGentleNudge,
  generateLocalReply,
  getDancePartyReaction,
  getDressUpReaction,
  getFeedReaction,
  getGentleNudgeLine,
  getTickleComboLine,
  getTickleReaction,
  NUDGE_BATH_MAX_MS,
  NUDGE_BATH_MIN_MS,
  NUDGE_COOLDOWN_MS,
  NUDGE_FEED_MAX_MS,
  NUDGE_FEED_MIN_MS,
  pickRandomNudgeIntervalMs,
  selectBestWarmEnglishVoice,
} from './localCompanion.ts';

const healthyMeters = { hunger: 80, happiness: 80, energy: 80, hygiene: 80 };

test('generateLocalReply responds to food, bath, tickle, and play keywords locally', () => {
  const food = generateLocalReply('I want to feed you a cupcake', 'Pip', healthyMeters);
  assert.equal(food.suggestedMode, 'feed');
  assert.equal(food.cue, 'eat');

  const bath = generateLocalReply('Time for a bubble bath', 'Pip', healthyMeters);
  assert.equal(bath.suggestedMode, 'bath');
  assert.equal(bath.cue, 'wash');

  const tickle = generateLocalReply('Tickle your tummy!', 'Pip', healthyMeters);
  assert.equal(tickle.suggestedMode, 'tickle');
  assert.equal(tickle.cue, 'giggle');

  const play = generateLocalReply('Let us play with the bouncy ball', 'Pip', healthyMeters);
  assert.equal(play.suggestedMode, 'play');
  assert.equal(play.cue, 'play');
});

test('generateLocalReply gently nudges when hunger or hygiene is below 30', () => {
  const hungry = generateLocalReply('look at the sky', 'Pip', {
    ...healthyMeters,
    hunger: 18,
  });
  assert.equal(hungry.suggestedMode, 'feed');
  assert.equal(hungry.emotion, 'hungry');

  const dirty = generateLocalReply('look at the clouds', 'Pip', {
    ...healthyMeters,
    hygiene: 20,
  });
  assert.equal(dirty.suggestedMode, 'bath');
});

test('getTickleReaction returns distinct whimsical lines, cues, and +5 coins for all 5 funny spots', () => {
  assert.ok(getTickleReaction('belly').spoken.toLowerCase().includes('wiggle-jiggles'));
  assert.ok(getTickleReaction('ears').spoken.toLowerCase().includes('boing'));
  assert.ok(getTickleReaction('nose').spoken.toLowerCase().includes('boop-a-doop'));
  assert.ok(getTickleReaction('paws').spoken.toLowerCase().includes('dancey'));
  assert.equal(getTickleReaction('head').cue, 'purr');
  assert.equal(getTickleReaction('belly').coins, 5);
  assert.ok(getTickleComboLine(1).length > 10);
});

test('getFeedReaction, getDressUpReaction, Dance Party, voice selection, and watchdog work cleanly', () => {
  assert.ok(getFeedReaction('Cupcake').toLowerCase().includes('cupcake'));
  assert.ok(getFeedReaction('Warm Milk').toLowerCase().includes('milk'));
  assert.ok(getFeedReaction('Rainbow Ice Cream').toLowerCase().includes('chilly yummy'));
  assert.ok(getDressUpReaction('Party Hat').toLowerCase().includes('party'));
  assert.ok(getDressUpReaction('Crown').toLowerCase().includes('crown'));
  assert.ok(getDressUpReaction('Butterfly Wings').toLowerCase().includes('butterfly wings'));
  assert.ok(getDressUpReaction('Magic Star Wand').toLowerCase().includes('wand'));

  assert.equal(getDancePartyReaction('twirl').cue, 'dance_twirl');
  assert.equal(getDancePartyReaction('hop').cue, 'dance_hop');
  assert.equal(getDancePartyReaction('toot').cue, 'dance_toot');

  const mockVoices = [
    { name: 'Boring Robot', lang: 'en-US', default: true },
    { name: 'Samantha', lang: 'en-US', default: false },
    { name: 'Google US English', lang: 'en-US', default: false },
  ] as unknown as SpeechSynthesisVoice[];
  assert.equal(selectBestWarmEnglishVoice(mockVoices)?.name, 'Google US English');

  const shortWatchdog = estimateSpeechWatchdogMs('Hi!');
  const longWatchdog = estimateSpeechWatchdogMs('One two three four five six seven eight nine ten eleven twelve');
  assert.ok(shortWatchdog >= 1800 && shortWatchdog <= 9500);
  assert.ok(longWatchdog > shortWatchdog && longWatchdog <= 9500);
});

test('evaluateGentleNudge respects randomized feed/bath intervals, idle check, and 35s cooldown', () => {
  const feedMs = pickRandomNudgeIntervalMs(NUDGE_FEED_MIN_MS, NUDGE_FEED_MAX_MS, () => 0.5);
  const bathMs = pickRandomNudgeIntervalMs(NUDGE_BATH_MIN_MS, NUDGE_BATH_MAX_MS, () => 0.5);
  assert.equal(feedMs, 60_000);
  assert.equal(bathMs, 77_500);

  // Not idle -> never triggers
  assert.equal(
    evaluateGentleNudge({
      now: 120_000,
      lastFedAt: 0,
      lastBathedAt: 0,
      lastNudgeAt: 0,
      feedIntervalMs: feedMs,
      bathIntervalMs: bathMs,
      isIdle: false,
      activeNudge: null,
    }),
    null
  );

  // Within 35s cooldown -> never triggers
  assert.equal(
    evaluateGentleNudge({
      now: 100_000,
      lastFedAt: 0,
      lastBathedAt: 0,
      lastNudgeAt: 100_000 - (NUDGE_COOLDOWN_MS - 1000),
      feedIntervalMs: feedMs,
      bathIntervalMs: bathMs,
      isIdle: true,
      activeNudge: null,
    }),
    null
  );

  // Hungry due first
  assert.equal(
    evaluateGentleNudge({
      now: 65_000,
      lastFedAt: 0,
      lastBathedAt: 20_000,
      lastNudgeAt: 0,
      feedIntervalMs: feedMs,
      bathIntervalMs: bathMs,
      isIdle: true,
      activeNudge: null,
    }),
    'hungry'
  );

  // Bath due when recently fed
  assert.equal(
    evaluateGentleNudge({
      now: 90_000,
      lastFedAt: 80_000,
      lastBathedAt: 0,
      lastNudgeAt: 0,
      feedIntervalMs: feedMs,
      bathIntervalMs: bathMs,
      isIdle: true,
      activeNudge: null,
    }),
    'bath'
  );

  assert.ok(getGentleNudgeLine('hungry').length > 10);
  assert.ok(getGentleNudgeLine('bath').length > 10);
});
