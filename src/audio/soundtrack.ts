/**
 * A tiny generative soundtrack for 6-second exports: 120 BPM, three bars,
 * Am → F → G. Everything is synthesized with Web Audio so there are no
 * licensed samples or external assets, and the output is routed straight
 * into the MediaRecorder stream (not the speakers).
 */

export interface SoundtrackHandle {
  stream: MediaStream;
  stop: () => void;
  context: AudioContext;
}

const BPM = 120;
const BEAT = 60 / BPM;
const SIXTEENTH = BEAT / 4;
const BARS = 3;
const SIXTEENTH_STEPS = 4 * 4 * BARS;

const midiToFreq = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

type AudioContextCtor = new (options?: AudioContextOptions) => AudioContext;

function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

export function isSoundtrackSupported(): boolean {
  return getAudioContextCtor() !== null;
}

export async function startPulseSoundtrack(): Promise<SoundtrackHandle | null> {
  const Ctor = getAudioContextCtor();
  if (!Ctor) return null;

  let ctx: AudioContext;
  try {
    ctx = new Ctor({ sampleRate: 48000 });
  } catch {
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
  }

  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      // If the browser blocks audio, export still proceeds silently.
    }
  }

  const master = ctx.createGain();
  master.gain.value = 0.82;

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -16;
  compressor.knee.value = 18;
  compressor.ratio.value = 4;
  compressor.attack.value = 0.004;
  compressor.release.value = 0.22;

  const streamDest = ctx.createMediaStreamDestination();
  compressor.connect(master);
  master.connect(streamDest);

  // Music bus gets a sidechain-style duck on every kick.
  const musicBus = ctx.createGain();
  musicBus.gain.value = 1;
  musicBus.connect(compressor);

  // Drum bus bypasses the duck.
  const drumBus = ctx.createGain();
  drumBus.gain.value = 1;
  drumBus.connect(compressor);

  // Shared white-noise buffer for hats, claps, shakers.
  const noiseBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.2), ctx.sampleRate);
  const noiseData = noiseBuffer.getChannelData(0);
  let seed = 1337;
  for (let i = 0; i < noiseData.length; i += 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    noiseData[i] = (seed / 0xffffffff) * 2 - 1;
  }

  const startAt = ctx.currentTime + 0.07;

  // --- Delay send for plucks ------------------------------------------------
  const delay = ctx.createDelay(1);
  delay.delayTime.value = SIXTEENTH * 3;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.26;
  const delayWet = ctx.createGain();
  delayWet.gain.value = 0.2;
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(delayWet);
  delayWet.connect(musicBus);

  const panner = (pan: number): StereoPannerNode | GainNode => {
    if (typeof ctx.createStereoPanner === 'function') {
      const node = ctx.createStereoPanner();
      node.pan.value = pan;
      return node;
    }
    return ctx.createGain();
  };

  // --- Instruments -----------------------------------------------------------
  const kick = (t: number, level = 0.9) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(158, t);
    osc.frequency.exponentialRampToValueAtTime(46, t + 0.11);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    osc.connect(gain);
    gain.connect(drumBus);
    osc.start(t);
    osc.stop(t + 0.32);

    // Short click transient
    const click = ctx.createOscillator();
    const clickGain = ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(1800, t);
    click.frequency.exponentialRampToValueAtTime(600, t + 0.02);
    clickGain.gain.setValueAtTime(0.12, t);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    click.connect(clickGain);
    clickGain.connect(drumBus);
    click.start(t);
    click.stop(t + 0.035);
  };

  const noiseHit = (
    t: number,
    duration: number,
    level: number,
    type: BiquadFilterType,
    frequency: number,
    q = 1,
    offset = 0,
  ) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(drumBus);
    src.start(t, offset % 1);
    src.stop(t + duration + 0.02);
  };

  const clap = (t: number) => {
    noiseHit(t, 0.1, 0.13, 'bandpass', 1700, 1.1, 0.12);
    noiseHit(t + 0.012, 0.13, 0.09, 'bandpass', 2100, 1.3, 0.4);
  };

  const bass = (t: number, midi: number, duration: number, level: number) => {
    const saw = ctx.createOscillator();
    saw.type = 'sawtooth';
    saw.frequency.value = midiToFreq(midi);
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.value = midiToFreq(midi);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.8;
    filter.frequency.setValueAtTime(620, t);
    filter.frequency.exponentialRampToValueAtTime(170, t + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    saw.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(musicBus);
    saw.start(t);
    sub.start(t);
    saw.stop(t + duration + 0.02);
    sub.stop(t + duration + 0.02);
  };

  const pluck = (t: number, midi: number, level: number, pan: number) => {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = midiToFreq(midi);
    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.value = midiToFreq(midi + 12);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.1;
    filter.frequency.setValueAtTime(4200, t);
    filter.frequency.exponentialRampToValueAtTime(900, t + 0.16);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.value = 0.25;
    const panNode = panner(pan);
    osc.connect(filter);
    overtone.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(gain);
    gain.connect(panNode);
    panNode.connect(musicBus);
    panNode.connect(delay);
    osc.start(t);
    overtone.start(t);
    osc.stop(t + 0.26);
    overtone.stop(t + 0.26);
  };

  const pad = (barStart: number, notes: number[]) => {
    const hold = BEAT * 4;
    notes.forEach((note, index) => {
      for (const detune of [-7, 7]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = midiToFreq(note);
        osc.detune.value = detune;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 1050 + index * 160;
        filter.Q.value = 0.7;
        const gain = ctx.createGain();
        const peak = 0.023;
        gain.gain.setValueAtTime(0.0001, barStart);
        gain.gain.linearRampToValueAtTime(peak, barStart + 0.28);
        gain.gain.setValueAtTime(peak, barStart + hold - 0.32);
        gain.gain.exponentialRampToValueAtTime(0.0001, barStart + hold + 0.04);
        const panNode = panner(((index % 2 === 0 ? -1 : 1) * (0.25 + index * 0.08)) + (detune > 0 ? 0.12 : -0.12));
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(panNode);
        panNode.connect(musicBus);
        osc.start(barStart);
        osc.stop(barStart + hold + 0.06);
      }
    });
  };

  // --- Arrangement: Am → F → G, three bars at 120 BPM -------------------------
  const bars = [
    { bass: 33, chord: [57, 60, 64, 67], arp: [69, 72, 76, 79] }, // Am7
    { bass: 29, chord: [53, 57, 60, 64], arp: [65, 69, 72, 76] }, // Fmaj7
    { bass: 31, chord: [55, 59, 62, 67], arp: [67, 71, 74, 79] }, // G
  ];
  const arpPattern = [0, 2, 1, 3, 2, 1, 3, 2, 0, 2, 1, 3, 2, 3, 1, 2];
  const bassPattern = [1, 0.55, 0.82, 0.55, 1, 0.55, 0.85, 0.72];

  for (let bar = 0; bar < BARS; bar += 1) {
    const barStart = startAt + bar * BEAT * 4;
    const data = bars[bar];

    pad(barStart, data.chord);

    for (let step = 0; step < 16; step += 1) {
      const t = barStart + step * SIXTEENTH;

      // Drums
      if (step % 4 === 0) kick(t, step === 0 ? 0.98 : 0.9);
      if (step % 4 === 2) clap(t);
      if (step % 2 === 1) noiseHit(t, 0.036, 0.055, 'highpass', 8600, 0.7, step * 0.07);
      noiseHit(t, 0.018, step % 4 === 2 ? 0.026 : 0.016, 'highpass', 6800, 0.8, 0.2 + step * 0.031);

      // Bass on 8ths
      if (step % 2 === 0) {
        const eighth = step / 2;
        const octave = eighth === 7 ? 12 : 0;
        bass(t, data.bass + octave, SIXTEENTH * 1.75, 0.24 * bassPattern[eighth]);
      }

      // 16th-note pluck arpeggio
      const tone = data.arp[arpPattern[step]];
      const level = (step % 4 === 0 ? 0.085 : step % 2 === 0 ? 0.06 : 0.045) * (bar === 0 ? 0.88 : 1);
      pluck(t, tone, level, step % 2 === 0 ? -0.28 : 0.28);
      if (bar === 2 && step >= 8) {
        // Lift into the loop point
        pluck(t + SIXTEENTH / 2, tone + 12, level * 0.45, step % 2 === 0 ? 0.4 : -0.4);
      }
    }

    // Sidechain-style pumping on the music bus
    for (let beat = 0; beat < 4; beat += 1) {
      const t = barStart + beat * BEAT;
      musicBus.gain.setValueAtTime(1, t - 0.006);
      musicBus.gain.linearRampToValueAtTime(0.58, t + 0.014);
      musicBus.gain.linearRampToValueAtTime(1, t + 0.24);
    }
  }

  // Gentle upward lift / final gain trim at the tail to avoid clicks.
  master.gain.setValueAtTime(0.82, startAt);
  master.gain.setValueAtTime(0.82, startAt + 5.7);
  master.gain.linearRampToValueAtTime(0.0001, startAt + 5.98);

  const stream = streamDest.stream;
  let stopped = false;

  return {
    stream,
    context: ctx,
    stop() {
      if (stopped) return;
      stopped = true;
      stream.getTracks().forEach((track) => track.stop());
      window.setTimeout(() => {
        void ctx.close().catch(() => undefined);
      }, 250);
    },
  };
}

export const SOUNDTRACK_META = { bpm: BPM, beats: SIXTEENTH_STEPS / 4, bars: BARS } as const;
