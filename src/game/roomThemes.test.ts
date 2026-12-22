import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_PET_THEME_IDS,
  ALL_ROOM_SCENES,
  PET_ROOM_OVERLAYS,
  ROOM_SECTION_THEMES,
  getPetRoomOverlay,
  getRoomSectionTheme,
  getRoomThemePackVisual,
  resolveCombinedRoomTheme,
} from './roomThemes';

test('ROOM_SECTION_THEMES defines all 5 sections with distinct interactive props and fallback gradients', () => {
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
    assert.equal(ROOM_SECTION_THEMES[scene], theme);
  }
});

test('PET_ROOM_OVERLAYS defines distinct motifs, rugs, and accents for all 5 pets', () => {
  assert.deepEqual(ALL_PET_THEME_IDS, [
    'pip',
    'mochi',
    'biscuit',
    'luma',
    'puddle',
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

  assert.equal(motifs.size, 5, 'Each of the 5 pets has a unique poster motif');
  assert.equal(rugs.size, 5, 'Each of the 5 pets has a unique rug pattern');
  assert.equal(floatingStyles.size, 5, 'Each of the 5 pets has a unique floating prop style');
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
