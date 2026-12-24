class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGainNode: GainNode | null = null;
  private compressorNode: DynamicsCompressorNode | null = null;
  private muted = false;
  private maxVolumeCap = 0.85;
  private ducked = false;
  private duckMode: 'record' | 'playback' = 'playback';
  private waterTimer: number | null = null;
  private waterNoiseSource: AudioBufferSourceNode | null = null;
  private waterGainNode: GainNode | null = null;
  private danceLoopTimer: number | null = null;
  private danceStep = 0;
  private lullabyTimers: number[] = [];
  private lullabyPlaying = false;

  private computeTargetGain(): number {
    if (this.ducked) {
      return this.duckMode === 'record'
        ? 0.0001
        : Math.max(0.02, 0.14 * this.maxVolumeCap);
    }
    return this.maxVolumeCap;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (!this.masterGainNode && this.ctx) {
      const master = this.ctx.createGain();
      master.gain.value = this.computeTargetGain();
      if (typeof this.ctx.createDynamicsCompressor === 'function') {
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 18;
        comp.ratio.value = 4;
        comp.attack.value = 0.005;
        comp.release.value = 0.14;
        master.connect(comp);
        comp.connect(this.ctx.destination);
        this.compressorNode = comp;
      } else {
        master.connect(this.ctx.destination);
      }
      this.masterGainNode = master;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getOutputNode(ctx: AudioContext): AudioNode {
    return this.masterGainNode ?? ctx.destination;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopWaterLoop();
      this.stopDanceMarimbaLoop();
      this.stopLullaby();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMaxVolumeCap(cap: number): void {
    const safeCap = Number.isFinite(cap) ? Math.max(0.2, Math.min(1, cap)) : 0.85;
    this.maxVolumeCap = safeCap;
    if (!this.ctx || !this.masterGainNode || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      this.masterGainNode.gain.cancelScheduledValues(now);
      this.masterGainNode.gain.setValueAtTime(
        Math.max(0.0001, this.masterGainNode.gain.value),
        now
      );
      this.masterGainNode.gain.linearRampToValueAtTime(
        this.computeTargetGain(),
        now + 0.06
      );
    } catch {
      // Ignore gain ramp errors
    }
  }

  public setAudioDucked(
    ducked: boolean,
    mode: 'record' | 'playback' = 'record'
  ): void {
    this.ducked = ducked;
    this.duckMode = mode;
    if (ducked && mode === 'record') {
      this.stopWaterLoop();
      this.stopDanceMarimbaLoop();
    }
    if (!this.ctx || !this.masterGainNode || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const targetGain = this.computeTargetGain();
      const rampSec = ducked ? (mode === 'record' ? 0.04 : 0.06) : 0.14;
      this.masterGainNode.gain.cancelScheduledValues(now);
      this.masterGainNode.gain.setValueAtTime(
        Math.max(0.0001, this.masterGainNode.gain.value),
        now
      );
      this.masterGainNode.gain.linearRampToValueAtTime(targetGain, now + rampSec);
    } catch {
      // Ignore gain ramp errors
    }
  }

  public isAudioDucked(): boolean {
    return this.ducked;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.12,
    delay = 0,
    slideToFreq?: number
  ): void {
    if (this.ducked && this.duckMode === 'record') return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, slideToFreq),
        now + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playPop(pitchBoost = 1): void {
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone(
      420 * pitchBoost * jitter,
      0.11,
      'sine',
      0.13,
      0,
      780 * pitchBoost
    );
  }

  public playGiggle(): void {
    const notes = [587, 740, 659, 880];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.09, 'triangle', 0.1, idx * 0.07, n * 1.12);
    });
  }

  public playCrunch(): void {
    this.playTone(220, 0.08, 'triangle', 0.14, 0, 140);
    this.playTone(280, 0.09, 'triangle', 0.12, 0.11, 170);
    this.playTone(523, 0.14, 'sine', 0.1, 0.22, 659);
  }

  public playCoin(): void {
    this.playTone(987, 0.09, 'sine', 0.1, 0);
    this.playTone(1318, 0.18, 'sine', 0.11, 0.08);
  }

  public playSparkleChime(): void {
    const notes = [659, 880, 1174, 1568];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.14, 'sine', 0.085, idx * 0.055);
    });
  }

  public playSneeze(): void {
    // Cute little "ah... choo!" slide + gentle noise puff
    this.playTone(460, 0.11, 'sine', 0.09, 0, 690);
    this.playTone(760, 0.14, 'triangle', 0.13, 0.13, 280);
  }

  public playBoing(): void {
    this.playTone(210, 0.24, 'sine', 0.14, 0, 640);
    this.playTone(440, 0.16, 'triangle', 0.09, 0.12, 310);
  }

  public playPurr(): void {
    // Warm gentle cozy hum
    this.playTone(220, 0.26, 'sine', 0.09, 0, 260);
    this.playTone(330, 0.3, 'sine', 0.07, 0.14, 392);
  }

  public playSqueak(): void {
    // Rubber duck / plushie squeak
    this.playTone(920, 0.09, 'sine', 0.11, 0, 1420);
    this.playTone(1240, 0.1, 'sine', 0.1, 0.08, 760);
  }

  public playSnapBack(): void {
    this.playTone(340, 0.09, 'sine', 0.07, 0, 220);
  }

  public isLullabyPlaying(): boolean {
    return this.lullabyPlaying;
  }

  public stopLullaby(): void {
    if (typeof window !== 'undefined') {
      for (const timerId of this.lullabyTimers) {
        window.clearTimeout(timerId);
      }
    }
    this.lullabyTimers = [];
    this.lullabyPlaying = false;
  }

  /**
   * Gentle "Twinkle, Twinkle, Little Star" music-box melody for Bedtime Wind-Down.
   * When called with `onLyricStep` (or options), plays the full 6-phrase melody with synced
   * line-by-line lyric callbacks and clean stop/replay support (respects mute & maxVolumeCap).
   * When called with no arguments, plays a brief soothing opening motif + soft hush.
   */
  public playLullabyHush(
    options?:
      | ((lyric: string, lineIndex: number) => void)
      | {
          onLyricStep?: (lyric: string, lineIndex: number) => void;
          onComplete?: () => void;
        }
  ): void {
    const onLyricStep =
      typeof options === 'function' ? options : options?.onLyricStep;
    const onComplete =
      typeof options === 'function' ? undefined : options?.onComplete;

    this.stopLullaby();

    // Brief gentle lullaby hush when toggled into bedtime without full song lyrics
    if (!onLyricStep && !onComplete) {
      if (this.muted || (this.ducked && this.duckMode === 'record')) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      // Soft Twinkle opening motif (C5, C5, G5, G5, A5, G5)
      const motif = [523.25, 523.25, 783.99, 783.99, 880.0, 783.99];
      motif.forEach((n, idx) => {
        this.playTone(n, 0.44, 'sine', 0.055, idx * 0.24);
      });

      try {
        const durationSec = 0.9;
        const length = Math.floor(ctx.sampleRate * durationSec);
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.05 * white) / 1.05;
          data[i] = lastOut * 1.4;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 520;
        const gain = ctx.createGain();
        const now = ctx.currentTime;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.022, now + 0.16);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.getOutputNode(ctx));
        noise.start(now);
        noise.stop(now + durationSec + 0.02);
      } catch {
        // Ignore Web Audio noise synthesis issues gracefully
      }
      return;
    }

    if (typeof window === 'undefined') return;

    // Full 6-phrase "Twinkle, Twinkle, Little Star" melody (C5 major music box)
    const C5 = 523.25;
    const D5 = 587.33;
    const E5 = 659.25;
    const F5 = 698.46;
    const G5 = 783.99;
    const A5 = 880.0;

    const phrases: ReadonlyArray<{
      lyric: string;
      notes: ReadonlyArray<readonly [number, number]>; // [freqHz, beatMultiplier]
    }> = [
      {
        lyric: 'Twinkle, twinkle, little star,',
        notes: [
          [C5, 1], [C5, 1], [G5, 1], [G5, 1], [A5, 1], [A5, 1], [G5, 2],
        ],
      },
      {
        lyric: 'How I wonder what you are!',
        notes: [
          [F5, 1], [F5, 1], [E5, 1], [E5, 1], [D5, 1], [D5, 1], [C5, 2],
        ],
      },
      {
        lyric: 'Up above the world so high,',
        notes: [
          [G5, 1], [G5, 1], [F5, 1], [F5, 1], [E5, 1], [E5, 1], [D5, 2],
        ],
      },
      {
        lyric: 'Like a diamond in the sky.',
        notes: [
          [G5, 1], [G5, 1], [F5, 1], [F5, 1], [E5, 1], [E5, 1], [D5, 2],
        ],
      },
      {
        lyric: 'Twinkle, twinkle, little star,',
        notes: [
          [C5, 1], [C5, 1], [G5, 1], [G5, 1], [A5, 1], [A5, 1], [G5, 2],
        ],
      },
      {
        lyric: 'How I wonder what you are...',
        notes: [
          [F5, 1], [F5, 1], [E5, 1], [E5, 1], [D5, 1], [D5, 1], [C5, 2.2],
        ],
      },
    ];

    const beatMs = 390;
    this.lullabyPlaying = true;
    let cursorMs = 0;

    phrases.forEach((phrase, phraseIdx) => {
      const phraseStartMs = cursorMs;
      const lineTimer = window.setTimeout(() => {
        if (!this.lullabyPlaying) return;
        onLyricStep?.(phrase.lyric, phraseIdx);
      }, phraseStartMs);
      this.lullabyTimers.push(lineTimer);

      let noteOffsetMs = phraseStartMs;
      phrase.notes.forEach(([freq, beats]) => {
        const durSec = Math.max(0.28, (beats * beatMs) / 1000 * 0.92);
        const noteTimer = window.setTimeout(() => {
          if (!this.lullabyPlaying) return;
          if (this.muted || (this.ducked && this.duckMode === 'record')) return;
          const duckScale = this.ducked ? 0.55 : 1;
          // Warm celesta/music-box bell tone + soft upper octave shimmer
          this.playTone(freq, durSec, 'sine', 0.072 * duckScale, 0);
          this.playTone(freq * 2, durSec * 0.55, 'sine', 0.018 * duckScale, 0.012);
        }, noteOffsetMs);
        this.lullabyTimers.push(noteTimer);
        noteOffsetMs += Math.round(beats * beatMs);
      });

      cursorMs = noteOffsetMs + 220;
    });

    const endTimer = window.setTimeout(() => {
      this.lullabyTimers = [];
      this.lullabyPlaying = false;
      onComplete?.();
    }, cursorMs + 300);
    this.lullabyTimers.push(endTimer);
  }

  /** Soft harp & celesta sparkle arpeggio for the magical bedtime Stars wave. */
  public playStarDanceHarp(): void {
    if (this.muted || (this.ducked && this.duckMode === 'record')) return;
    const harpNotes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98];
    harpNotes.forEach((n, idx) => {
      this.playTone(n, 0.36, 'sine', 0.055, idx * 0.075);
      this.playTone(n * 2, 0.18, 'triangle', 0.014, idx * 0.075 + 0.02);
    });
  }

  public playCelebrate(): void {
    const chord = [523, 659, 784, 1046];
    chord.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.11, idx * 0.075);
    });
  }

  /** Playful wooden Toy Box lid pop + sparkly chime when a toy snaps in. */
  public playToyBoxPop(): void {
    this.playTone(320, 0.09, 'triangle', 0.12, 0, 580);
    this.playTone(784, 0.14, 'sine', 0.1, 0.06, 1046);
  }

  public playRhythmNote(lane: number): void {
    const scale = [523.25, 587.33, 659.25, 783.99];
    const freq = scale[lane % scale.length];
    this.playTone(freq, 0.18, 'triangle', 0.14, 0);
  }

  public playSoftClick(): void {
    this.playTone(460, 0.05, 'sine', 0.06, 0, 520);
  }

  public playTummyRumble(): void {
    // Cute goofy low wobble tummy rumble
    this.playTone(135, 0.22, 'triangle', 0.12, 0, 92);
    this.playTone(108, 0.18, 'sine', 0.11, 0.14, 152);
    this.playTone(124, 0.24, 'triangle', 0.1, 0.28, 86);
  }

  public playDustPuff(): void {
    // Soft comical "poof!" wobble for messy bath nudge
    this.playTone(320, 0.14, 'triangle', 0.09, 0, 140);
    this.playTone(260, 0.12, 'sine', 0.08, 0.08, 420);
  }

  public playChillyShiver(): void {
    // Goofy sparkly xylophone "brrr!" shiver for Rainbow Ice Cream
    const notes = [880, 988, 880, 1046, 988, 1318];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.085, 'sine', 0.09, idx * 0.048);
    });
  }

  public playWandShimmer(): void {
    // Iridescent fairy chime when trailing bubbles with the Bubble Wand
    this.playTone(1046, 0.11, 'sine', 0.065, 0, 1480);
    this.playTone(1318, 0.12, 'sine', 0.055, 0.05, 1760);
  }

  public playPartyHorn(): void {
    // Silly cheerful "toot-toot!" party horn
    this.playTone(440, 0.14, 'sawtooth', 0.065, 0, 587);
    this.playTone(587, 0.26, 'sawtooth', 0.075, 0.15, 784);
    this.playTone(1174, 0.16, 'triangle', 0.08, 0.24, 1046);
  }

  public playDancePad(pad: 'twirl' | 'hop' | 'toot'): void {
    if (pad === 'toot') {
      this.playPartyHorn();
      return;
    }
    if (pad === 'twirl') {
      const swirl = [523, 659, 784, 988, 1046];
      swirl.forEach((n, idx) => {
        this.playTone(n, 0.13, 'triangle', 0.11, idx * 0.055);
      });
      return;
    }
    // Bouncy hop melody
    this.playBoing();
    this.playTone(659, 0.14, 'sine', 0.1, 0.08, 988);
    this.playTone(1046, 0.18, 'triangle', 0.1, 0.18);
  }

  public playDuckQuack(): void {
    this.playTone(520, 0.1, 'triangle', 0.11, 0, 340);
    this.playTone(680, 0.11, 'sine', 0.09, 0.12, 410);
  }

  public playTwinkleThreeNote(): void {
    const notes = [1046, 784, 1318];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.24, 'sine', 0.075, idx * 0.15);
    });
  }

  public playStarlowChime(colorIndex: number): void {
    const baseScale = [587, 659, 740, 880, 440];
    const idx = Math.abs(Math.floor(colorIndex)) % baseScale.length;
    const freq = baseScale[idx];
    this.playTone(freq, 0.22, 'sine', 0.085, 0);
    this.playTone(freq * 2, 0.26, 'sine', 0.045, 0.06);
  }

  /** Starts a continuous soft rain/splash shower loop while the bath faucet is ON. */
  public startWaterLoop(): void {
    if (
      this.muted ||
      this.waterNoiseSource ||
      (this.ducked && this.duckMode === 'record')
    ) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const length = Math.floor(ctx.sampleRate * 1.5);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        // Soft pink-ish filtered water rush
        lastOut = (lastOut + 0.08 * white) / 1.08;
        data[i] = lastOut * 2.2;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1150;
      filter.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.18);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      noise.start();

      this.waterNoiseSource = noise;
      this.waterGainNode = gain;

      // Soft gentle sparkling droplet plinks while water flows
      if (this.waterTimer === null && typeof window !== 'undefined') {
        this.waterTimer = window.setInterval(() => {
          if (!this.muted) {
            this.playTone(
              620 + Math.random() * 480,
              0.07,
              'sine',
              0.04,
              0,
              980 + Math.random() * 320
            );
          }
        }, 280);
      }
    } catch {
      // Ignore audio failures gracefully
    }
  }

  public stopWaterLoop(): void {
    if (this.waterTimer !== null) {
      window.clearInterval(this.waterTimer);
      this.waterTimer = null;
    }
    if (this.waterNoiseSource) {
      try {
        this.waterNoiseSource.stop();
        this.waterNoiseSource.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      this.waterNoiseSource = null;
    }
    if (this.waterGainNode) {
      try {
        this.waterGainNode.disconnect();
      } catch {
        // Ignore
      }
      this.waterGainNode = null;
    }
  }

  /** One gentle, low-volume upward 2-note chime signaling the pet is listening. */
  public playListenChime(): void {
    if (this.muted || (this.ducked && this.duckMode === 'record')) return;
    this.playTone(587, 0.1, 'sine', 0.055, 0);
    this.playTone(880, 0.14, 'sine', 0.05, 0.075);
  }

  /** Warm wooden marimba note helper (fundamental sine + soft 4th-harmonic wooden knock). */
  private playMarimbaNote(freq: number, volume: number, delaySec = 0): void {
    this.playTone(freq, 0.19, 'sine', volume, delaySec);
    this.playTone(freq * 4, 0.035, 'triangle', volume * 0.18, delaySec);
  }

  /**
   * Joyful Web Audio marimba beat loop for Dance Party (strictly respects maxVolumeCap & mute).
   * Fires `onBeat(step)` on every beat so pet bop & tappable beat sparkles stay synced.
   */
  public startDanceMarimbaLoop(onBeat?: (step: number) => void): void {
    if (this.muted || (this.ducked && this.duckMode === 'record')) return;
    if (this.danceLoopTimer !== null) return;
    const ctx = this.ensureContext();
    if (!ctx || typeof window === 'undefined') return;

    // Cheerful C-major pentatonic toddler marimba groove (8-step bar at ~112 BPM)
    const melody = [523, 659, 784, 659, 880, 784, 659, 587];
    const bass = [262, 0, 196, 0, 220, 0, 196, 0];

    const playStep = () => {
      if (this.muted || (this.ducked && this.duckMode === 'record')) {
        this.stopDanceMarimbaLoop();
        return;
      }
      const step = this.danceStep % melody.length;
      const melFreq = melody[step];
      const bassFreq = bass[step];
      const duckScale = this.ducked ? 0.35 : 1;

      this.playMarimbaNote(melFreq, 0.075 * duckScale, 0);
      if (bassFreq > 0) {
        this.playMarimbaNote(bassFreq, 0.06 * duckScale, 0);
      }
      // Subtle off-beat marimba sparkle on beats 2 & 6
      if (step === 2 || step === 6) {
        this.playMarimbaNote(melFreq * 1.5, 0.035 * duckScale, 0.25);
      }
      onBeat?.(this.danceStep);
      this.danceStep += 1;
    };

    playStep();
    this.danceLoopTimer = window.setInterval(playStep, 520);
  }

  public stopDanceMarimbaLoop(): void {
    if (this.danceLoopTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.danceLoopTimer);
      this.danceLoopTimer = null;
    }
  }

  public playBeatSparkle(step = 0): void {
    const pentatonic = [784, 880, 1046, 1175, 1318];
    const freq = pentatonic[Math.abs(step) % pentatonic.length];
    this.playMarimbaNote(freq, 0.095, 0);
    this.playTone(freq * 1.5, 0.14, 'sine', 0.05, 0.05);
  }

  public playMaracaRattle(): void {
    this.playTone(1350, 0.045, 'triangle', 0.06, 0, 1620);
    this.playTone(1580, 0.045, 'triangle', 0.055, 0.055, 1280);
    this.playTone(1440, 0.05, 'triangle', 0.06, 0.11, 1740);
  }

  public playPeekabooPop(): void {
    this.playTone(440, 0.11, 'sine', 0.09, 0, 680);
    this.playTone(784, 0.16, 'triangle', 0.1, 0.1, 1046);
    this.playTone(1046, 0.18, 'sine', 0.08, 0.2);
  }

  public playChestFanfare(): void {
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.2, 'triangle', 0.095, idx * 0.07);
    });
  }

  public playRainbowTreatSfx(): void {
    const shimmer = [587, 740, 880, 1175, 1397];
    shimmer.forEach((n, idx) => {
      this.playTone(n, 0.17, 'sine', 0.08, idx * 0.055);
    });
  }
}

export const soundFx = new SoundEngine();
