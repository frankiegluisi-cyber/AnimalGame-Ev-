// === CONFIG ===
export const VOICE_MIMIC_CONFIG = {
  /** Classic Talking-Pet pitch shift ratio (1.35 - 1.42 sounds bright, cute, and clear). */
  playbackRate: 1.38,
  /** RMS volume threshold that detects when the player starts speaking. */
  speechStartRms: 0.016,
  /** Slightly lower hysteresis RMS threshold for detecting end of speech. */
  silenceStopRms: 0.01,
  /** Short pause after speaking (ms) before Pip immediately copies the voice back. */
  silenceHoldMs: 480,
  /** Auto-cancel timeout (ms) if no voice is heard after tapping the mic. */
  noSpeechTimeoutMs: 5500,
  /** Safety cap on single recording length (ms). */
  maxRecordMs: 9000,
  /** Amplitude threshold used to trim leading/trailing dead air before playback. */
  trimThreshold: 0.012,
  /** Soft edge padding (samples) kept around trimmed speech so words never clip. */
  trimPadSamples: 800,
  /** Target peak level for gentle gain normalization so quiet kids' voices sound clear. */
  targetPeak: 0.85,
  /** Maximum gain multiplier to avoid amplifying pure background hiss. */
  maxGain: 4.5,
  /** Minimum speech duration (samples at 44.1kHz ~= 90ms) required to repeat back. */
  minSpeechSamples: 3200,
  /** Initial ambient noise-floor calibration window (ms) after mic opens. */
  noiseFloorSampleMs: 200,
  /** Minimum adaptive speech start threshold (quiet room clamp). */
  adaptiveMinStartRms: 0.022,
  /** Minimum adaptive speech stop threshold (quiet room clamp). */
  adaptiveMinStopRms: 0.014,
  /** Multiplier applied to measured noise floor for adaptive start threshold. */
  adaptiveStartMultiplier: 2.6,
  /** Multiplier applied to measured noise floor for adaptive stop threshold. */
  adaptiveStopMultiplier: 1.7,
  /** Consecutive voiced frames required to latch speech and reject brief clicks. */
  minConsecutiveVoicedFrames: 2,
  /** High-pass vocal bandpass cutoff (Hz) to cut AC hum and table bumps. */
  highPassHz: 150,
  /** Low-pass vocal bandpass cutoff (Hz) to reject high-frequency TV hiss/crinkles. */
  lowPassHz: 4000,
  /** Q factor for vocal bandpass BiquadFilter nodes. */
  filterQ: 0.7,
} as const;

export interface AdaptiveVadThresholds {
  noiseFloorRms: number;
  startThreshold: number;
  stopThreshold: number;
}

export interface AdaptiveVadState {
  startedAtMs: number;
  calibrating: boolean;
  noiseSamples: number[];
  noiseFloorRms: number;
  startThreshold: number;
  stopThreshold: number;
  consecutiveVoicedFrames: number;
  heardSpeech: boolean;
  gateActive: boolean;
  lastSpeechAtMs: number;
}

export interface AdaptiveVadStepResult {
  heardSpeechJustLatched: boolean;
  gateChangedTo: boolean | null;
  transientRejected: boolean;
  shouldFinish: boolean;
}

export function computeAdaptiveThresholds(
  noiseFloorRms?: number
): AdaptiveVadThresholds {
  if (
    typeof noiseFloorRms !== 'number' ||
    !Number.isFinite(noiseFloorRms) ||
    noiseFloorRms < 0
  ) {
    return {
      noiseFloorRms: 0,
      startThreshold: VOICE_MIMIC_CONFIG.speechStartRms,
      stopThreshold: VOICE_MIMIC_CONFIG.silenceStopRms,
    };
  }
  return {
    noiseFloorRms,
    startThreshold: Math.max(
      VOICE_MIMIC_CONFIG.adaptiveMinStartRms,
      noiseFloorRms * VOICE_MIMIC_CONFIG.adaptiveStartMultiplier
    ),
    stopThreshold: Math.max(
      VOICE_MIMIC_CONFIG.adaptiveMinStopRms,
      noiseFloorRms * VOICE_MIMIC_CONFIG.adaptiveStopMultiplier
    ),
  };
}

export function createAdaptiveVadState(
  startedAtMs: number,
  initialNoiseFloorRms?: number
): AdaptiveVadState {
  if (
    typeof initialNoiseFloorRms === 'number' &&
    Number.isFinite(initialNoiseFloorRms) &&
    initialNoiseFloorRms >= 0
  ) {
    const thresholds = computeAdaptiveThresholds(initialNoiseFloorRms);
    return {
      startedAtMs,
      calibrating: false,
      noiseSamples: [],
      noiseFloorRms: thresholds.noiseFloorRms,
      startThreshold: thresholds.startThreshold,
      stopThreshold: thresholds.stopThreshold,
      consecutiveVoicedFrames: 0,
      heardSpeech: false,
      gateActive: false,
      lastSpeechAtMs: startedAtMs,
    };
  }

  return {
    startedAtMs,
    calibrating: true,
    noiseSamples: [],
    noiseFloorRms: 0,
    startThreshold: VOICE_MIMIC_CONFIG.adaptiveMinStartRms,
    stopThreshold: VOICE_MIMIC_CONFIG.adaptiveMinStopRms,
    consecutiveVoicedFrames: 0,
    heardSpeech: false,
    gateActive: false,
    lastSpeechAtMs: startedAtMs,
  };
}

export function stepAdaptiveVad(
  state: AdaptiveVadState,
  rms: number,
  nowMs: number,
  options?: {
    noiseFloorSampleMs?: number;
    minConsecutiveVoicedFrames?: number;
    silenceHoldMs?: number;
  }
): AdaptiveVadStepResult {
  const sampleMs =
    options?.noiseFloorSampleMs ?? VOICE_MIMIC_CONFIG.noiseFloorSampleMs;
  const minConsecutive = Math.max(
    1,
    options?.minConsecutiveVoicedFrames ??
      VOICE_MIMIC_CONFIG.minConsecutiveVoicedFrames
  );
  const silenceHoldMs =
    options?.silenceHoldMs ?? VOICE_MIMIC_CONFIG.silenceHoldMs;

  if (state.calibrating) {
    state.noiseSamples.push(Math.max(0, rms));
    if (nowMs - state.startedAtMs < sampleMs) {
      return {
        heardSpeechJustLatched: false,
        gateChangedTo: null,
        transientRejected: false,
        shouldFinish: false,
      };
    }
    const sorted = [...state.noiseSamples].sort((a, b) => a - b);
    const median = sorted[Math.floor((sorted.length - 1) / 2)] ?? 0;
    const thresholds = computeAdaptiveThresholds(median);
    state.noiseFloorRms = thresholds.noiseFloorRms;
    state.startThreshold = thresholds.startThreshold;
    state.stopThreshold = thresholds.stopThreshold;
    state.calibrating = false;
  }

  if (!state.gateActive) {
    if (rms >= state.startThreshold) {
      state.consecutiveVoicedFrames += 1;
      if (state.consecutiveVoicedFrames >= minConsecutive) {
        const wasHeard = state.heardSpeech;
        state.heardSpeech = true;
        state.gateActive = true;
        state.lastSpeechAtMs = nowMs;
        return {
          heardSpeechJustLatched: !wasHeard,
          gateChangedTo: true,
          transientRejected: false,
          shouldFinish: false,
        };
      }
      return {
        heardSpeechJustLatched: false,
        gateChangedTo: null,
        transientRejected: false,
        shouldFinish: false,
      };
    }

    const transientRejected = state.consecutiveVoicedFrames > 0;
    state.consecutiveVoicedFrames = 0;
    return {
      heardSpeechJustLatched: false,
      gateChangedTo: null,
      transientRejected,
      shouldFinish: false,
    };
  }

  if (rms >= state.stopThreshold) {
    state.lastSpeechAtMs = nowMs;
    return {
      heardSpeechJustLatched: false,
      gateChangedTo: null,
      transientRejected: false,
      shouldFinish: false,
    };
  }

  if (nowMs - state.lastSpeechAtMs >= silenceHoldMs) {
    state.gateActive = false;
    state.consecutiveVoicedFrames = 0;
    return {
      heardSpeechJustLatched: false,
      gateChangedTo: false,
      transientRejected: false,
      shouldFinish: true,
    };
  }

  return {
    heardSpeechJustLatched: false,
    gateChangedTo: null,
    transientRejected: false,
    shouldFinish: false,
  };
}

export function resolveMimicPlaybackRate(petPlaybackRate?: number): number {
  if (typeof petPlaybackRate !== 'number' || !Number.isFinite(petPlaybackRate)) {
    return VOICE_MIMIC_CONFIG.playbackRate;
  }
  return Math.max(1.15, Math.min(1.58, petPlaybackRate));
}

export type EchoFlavorId =
  | 'playful_chirp'
  | 'bouncy_squeak'
  | 'warm_pup_bounce'
  | 'bubbly_echo'
  | 'cozy_soft_tone'
  | 'sparkly_shimmer';

export interface SpeciesEchoPreset {
  petId: string;
  flavor: EchoFlavorId;
  label: string;
  playbackRate: number;
  replayHopMultiplier: number;
  filterType: 'highshelf' | 'lowshelf' | 'peaking';
  filterFreqHz: number;
  filterGainDb: number;
  filterQ: number;
  echoDelayMs: number;
  echoFeedback: number;
  echoWetGain: number;
  detuneCents: number;
  shimmerAccent: boolean;
}

export const SPECIES_ECHO_PRESETS: Record<string, SpeciesEchoPreset> = {
  pip: {
    petId: 'pip',
    flavor: 'playful_chirp',
    label: 'Playful Chirp',
    playbackRate: 1.34,
    replayHopMultiplier: 1.08,
    filterType: 'highshelf',
    filterFreqHz: 1850,
    filterGainDb: 2.5,
    filterQ: 0.7,
    echoDelayMs: 0,
    echoFeedback: 0,
    echoWetGain: 0,
    detuneCents: 20,
    shimmerAccent: false,
  },
  mochi: {
    petId: 'mochi',
    flavor: 'bouncy_squeak',
    label: 'Bouncy Squeak',
    playbackRate: 1.38,
    replayHopMultiplier: 1.07,
    filterType: 'peaking',
    filterFreqHz: 1850,
    filterGainDb: 1.5,
    filterQ: 0.9,
    echoDelayMs: 55,
    echoFeedback: 0.14,
    echoWetGain: 0.16,
    detuneCents: 12,
    shimmerAccent: false,
  },
  biscuit: {
    petId: 'biscuit',
    flavor: 'warm_pup_bounce',
    label: 'Warm Pup Bounce',
    playbackRate: 1.24,
    replayHopMultiplier: 1.09,
    filterType: 'lowshelf',
    filterFreqHz: 460,
    filterGainDb: 4.5,
    filterQ: 0.8,
    echoDelayMs: 70,
    echoFeedback: 0.16,
    echoWetGain: 0.18,
    detuneCents: -30,
    shimmerAccent: false,
  },
  puddle: {
    petId: 'puddle',
    flavor: 'bubbly_echo',
    label: 'Bubbly Echo',
    playbackRate: 1.3,
    replayHopMultiplier: 1.08,
    filterType: 'peaking',
    filterFreqHz: 1300,
    filterGainDb: 5.0,
    filterQ: 1.6,
    echoDelayMs: 115,
    echoFeedback: 0.28,
    echoWetGain: 0.24,
    detuneCents: 0,
    shimmerAccent: false,
  },
  clover: {
    petId: 'clover',
    flavor: 'cozy_soft_tone',
    label: 'Cozy Soft Tone',
    playbackRate: 1.26,
    replayHopMultiplier: 1.08,
    filterType: 'highshelf',
    filterFreqHz: 2200,
    filterGainDb: -2.0,
    filterQ: 0.7,
    echoDelayMs: 0,
    echoFeedback: 0,
    echoWetGain: 0,
    detuneCents: -18,
    shimmerAccent: false,
  },
  luma: {
    petId: 'luma',
    flavor: 'sparkly_shimmer',
    label: 'Sparkly Shimmer',
    playbackRate: 1.36,
    replayHopMultiplier: 1.07,
    filterType: 'highshelf',
    filterFreqHz: 2200,
    filterGainDb: 1.2,
    filterQ: 0.7,
    echoDelayMs: 135,
    echoFeedback: 0.26,
    echoWetGain: 0.22,
    detuneCents: 10,
    shimmerAccent: true,
  },
};

export function getSpeciesEchoPreset(petId?: string): SpeciesEchoPreset {
  if (petId && petId in SPECIES_ECHO_PRESETS) {
    return SPECIES_ECHO_PRESETS[petId];
  }
  return SPECIES_ECHO_PRESETS.pip;
}

export function computeSillyReplayRate(
  baseRate: number,
  hopMultiplier = 1.08
): number {
  const safeBase = resolveMimicPlaybackRate(baseRate);
  const safeHop =
    typeof hopMultiplier === 'number' && Number.isFinite(hopMultiplier)
      ? Math.max(1.03, Math.min(1.15, hopMultiplier))
      : 1.08;
  return Math.max(1.22, Math.min(1.65, Math.round(safeBase * safeHop * 1000) / 1000));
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
