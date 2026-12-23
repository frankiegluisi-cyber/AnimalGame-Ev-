import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_PET_THEME_IDS,
  ALL_ROOM_SCENES,
  BEDROOM_DAY_NIGHT_CONFIG,
  MAX_AMBIENT_PARTICLES_PER_ROOM,
  PET_ROOM_OVERLAYS,
  ROOM_SECTION_THEMES,
  STARLOW_COLOR_MODES,
  getBedroomVariantConfig,
  getNextStarlowColor,
  getPetRoomOverlay,
  getRoomSectionTheme,
  getRoomThemePackVisual,
  getStarlowColorMode,
  resolveCombinedRoomTheme,
} from './roomThemes';
import type { CompanionCue } from './localCompanion';

const VALID_COMPANION_CUES = new Set<CompanionCue>([
  'jump_happy',
  'giggle',
  'yawn',
  'dance',
  'eat',
  'wash',
  'sleep',
  'play',
  'wave',
  'ear_flop',
  'nose_boop',
  'paw_dance',
  'purr',
  'rainbow_celebrate',
  'toy_flip',
  'chilly_shiver',
  'dance_twirl',
  'dance_hop',
]);

test('ROOM_SECTION_THEMES defines all 5 sections with distinct interactive props, valid cues, and <= 18 ambient particles', () => {
  assert.deepEqual(ALL_ROOM_SCENES, [
    'living',
    'kitchen',
    'bath',
    'night',
    'nursery',
  ]);

  for (const scene of ALL_ROOM_SCENES) {
    const theme = getRoomSectionTheme(scene);
    assert.equal(theme.id, scene);
    assert.ok(theme.label.length > 0);
    assert.ok(theme.fallbackGradient.length > 0);
    assert.ok(theme.propIds.length >= 3, `${scene} should define at least 3 props`);
    assert.equal(theme.props.length, theme.propIds.length);
    assert.ok(
      theme.ambientParticles.length > 0 &&
        theme.ambientParticles.length <= MAX_AMBIENT_PARTICLES_PER_ROOM,
      `${scene} ambient particles (${theme.ambientParticles.length}) must stay within 1..${MAX_AMBIENT_PARTICLES_PER_ROOM}`
    );

    for (const particle of theme.ambientParticles) {
      assert.ok(particle.leftPct >= 0 && particle.leftPct <= 100);
      assert.ok(particle.topPct >= 0 && particle.topPct <= 100);
      assert.ok(particle.durationSec > 0);
    }

    for (const prop of theme.props) {
      assert.ok(theme.propIds.includes(prop.id));
      assert.ok(
        VALID_COMPANION_CUES.has(prop.cue),
        `${scene}:${prop.id} must use a valid CompanionCue (got ${prop.cue})`
      );
    }
    assert.equal(ROOM_SECTION_THEMES[scene], theme);
  }

  const butterfly = ROOM_SECTION_THEMES.living.props.find(
    (p) => p.id === 'living-butterfly'
  );
  assert.ok(butterfly);
  assert.equal(butterfly.cue, 'jump_happy');
});

test('BEDROOM_DAY_NIGHT_CONFIG distinguishes sunny Day vs starry Night bedroom within particle cap', () => {
  const day = getBedroomVariantConfig(false);
  const night = getBedroomVariantConfig(true);

  assert.equal(day.variant, 'day');
  assert.equal(night.variant, 'night');
  assert.equal(day, BEDROOM_DAY_NIGHT_CONFIG.day);
  assert.equal(night, BEDROOM_DAY_NIGHT_CONFIG.night);
  assert.notEqual(day.curtainPrimary, night.curtainPrimary);
  assert.ok(day.ambientParticles.length <= MAX_AMBIENT_PARTICLES_PER_ROOM);
  assert.ok(night.ambientParticles.length <= MAX_AMBIENT_PARTICLES_PER_ROOM);
  assert.ok(night.ambientParticles.some((p) => p.kind === 'shooting_star'));
  assert.ok(night.propIds.includes('night-lamp'));
  assert.ok(night.propIds.includes('bed-toggle'));
});

test('STARLOW_COLOR_MODES cycles through cozy pastel colors and sleepy off cleanly', () => {
  assert.deepEqual(
    STARLOW_COLOR_MODES.map((m) => m.id),
    ['amber', 'lavender', 'rose', 'aqua', 'off']
  );

  let current = STARLOW_COLOR_MODES[0].id;
  const visited: string[] = [current];
  for (let i = 0; i < STARLOW_COLOR_MODES.length; i++) {
    current = getNextStarlowColor(current);
    visited.push(current);
  }
  assert.deepEqual(visited, ['amber', 'lavender', 'rose', 'aqua', 'off', 'amber']);
  assert.equal(getStarlowColorMode('lavender').label, 'Dreamy Lavender');
  assert.equal(getStarlowColorMode('off').veilGradient, 'transparent');
});

test('PET_ROOM_OVERLAYS defines distinct motifs, rugs, and accents for all 6 pets', () => {
  assert.deepEqual(ALL_PET_THEME_IDS, [
    'pip',
    'mochi',
    'biscuit',
    'puddle',
    'clover',
    'luma',
  ]);

  const motifs = new Set<string>();
  const rugs = new Set<string>();
  const floatingStyles = new Set<string>();

  for (const petId of ALL_PET_THEME_IDS) {
    const overlay = getPetRoomOverlay(petId);
    assert.equal(overlay.petId, petId);
    assert.ok(overlay.trimAccent.startsWith('#'));
    motifs.add(overlay.posterMotif);
    rugs.add(overlay.rugPattern);
    floatingStyles.add(overlay.floatingPropStyle);
    assert.equal(PET_ROOM_OVERLAYS[petId], overlay);
  }

  assert.equal(motifs.size, 6, 'Each of the 6 pets has a unique poster motif');
  assert.equal(rugs.size, 6, 'Each of the 6 pets has a unique rug pattern');
  assert.equal(floatingStyles.size, 6, 'Each of the 6 pets has a unique floating prop style');
});

test('getPetRoomOverlay, resolveCombinedRoomTheme, and getRoomThemePackVisual fall back safely', () => {
  const fallback = getPetRoomOverlay('unknown_pet_xyz');
  assert.equal(fallback.petId, 'pip');

  const combined = resolveCombinedRoomTheme('kitchen', 'mochi');
  assert.equal(combined.section.id, 'kitchen');
  assert.equal(combined.overlay.petId, 'mochi');
  assert.equal(combined.overlay.posterMotif, 'carrot');

  const nurseryCombined = resolveCombinedRoomTheme('nursery', 'luma');
  assert.equal(nurseryCombined.section.id, 'nursery');
  assert.equal(nurseryCombined.overlay.posterMotif, 'star');

  assert.equal(getRoomThemePackVisual('classic_cottage').filterOverlay, 'transparent');
  assert.notEqual(getRoomThemePackVisual('starlight_palace').filterOverlay, 'transparent');
  assert.equal(getRoomThemePackVisual('unknown_pack').filterOverlay, 'transparent');
});
