import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLEANUP_COMPLETION_COINS,
  CLEANUP_PLAYFIELD_BOUNDS,
  CLEANUP_SNAP_RADIUS_PX,
  createCleanupToys,
  distanceToBox,
  getMagneticToyPosition,
  isWithinToyBoxSnap,
  markCleanupToyCleaned,
  type BoxRect,
} from './cleanupGame';

test('createCleanupToys spawns 5 uncleaned toys strictly within safe non-HUD bounds across seeds', () => {
  for (const seed of [0, 1, 2, 5, 19]) {
    const toys = createCleanupToys(seed);
    assert.equal(toys.length, 5);
    for (const toy of toys) {
      assert.equal(toy.cleaned, false);
      assert.ok(
        toy.xPct >= CLEANUP_PLAYFIELD_BOUNDS.minX &&
          toy.xPct <= CLEANUP_PLAYFIELD_BOUNDS.maxX,
        `xPct ${toy.xPct} out of safe bounds`
      );
      assert.ok(
        toy.yPct >= CLEANUP_PLAYFIELD_BOUNDS.minY &&
          toy.yPct <= CLEANUP_PLAYFIELD_BOUNDS.maxY,
        `yPct ${toy.yPct} out of safe bounds`
      );
    }
  }
});

test('isWithinToyBoxSnap and getMagneticToyPosition enforce 72px magnetic snap radius', () => {
  assert.equal(CLEANUP_SNAP_RADIUS_PX, 72);
  const box: BoxRect = { left: 400, top: 300, width: 120, height: 110 };

  // Inside box -> distance 0, snapped
  assert.equal(distanceToBox({ x: 450, y: 340 }, box), 0);
  assert.equal(isWithinToyBoxSnap({ x: 450, y: 340 }, box), true);

  // Exactly 72px left of box edge -> snapped
  assert.equal(distanceToBox({ x: 328, y: 350 }, box), 72);
  assert.equal(isWithinToyBoxSnap({ x: 328, y: 350 }, box), true);

  const pulled = getMagneticToyPosition({ x: 330, y: 350 }, box);
  assert.equal(pulled.snapped, true);
  assert.ok(pulled.x > 330, 'Magnetic pull should move toy toward Toy Box center');

  // 73px away -> not snapped
  assert.equal(isWithinToyBoxSnap({ x: 327, y: 350 }, box), false);
  const unpulled = getMagneticToyPosition({ x: 327, y: 350 }, box);
  assert.equal(unpulled.snapped, false);
  assert.equal(unpulled.x, 327);
  assert.equal(unpulled.y, 350);

  // Null or empty box degrades safely
  assert.equal(isWithinToyBoxSnap({ x: 450, y: 340 }, null), false);
  assert.equal(
    isWithinToyBoxSnap({ x: 450, y: 340 }, { left: 0, top: 0, width: 0, height: 0 }),
    false
  );
});

test('markCleanupToyCleaned tracks remaining count, awards +15 coins only on completion, and blocks double reward', () => {
  assert.equal(CLEANUP_COMPLETION_COINS, 15);
  let toys = createCleanupToys(0);

  for (let i = 0; i < toys.length - 1; i++) {
    const res = markCleanupToyCleaned(toys, toys[i].id);
    assert.equal(res.completed, false);
    assert.equal(res.coinReward, 0);
    assert.equal(res.remaining, toys.length - 1 - i);
    toys = res.nextToys;
  }

  // Final toy completes clean-up and awards +15 coins
  const lastId = toys[toys.length - 1].id;
  const finalRes = markCleanupToyCleaned(toys, lastId);
  assert.equal(finalRes.completed, true);
  assert.equal(finalRes.remaining, 0);
  assert.equal(finalRes.coinReward, 15);

  // Re-submitting the same toy must NOT double-award coins
  const duplicateRes = markCleanupToyCleaned(finalRes.nextToys, lastId);
  assert.equal(duplicateRes.completed, true);
  assert.equal(duplicateRes.coinReward, 0);
});
