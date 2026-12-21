import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeExpressiveProsody,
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
  splitSpeechIntoPhrases,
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
    { name: 'Boring Robot', lang: 'en-US', default: true, localService: true },
    { name: 'Samantha', lang: 'en-US', default: false, localService: true },
    { name: 'Google US English', lang: 'en-US', default: false, localService: false },
  ] as unknown as SpeechSynthesisVoice[];
  assert.equal(selectBestWarmEnglishVoice(mockVoices)?.name, 'Samantha');

  const shortWatchdog = estimateSpeechWatchdogMs('Hi!');
  const longWatchdog = estimateSpeechWatchdogMs('One two three four five six seven eight nine ten eleven twelve');
  assert.ok(shortWatchdog >= 1800 && shortWatchdog <= 9500);
  assert.ok(longWatchdog > shortWatchdog && longWatchdog <= 9500);
});

test('selectBestWarmEnglishVoice ranks modern expressive voices over legacy Google US English and handles empty arrays', () => {
  // Empty array safety
  assert.equal(selectBestWarmEnglishVoice([]), null);

  // Modern expressive en-US beats en-GB expressive and legacy Google US English
  const expressiveVoices = [
    { name: 'Google US English', lang: 'en-US', default: true, localService: false },
    { name: 'Microsoft Libby Online (Natural)', lang: 'en-GB', default: false, localService: false },
    { name: 'Microsoft Aria Online (Natural)', lang: 'en-US', default: false, localService: false },
  ] as unknown as SpeechSynthesisVoice[];
  assert.equal(
    selectBestWarmEnglishVoice(expressiveVoices)?.name,
    'Microsoft Aria Online (Natural)'
  );

  // Modern en-GB / en-AU expressive beats standard en-US and legacy Google US English
  const secondaryExpressive = [
    { name: 'Google US English', lang: 'en-US', default: false, localService: false },
    { name: 'Alex', lang: 'en-US', default: true, localService: true },
    { name: 'Karen (Enhanced)', lang: 'en-AU', default: false, localService: true },
  ] as unknown as SpeechSynthesisVoice[];
  assert.equal(
    selectBestWarmEnglishVoice(secondaryExpressive)?.name,
    'Karen (Enhanced)'
  );

  // Standard en-US local/system voice beats legacy Google US English when no expressive voices exist
  const standardVsLegacy = [
    { name: 'Google US English', lang: 'en-US', default: false, localService: false },
    { name: 'System Voice', lang: 'en-US', default: true, localService: true },
  ] as unknown as SpeechSynthesisVoice[];
  assert.equal(selectBestWarmEnglishVoice(standardVsLegacy)?.name, 'System Voice');

  // Legacy Google US English is still used when nothing better exists
  const legacyOnly = [
    { name: 'Google US English', lang: 'en-US', default: true, localService: false },
  ] as unknown as SpeechSynthesisVoice[];
  assert.equal(selectBestWarmEnglishVoice(legacyOnly)?.name, 'Google US English');
});

test('computeExpressiveProsody maps emotions into target ranges with micro-variation and splitSpeechIntoPhrases chunks long lines', () => {
  const excitedLow = computeExpressiveProsody('excited', () => 0);
  const excitedHigh = computeExpressiveProsody('celebrate', () => 1);
  assert.ok(excitedLow.pitch >= 1.22 && excitedHigh.pitch <= 1.28);
  assert.ok(excitedLow.rate >= 1.0 && excitedHigh.rate <= 1.05);
  assert.notEqual(excitedLow.pitch, excitedHigh.pitch);

  const happyMid = computeExpressiveProsody('happy', () => 0.5);
  assert.ok(happyMid.pitch >= 1.12 && happyMid.pitch <= 1.18);
  assert.ok(happyMid.rate >= 0.95 && happyMid.rate <= 1.0);

  const sillyMid = computeExpressiveProsody('silly', () => 0.5);
  assert.ok(sillyMid.pitch >= 1.16 && sillyMid.pitch <= 1.24);
  assert.ok(sillyMid.rate >= 0.92 && sillyMid.rate <= 0.98);

  const gentleMid = computeExpressiveProsody('gentle', () => 0.5);
  assert.ok(gentleMid.pitch >= 1.05 && gentleMid.pitch <= 1.1);
  assert.ok(gentleMid.rate >= 0.88 && gentleMid.rate <= 0.93);

  assert.deepEqual(splitSpeechIntoPhrases('Boop-a-doop!'), ['Boop-a-doop!']);
  const longParts = splitSpeechIntoPhrases(
    'Rainbow giggle-splosion! Hee-hee-hee, you are the absolute best tickle superstar ever! Let us play!'
  );
  assert.ok(longParts.length >= 2);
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
