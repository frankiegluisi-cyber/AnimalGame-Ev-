import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRms,
  extractTrimmedPcm,
  findSpeechBounds,
  mergePcmChunks,
  normalizeGain,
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
