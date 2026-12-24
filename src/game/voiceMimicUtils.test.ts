import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAdaptiveThresholds,
  computeRms,
  computeSillyReplayRate,
  createAdaptiveVadState,
  extractTrimmedPcm,
  findSpeechBounds,
  getSpeciesEchoPreset,
  mergePcmChunks,
  normalizeGain,
  resolveMimicPlaybackRate,
  SPECIES_ECHO_PRESETS,
  stepAdaptiveVad,
  VOICE_MIMIC_CONFIG,
} from './voiceMimicUtils.ts';

test('computeRms calculates zero for silence and accurate amplitude for signal', () => {
  assert.equal(computeRms(new Float32Array(0)), 0);
  assert.equal(computeRms(new Float32Array([0, 0, 0, 0])), 0);
  const constant = new Float32Array([0.5, -0.5, 0.5, -0.5]);
  assert.ok(Math.abs(computeRms(constant) - 0.5) < 1e-6);
});

test('mergePcmChunks concatenates multiple recorded frames in exact order', () => {
  const merged = mergePcmChunks([
    new Float32Array([0.1, 0.2]),
    new Float32Array([0.3]),
    new Float32Array([0.4, 0.5]),
  ]);
  assert.equal(merged.length, 5);
  assert.ok(Math.abs(merged[0] - 0.1) < 1e-6);
  assert.ok(Math.abs(merged[4] - 0.5) < 1e-6);
});

test('findSpeechBounds strips leading and trailing silence with soft padding', () => {
  const buf = new Float32Array(100);
  for (let i = 40; i <= 60; i++) buf[i] = 0.3;

  const bounds = findSpeechBounds(buf, 0.05, 5);
  assert.deepEqual(bounds, { start: 35, end: 66 });

  const silent = new Float32Array(50);
  assert.equal(findSpeechBounds(silent, 0.05, 5), null);
});

test('normalizeGain boosts quiet voices safely without clipping above 0.98', () => {
  const quiet = new Float32Array(400).fill(0.1);
  const normalized = normalizeGain(quiet, 0.85, 4.5);
  // Middle sample (outside edge fade) should be boosted by maxGain=4.5 -> 0.45
  assert.ok(Math.abs(normalized[200] - 0.45) < 1e-4);
  // Edges should fade smoothly to 0
  assert.equal(normalized[0], 0);
  assert.equal(normalized[399], 0);
});

test('extractTrimmedPcm returns null for pure silence or tiny clicks and returns normalized speech otherwise', () => {
  const silence = new Float32Array(5000);
  assert.equal(extractTrimmedPcm(silence, 0.02, 50, 200), null);

  const speech = new Float32Array(2000);
  for (let i = 600; i < 1200; i++) {
    speech[i] = Math.sin(i * 0.2) * 0.25;
  }
  const trimmed = extractTrimmedPcm(speech, 0.02, 40, 200);
  assert.ok(trimmed !== null);
  assert.ok(trimmed.length < speech.length);
  assert.ok(trimmed.length >= 600);
});

test('computeAdaptiveThresholds clamps quiet rooms, scales in noisy TV rooms, and falls back on invalid input', () => {
  const quiet = computeAdaptiveThresholds(0.003);
  assert.equal(quiet.noiseFloorRms, 0.003);
  assert.equal(quiet.startThreshold, 0.022);
  assert.equal(quiet.stopThreshold, 0.014);

  const noisyTv = computeAdaptiveThresholds(0.02);
  assert.equal(noisyTv.noiseFloorRms, 0.02);
  assert.ok(Math.abs(noisyTv.startThreshold - 0.052) < 1e-6);
  assert.ok(Math.abs(noisyTv.stopThreshold - 0.034) < 1e-6);

  for (const invalid of [undefined, Number.NaN, -0.01, Number.POSITIVE_INFINITY]) {
    const fallback = computeAdaptiveThresholds(invalid);
    assert.equal(fallback.noiseFloorRms, 0);
    assert.equal(fallback.startThreshold, VOICE_MIMIC_CONFIG.speechStartRms);
    assert.equal(fallback.stopThreshold, VOICE_MIMIC_CONFIG.silenceStopRms);
  }
});

test('stepAdaptiveVad calibrates robustly against a single click, rejects transients, and gates toddler speech', () => {
  // Quiet calibration window (200ms) with a single loud click outlier
  const quietVad = createAdaptiveVadState(0);
  assert.equal(stepAdaptiveVad(quietVad, 0.003, 0).gateChangedTo, null);
  assert.equal(stepAdaptiveVad(quietVad, 0.004, 60).gateChangedTo, null);
  assert.equal(stepAdaptiveVad(quietVad, 0.09, 120).gateChangedTo, null); // outlier during calibration
  assert.equal(stepAdaptiveVad(quietVad, 0.003, 180).gateChangedTo, null);
  const doneCal = stepAdaptiveVad(quietVad, 0.003, 210);
  assert.equal(quietVad.calibrating, false);
  assert.equal(quietVad.startThreshold, 0.022);
  assert.equal(quietVad.stopThreshold, 0.014);
  assert.equal(doneCal.gateChangedTo, null);

  // Single-frame click spike is rejected
  const spike = stepAdaptiveVad(quietVad, 0.06, 250);
  assert.equal(spike.gateChangedTo, null);
  assert.equal(spike.heardSpeechJustLatched, false);
  assert.equal(quietVad.heardSpeech, false);
  const afterSpike = stepAdaptiveVad(quietVad, 0.004, 280);
  assert.equal(afterSpike.transientRejected, true);
  assert.equal(afterSpike.gateChangedTo, null);
  assert.equal(quietVad.heardSpeech, false);

  // Sustained toddler speech (2 consecutive voiced frames) latches open
  assert.equal(stepAdaptiveVad(quietVad, 0.05, 320).gateChangedTo, null);
  const latched = stepAdaptiveVad(quietVad, 0.055, 350);
  assert.equal(latched.heardSpeechJustLatched, true);
  assert.equal(latched.gateChangedTo, true);
  assert.equal(quietVad.heardSpeech, true);
  assert.equal(quietVad.gateActive, true);

  // Short pause (< 480ms) stays open; silence >= 480ms finishes cleanly
  assert.equal(stepAdaptiveVad(quietVad, 0.005, 650).shouldFinish, false);
  assert.equal(quietVad.gateActive, true);
  assert.equal(stepAdaptiveVad(quietVad, 0.03, 700).shouldFinish, false); // refreshes lastSpeechAtMs
  assert.equal(stepAdaptiveVad(quietVad, 0.005, 1100).shouldFinish, false);
  const finished = stepAdaptiveVad(quietVad, 0.005, 1180);
  assert.equal(finished.gateChangedTo, false);
  assert.equal(finished.shouldFinish, true);
  assert.equal(quietVad.gateActive, false);

  // Noisy TV calibration raises thresholds above TV level
  const tvVad = createAdaptiveVadState(0);
  stepAdaptiveVad(tvVad, 0.02, 0);
  stepAdaptiveVad(tvVad, 0.021, 100);
  stepAdaptiveVad(tvVad, 0.02, 210);
  assert.equal(tvVad.calibrating, false);
  assert.ok(tvVad.startThreshold >= 0.052);
  assert.ok(tvVad.stopThreshold >= 0.034);
  assert.equal(stepAdaptiveVad(tvVad, 0.035, 250).gateChangedTo, null);
  assert.equal(stepAdaptiveVad(tvVad, 0.035, 280).gateChangedTo, null);
});

test('resolveMimicPlaybackRate clamps extremes, falls back on invalid values, and preserves pet profiles', () => {
  assert.equal(resolveMimicPlaybackRate(0.9), 1.15);
  assert.equal(resolveMimicPlaybackRate(2.1), 1.58);
  assert.equal(resolveMimicPlaybackRate(undefined), 1.38);
  assert.equal(resolveMimicPlaybackRate(Number.NaN), 1.38);
  assert.equal(resolveMimicPlaybackRate(Number.POSITIVE_INFINITY), 1.38);

  for (const rate of [1.24, 1.26, 1.3, 1.34, 1.36, 1.38]) {
    assert.equal(resolveMimicPlaybackRate(rate), rate);
  }
});

test('SPECIES_ECHO_PRESETS defines distinct flavors for all 6 pets and computeSillyReplayRate hops safely', () => {
  const petIds = ['pip', 'mochi', 'biscuit', 'puddle', 'clover', 'luma'];
  const flavors = new Set<string>();
  for (const id of petIds) {
    const preset = getSpeciesEchoPreset(id);
    assert.equal(preset.petId, id);
    flavors.add(preset.flavor);
    const hopped = computeSillyReplayRate(
      preset.playbackRate,
      preset.replayHopMultiplier
    );
    assert.ok(hopped > preset.playbackRate);
    assert.ok(hopped >= 1.22 && hopped <= 1.65);
  }
  assert.equal(flavors.size, 6);
  assert.equal(getSpeciesEchoPreset('unknown_pet').petId, 'pip');
  assert.equal(SPECIES_ECHO_PRESETS.luma.shimmerAccent, true);
  assert.equal(SPECIES_ECHO_PRESETS.mochi.playbackRate, 1.38);
  assert.equal(SPECIES_ECHO_PRESETS.mochi.filterFreqHz, 1850);
  assert.equal(SPECIES_ECHO_PRESETS.mochi.filterGainDb, 1.5);
  assert.equal(SPECIES_ECHO_PRESETS.mochi.detuneCents, 12);
  assert.equal(SPECIES_ECHO_PRESETS.luma.playbackRate, 1.36);
  assert.equal(SPECIES_ECHO_PRESETS.luma.filterFreqHz, 2200);
  assert.equal(SPECIES_ECHO_PRESETS.luma.filterGainDb, 1.2);
  assert.equal(SPECIES_ECHO_PRESETS.luma.echoWetGain, 0.22);
  assert.equal(SPECIES_ECHO_PRESETS.biscuit.playbackRate, 1.24);
  assert.equal(SPECIES_ECHO_PRESETS.biscuit.filterFreqHz, 460);
  assert.equal(SPECIES_ECHO_PRESETS.clover.playbackRate, 1.26);
  assert.equal(SPECIES_ECHO_PRESETS.clover.filterGainDb, -2.0);
  assert.equal(VOICE_MIMIC_CONFIG.highPassHz, 150);
  assert.equal(VOICE_MIMIC_CONFIG.lowPassHz, 4000);
  assert.equal(VOICE_MIMIC_CONFIG.silenceHoldMs, 480);
});
