/**
 * Tiny synthesizer for Orbit Lock. No audio files: every cue is generated with
 * Web Audio oscillators so the game stays lightweight and license-free.
 */

type AudioContextCtor = new (options?: AudioContextOptions) => AudioContext;

function getCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private muted = false;

  get isMuted(): boolean {
    return this.muted;
  }

  /** Must be called from a user gesture at least once so autoplay policies allow sound. */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => undefined);
      return;
    }
    const Ctor = getCtor();
    if (!Ctor) return;
    try {
      this.ctx = new Ctor();
    } catch {
      this.ctx = null;
      return;
    }
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => undefined);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.5, this.ctx.currentTime, 0.015);
    }
  }

  private tone(
    frequency: number,
    options: {
      delay?: number;
      duration?: number;
      type?: OscillatorType;
      gain?: number;
      slideTo?: number;
      destination?: AudioNode;
    } = {},
  ): void {
    if (!this.ctx || !this.master || this.muted) return;
    const { delay = 0, duration = 0.18, type = 'triangle', gain = 0.16, slideTo, destination } = options;
    const ctx = this.ctx;
    const start = ctx.currentTime + 0.005 + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, frequency), start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(env);
    env.connect(destination ?? this.master);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  private noise(duration = 0.08, gain = 0.05, delay = 0): void {
    if (!this.ctx || !this.master || this.muted) return;
    const ctx = this.ctx;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 4200;
    const env = ctx.createGain();
    env.gain.value = gain;
    src.connect(filter);
    filter.connect(env);
    env.connect(this.master);
    src.start(ctx.currentTime + 0.005 + delay);
  }

  click(): void {
    this.tone(660, { duration: 0.06, type: 'sine', gain: 0.08 });
  }

  start(): void {
    this.tone(392, { duration: 0.14, type: 'triangle', gain: 0.13 });
    this.tone(587.33, { delay: 0.09, duration: 0.22, type: 'triangle', gain: 0.14 });
    this.tone(783.99, { delay: 0.17, duration: 0.26, type: 'sine', gain: 0.08 });
  }

  hit(combo: number): void {
    const index = Math.max(0, combo - 1) % PENTATONIC.length;
    const octave = combo > 10 ? 2 : 1;
    const freq = PENTATONIC[index] * octave;
    this.tone(freq, { duration: 0.16, type: 'triangle', gain: 0.16 });
    this.tone(freq * 2, { duration: 0.1, type: 'sine', gain: 0.06, delay: 0.01 });
    this.noise(0.045, 0.03);
  }

  perfect(combo: number): void {
    const index = Math.max(0, combo - 1) % 3;
    const root = [659.25, 783.99, 880.0][index];
    this.tone(root, { duration: 0.14, type: 'triangle', gain: 0.15 });
    this.tone(root * 1.25, { delay: 0.06, duration: 0.16, type: 'triangle', gain: 0.13 });
    this.tone(root * 1.5, { delay: 0.12, duration: 0.24, type: 'sine', gain: 0.10 });
    this.noise(0.06, 0.04);
  }

  miss(): void {
    this.tone(146.83, { duration: 0.26, type: 'sawtooth', gain: 0.11, slideTo: 73.42 });
    this.tone(110, { duration: 0.2, type: 'square', gain: 0.04, slideTo: 55 });
  }

  flip(): void {
    this.tone(523.25, { duration: 0.1, type: 'sine', gain: 0.09, slideTo: 880 });
    this.tone(880, { delay: 0.11, duration: 0.16, type: 'triangle', gain: 0.08 });
  }

  gameOver(): void {
    const notes = [440, 349.23, 293.66, 220];
    notes.forEach((freq, i) => {
      this.tone(freq, { delay: i * 0.12, duration: 0.3, type: 'triangle', gain: 0.12 - i * 0.015 });
    });
  }
}
