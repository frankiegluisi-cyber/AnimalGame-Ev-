// === CONFIG ===
export const VOICE_MIMIC_CONFIG = {
  /** Classic Talking-Pet pitch shift ratio (1.35 - 1.42 sounds bright, cute, and clear). */
  playbackRate: 1.38,
  /** RMS volume threshold that detects when the player starts speaking. */
  speechStartRms: 0.016,
  /** Slightly lower hysteresis RMS threshold for detecting end of speech. */
  silenceStopRms: 0.01,
  /** Short pause after speaking (ms) before Pip immediately copies the voice back. */
  silenceHoldMs: 700,
  /** Auto-cancel timeout (ms) if no voice is heard after tapping the mic. */
  noSpeechTimeoutMs: 5500,
  /** Safety cap on single recording length (ms). */
  maxRecordMs: 9000,
  /** Amplitude threshold used to trim leading/trailing dead air before playback. */
  trimThreshold: 0.012,
  /** Soft edge padding (samples) kept around trimmed speech so words never clip. */
  trimPadSamples: 1200,
  /** Target peak level for gentle gain normalization so quiet kids' voices sound clear. */
  targetPeak: 0.85,
  /** Maximum gain multiplier to avoid amplifying pure background hiss. */
  maxGain: 4.5,
  /** Minimum speech duration (samples at 44.1kHz ~= 90ms) required to repeat back. */
  minSpeechSamples: 3200,
} as const;

export function resolveMimicPlaybackRate(petPlaybackRate?: number): number {
  if (typeof petPlaybackRate !== 'number' || !Number.isFinite(petPlaybackRate)) {
    return VOICE_MIMIC_CONFIG.playbackRate;
  }
  return Math.max(1.15, Math.min(1.58, petPlaybackRate));
}

// === SIGNAL ANALYSIS ===
export function computeRms(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    sumSq += s * s;
  }
  return Math.sqrt(sumSq / samples.length);
}

export function mergePcmChunks(chunks: Float32Array[]): Float32Array {
  let totalLength = 0;
  for (let i = 0; i < chunks.length; i++) {
    totalLength += chunks[i].length;
  }
  const merged = new Float32Array(totalLength);
  let offset = 0;
  for (let i = 0; i < chunks.length; i++) {
    merged.set(chunks[i], offset);
    offset += chunks[i].length;
  }
  return merged;
}

// === SILENCE TRIMMING & NORMALIZATION ===
export function findSpeechBounds(
  samples: Float32Array,
  threshold: number = VOICE_MIMIC_CONFIG.trimThreshold,
  padSamples: number = VOICE_MIMIC_CONFIG.trimPadSamples
): { start: number; end: number } | null {
  const len = samples.length;
  if (len === 0) return null;

  let first = -1;
  for (let i = 0; i < len; i++) {
    if (Math.abs(samples[i]) >= threshold) {
      first = i;
      break;
    }
  }
  if (first === -1) return null;

  let last = first;
  for (let i = len - 1; i >= first; i--) {
    if (Math.abs(samples[i]) >= threshold) {
      last = i;
      break;
    }
  }

  const start = Math.max(0, first - padSamples);
  const end = Math.min(len, last + padSamples + 1);
  return { start, end };
}

export function normalizeGain(
  samples: Float32Array,
  targetPeak: number = VOICE_MIMIC_CONFIG.targetPeak,
  maxGain: number = VOICE_MIMIC_CONFIG.maxGain
): Float32Array {
  const out = new Float32Array(samples.length);
  if (samples.length === 0) return out;

  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const abs = Math.abs(samples[i]);
    if (abs > peak) peak = abs;
  }

  if (peak <= 0.0001) {
    out.set(samples);
    return out;
  }

  const gain = Math.min(maxGain, targetPeak / peak);
  const fadeSamples = Math.min(240, Math.floor(samples.length / 8));

  for (let i = 0; i < samples.length; i++) {
    let val = samples[i] * gain;
    if (fadeSamples > 0) {
      if (i < fadeSamples) {
        val *= i / fadeSamples;
      } else if (i >= samples.length - fadeSamples) {
        val *= (samples.length - 1 - i) / fadeSamples;
      }
    }
    out[i] = Math.max(-0.98, Math.min(0.98, val));
  }
  return out;
}

export function extractTrimmedPcm(
  samples: Float32Array,
  threshold: number = VOICE_MIMIC_CONFIG.trimThreshold,
  padSamples: number = VOICE_MIMIC_CONFIG.trimPadSamples,
  minSamples: number = VOICE_MIMIC_CONFIG.minSpeechSamples
): Float32Array | null {
  const bounds = findSpeechBounds(samples, threshold, padSamples);
  if (!bounds) return null;
  const sliceLen = bounds.end - bounds.start;
  if (sliceLen < minSamples) return null;
  return normalizeGain(samples.subarray(bounds.start, bounds.end));
}
