import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSaveState, migratePetSaveState } from './petEngine';
import {
  BEDTIME_STORAGE_KEY,
  DEV_BONUS_COINS,
  PARENT_SETTINGS_HOLD_MS,
  PET_SAVE_STORAGE_KEY,
  addBonusCoinsToState,
  cancelPressHold,
  createIdlePressHold,
  evaluatePressHold,
  exitDocumentFullscreen,
  getBedtimeActivityReaction,
  getFullscreenElement,
  getPetStageClearance,
  getTimeOfDayActivities,
  getToyTapBackReaction,
  grantBonusCoinsAndPersist,
  isFullscreenSupported,
  loadBedtimeMode,
  requestDocumentFullscreen,
  resolveRoomScene,
  saveBedtimeMode,
  startPressHold,
  toggleBedtimeMode,
  updateSmartAiSettingsAndPersist,
} from './phase6Helpers';

function createMockStorage() {
  const map = new Map<string, string>();
  return {
    map,
    getItem(key: string) {
      return map.has(key) ? (map.get(key) ?? null) : null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

test('5,000 ms parent hold tracks progress, cancels immediately before 5s, and triggers once at >= 5,000 ms', () => {
  assert.equal(PARENT_SETTINGS_HOLD_MS, 5000);

  const idle = createIdlePressHold();
  assert.equal(evaluatePressHold(idle, 1000).shouldTrigger, false);

  // Start hold at t = 1000
  const started = startPressHold(1000);
  const mid = evaluatePressHold(started, 3500);
  assert.equal(mid.progress, 0.5);
  assert.equal(mid.shouldTrigger, false);

  const almost = evaluatePressHold(started, 5999);
  assert.ok(almost.progress > 0.99 && almost.progress < 1);
  assert.equal(almost.shouldTrigger, false);

  // Canceling on pointerUp/Leave/Cancel resets cleanly and never triggers
  const canceled = cancelPressHold();
  assert.equal(canceled.active, false);
  assert.equal(canceled.startedAt, null);
  const afterCancel = evaluatePressHold(canceled, 9000);
  assert.equal(afterCancel.progress, 0);
  assert.equal(afterCancel.shouldTrigger, false);

  // Completing >= 5,000 ms triggers exactly once
  const done = evaluatePressHold(started, 6000);
  assert.equal(done.progress, 1);
  assert.equal(done.shouldTrigger, true);
  assert.equal(done.nextState.active, false);
  assert.equal(done.nextState.completed, true);

  const replay = evaluatePressHold(done.nextState, 7000);
  assert.equal(replay.shouldTrigger, false);
});

test('+100 Coins helper updates balance and persists under evie_pip_virtual_pet_save_v1', () => {
  assert.equal(DEV_BONUS_COINS, 100);
  assert.equal(PET_SAVE_STORAGE_KEY, 'evie_pip_virtual_pet_save_v1');

  const initial = {
    ...createInitialSaveState(1000),
    coins: 45,
    unlockedPetIds: ['pip', 'mochi'],
    activePetId: 'mochi',
  };

  const added = addBonusCoinsToState(initial, 100, 2000);
  assert.equal(added.coins, 145);
  assert.equal(added.activePetId, 'mochi');
  assert.deepEqual(added.unlockedPetIds, ['pip', 'mochi']);

  const storage = createMockStorage();
  const { nextState, persisted } = grantBonusCoinsAndPersist(
    initial,
    DEV_BONUS_COINS,
    storage,
    3000
  );
  assert.equal(persisted, true);
  assert.equal(nextState.coins, 145);

  const raw = storage.getItem('evie_pip_virtual_pet_save_v1');
  assert.ok(raw, 'Expected save payload to be written to evie_pip_virtual_pet_save_v1');
  const roundTripped = migratePetSaveState(JSON.parse(raw));
  assert.equal(roundTripped.coins, 145);
  assert.equal(roundTripped.activePetId, 'mochi');

  // Safe fallback if storage throws
  const brokenStorage = {
    setItem() {
      throw new Error('QuotaExceededError');
    },
  };
  const failedPersist = grantBonusCoinsAndPersist(initial, 100, brokenStorage, 4000);
  assert.equal(failedPersist.nextState.coins, 145);
  assert.equal(failedPersist.persisted, false);
});

test('Bedtime Wind-Down mode toggles cleanly, resolves night room, and persists safely', () => {
  assert.equal(toggleBedtimeMode(false), true);
  assert.equal(toggleBedtimeMode(true), false);

  assert.equal(resolveRoomScene('feed', false), 'kitchen');
  assert.equal(resolveRoomScene('bath', false), 'bath');
  assert.equal(resolveRoomScene('tickle', false), 'living');
  assert.equal(resolveRoomScene('play', false), 'living');

  assert.equal(resolveRoomScene('feed', true), 'night');
  assert.equal(resolveRoomScene('bath', true), 'night');
  assert.equal(resolveRoomScene('play', true), 'night');

  const storage = createMockStorage();
  assert.equal(loadBedtimeMode(storage), false);
  assert.equal(saveBedtimeMode(true, storage), true);
  assert.equal(storage.getItem(BEDTIME_STORAGE_KEY), 'true');
  assert.equal(loadBedtimeMode(storage), true);
  assert.equal(saveBedtimeMode(false, storage), true);
  assert.equal(loadBedtimeMode(storage), false);
});

test('Tap-Back toy reactions return boing for bouncy ball, hug/hearts for plushie, and chime for ring toss', () => {
  const ball = getToyTapBackReaction('bouncy_ball', 'bounce');
  assert.equal(ball.sfx, 'boing');
  assert.equal(ball.cue, 'dance_hop');
  assert.equal(ball.particleBurst, 'sparkle');

  const plushie = getToyTapBackReaction('soft_plushie', 'cuddle');
  assert.equal(plushie.sfx, 'purr_squeak');
  assert.equal(plushie.cue, 'purr');
  assert.equal(plushie.particleBurst, 'heart');

  const ring = getToyTapBackReaction('ring_toss', 'toss');
  assert.equal(ring.sfx, 'chime');
  assert.equal(ring.cue, 'ear_flop');
  assert.equal(ring.particleBurst, 'confetti');
});

test('Fullscreen helpers degrade gracefully and Parent settings persist under evie_pip_virtual_pet_save_v1', async () => {
  assert.equal(isFullscreenSupported(null), false);
  assert.equal(getFullscreenElement(null), null);
  assert.equal(await requestDocumentFullscreen(null), false);
  assert.equal(await exitDocumentFullscreen(null), false);

  const storage = createMockStorage();
  const init = createInitialSaveState(1000);
  const { nextState, persisted } = updateSmartAiSettingsAndPersist(
    init,
    {
      aiBrainTier: 'flash',
      dailyAiCallCap: 25,
      fullscreenLockEnabled: false,
      maxVolumeCap: 0.65,
      careNudgeFrequency: 'off',
    },
    storage,
    2000
  );
  assert.equal(persisted, true);
  assert.equal(nextState.fullscreenLockEnabled, false);
  assert.equal(nextState.maxVolumeCap, 0.65);
  assert.equal(nextState.careNudgeFrequency, 'off');

  const raw = storage.getItem(PET_SAVE_STORAGE_KEY);
  assert.ok(raw);
  const loaded = migratePetSaveState(JSON.parse(raw));
  assert.equal(loaded.fullscreenLockEnabled, false);
  assert.equal(loaded.maxVolumeCap, 0.65);
  assert.equal(loaded.careNudgeFrequency, 'off');
  assert.equal(loaded.dailyAiCallCap, 25);
});

test('Time-of-day activity switch surfaces distinct Daytime modes vs Nighttime bedtime activities', () => {
  const day = getTimeOfDayActivities(false);
  assert.equal(day.phase, 'day');
  assert.deepEqual(day.daytimeModes, ['feed', 'bath', 'tickle', 'play']);
  assert.equal(day.bedtimeActivities.length, 0);

  const night = getTimeOfDayActivities(true);
  assert.equal(night.phase, 'night');
  assert.equal(night.daytimeModes.length, 0);
  assert.deepEqual(
    night.bedtimeActivities.map((a) => a.id),
    ['cozy_lullaby', 'star_glow', 'bedtime_story']
  );

  const lullaby = getBedtimeActivityReaction('cozy_lullaby');
  assert.equal(lullaby.sfx, 'lullaby');
  assert.equal(lullaby.emotion, 'sleepy');

  const stars = getBedtimeActivityReaction('star_glow');
  assert.equal(stars.sfx, 'sparkle');
  assert.equal(stars.cue, 'rainbow_celebrate');

  const story = getBedtimeActivityReaction('bedtime_story');
  assert.equal(story.sfx, 'purr');
  assert.equal(story.cue, 'purr');
});

test('getPetStageClearance shifts and scales Pip cleanly above open trays vs tray-free Tickle mode', () => {
  const title = getPetStageClearance('title', 'feed', false);
  assert.equal(title.hasTray, false);
  assert.ok(title.stageClassName.includes('translate-y-[14%]'));

  const feedTray = getPetStageClearance('playing', 'feed', false);
  assert.equal(feedTray.hasTray, true);
  assert.ok(feedTray.stageClassName.includes('-translate-y-[11%]'));
  assert.ok(feedTray.stageClassName.includes('scale-[0.92]'));

  const tickleNoTray = getPetStageClearance('playing', 'tickle', false);
  assert.equal(tickleNoTray.hasTray, false);
  assert.ok(tickleNoTray.stageClassName.includes('scale-100'));

  const bedtimeTray = getPetStageClearance('playing', 'tickle', true);
  assert.equal(bedtimeTray.hasTray, true);
  assert.equal(bedtimeTray.anchoredCorner, false);
  assert.ok(bedtimeTray.stageClassName.includes('-translate-y-[11%]'));

  const cleanupAnchor = getPetStageClearance('playing', 'play', false, 'cleanup');
  assert.equal(cleanupAnchor.anchoredCorner, true);
  assert.ok(cleanupAnchor.stageClassName.includes('-translate-x-[34%]'));
  assert.ok(cleanupAnchor.stageClassName.includes('pointer-events-none'));

  const shapesAnchor = getPetStageClearance('playing', 'play', false, 'shapes');
  assert.equal(shapesAnchor.anchoredCorner, true);

  const toysCenter = getPetStageClearance('playing', 'play', false, 'toys');
  assert.equal(toysCenter.anchoredCorner, false);
  assert.ok(toysCenter.stageClassName.includes('translate-x-0'));
});
