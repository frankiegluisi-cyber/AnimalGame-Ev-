import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FUN_SHOP_CATALOG,
  MYSTERY_PET_CATALOG,
  ROOM_THEME_CATALOG,
} from './petEngine';
import {
  GOLD_HINT_FADE_START_MS,
  GOLD_HINT_TOTAL_MS,
  computeToyReturnLanding,
  computeToyTossArcPoint,
  createActionDedupGuard,
  getFavoriteCravingSpeechLine,
  getSpeciesFavoriteCraving,
  hasAnyAffordableShopItem,
  isFlickTowardTarget,
  isQuickTapGesture,
  isValidSpeciesCraving,
  resolveShopGuideTarget,
} from './update1Helpers';

test('isQuickTapGesture distinguishes quick taps from drags and long presses', () => {
  assert.equal(isQuickTapGesture(100, 100, 104, 103, 120), true);
  assert.equal(isQuickTapGesture(100, 100, 116, 100, 380), true);
  assert.equal(isQuickTapGesture(100, 100, 130, 100, 120), false);
  assert.equal(isQuickTapGesture(100, 100, 102, 102, 500), false);
});

test('isFlickTowardTarget recognizes quick flicks aimed toward pet and ignores away/slow moves', () => {
  const petTarget = { x: 500, y: 260 };
  // Quick upward flick toward pet
  assert.equal(
    isFlickTowardTarget({ x: 480, y: 520 }, { x: 492, y: 450 }, 160, petTarget),
    true
  );
  // Dragging downward away from pet
  assert.equal(
    isFlickTowardTarget({ x: 480, y: 520 }, { x: 480, y: 600 }, 160, petTarget),
    false
  );
  // Too slow
  assert.equal(
    isFlickTowardTarget({ x: 480, y: 520 }, { x: 492, y: 450 }, 800, petTarget),
    false
  );
});

test('createActionDedupGuard prevents double-firing rewards within cooldown window', () => {
  const guard = createActionDedupGuard(280);
  assert.equal(guard.tryAcquire('feed:berry_cupcake', 1000), true);
  assert.equal(guard.tryAcquire('feed:berry_cupcake', 1120), false);
  assert.equal(guard.tryAcquire('feed:berry_cupcake', 1279), false);
  assert.equal(guard.tryAcquire('feed:berry_cupcake', 1280), true);
  // Independent keys do not block each other
  assert.equal(guard.tryAcquire('toy:bouncy_ball', 1290), true);
  guard.reset();
  assert.equal(guard.tryAcquire('feed:berry_cupcake', 1295), true);
});

test('getSpeciesFavoriteCraving strictly returns species favorite food for every pet', () => {
  const allPetIds = MYSTERY_PET_CATALOG.map((p) => p.id);
  for (const petId of allPetIds) {
    for (const r of [0, 0.25, 0.5, 0.99]) {
      const craving = getSpeciesFavoriteCraving(petId, () => r);
      assert.equal(
        isValidSpeciesCraving(petId, craving.id),
        true,
        `${petId} craving ${craving.id} must be a species favorite`
      );
      const line = getFavoriteCravingSpeechLine('Pip', craving, () => r);
      assert.ok(
        line.includes(craving.name),
        `Craving speech "${line}" must mention ${craving.name}`
      );
    }
  }
});

test('computeToyTossArcPoint traces a smooth elevated parabolic arc and safe landing', () => {
  const start = { x: 400, y: 600 };
  const end = { x: 520, y: 300 };
  const p0 = computeToyTossArcPoint(start, end, 0, 120);
  const pMid = computeToyTossArcPoint(start, end, 0.5, 120);
  const p1 = computeToyTossArcPoint(start, end, 1, 120);

  assert.equal(Math.round(p0.x), 400);
  assert.equal(Math.round(p0.y), 600);
  assert.equal(Math.round(p1.x), 520);
  assert.equal(Math.round(p1.y), 300);
  // Midpoint is lifted above the straight-line midpoint (450)
  assert.ok(pMid.y < 450, `Expected arc midpoint y (${pMid.y}) < 450`);
  assert.ok(pMid.scale > p0.scale);

  const landing = computeToyReturnLanding(
    { left: 300, top: 200, width: 320, height: 340 },
    1280,
    800,
    'bounce'
  );
  assert.ok(landing.x >= 56 && landing.x <= 1280 - 56);
  assert.ok(landing.y >= 140 && landing.y <= 800 - 190);
});

test('resolveShopGuideTarget prioritizes Luma when >=380, then affordable pets, rooms, and fun items', () => {
  // Too few coins for anything (< 30)
  assert.equal(
    hasAnyAffordableShopItem({
      coins: 25,
      unlockedPetIds: ['pip'],
      unlockedRoomThemes: ['classic_cottage'],
      unlockedFunIds: [],
    }),
    false
  );

  // 30 coins -> cheapest Quick Win toy (giggle_maracas = 30)
  const funTarget = resolveShopGuideTarget({
    coins: 30,
    unlockedPetIds: ['pip'],
    unlockedRoomThemes: ['classic_cottage'],
    unlockedFunIds: [],
  });
  assert.ok(funTarget);
  assert.equal(funTarget.tab, 'fun');
  assert.equal(funTarget.id, FUN_SHOP_CATALOG[0].id);

  // 85 coins -> Room theme (pastel_cloud = 85) beats Fun
  const roomTarget = resolveShopGuideTarget({
    coins: 85,
    unlockedPetIds: ['pip'],
    unlockedRoomThemes: ['classic_cottage'],
    unlockedFunIds: [],
  });
  assert.ok(roomTarget);
  assert.equal(roomTarget.tab, 'rooms');
  assert.equal(roomTarget.id, ROOM_THEME_CATALOG[1].id);

  // 90 coins -> Pet (Mochi = 90) beats Rooms & Fun
  const petTarget = resolveShopGuideTarget({
    coins: 90,
    unlockedPetIds: ['pip'],
    unlockedRoomThemes: ['classic_cottage'],
    unlockedFunIds: [],
  });
  assert.ok(petTarget);
  assert.equal(petTarget.tab, 'pets');
  assert.equal(petTarget.id, 'mochi');
  assert.equal(petTarget.isLegendary, false);

  // 380 coins -> Legendary Luma prioritized first!
  const lumaTarget = resolveShopGuideTarget({
    coins: 380,
    unlockedPetIds: ['pip'],
    unlockedRoomThemes: ['classic_cottage'],
    unlockedFunIds: [],
  });
  assert.ok(lumaTarget);
  assert.equal(lumaTarget.tab, 'pets');
  assert.equal(lumaTarget.id, 'luma');
  assert.equal(lumaTarget.isLegendary, true);

  // Everything unlocked -> null
  assert.equal(
    resolveShopGuideTarget({
      coins: 999,
      unlockedPetIds: MYSTERY_PET_CATALOG.map((p) => p.id),
      unlockedRoomThemes: ROOM_THEME_CATALOG.map((r) => r.id),
      unlockedFunIds: FUN_SHOP_CATALOG.map((f) => f.id),
    }),
    null
  );
});

test('gold hint timing fades smoothly around 7 seconds', () => {
  assert.equal(GOLD_HINT_TOTAL_MS, 7000);
  assert.ok(GOLD_HINT_FADE_START_MS >= 6000 && GOLD_HINT_FADE_START_MS < GOLD_HINT_TOTAL_MS);
});
