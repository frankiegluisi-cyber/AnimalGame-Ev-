import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialSaveState,
  migratePetSaveState,
  MYSTERY_PET_CATALOG,
} from './petEngine';
import {
  DAILY_BOARD_CHEST_REWARD,
  MINI_EVENT_COOLDOWN_MS,
  claimDailyPlayBoardChest,
  countDailyBoardStars,
  createCoinCooldownThrottler,
  getEconomyPriceSummary,
  getNextUnvisitedHotspot,
  getShopTierBadge,
  getSpeciesThoughtBubble,
  markDailyPlayGoal,
  maybeSpawnMiniEvent,
  resolveDailyPlayBoard,
  shouldAllowAutoHintGuide,
} from './phase2Helpers';

test('getSpeciesThoughtBubble returns distinct icons for all 6 pets and safe sparkle fallback', () => {
  const icons = new Set<string>();
  for (const pet of MYSTERY_PET_CATALOG) {
    const cfg = getSpeciesThoughtBubble(pet.id);
    assert.equal(cfg.petId, pet.id);
    assert.ok(cfg.accentColor.startsWith('#'));
    icons.add(cfg.icon);
  }
  assert.equal(icons.size, 6);

  const fallback = getSpeciesThoughtBubble('mystery_dragon');
  assert.equal(fallback.icon, 'sparkle');
});

test('createCoinCooldownThrottler throttles spam taps without blocking independent buckets or expired windows', () => {
  const throttler = createCoinCooldownThrottler();
  // First grant succeeds
  assert.equal(throttler.claimCoins('room_prop', 3, 1000, 'lamp'), 3);
  // Rapid repeat within 3.5s returns 0
  assert.equal(throttler.claimCoins('room_prop', 3, 2500, 'lamp'), 0);
  // Independent prop works immediately
  assert.equal(throttler.claimCoins('room_prop', 3, 2500, 'fishbowl'), 3);
  // After cooldown passes, same prop grants again
  assert.equal(throttler.claimCoins('room_prop', 3, 4600, 'lamp'), 3);

  throttler.reset();
  assert.equal(throttler.claimCoins('room_prop', 3, 4700, 'lamp'), 3);
});

test('getEconomyPriceSummary maintains a clean 3-tier progression curve (Quick Wins < Mid-Tier < Dream Unlocks)', () => {
  const summary = getEconomyPriceSummary();
  assert.ok(summary.quickWins.length >= 3, 'Should have at least 3 Quick Win items');
  assert.ok(summary.midTier.length >= 4, 'Should have Mid-Tier goals');
  assert.ok(summary.dreamUnlocks.length >= 3, 'Should have Special Dream Unlocks');

  const maxQuick = Math.max(...summary.quickWins.map((i) => i.cost));
  const minMid = Math.min(...summary.midTier.map((i) => i.cost));
  const maxMid = Math.max(...summary.midTier.map((i) => i.cost));
  const minDream = Math.min(...summary.dreamUnlocks.map((i) => i.cost));

  assert.ok(maxQuick <= 55, `Quick Wins max (${maxQuick}) should be <= 55`);
  assert.ok(minMid > maxQuick, 'Mid-Tier should cost more than Quick Wins');
  assert.ok(minDream > maxMid, 'Dream Unlocks should cost more than Mid-Tier');
  assert.equal(getShopTierBadge('quick_win').label, 'Quick Fun');
});

test('shouldAllowAutoHintGuide strictly respects careNudgeFrequency (off/rarely/normal)', () => {
  assert.equal(shouldAllowAutoHintGuide('off', 500_000, 0), false);
  assert.equal(shouldAllowAutoHintGuide('normal', 100_000, 0), true);
  assert.equal(shouldAllowAutoHintGuide('normal', 110_000, 100_000), false);
  assert.equal(shouldAllowAutoHintGuide('normal', 135_000, 100_000), true);
  assert.equal(shouldAllowAutoHintGuide('rarely', 150_000, 100_000), false);
  assert.equal(shouldAllowAutoHintGuide('rarely', 200_000, 100_000), true);

  assert.equal(
    getNextUnvisitedHotspot(['a', 'b', 'c'], new Set(['a'])),
    'b'
  );
  assert.equal(
    getNextUnvisitedHotspot(['a', 'b'], new Set(['a', 'b'])),
    null
  );
});

test('Daily 3-Star Play Board tracks feed/play/chat goals, awards chest once/day, and migrates safely', () => {
  const day1 = '2026-12-24';
  const day2 = '2026-12-25';
  let state = createInitialSaveState(new Date(2026, 11, 24, 10, 0, 0).getTime());

  // Cannot claim chest before 3 stars
  assert.equal(claimDailyPlayBoardChest(state, day1).claimed, false);

  const g1 = markDailyPlayGoal(state, 'feed', day1);
  assert.equal(g1.newlyCompletedGoal, true);
  assert.equal(g1.readyToClaimChest, false);
  state = g1.state;

  // Marking feed again is a no-op
  assert.equal(markDailyPlayGoal(state, 'feed', day1).newlyCompletedGoal, false);

  const g2 = markDailyPlayGoal(state, 'play', day1);
  assert.equal(g2.readyToClaimChest, false);
  state = g2.state;

  const g3 = markDailyPlayGoal(state, 'chat', day1);
  assert.equal(g3.newlyCompletedGoal, true);
  assert.equal(g3.readyToClaimChest, true);
  state = g3.state;
  assert.equal(countDailyBoardStars(resolveDailyPlayBoard(state.dailyPlayBoard, day1)), 3);

  const chest = claimDailyPlayBoardChest(state, day1);
  assert.equal(chest.claimed, true);
  assert.equal(chest.coinsAwarded, DAILY_BOARD_CHEST_REWARD);
  assert.equal(chest.state.coins, state.coins + DAILY_BOARD_CHEST_REWARD);

  // Double-claim blocked same day
  assert.equal(claimDailyPlayBoardChest(chest.state, day1).claimed, false);

  // Migration preserves same-day progress and resets next day
  const sameDayMigrated = migratePetSaveState(
    chest.state,
    new Date(2026, 11, 24, 15, 0, 0).getTime()
  );
  assert.equal(sameDayMigrated.dailyPlayBoard?.chestClaimed, true);

  const nextDayBoard = resolveDailyPlayBoard(sameDayMigrated.dailyPlayBoard, day2);
  assert.equal(countDailyBoardStars(nextDayBoard), 0);
  assert.equal(nextDayBoard.chestClaimed, false);
});

test('maybeSpawnMiniEvent respects bedtime, modals, cooldowns, and picks a different visiting friend for playdate', () => {
  // Blocked during bedtime or modal
  assert.equal(
    maybeSpawnMiniEvent({
      nowMs: 100_000,
      lastEventEndedAtMs: 0,
      activeEvent: null,
      bedtimeMode: true,
      isModalOpen: false,
      isHatching: false,
      activePetId: 'pip',
      lastEventKind: null,
    }),
    null
  );

  // Blocked within cooldown
  assert.equal(
    maybeSpawnMiniEvent({
      nowMs: 100_000,
      lastEventEndedAtMs: 100_000 - MINI_EVENT_COOLDOWN_MS + 5000,
      activeEvent: null,
      bedtimeMode: false,
      isModalOpen: false,
      isHatching: false,
      activePetId: 'pip',
      lastEventKind: null,
    }),
    null
  );

  // Spawns playdate with a visitor pet different from activePetId
  const playdate = maybeSpawnMiniEvent({
    nowMs: 200_000,
    lastEventEndedAtMs: 0,
    activeEvent: null,
    bedtimeMode: false,
    isModalOpen: false,
    isHatching: false,
    activePetId: 'pip',
    lastEventKind: 'peekaboo',
    rng: () => 0.9,
  });
  assert.ok(playdate);
  assert.equal(playdate.kind, 'playdate_wave');
  assert.ok(playdate.visitorPetId && playdate.visitorPetId !== 'pip');
});
