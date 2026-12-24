const PCM_SAMPLE_RATE = 24000;

export class PcmStreamPlayer {
  private ctx: AudioContext | null = null;
  private masterGainNode: GainNode | null = null;
  private compressorNode: DynamicsCompressorNode | null = null;
  private maxVolumeCap = 0.85;
  private nextStartTime = 0;
  private activeSources = new Set<AudioBufferSourceNode>();
  private leftoverByte: number | null = null;
  private streamDone = false;
  private hasPlayedAny = false;
  private onStartCb: (() => void) | null = null;
  private onEndCb: (() => void) | null = null;
  private finishTimer: number | null = null;

  private clearFinishTimer(): void {
    if (this.finishTimer !== null) {
      window.clearTimeout(this.finishTimer);
      this.finishTimer = null;
    }
  }

  private fireEndOnce(): void {
    this.clearFinishTimer();
    const cb = this.onEndCb;
    this.onEndCb = null;
    cb?.();
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx({ sampleRate: PCM_SAMPLE_RATE });
      } catch {
        try {
          this.ctx = new AudioCtx();
        } catch {
          return null;
        }
      }
    }
    if (!this.masterGainNode && this.ctx) {
      const gain = this.ctx.createGain();
      gain.gain.value = this.maxVolumeCap;
      if (typeof this.ctx.createDynamicsCompressor === 'function') {
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 18;
        comp.ratio.value = 4;
        comp.attack.value = 0.005;
        comp.release.value = 0.14;
        gain.connect(comp);
        comp.connect(this.ctx.destination);
        this.compressorNode = comp;
      } else {
        gain.connect(this.ctx.destination);
      }
      this.masterGainNode = gain;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMaxVolumeCap(cap: number): void {
    const safeCap = Number.isFinite(cap) ? Math.max(0.2, Math.min(1, cap)) : 0.85;
    this.maxVolumeCap = safeCap;
    if (this.masterGainNode && this.ctx) {
      try {
        this.masterGainNode.gain.setTargetAtTime(safeCap, this.ctx.currentTime, 0.03);
      } catch {
        this.masterGainNode.gain.value = safeCap;
      }
    }
  }

  /** Warm/unlock AudioContext inside a user gesture so streaming PCM starts with zero delay. */
  public unlock(): void {
    this.ensureContext();
  }

  public beginStream(callbacks: { onStart?: () => void; onEnd?: () => void }): void {
    this.stop();
    this.onStartCb = callbacks.onStart ?? null;
    this.onEndCb = callbacks.onEnd ?? null;
    this.streamDone = false;
    this.hasPlayedAny = false;
    this.leftoverByte = null;
    const ctx = this.ensureContext();
    this.nextStartTime = ctx ? ctx.currentTime + 0.02 : 0;
  }

  public pushBase64Pcm(base64: string): void {
    const ctx = this.ensureContext();
    if (!ctx || !base64) return;

    const binary = window.atob(base64);
    const rawLen = binary.length;
    const totalBytes = rawLen + (this.leftoverByte !== null ? 1 : 0);
    if (totalBytes < 2) {
      if (rawLen === 1) this.leftoverByte = binary.charCodeAt(0);
      return;
    }

    const usableBytes = totalBytes - (totalBytes % 2);
    const buf = new Uint8Array(usableBytes);
    let offset = 0;
    if (this.leftoverByte !== null) {
      buf[0] = this.leftoverByte;
      offset = 1;
      this.leftoverByte = null;
    }

    const copyCount = usableBytes - offset;
    for (let i = 0; i < copyCount; i++) {
      buf[offset + i] = binary.charCodeAt(i);
    }
    if (copyCount < rawLen) {
      this.leftoverByte = binary.charCodeAt(rawLen - 1);
    }

    const sampleCount = usableBytes / 2;
    const floatSamples = new Float32Array(sampleCount);
    const view = new DataView(buf.buffer);
    for (let i = 0; i < sampleCount; i++) {
      floatSamples[i] = view.getInt16(i * 2, true) / 32768;
    }

    const audioBuffer = ctx.createBuffer(1, sampleCount, PCM_SAMPLE_RATE);
    audioBuffer.copyToChannel(floatSamples, 0);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.masterGainNode ?? ctx.destination);

    const startAt = Math.max(ctx.currentTime + 0.015, this.nextStartTime);
    this.nextStartTime = startAt + audioBuffer.duration;
    this.activeSources.add(source);

    if (!this.hasPlayedAny) {
      this.hasPlayedAny = true;
      this.onStartCb?.();
    }

    source.onended = () => {
      this.activeSources.delete(source);
      if (this.streamDone && this.activeSources.size === 0) {
        this.fireEndOnce();
      }
    };

    source.start(startAt);
  }

  public finishStream(): boolean {
    this.streamDone = true;
    if (this.activeSources.size === 0) {
      this.fireEndOnce();
    } else if (typeof window !== 'undefined') {
      this.clearFinishTimer();
      const remainingSec = this.ctx
        ? Math.max(0, this.nextStartTime - this.ctx.currentTime)
        : 0;
      const safetyMs = Math.min(18000, Math.max(500, Math.ceil(remainingSec * 1000) + 600));
      this.finishTimer = window.setTimeout(() => {
        this.activeSources.clear();
        this.fireEndOnce();
      }, safetyMs);
    }
    return this.hasPlayedAny;
  }

  public stop(): void {
    this.clearFinishTimer();
    this.streamDone = true;
    this.leftoverByte = null;
    for (const source of this.activeSources) {
      try {
        source.onended = null;
        source.stop();
      } catch {
        // Ignore already-stopped source
      }
    }
    this.activeSources.clear();
    this.onStartCb = null;
    this.onEndCb = null;
  }
}

export const pcmStreamPlayer = new PcmStreamPlayer();
