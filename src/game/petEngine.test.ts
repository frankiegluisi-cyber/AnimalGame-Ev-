import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCareAction,
  applyCareDecay,
  buildPetSystemPrompt,
  clampMeter,
  createInitialSaveState,
  createMemoryDeck,
  getLowestNeed,
  getNextLockedPetTarget,
  migratePetSaveState,
  purchaseOrToggleAccessory,
  sanitizePetName,
  selectActivePet,
  SNACK_CATALOG,
  stripFormattingForSpeech,
  unlockPet,
  validateStructuredReply,
} from './petEngine';

test('clampMeter bounds values cleanly between 0 and 100', () => {
  assert.equal(clampMeter(-12), 0);
  assert.equal(clampMeter(145.8), 100);
  assert.equal(clampMeter(42.4), 42);
  assert.equal(clampMeter(Number.NaN), 50);
});

test('applyCareDecay reduces meters over time and restores energy when napping', () => {
  const start = { hunger: 80, happiness: 80, energy: 40, hygiene: 80 };
  const awake = applyCareDecay(start, 60, false);
  assert.ok(awake.hunger < start.hunger);
  assert.ok(awake.energy < start.energy);
  assert.ok(awake.hygiene < start.hygiene);

  const napping = applyCareDecay(start, 10, true);
  assert.ok(napping.energy > start.energy);
});

test('applyCareAction boosts appropriate meters and awards coins', () => {
  const base = { hunger: 40, happiness: 50, energy: 50, hygiene: 40 };
  const fed = applyCareAction(base, 'feed', SNACK_CATALOG[0]);
  assert.equal(fed.animationCue, 'eat');
  assert.ok(fed.meters.hunger > base.hunger);
  assert.ok(fed.coinsEarned > 0);

  const washed = applyCareAction(base, 'wash');
  assert.equal(washed.animationCue, 'wash');
  assert.ok(washed.meters.hygiene > base.hygiene);

  const bathed = applyCareAction(base, 'bath');
  assert.equal(bathed.animationCue, 'wash');
  assert.ok(bathed.meters.hygiene > base.hygiene);

  const slept = applyCareAction(base, 'sleep');
  assert.equal(slept.animationCue, 'sleep');
  assert.ok(slept.meters.energy > base.energy);

  const played = applyCareAction(base, 'play');
  assert.equal(played.animationCue, 'play');
  assert.ok(played.meters.happiness > base.happiness);
});

test('getLowestNeed identifies urgent care meters below 30 in priority order', () => {
  assert.equal(
    getLowestNeed({ hunger: 60, happiness: 70, energy: 55, hygiene: 80 }),
    null
  );

  const need = getLowestNeed({
    hunger: 22,
    happiness: 65,
    energy: 14,
    hygiene: 50,
  });
  assert.ok(need !== null);
  assert.equal(need.meter, 'energy');
  assert.equal(need.activity, 'nap');
});

test('stripFormattingForSpeech removes markdown/emojis and caps length under 30 words', () => {
  const cleaned = stripFormattingForSpeech(
    '**Yay** Evie! *giggles* Let us play bubbles! 🫧✨'
  );
  assert.equal(cleaned, 'Yay Evie! giggles Let us play bubbles!');

  const longInput = Array.from({ length: 42 }, (_, i) => `word${i}`).join(' ');
  const capped = stripFormattingForSpeech(longInput);
  assert.ok(capped.split(' ').length <= 30);
});

test('validateStructuredReply enforces allowed enums including wash/sleep/play and clamps coinBonus', () => {
  const valid = validateStructuredReply({
    replyText: 'Splashy wash time, Evie!',
    emotion: 'excited',
    animationCue: 'wash',
    suggestedActivity: 'play',
    coinBonus: 12,
  });
  assert.equal(valid.emotion, 'excited');
  assert.equal(valid.animationCue, 'wash');
  assert.equal(valid.suggestedActivity, 'play');
  assert.equal(valid.coinBonus, 12);

  const sleepCue = validateStructuredReply({
    replyText: 'Cozy sleep time!',
    emotion: 'sleepy',
    animationCue: 'sleep',
    suggestedActivity: 'wash',
    coinBonus: 5,
  });
  assert.equal(sleepCue.animationCue, 'sleep');
  assert.equal(sleepCue.suggestedActivity, 'wash');

  const sanitized = validateStructuredReply({
    replyText: '*Woohoo!* 🎉',
    emotion: 'not_real',
    animationCue: 'backflip',
    suggestedActivity: 'invalid_game',
    coinBonus: 99,
  });
  assert.equal(sanitized.replyText, 'Woohoo!');
  assert.equal(sanitized.emotion, 'happy');
  assert.equal(sanitized.animationCue, 'wave');
  assert.equal(sanitized.suggestedActivity, 'none');
  assert.equal(sanitized.coinBonus, 15);
});

test('sanitizePetName and buildPetSystemPrompt inject custom pet names and toddler UI rules', () => {
  assert.equal(sanitizePetName('  Mochi!@#  '), 'Mochi');
  assert.equal(sanitizePetName('   '), 'Pip');

  const prompt = buildPetSystemPrompt('Mochi');
  assert.ok(prompt.includes('You are Mochi, Evie'));
  assert.ok(prompt.includes('tapping the big center microphone button'));
  assert.ok(prompt.includes('1.8 seconds'));
  assert.ok(prompt.includes('STRICT CHILD SAFETY & PRIVACY RULES'));
});

test('purchaseOrToggleAccessory enforces coins and toggles equipped slot', () => {
  const init = createInitialSaveState(1000);
  // Start with 25 coins; berry_bow costs 15, wizard_hat costs 50
  const tooExpensive = purchaseOrToggleAccessory(init, 'wizard_hat');
  assert.equal(tooExpensive.status, 'insufficient_coins');
  assert.equal(tooExpensive.state.coins, 25);

  const bought = purchaseOrToggleAccessory(init, 'berry_bow');
  assert.equal(bought.status, 'purchased_and_equipped');
  assert.equal(bought.state.coins, 10);
  assert.equal(bought.state.equippedAccessories.head, 'berry_bow');

  const unequipped = purchaseOrToggleAccessory(bought.state, 'berry_bow');
  assert.equal(unequipped.status, 'unequipped');
  assert.equal(unequipped.state.equippedAccessories.head, undefined);
  assert.equal(unequipped.state.coins, 10);
});

test('createMemoryDeck returns 12 shuffled cards with 6 matching pairs', () => {
  const deck = createMemoryDeck(() => 0.42);
  assert.equal(deck.length, 12);
  const counts = new Map<string, number>();
  for (const card of deck) {
    counts.set(card.symbolId, (counts.get(card.symbolId) ?? 0) + 1);
  }
  assert.equal(counts.size, 6);
  for (const count of counts.values()) {
    assert.equal(count, 2);
  }
});

test('migratePetSaveState preserves legacy coins/accessories and adds default pet fields', () => {
  const legacySave = {
    petName: 'Evie',
    coins: 180,
    ownedAccessories: ['berry_bow'],
    equippedAccessories: { head: 'berry_bow' },
    meters: { hunger: 90, happiness: 95, energy: 85, hygiene: 88 },
    totalInteractions: 14,
  };
  const migrated = migratePetSaveState(legacySave, 5000);
  assert.equal(migrated.coins, 180);
  assert.equal(migrated.petName, 'Evie');
  assert.deepEqual(migrated.ownedAccessories, ['berry_bow']);
  assert.deepEqual(migrated.unlockedPetIds, ['pip']);
  assert.equal(migrated.activePetId, 'pip');

  const invalidActive = migratePetSaveState(
    {
      coins: 50,
      unlockedPetIds: ['pip'],
      activePetId: 'mochi',
    },
    5000
  );
  assert.equal(invalidActive.activePetId, 'pip');
});

test('unlockPet, selectActivePet, and getNextLockedPetTarget enforce prices and prevent duplicate buys', () => {
  const init = createInitialSaveState(1000);
  assert.equal(getNextLockedPetTarget(init.unlockedPetIds)?.id, 'mochi');
  assert.equal(getNextLockedPetTarget(init.unlockedPetIds)?.cost, 150);

  // Rejects insufficient coins without touching balance
  const tooPoor = unlockPet({ ...init, coins: 120 }, 'mochi');
  assert.equal(tooPoor.status, 'insufficient_coins');
  assert.equal(tooPoor.state.coins, 120);
  assert.deepEqual(tooPoor.state.unlockedPetIds, ['pip']);

  // Unlocks Mochi (150) cleanly
  const unlockedMochi = unlockPet({ ...init, coins: 420 }, 'mochi');
  assert.equal(unlockedMochi.status, 'unlocked');
  assert.equal(unlockedMochi.state.coins, 270);
  assert.deepEqual(unlockedMochi.state.unlockedPetIds, ['pip', 'mochi']);
  assert.equal(unlockedMochi.state.activePetId, 'mochi');
  assert.equal(unlockedMochi.state.petName, 'Mochi');
  assert.equal(
    getNextLockedPetTarget(unlockedMochi.state.unlockedPetIds)?.id,
    'biscuit'
  );

  // Prevents duplicate purchase of Mochi
  const duplicateMochi = unlockPet(unlockedMochi.state, 'mochi');
  assert.equal(duplicateMochi.status, 'already_unlocked');
  assert.equal(duplicateMochi.state.coins, 270);

  // Rejects switching to locked Biscuit
  const lockedSelect = selectActivePet(unlockedMochi.state, 'biscuit');
  assert.equal(lockedSelect.status, 'locked');
  assert.equal(lockedSelect.state.activePetId, 'mochi');

  // Unlocks Biscuit (250), leaving 20 coins and no remaining locked targets
  const unlockedBiscuit = unlockPet(unlockedMochi.state, 'biscuit');
  assert.equal(unlockedBiscuit.status, 'unlocked');
  assert.equal(unlockedBiscuit.state.coins, 20);
  assert.equal(unlockedBiscuit.state.activePetId, 'biscuit');
  assert.equal(
    getNextLockedPetTarget(unlockedBiscuit.state.unlockedPetIds),
    null
  );

  // Switches freely between unlocked pets
  const backToPip = selectActivePet(unlockedBiscuit.state, 'pip');
  assert.equal(backToPip.status, 'selected');
  assert.equal(backToPip.state.activePetId, 'pip');
  assert.equal(backToPip.state.petName, 'Pip');
});
