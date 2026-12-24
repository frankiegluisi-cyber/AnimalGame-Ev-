import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCareAction,
  applyCareDecay,
  buildPetSystemPrompt,
  canClaimDailyGift,
  CARE_COIN_REWARDS,
  claimDailyGift,
  clampMeter,
  createInitialSaveState,
  createMemoryDeck,
  FUN_SHOP_CATALOG,
  getFoodsForPet,
  getLowestNeed,
  getNextLockedPetTarget,
  getPetVoiceProfile,
  getToysForPet,
  isFavoriteSnackForPet,
  migratePetSaveState,
  MYSTERY_PET_CATALOG,
  purchaseOrToggleAccessory,
  resolveAllowedGeminiVoice,
  ROOM_THEME_CATALOG,
  sanitizePetName,
  selectActivePet,
  SNACK_CATALOG,
  SPECIES_FAVORITE_SNACKS,
  stripFormattingForSpeech,
  unlockOrSelectRoomTheme,
  unlockOrToggleFunUpgrade,
  unlockPet,
  validateStructuredReply,
  WARDROBE_CATALOG,
} from './petEngine';
import { generateLocalReply } from './localCompanion';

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
  assert.ok(prompt.includes('hands-free'));
  assert.ok(prompt.includes('1.8 seconds'));
  assert.ok(prompt.includes('STRICT CHILD SAFETY & PRIVACY RULES'));
});

test('purchaseOrToggleAccessory enforces coins and toggles equipped slot', () => {
  const init = createInitialSaveState(1000);
  // Start with 25 coins; berry_bow costs 15, wizard_hat costs 45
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
  assert.deepEqual(migrated.unlockedRoomThemes, ['classic_cottage']);
  assert.equal(migrated.activeRoomTheme, 'classic_cottage');
  assert.deepEqual(migrated.unlockedTrails, []);
  assert.equal(migrated.activeTrail, '');

  // Legacy v1 save with mochi & biscuit unlocked keeps all coins & pets intact
  const v1WithUnlocked = migratePetSaveState(
    {
      petName: 'Biscuit',
      coins: 510,
      unlockedPetIds: ['pip', 'mochi', 'biscuit'],
      activePetId: 'biscuit',
    },
    5000
  );
  assert.equal(v1WithUnlocked.coins, 510);
  assert.deepEqual(v1WithUnlocked.unlockedPetIds, ['pip', 'mochi', 'biscuit']);
  assert.equal(v1WithUnlocked.activePetId, 'biscuit');
  assert.deepEqual(v1WithUnlocked.unlockedRoomThemes, ['classic_cottage']);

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

test('unlockPet, selectActivePet, and getNextLockedPetTarget enforce rebalanced prices with Luma as highest legendary tier', () => {
  const init = createInitialSaveState(1000);
  assert.equal(getNextLockedPetTarget(init.unlockedPetIds)?.id, 'mochi');
  assert.equal(getNextLockedPetTarget(init.unlockedPetIds)?.cost, 90);

  // Luma is strictly last and highest-priced legendary tier (380)
  const lastPet = MYSTERY_PET_CATALOG[MYSTERY_PET_CATALOG.length - 1];
  assert.equal(lastPet.id, 'luma');
  assert.equal(lastPet.tier, 'legendary');
  assert.equal(lastPet.cost, 380);
  for (const pet of MYSTERY_PET_CATALOG) {
    if (pet.id !== 'luma') {
      assert.ok(pet.cost < lastPet.cost, `${pet.id} must cost less than Luma`);
    }
  }

  // Rejects insufficient coins without touching balance
  const tooPoor = unlockPet({ ...init, coins: 70 }, 'mochi');
  assert.equal(tooPoor.status, 'insufficient_coins');
  assert.equal(tooPoor.state.coins, 70);
  assert.deepEqual(tooPoor.state.unlockedPetIds, ['pip']);

  // Unlocks Mochi (90) cleanly
  const unlockedMochi = unlockPet({ ...init, coins: 1150 }, 'mochi');
  assert.equal(unlockedMochi.status, 'unlocked');
  assert.equal(unlockedMochi.state.coins, 1060);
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
  assert.equal(duplicateMochi.state.coins, 1060);

  // Rejects switching to locked Biscuit
  const lockedSelect = selectActivePet(unlockedMochi.state, 'biscuit');
  assert.equal(lockedSelect.status, 'locked');
  assert.equal(lockedSelect.state.activePetId, 'mochi');

  // Unlocks Biscuit (150) -> next target is Puddle (220)
  const unlockedBiscuit = unlockPet(unlockedMochi.state, 'biscuit');
  assert.equal(unlockedBiscuit.status, 'unlocked');
  assert.equal(unlockedBiscuit.state.coins, 910);
  assert.equal(unlockedBiscuit.state.activePetId, 'biscuit');
  assert.equal(
    getNextLockedPetTarget(unlockedBiscuit.state.unlockedPetIds)?.id,
    'puddle'
  );

  // Unlocks Puddle (220) -> next target is Clover (280)
  const unlockedPuddle = unlockPet(unlockedBiscuit.state, 'puddle');
  assert.equal(unlockedPuddle.status, 'unlocked');
  assert.equal(unlockedPuddle.state.coins, 690);
  assert.equal(unlockedPuddle.state.activePetId, 'puddle');
  assert.equal(
    getNextLockedPetTarget(unlockedPuddle.state.unlockedPetIds)?.id,
    'clover'
  );

  // Unlocks Clover (280) -> next target is Luma (380)
  const unlockedClover = unlockPet(unlockedPuddle.state, 'clover');
  assert.equal(unlockedClover.status, 'unlocked');
  assert.equal(unlockedClover.state.coins, 410);
  assert.equal(unlockedClover.state.activePetId, 'clover');
  assert.equal(
    getNextLockedPetTarget(unlockedClover.state.unlockedPetIds)?.id,
    'luma'
  );

  // Unlocks Luma (380), leaving 30 coins and no remaining locked targets
  const unlockedLuma = unlockPet(unlockedClover.state, 'luma');
  assert.equal(unlockedLuma.status, 'unlocked');
  assert.equal(unlockedLuma.state.coins, 30);
  assert.equal(unlockedLuma.state.activePetId, 'luma');
  assert.equal(
    getNextLockedPetTarget(unlockedLuma.state.unlockedPetIds),
    null
  );

  // Prevents duplicate purchase of Luma
  const duplicateLuma = unlockPet(unlockedLuma.state, 'luma');
  assert.equal(duplicateLuma.status, 'already_unlocked');
  assert.equal(duplicateLuma.state.coins, 30);

  // Switches freely between unlocked pets
  const backToPip = selectActivePet(unlockedLuma.state, 'pip');
  assert.equal(backToPip.status, 'selected');
  assert.equal(backToPip.state.activePetId, 'pip');
  assert.equal(backToPip.state.petName, 'Pip');
});

test('each of the 6 pets resolves a unique voice profile, species favorite foods, and toys', () => {
  assert.equal(MYSTERY_PET_CATALOG.length, 6);

  const voices = new Set<string>();
  const favoriteFoodPairs = new Set<string>();
  const toySets = new Set<string>();

  for (const pet of MYSTERY_PET_CATALOG) {
    const voice = getPetVoiceProfile(pet.id);
    assert.equal(voice.petId, pet.id);
    voices.add(
      `${voice.pitchOffset}|${voice.rateOffset}|${voice.mimicPlaybackRate}|${voice.geminiVoiceName}`
    );

    const foods = getFoodsForPet(pet.id);
    assert.equal(foods.length, 5);
    favoriteFoodPairs.add(`${foods[0].id}+${foods[1].id}`);

    const toys = getToysForPet(pet.id);
    assert.equal(toys.length, 3);
    toySets.add(toys.map((t) => t.id).join(','));
  }

  assert.equal(voices.size, 6, 'Every pet has a distinct voice profile');
  assert.equal(favoriteFoodPairs.size, 6, 'Every pet has unique species favorite foods');
  assert.equal(toySets.size, 6, 'Every pet has a unique toy loadout');
});

test('rebalanced Room, Fun, and Wardrobe catalogs plus unlock/toggle deduction', () => {
  assert.deepEqual(
    ROOM_THEME_CATALOG.map((t) => t.cost),
    [0, 85, 135, 220, 280]
  );
  assert.equal(ROOM_THEME_CATALOG[ROOM_THEME_CATALOG.length - 1].id, 'golden_palace');
  assert.deepEqual(
    FUN_SHOP_CATALOG.map((f) => f.cost),
    [30, 40, 50, 80, 100, 120, 160]
  );
  assert.equal(FUN_SHOP_CATALOG[FUN_SHOP_CATALOG.length - 1].id, 'golden_star_wand');
  assert.equal(MYSTERY_PET_CATALOG[MYSTERY_PET_CATALOG.length - 1].id, 'luma');
  for (const w of WARDROBE_CATALOG) {
    assert.ok(w.cost >= 15 && w.cost <= 45);
  }

  const init = { ...createInitialSaveState(1000), coins: 150 };

  const tooPoorRoom = unlockOrSelectRoomTheme(
    { ...init, coins: 60 },
    'pastel_cloud'
  );
  assert.equal(tooPoorRoom.status, 'insufficient_coins');
  assert.equal(tooPoorRoom.state.coins, 60);

  const unlockedRoom = unlockOrSelectRoomTheme(init, 'pastel_cloud');
  assert.equal(unlockedRoom.status, 'unlocked');
  assert.equal(unlockedRoom.state.coins, 65);
  assert.equal(unlockedRoom.state.activeRoomTheme, 'pastel_cloud');
  assert.ok(unlockedRoom.state.unlockedRoomThemes.includes('pastel_cloud'));

  // Selecting an already unlocked theme charges 0 coins
  const backToClassic = unlockOrSelectRoomTheme(
    unlockedRoom.state,
    'classic_cottage'
  );
  assert.equal(backToClassic.status, 'selected');
  assert.equal(backToClassic.state.coins, 65);
  assert.equal(backToClassic.state.activeRoomTheme, 'classic_cottage');

  // Fun upgrade unlock & toggle
  const tooPoorFun = unlockOrToggleFunUpgrade(backToClassic.state, 'rainbow_trail');
  assert.equal(tooPoorFun.status, 'insufficient_coins');
  assert.equal(tooPoorFun.state.coins, 65);

  const richFun = unlockOrToggleFunUpgrade(
    { ...backToClassic.state, coins: 150 },
    'rainbow_trail'
  );
  assert.equal(richFun.status, 'unlocked');
  assert.equal(richFun.state.coins, 50);
  assert.equal(richFun.state.activeTrail, 'rainbow_trail');

  const toggledOff = unlockOrToggleFunUpgrade(richFun.state, 'rainbow_trail');
  assert.equal(toggledOff.status, 'toggled_off');
  assert.equal(toggledOff.state.coins, 50);
  assert.equal(toggledOff.state.activeTrail, '');

  const toggledOn = unlockOrToggleFunUpgrade(toggledOff.state, 'rainbow_trail');
  assert.equal(toggledOn.status, 'toggled_on');
  assert.equal(toggledOn.state.coins, 50);
  assert.equal(toggledOn.state.activeTrail, 'rainbow_trail');
});

test('buildPetSystemPrompt includes anti-repeat rule and generateLocalReply avoids repeating recent fallback lines', () => {
  const prompt = buildPetSystemPrompt('Pip', {
    petId: 'pip',
    species: 'Fox-Kit',
  });
  assert.match(prompt, /Never repeat or closely paraphrase/i);

  const replies: string[] = [];
  for (let i = 0; i < 4; i++) {
    const res = generateLocalReply('look at that cool dinosaur', 'Pip', {
      hunger: 80,
      happiness: 85,
      energy: 80,
      hygiene: 90,
    });
    replies.push(res.text);
  }
  assert.equal(
    new Set(replies).size,
    4,
    '4 consecutive local fallback replies on the same prompt should all be distinct'
  );
});

test('applyCareAction returns unified CARE_COIN_REWARDS and awards favorite snack bonus', () => {
  const base = { hunger: 40, happiness: 50, energy: 50, hygiene: 40 };

  const universalFeed = applyCareAction(base, 'feed', SNACK_CATALOG[2], 'mochi');
  assert.equal(universalFeed.coinsEarned, CARE_COIN_REWARDS.feed);
  assert.equal(universalFeed.coinsEarned, 8);

  const mochiFav = SPECIES_FAVORITE_SNACKS.mochi[0];
  assert.equal(isFavoriteSnackForPet('mochi', mochiFav.id), true);
  assert.equal(isFavoriteSnackForPet('biscuit', mochiFav.id), false);

  const favFeed = applyCareAction(base, 'feed', mochiFav, 'mochi');
  assert.equal(favFeed.coinsEarned, CARE_COIN_REWARDS.feedFavorite);
  assert.equal(favFeed.coinsEarned, 14);

  assert.equal(applyCareAction(base, 'wash').coinsEarned, 3);
  assert.equal(applyCareAction(base, 'bath').coinsEarned, 12);
  assert.equal(applyCareAction(base, 'sleep').coinsEarned, 10);
  assert.equal(applyCareAction(base, 'play').coinsEarned, 7);
  assert.equal(applyCareAction(base, 'tickle').coinsEarned, 3);
  assert.equal(applyCareAction(base, 'dance').coinsEarned, 5);
});

test('Daily Mystery Gift Box awards 40-75 coins once per day and blocks same-day double-claim', () => {
  const init = createInitialSaveState(1000);
  const day1 = '2026-12-23';
  const day2 = '2026-12-24';

  assert.equal(canClaimDailyGift(init, day1), true);

  const minGift = claimDailyGift(init, day1, () => 0);
  assert.equal(minGift.claimed, true);
  assert.equal(minGift.coinsAwarded, 40);
  assert.equal(minGift.state.coins, init.coins + 40);
  assert.equal(minGift.state.lastDailyGiftDate, day1);
  assert.equal(canClaimDailyGift(minGift.state, day1), false);

  // Same-day double claim is blocked
  const doubleClaim = claimDailyGift(minGift.state, day1, () => 0.99);
  assert.equal(doubleClaim.claimed, false);
  assert.equal(doubleClaim.coinsAwarded, 0);
  assert.equal(doubleClaim.state.coins, minGift.state.coins);

  // Next calendar day allows claiming again (up to 75)
  assert.equal(canClaimDailyGift(minGift.state, day2), true);
  const maxGift = claimDailyGift(minGift.state, day2, () => 0.999);
  assert.equal(maxGift.claimed, true);
  assert.equal(maxGift.coinsAwarded, 75);
  assert.equal(maxGift.state.coins, minGift.state.coins + 75);

  // Migration preserves valid lastDailyGiftDate
  const migrated = migratePetSaveState({
    coins: 100,
    lastDailyGiftDate: day1,
  });
  assert.equal(migrated.lastDailyGiftDate, day1);
  assert.equal(canClaimDailyGift(migrated, day1), false);
});

test('migratePetSaveState preserves and validates Smart AI tier, voice mode, daily cap, and date rollover', () => {
  const nowDay1 = new Date(2026, 11, 23, 12, 0, 0).getTime();
  const nowDay2 = new Date(2026, 11, 24, 9, 0, 0).getTime();

  const legacy = migratePetSaveState({ coins: 42 }, nowDay1);
  assert.equal(legacy.aiBrainTier, 'lite');
  assert.equal(legacy.aiVoiceMode, 'browser');
  assert.equal(legacy.dailyAiCallCap, 100);
  assert.equal(legacy.dailyAiCallCount, 0);
  assert.equal(legacy.dailyAiCallDate, '2026-12-23');
  assert.equal(legacy.fullscreenLockEnabled, true);
  assert.equal(legacy.maxVolumeCap, 0.85);
  assert.equal(legacy.careNudgeFrequency, 'normal');

  const sameDay = migratePetSaveState(
    {
      aiBrainTier: 'flash',
      aiVoiceMode: 'gemini_tts',
      dailyAiCallCap: 25,
      dailyAiCallCount: 12,
      dailyAiCallDate: '2026-12-23',
      fullscreenLockEnabled: false,
      maxVolumeCap: 0.6,
      careNudgeFrequency: 'rarely',
    },
    nowDay1
  );
  assert.equal(sameDay.aiBrainTier, 'flash');
  assert.equal(sameDay.aiVoiceMode, 'gemini_tts');
  assert.equal(sameDay.dailyAiCallCap, 25);
  assert.equal(sameDay.dailyAiCallCount, 12);
  assert.equal(sameDay.fullscreenLockEnabled, false);
  assert.equal(sameDay.maxVolumeCap, 0.6);
  assert.equal(sameDay.careNudgeFrequency, 'rarely');

  // Next day automatically rolls over count to 0
  const nextDay = migratePetSaveState(sameDay, nowDay2);
  assert.equal(nextDay.dailyAiCallCount, 0);
  assert.equal(nextDay.dailyAiCallDate, '2026-12-24');

  // Invalid values safely clamp to defaults
  const sanitized = migratePetSaveState(
    {
      aiBrainTier: 'ultra',
      aiVoiceMode: 'robot',
      dailyAiCallCap: 9999,
      dailyAiCallCount: -5,
      dailyAiCallDate: '2026-12-23',
      maxVolumeCap: 0.05,
      careNudgeFrequency: 'spam',
    },
    nowDay1
  );
  assert.equal(sanitized.aiBrainTier, 'lite');
  assert.equal(sanitized.aiVoiceMode, 'browser');
  assert.equal(sanitized.dailyAiCallCap, 100);
  assert.equal(sanitized.dailyAiCallCount, 0);
  assert.equal(sanitized.maxVolumeCap, 0.2);
  assert.equal(sanitized.careNudgeFrequency, 'normal');
});

test('resolveAllowedGeminiVoice validates all 6 voices and keeps Clover off Charon onto warm Aoede', () => {
  assert.equal(getPetVoiceProfile('clover').geminiVoiceName, 'Aoede');
  assert.notEqual(getPetVoiceProfile('clover').geminiVoiceName, 'Charon');
  assert.equal(resolveAllowedGeminiVoice(undefined, 'clover'), 'Aoede');
  assert.equal(resolveAllowedGeminiVoice('Leda', 'pip'), 'Leda');
  assert.equal(resolveAllowedGeminiVoice('Charon', 'clover'), 'Charon');
  assert.equal(resolveAllowedGeminiVoice('Zephyr', 'luma'), 'Zephyr');
  assert.equal(resolveAllowedGeminiVoice('InvalidVoice', 'mochi'), 'Leda');
  assert.equal(resolveAllowedGeminiVoice('InvalidVoice'), 'Puck');
});

test('buildPetSystemPrompt injects species personality, favorite snack/toy, room, and night tone', () => {
  const prompt = buildPetSystemPrompt('Luma', {
    petId: 'luma',
    species: 'Unicorn',
    room: 'night',
    timeOfDay: 'night',
  });
  assert.ok(prompt.includes('Species: Unicorn'));
  assert.ok(prompt.includes('Star Apple'));
  assert.ok(prompt.includes('Star Wand'));
  assert.ok(prompt.includes('Current room: night'));
  assert.ok(prompt.includes('cozy nighttime/bedtime'));
});
