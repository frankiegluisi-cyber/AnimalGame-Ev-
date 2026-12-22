import {
  computeRms,
  createAdaptiveVadState,
  extractTrimmedPcm,
  mergePcmChunks,
  resolveMimicPlaybackRate,
  stepAdaptiveVad,
  VOICE_MIMIC_CONFIG,
  type AdaptiveVadState,
} from './voiceMimicUtils';

// === TYPES ===
export type VoiceMimicMode = 'echo' | 'smart_gate';

export interface VoiceMimicStartOptions {
  mode?: VoiceMimicMode;
  playbackRate?: number;
}

export type VoiceMimicErrorCode =
  | 'unsupported'
  | 'permission_denied'
  | 'no_microphone'
  | 'no_speech'
  | 'capture_failed';

export interface VoiceMimicCallbacks {
  mode?: VoiceMimicMode;
  playbackRate?: number;
  onListeningStart?: () => void;
  onVoiceActivity?: (level: number) => void;
  onSpeechGateChange?: (active: boolean) => void;
  onNoiseRejected?: () => void;
  onPlaybackStart?: () => void;
  onPlaybackEnd?: () => void;
  onNoSpeech?: () => void;
  onError?: (code: VoiceMimicErrorCode, friendlyMessage: string) => void;
}

// === INLINE AUDIOWORKLET PROCESSOR (OFF-MAIN-THREAD, ZERO DEPRECATION WARNINGS) ===
const WORKLET_PROCESSOR_NAME = 'pip-voice-copy-processor';
const WORKLET_SOURCE = `
class PipVoiceCopyProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._buffer = new Float32Array(1024);
    this._offset = 0;
  }
  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0]) return true;
    const channel = input[0];
    let i = 0;
    while (i < channel.length) {
      const space = this._buffer.length - this._offset;
      const copyCount = Math.min(space, channel.length - i);
      this._buffer.set(channel.subarray(i, i + copyCount), this._offset);
      this._offset += copyCount;
      i += copyCount;
      if (this._offset >= this._buffer.length) {
        const chunk = this._buffer;
        this.port.postMessage(chunk, [chunk.buffer]);
        this._buffer = new Float32Array(1024);
        this._offset = 0;
      }
    }
    return true;
  }
}
registerProcessor('${WORKLET_PROCESSOR_NAME}', PipVoiceCopyProcessor);
`;

// === DIRECT VOICE-COPY ENGINE (ZERO AI CALLS, INSTANT PITCH-SHIFTED ECHO) ===
export class VoiceMimicEngine {
  // === STATE ===
  private ctx: AudioContext | null = null;
  private workletLoadedCtx: WeakSet<AudioContext> = new WeakSet();
  private mediaStream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private highPassFilter: BiquadFilterNode | null = null;
  private lowPassFilter: BiquadFilterNode | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private playbackRate: number = VOICE_MIMIC_CONFIG.playbackRate;

  public setPlaybackRate(rate?: number): void {
    this.playbackRate = resolveMimicPlaybackRate(rate);
  }
  private fallbackProcessor: ScriptProcessorNode | null = null;
  private silentGainNode: GainNode | null = null;
  private playbackSource: AudioBufferSourceNode | null = null;
  private playbackTimer: number | null = null;
  private noSpeechTimer: number | null = null;
  private maxRecordTimer: number | null = null;

  private mode: VoiceMimicMode = 'echo';
  private vadState: AdaptiveVadState | null = null;
  private chunks: Float32Array[] = [];
  private isStarting = false;
  private isRecording = false;
  private heardSpeech = false;
  private lastSpeechAt = 0;
  private sessionToken = 0;
  private activeCallbacks: VoiceMimicCallbacks | null = null;
  private lastAudioBuffer: AudioBuffer | null = null;

  // === AUDIO CONTEXT ===
  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private async ensureWorkletLoaded(ctx: AudioContext): Promise<boolean> {
    if (!ctx.audioWorklet || typeof AudioWorkletNode === 'undefined') {
      return false;
    }
    if (this.workletLoadedCtx.has(ctx)) return true;
    try {
      const blob = new Blob([WORKLET_SOURCE], {
        type: 'application/javascript',
      });
      const url = URL.createObjectURL(blob);
      try {
        await ctx.audioWorklet.addModule(url);
        this.workletLoadedCtx.add(ctx);
        return true;
      } finally {
        URL.revokeObjectURL(url);
      }
    } catch {
      return false;
    }
  }

  public isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia)
    );
  }

  public isListeningOrStarting(): boolean {
    return this.isRecording || this.isStarting;
  }

  public hasLastRecording(): boolean {
    return this.lastAudioBuffer !== null;
  }

  public unlock(): void {
    this.ensureContext();
  }

  // === TIMERS & CLEANUP ===
  private clearRecordTimers(): void {
    if (this.noSpeechTimer !== null) {
      window.clearTimeout(this.noSpeechTimer);
      this.noSpeechTimer = null;
    }
    if (this.maxRecordTimer !== null) {
      window.clearTimeout(this.maxRecordTimer);
      this.maxRecordTimer = null;
    }
  }

  private clearPlaybackTimer(): void {
    if (this.playbackTimer !== null) {
      window.clearTimeout(this.playbackTimer);
      this.playbackTimer = null;
    }
  }

  private teardownCaptureNodes(): void {
    this.clearRecordTimers();
    if (this.workletNode) {
      this.workletNode.port.onmessage = null;
      try {
        this.workletNode.disconnect();
      } catch {
        // Ignore disconnect error
      }
      this.workletNode = null;
    }
    if (this.fallbackProcessor) {
      this.fallbackProcessor.onaudioprocess = null;
      try {
        this.fallbackProcessor.disconnect();
      } catch {
        // Ignore disconnect error
      }
      this.fallbackProcessor = null;
    }
    if (this.lowPassFilter) {
      try {
        this.lowPassFilter.disconnect();
      } catch {
        // Ignore disconnect error
      }
      this.lowPassFilter = null;
    }
    if (this.highPassFilter) {
      try {
        this.highPassFilter.disconnect();
      } catch {
        // Ignore disconnect error
      }
      this.highPassFilter = null;
    }
    if (this.sourceNode) {
      try {
        this.sourceNode.disconnect();
      } catch {
        // Ignore disconnect error
      }
      this.sourceNode = null;
    }
    if (this.silentGainNode) {
      try {
        this.silentGainNode.disconnect();
      } catch {
        // Ignore disconnect error
      }
      this.silentGainNode = null;
    }
    if (this.mediaStream) {
      for (const track of this.mediaStream.getTracks()) {
        try {
          track.stop();
        } catch {
          // Ignore track stop error
        }
      }
      this.mediaStream = null;
    }
  }

  public stopPlayback(): void {
    this.clearPlaybackTimer();
    if (this.playbackSource) {
      try {
        this.playbackSource.onended = null;
        this.playbackSource.stop();
        this.playbackSource.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      this.playbackSource = null;
    }
  }

  public cancelAll(): void {
    const shouldCloseGate =
      this.mode === 'smart_gate' && Boolean(this.vadState?.gateActive);
    const prevCallbacks = this.activeCallbacks;
    this.sessionToken += 1;
    this.isStarting = false;
    this.isRecording = false;
    this.heardSpeech = false;
    this.vadState = null;
    this.chunks = [];
    this.teardownCaptureNodes();
    this.stopPlayback();
    this.activeCallbacks = null;
    if (shouldCloseGate) {
      prevCallbacks?.onSpeechGateChange?.(false);
    }
  }

  // === PCM FRAME INGESTION & VOICE ACTIVITY DETECTION ===
  private handleCapturedFrame(frame: Float32Array): void {
    if (!this.isRecording) return;
    if (this.mode === 'echo') {
      this.chunks.push(frame);
    }

    const rms = computeRms(frame);
    const level = Math.min(1, rms * 8);
    this.activeCallbacks?.onVoiceActivity?.(level);

    const now = performance.now();
    const vad = this.vadState ?? (this.vadState = createAdaptiveVadState(now));
    const step = stepAdaptiveVad(vad, rms, now);
    this.heardSpeech = vad.heardSpeech;
    this.lastSpeechAt = vad.lastSpeechAtMs;

    if (step.transientRejected) {
      this.activeCallbacks?.onNoiseRejected?.();
    }
    if (step.gateChangedTo !== null) {
      this.activeCallbacks?.onSpeechGateChange?.(step.gateChangedTo);
    }
    if (this.mode === 'echo' && step.shouldFinish) {
      this.finishAndRepeat();
    }
  }

  // === RECORDING (TAP ONCE, AUTO-STOPS AFTER SHORT PAUSE) ===
  public async startListening(
    callbacks: VoiceMimicCallbacks,
    options?: VoiceMimicStartOptions
  ): Promise<boolean> {
    this.cancelAll();
    const myToken = this.sessionToken;
    const mode: VoiceMimicMode = options?.mode ?? callbacks.mode ?? 'echo';
    this.mode = mode;
    if (
      options?.playbackRate !== undefined ||
      callbacks.playbackRate !== undefined
    ) {
      this.setPlaybackRate(options?.playbackRate ?? callbacks.playbackRate);
    }
    this.isStarting = true;
    this.activeCallbacks = callbacks;

    if (!this.isSupported()) {
      this.isStarting = false;
      callbacks.onError?.(
        'unsupported',
        'Microphone is not available here. Tap the keyboard icon to type a phrase for Pip to copy!'
      );
      return false;
    }

    const ctx = this.ensureContext();
    if (!ctx) {
      this.isStarting = false;
      callbacks.onError?.(
        'unsupported',
        'Audio is not ready in this browser. Tap the keyboard icon to play!'
      );
      return false;
    }

    try {
      const [stream, hasWorklet] = await Promise.all([
        navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        }),
        this.ensureWorkletLoaded(ctx),
      ]);

      if (myToken !== this.sessionToken) {
        for (const track of stream.getTracks()) {
          try {
            track.stop();
          } catch {
            // Ignore
          }
        }
        return false;
      }

      if (ctx.state !== 'running') {
        await ctx.resume().catch(() => {});
      }

      const startedAt = performance.now();
      this.mediaStream = stream;
      this.chunks = [];
      this.isStarting = false;
      this.isRecording = true;
      this.heardSpeech = false;
      this.lastSpeechAt = startedAt;
      this.vadState = createAdaptiveVadState(startedAt);

      const source = ctx.createMediaStreamSource(stream);
      const highPass = ctx.createBiquadFilter();
      highPass.type = 'highpass';
      highPass.frequency.value = VOICE_MIMIC_CONFIG.highPassHz;
      highPass.Q.value = VOICE_MIMIC_CONFIG.filterQ;

      const lowPass = ctx.createBiquadFilter();
      lowPass.type = 'lowpass';
      lowPass.frequency.value = VOICE_MIMIC_CONFIG.lowPassHz;
      lowPass.Q.value = VOICE_MIMIC_CONFIG.filterQ;

      source.connect(highPass);
      highPass.connect(lowPass);

      const silentGain = ctx.createGain();
      silentGain.gain.value = 0;

      if (hasWorklet) {
        const worklet = new AudioWorkletNode(ctx, WORKLET_PROCESSOR_NAME);
        worklet.port.onmessage = (event: MessageEvent<Float32Array>) => {
          if (event.data instanceof Float32Array) {
            this.handleCapturedFrame(event.data);
          }
        };
        lowPass.connect(worklet);
        worklet.connect(silentGain);
        silentGain.connect(ctx.destination);
        this.workletNode = worklet;
      } else {
        const processor = ctx.createScriptProcessor(2048, 1, 1);
        processor.onaudioprocess = (event: AudioProcessingEvent) => {
          const input = event.inputBuffer.getChannelData(0);
          const copy = new Float32Array(input.length);
          copy.set(input);
          this.handleCapturedFrame(copy);
        };
        lowPass.connect(processor);
        processor.connect(silentGain);
        silentGain.connect(ctx.destination);
        this.fallbackProcessor = processor;
      }

      this.sourceNode = source;
      this.highPassFilter = highPass;
      this.lowPassFilter = lowPass;
      this.silentGainNode = silentGain;

      callbacks.onListeningStart?.();

      if (mode === 'echo') {
        // Auto-reset cleanly if player stays silent
        this.noSpeechTimer = window.setTimeout(() => {
          if (this.isRecording && !this.heardSpeech) {
            this.finishAndRepeat();
          }
        }, VOICE_MIMIC_CONFIG.noSpeechTimeoutMs);

        // Hard upper cap so recording always repeats promptly
        this.maxRecordTimer = window.setTimeout(() => {
          if (this.isRecording) {
            this.finishAndRepeat();
          }
        }, VOICE_MIMIC_CONFIG.maxRecordMs);
      }

      return true;
    } catch (err: unknown) {
      this.isStarting = false;
      this.teardownCaptureNodes();
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        callbacks.onError?.(
          'permission_denied',
          'Allow microphone access so Pip can copy your voice, or tap the keyboard icon!'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        callbacks.onError?.(
          'no_microphone',
          'No microphone found right now. Tap the keyboard icon to type a phrase!'
        );
      } else {
        callbacks.onError?.(
          'capture_failed',
          'Could not hear the microphone just now. Tap the mic to try again!'
        );
      }
      return false;
    }
  }

  // === INSTANT PITCH-SHIFTED VOICE COPY PLAYBACK ===
  public finishAndRepeat(): void {
    if (this.mode === 'smart_gate') {
      this.cancelAll();
      return;
    }
    if (!this.isRecording) {
      if (this.isStarting) {
        const cb = this.activeCallbacks;
        this.cancelAll();
        cb?.onNoSpeech?.();
      }
      return;
    }
    this.isRecording = false;
    const capturedChunks = this.chunks;
    this.chunks = [];
    const vad = this.vadState;
    const heardSpeech = this.heardSpeech;
    this.teardownCaptureNodes();

    const callbacks = this.activeCallbacks;
    const ctx = this.ensureContext();
    if (!ctx || capturedChunks.length === 0) {
      callbacks?.onNoSpeech?.();
      return;
    }

    const merged = mergePcmChunks(capturedChunks);
    const trimThreshold = Math.max(
      VOICE_MIMIC_CONFIG.trimThreshold,
      vad ? vad.stopThreshold : 0
    );
    const trimmed = extractTrimmedPcm(
      merged,
      trimThreshold,
      VOICE_MIMIC_CONFIG.trimPadSamples,
      Math.max(1600, Math.floor(ctx.sampleRate * 0.08))
    );

    if (!trimmed) {
      if (!heardSpeech && capturedChunks.length > 0) {
        callbacks?.onNoiseRejected?.();
      }
      callbacks?.onNoSpeech?.();
      return;
    }

    const buffer = ctx.createBuffer(1, trimmed.length, ctx.sampleRate);
    buffer.getChannelData(0).set(trimmed);
    this.lastAudioBuffer = buffer;
    this.playBufferInPetVoice(buffer, callbacks ?? undefined);
  }

  public replayLast(callbacks?: {
    onPlaybackStart?: () => void;
    onPlaybackEnd?: () => void;
  }): boolean {
    if (!this.lastAudioBuffer) return false;
    this.playBufferInPetVoice(this.lastAudioBuffer, callbacks);
    return true;
  }

  private playBufferInPetVoice(
    buffer: AudioBuffer,
    callbacks?: {
      onPlaybackStart?: () => void;
      onPlaybackEnd?: () => void;
    }
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) {
      callbacks?.onPlaybackEnd?.();
      return;
    }

    this.stopPlayback();

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = this.playbackRate;

    // Gentle brightness + warmth filter so high-pitched pet voice sounds crisp and cute
    const presenceFilter = ctx.createBiquadFilter();
    presenceFilter.type = 'highshelf';
    presenceFilter.frequency.value = 1800;
    presenceFilter.gain.value = 3.5;

    const outputGain = ctx.createGain();
    outputGain.gain.value = 1.05;

    source.connect(presenceFilter);
    presenceFilter.connect(outputGain);
    outputGain.connect(ctx.destination);

    let finished = false;
    const handleFinish = () => {
      if (finished) return;
      finished = true;
      this.clearPlaybackTimer();
      this.playbackSource = null;
      callbacks?.onPlaybackEnd?.();
    };

    source.onended = handleFinish;
    this.playbackSource = source;

    callbacks?.onPlaybackStart?.();
    source.start(0);

    // Guaranteed auto-reset watchdog based on exact pitch-shifted playback duration
    const expectedMs = Math.ceil(
      (buffer.duration / this.playbackRate) * 1000
    );
    this.playbackTimer = window.setTimeout(
      handleFinish,
      Math.max(450, expectedMs + 350)
    );
  }
}

export const voiceMimic = new VoiceMimicEngine();
