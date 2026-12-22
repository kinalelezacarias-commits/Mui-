/**
 * Motor de áudio acústico MUIÉ: Violino, Guitarra Acústica e Piano (Web Audio API).
 * Composição 100% original em Sol maior / Mi menor no ritmo emotivo 6/8 de balada indie acústica.
 * Usa síntese Karplus-Strong real para as cordas da guitarra, formantes de caixa acústica e
 * vibrato tardio expressivo para o violino, e cama quente de piano feltro com reverb de sala.
 */

interface BalladChord {
  name: string;
  celloRoot: number;
  pianoBass: number[];
  pianoMid: number[];
  guitarArp: number[]; // 6 cordas/notas para o padrão de dedilhado 6/8
  violinPhrase: Array<{ step: number; freq: number; dur: number; vel: number; slideFrom?: number }>;
  violinSwell: Array<{ step: number; freq: number; dur: number; vel: number; slideFrom?: number; harmony?: number }>;
}

// Balanço emocional 6/8 (cada passo = 1 colcheia, ~70 BPM por semínima pontuada)
const EIGHTH_DUR = 0.285;
const STEPS_PER_BAR = 6;
const BARS_PER_CHORD = 2; // 12 colcheias (~3.42s) por acorde
const STEPS_PER_CHORD = STEPS_PER_BAR * BARS_PER_CHORD;

// Progressão original luminosa e nostálgica em Sol Maior: Gadd9 -> Em7 -> Cmaj9 -> Dsus4/D
const PROGRESSION: BalladChord[] = [
  {
    name: 'Gadd9',
    celloRoot: 98.0, // G2
    pianoBass: [98.0, 146.83], // G2 D3
    pianoMid: [196.0, 220.0, 246.94, 293.66], // G3 A3 B3 D4
    guitarArp: [196.0, 293.66, 246.94, 392.0, 293.66, 220.0], // G3 D4 B3 G4 D4 A3
    violinPhrase: [
      { step: 0, freq: 587.33, dur: 6, vel: 0.72 },                    // D5
      { step: 6, freq: 493.88, dur: 3, vel: 0.60, slideFrom: 587.33 }, // B4
      { step: 9, freq: 587.33, dur: 3, vel: 0.66, slideFrom: 493.88 }, // D5
    ],
    violinSwell: [
      { step: 0, freq: 783.99, dur: 6, vel: 0.78, harmony: 587.33 },                     // G5 + D5
      { step: 6, freq: 739.99, dur: 3, vel: 0.68, slideFrom: 783.99, harmony: 493.88 },  // F#5 + B4
      { step: 9, freq: 587.33, dur: 3, vel: 0.64, slideFrom: 659.25, harmony: 440.0 },   // D5 + A4
    ],
  },
  {
    name: 'Em7',
    celloRoot: 82.41, // E2
    pianoBass: [82.41, 123.47], // E2 B2
    pianoMid: [164.81, 196.0, 246.94, 293.66], // E3 G3 B3 D4
    guitarArp: [164.81, 246.94, 196.0, 293.66, 246.94, 196.0], // E3 B3 G3 D4 B3 G3
    violinPhrase: [
      { step: 0, freq: 659.25, dur: 5, vel: 0.76, slideFrom: 587.33 }, // E5
      { step: 5, freq: 587.33, dur: 3, vel: 0.64 },                    // D5
      { step: 8, freq: 493.88, dur: 4, vel: 0.62, slideFrom: 587.33 }, // B4
    ],
    violinSwell: [
      { step: 0, freq: 659.25, dur: 5, vel: 0.80, slideFrom: 587.33, harmony: 493.88 }, // E5 + B4
      { step: 5, freq: 783.99, dur: 4, vel: 0.76, slideFrom: 659.25, harmony: 587.33 }, // G5 + D5
      { step: 9, freq: 659.25, dur: 3, vel: 0.66, harmony: 493.88 },                    // E5 + B4
    ],
  },
  {
    name: 'Cmaj9',
    celloRoot: 130.81, // C3
    pianoBass: [65.41, 130.81], // C2 C3
    pianoMid: [196.0, 246.94, 293.66, 329.63], // G3 B3 D4 E4
    guitarArp: [130.81, 196.0, 246.94, 329.63, 293.66, 246.94], // C3 G3 B3 E4 D4 B3
    violinPhrase: [
      { step: 0, freq: 523.25, dur: 6, vel: 0.70, slideFrom: 493.88 }, // C5
      { step: 6, freq: 587.33, dur: 3, vel: 0.68, slideFrom: 523.25 }, // D5
      { step: 9, freq: 659.25, dur: 3, vel: 0.72, slideFrom: 587.33 }, // E5
    ],
    violinSwell: [
      { step: 0, freq: 987.77, dur: 5, vel: 0.74, slideFrom: 783.99, harmony: 659.25 }, // B5 + E5
      { step: 5, freq: 783.99, dur: 4, vel: 0.76, slideFrom: 987.77, harmony: 587.33 }, // G5 + D5
      { step: 9, freq: 659.25, dur: 3, vel: 0.68, harmony: 493.88 },                    // E5 + B4
    ],
  },
  {
    name: 'Dsus4-D',
    celloRoot: 146.83, // D3
    pianoBass: [73.42, 146.83], // D2 D3
    pianoMid: [220.0, 293.66, 392.0, 369.99], // A3 D4 G4 -> F#4
    guitarArp: [146.83, 220.0, 293.66, 392.0, 369.99, 293.66], // D3 A3 D4 G4 F#4 D4
    violinPhrase: [
      { step: 0, freq: 587.33, dur: 6, vel: 0.72, slideFrom: 659.25 }, // D5
      { step: 6, freq: 440.0, dur: 3, vel: 0.58, slideFrom: 493.88 },  // A4
      { step: 9, freq: 587.33, dur: 3, vel: 0.64, slideFrom: 493.88 }, // D5 (sobe de volta para Sol)
    ],
    violinSwell: [
      { step: 0, freq: 783.99, dur: 4, vel: 0.78, slideFrom: 659.25, harmony: 587.33 }, // G5 + D5
      { step: 4, freq: 739.99, dur: 4, vel: 0.74, slideFrom: 783.99, harmony: 440.0 },  // F#5 + A4
      { step: 8, freq: 587.33, dur: 4, vel: 0.66, slideFrom: 659.25, harmony: 369.99 }, // D5 + F#4
    ],
  },
];

function createWarmHallReverb(ctx: AudioContext, duration = 3.2, decay = 2.3): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const impulse = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, decay);
      // Leve suavização inicial para soar a sala de madeira acolhedora
      const swell = Math.min(1, i / (sampleRate * 0.025));
      data[i] = (Math.random() * 2 - 1) * env * swell * 0.45;
    }
  }
  return impulse;
}

/**
 * Síntese Karplus-Strong para cordas reais de guitarra acústica (dedilhado suave).
 */
function createAcousticGuitarBuffer(ctx: AudioContext, freq: number, duration = 2.6): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const out = buffer.getChannelData(0);

  const period = Math.max(2, Math.floor(sampleRate / freq));
  const ring = new Float32Array(period);

  // Excitação suave de dedo/unha (ruído suavizado -> timbre quente de madeira)
  let prev = 0;
  for (let i = 0; i < period; i++) {
    const white = Math.random() * 2 - 1;
    prev = prev * 0.45 + white * 0.55;
    ring[i] = prev * 0.85;
  }

  // Amortecimento ligeiramente mais quente em cordas agudas
  const damping = freq > 300 ? 0.9945 : 0.9968;
  let idx = 0;
  for (let i = 0; i < length; i++) {
    const curr = ring[idx];
    const next = ring[(idx + 1) % period];
    const avg = (curr + next) * 0.5 * damping;
    ring[idx] = avg;
    out[i] = curr;
    idx = (idx + 1) % period;
  }

  // Fade-out limpo no final da cauda da corda
  const fadeSamples = Math.floor(sampleRate * 0.08);
  for (let i = 0; i < fadeSamples; i++) {
    out[length - 1 - i] *= i / fadeSamples;
  }

  return buffer;
}

class MuieAmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private guitarBus: GainNode | null = null;
  private pianoBus: GainNode | null = null;
  private violinBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private guitarCache: Map<string, AudioBuffer> = new Map();

  private isPlaying = false;
  private schedulerTimer: number | null = null;
  private fadeOutTimer: number | null = null;
  private nextStepTime = 0;
  private currentStep = 0;
  private activeSources: Set<AudioScheduledSourceNode> = new Set();
  private visibilityHandler: (() => void) | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx) return this.ctx;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 22;
    compressor.ratio.value = 2.8;
    compressor.attack.value = 0.025;
    compressor.release.value = 0.28;

    const guitarBus = ctx.createGain();
    guitarBus.gain.value = 0.68;

    const pianoBus = ctx.createGain();
    pianoBus.gain.value = 0.56;

    const violinBus = ctx.createGain();
    violinBus.gain.value = 0.62;

    const reverbSend = ctx.createGain();
    reverbSend.gain.value = 0.58;

    guitarBus.connect(masterGain);
    pianoBus.connect(masterGain);
    violinBus.connect(masterGain);

    try {
      const convolver = ctx.createConvolver();
      convolver.buffer = createWarmHallReverb(ctx, 3.3, 2.35);

      const reverbFilter = ctx.createBiquadFilter();
      reverbFilter.type = 'lowpass';
      reverbFilter.frequency.value = 2800;

      reverbSend.connect(convolver);
      convolver.connect(reverbFilter);
      reverbFilter.connect(masterGain);
    } catch {
      reverbSend.gain.value = 0.14;
      reverbSend.connect(masterGain);
    }

    masterGain.connect(compressor);
    compressor.connect(ctx.destination);

    this.ctx = ctx;
    this.masterGain = masterGain;
    this.guitarBus = guitarBus;
    this.pianoBus = pianoBus;
    this.violinBus = violinBus;
    this.reverbSend = reverbSend;

    this.ensureVisibilityListener();
    return ctx;
  }

  private ensureVisibilityListener() {
    if (typeof document === 'undefined' || this.visibilityHandler) return;
    this.visibilityHandler = () => {
      if (!this.isPlaying || !this.ctx) return;
      if (document.hidden) {
        this.clearScheduler();
      } else {
        this.nextStepTime = this.ctx.currentTime + 0.08;
        this.startScheduler();
      }
    };
    document.addEventListener('visibilitychange', this.visibilityHandler);
  }

  private trackSource(node: AudioScheduledSourceNode, onDone?: () => void) {
    this.activeSources.add(node);
    node.onended = () => {
      this.activeSources.delete(node);
      onDone?.();
    };
  }

  private getGuitarPluck(freq: number): AudioBuffer | null {
    if (!this.ctx) return null;
    const key = freq.toFixed(1);
    const cached = this.guitarCache.get(key);
    if (cached) return cached;

    const buf = createAcousticGuitarBuffer(this.ctx, freq, 2.7);
    this.guitarCache.set(key, buf);
    return buf;
  }

  /**
   * Guitarra acústica dedilhada quente (posicionada ligeiramente à esquerda).
   */
  private triggerGuitarPluck(freq: number, time: number, vel: number, isThumb = false) {
    if (!this.ctx || !this.guitarBus || !this.reverbSend) return;
    const ctx = this.ctx;
    const buf = this.getGuitarPluck(freq);
    if (!buf) return;

    const src = ctx.createBufferSource();
    src.buffer = buf;

    // Corpo quente de madeira de guitarra acústica
    const body = ctx.createBiquadFilter();
    body.type = 'peaking';
    body.frequency.value = isThumb ? 195 : 285;
    body.Q.value = 1.2;
    body.gain.value = 3.8;

    const silk = ctx.createBiquadFilter();
    silk.type = 'lowpass';
    silk.frequency.value = isThumb ? 2100 : 3100;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vel * 0.44, time + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 2.4);

    const revSend = ctx.createGain();
    revSend.gain.value = 0.34;

    const pan =
      typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    src.connect(body);
    body.connect(silk);
    silk.connect(gain);

    if (pan) {
      pan.pan.value = isThumb ? -0.14 : -0.26;
      gain.connect(pan);
      pan.connect(this.guitarBus);
      pan.connect(revSend);
    } else {
      gain.connect(this.guitarBus);
      gain.connect(revSend);
    }
    revSend.connect(this.reverbSend);

    this.trackSource(src, () => {
      src.disconnect();
      body.disconnect();
      silk.disconnect();
      gain.disconnect();
      revSend.disconnect();
      pan?.disconnect();
    });

    src.start(time);
  }

  /**
   * Fundo de piano feltro quente e profundo (notas longas e acolhedoras).
   */
  private triggerPianoNote(freq: number, time: number, dur: number, vel: number, panVal = 0) {
    if (!this.ctx || !this.pianoBus || !this.reverbSend) return;
    const ctx = this.ctx;

    const f1 = ctx.createOscillator();
    f1.type = 'sine';
    f1.frequency.setValueAtTime(freq, time);

    const f2 = ctx.createOscillator();
    f2.type = 'triangle';
    f2.frequency.setValueAtTime(freq * 2, time);

    const f3 = ctx.createOscillator();
    f3.type = 'sine';
    f3.frequency.setValueAtTime(freq * 3, time);

    const mix2 = ctx.createGain();
    mix2.gain.value = 0.24;
    const mix3 = ctx.createGain();
    mix3.gain.value = 0.06;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1650, time);
    filter.frequency.exponentialRampToValueAtTime(480, time + Math.min(dur, 2.8));

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vel * 0.19, time + 0.028);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, vel * 0.065), time + 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    const revSend = ctx.createGain();
    revSend.gain.value = 0.48;

    const pan =
      typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;

    f1.connect(filter);
    f2.connect(mix2);
    mix2.connect(filter);
    f3.connect(mix3);
    mix3.connect(filter);
    filter.connect(gain);

    if (pan) {
      pan.pan.value = panVal;
      gain.connect(pan);
      pan.connect(this.pianoBus);
      pan.connect(revSend);
    } else {
      gain.connect(this.pianoBus);
      gain.connect(revSend);
    }
    revSend.connect(this.reverbSend);

    this.trackSource(f1, () => {
      f1.disconnect();
      f2.disconnect();
      f3.disconnect();
      mix2.disconnect();
      mix3.disconnect();
      filter.disconnect();
      gain.disconnect();
      revSend.disconnect();
      pan?.disconnect();
    });

    f1.start(time);
    f2.start(time);
    f3.start(time);
    f1.stop(time + dur + 0.1);
    f2.stop(time + dur + 0.1);
    f3.stop(time + dur + 0.1);
  }

  /**
   * Violino solo expressivo com vibrato tardio natural, arco suave e formantes de madeira.
   */
  private triggerViolinNote(
    freq: number,
    time: number,
    dur: number,
    vel: number,
    slideFrom?: number,
    panVal = 0.18
  ) {
    if (!this.ctx || !this.violinBus || !this.reverbSend) return;
    const ctx = this.ctx;

    const saw = ctx.createOscillator();
    saw.type = 'sawtooth';

    const tri = ctx.createOscillator();
    tri.type = 'triangle';

    // Pequena desafinação natural para calor acústico de arco
    const startFreq = slideFrom ?? freq * 0.996;
    const slideTime = slideFrom ? 0.16 : 0.08;
    saw.frequency.setValueAtTime(startFreq, time);
    saw.frequency.exponentialRampToValueAtTime(freq, time + slideTime);
    tri.frequency.setValueAtTime(startFreq * 1.0018, time);
    tri.frequency.exponentialRampToValueAtTime(freq * 1.0018, time + slideTime);

    // Vibrato expressivo que entra suavemente após o ataque do arco
    const vibLfo = ctx.createOscillator();
    vibLfo.type = 'sine';
    vibLfo.frequency.value = 5.35;

    const vibGain = ctx.createGain();
    vibGain.gain.setValueAtTime(0, time);
    vibGain.gain.linearRampToValueAtTime(0, time + Math.min(0.24, dur * 0.2));
    vibGain.gain.linearRampToValueAtTime(freq * 0.0085, time + Math.min(0.65, dur * 0.55));
    vibGain.gain.linearRampToValueAtTime(freq * 0.004, time + dur);

    vibLfo.connect(vibGain);
    vibGain.connect(saw.frequency);
    vibGain.connect(tri.frequency);

    const sawMix = ctx.createGain();
    sawMix.gain.value = 0.36;
    const triMix = ctx.createGain();
    triMix.gain.value = 0.64;

    // Formantes de caixa acústica do violino (calor + brilho cantado sem aspereza)
    const bodyWarm = ctx.createBiquadFilter();
    bodyWarm.type = 'peaking';
    bodyWarm.frequency.value = 480;
    bodyWarm.Q.value = 1.1;
    bodyWarm.gain.value = 5.2;

    const singingFormant = ctx.createBiquadFilter();
    singingFormant.type = 'peaking';
    singingFormant.frequency.value = 1750;
    singingFormant.Q.value = 1.4;
    singingFormant.gain.value = 2.6;

    const silkLp = ctx.createBiquadFilter();
    silkLp.type = 'lowpass';
    silkLp.frequency.setValueAtTime(1450, time);
    silkLp.frequency.linearRampToValueAtTime(2650, time + dur * 0.42);
    silkLp.frequency.linearRampToValueAtTime(1550, time + dur);

    // Envelope suave de arco (crescendo emocional + soltura aveludada)
    const attack = Math.min(0.28, dur * 0.26);
    const release = Math.min(0.42, dur * 0.32);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vel * 0.145, time + attack);
    gain.gain.linearRampToValueAtTime(vel * 0.16, time + dur * 0.56);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + release);

    const revSend = ctx.createGain();
    revSend.gain.value = 0.68;

    const pan =
      typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;

    saw.connect(sawMix);
    tri.connect(triMix);
    sawMix.connect(bodyWarm);
    triMix.connect(bodyWarm);
    bodyWarm.connect(singingFormant);
    singingFormant.connect(silkLp);
    silkLp.connect(gain);

    if (pan) {
      pan.pan.value = panVal;
      gain.connect(pan);
      pan.connect(this.violinBus);
      pan.connect(revSend);
    } else {
      gain.connect(this.violinBus);
      gain.connect(revSend);
    }
    revSend.connect(this.reverbSend);

    this.trackSource(saw, () => {
      saw.disconnect();
      tri.disconnect();
      vibLfo.disconnect();
      vibGain.disconnect();
      sawMix.disconnect();
      triMix.disconnect();
      bodyWarm.disconnect();
      singingFormant.disconnect();
      silkLp.disconnect();
      gain.disconnect();
      revSend.disconnect();
      pan?.disconnect();
    });

    saw.start(time);
    tri.start(time);
    vibLfo.start(time);
    const endAt = time + dur + release + 0.08;
    saw.stop(endAt);
    tri.stop(endAt);
    vibLfo.stop(endAt);
  }

  /**
   * Violoncelo grave suave para sustentar a emoção por baixo da guitarra e do piano.
   */
  private triggerCelloBed(freq: number, time: number, dur: number, vel: number) {
    if (!this.ctx || !this.violinBus || !this.reverbSend) return;
    const ctx = this.ctx;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, time);
    lp.frequency.linearRampToValueAtTime(520, time + dur * 0.5);
    lp.frequency.linearRampToValueAtTime(300, time + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vel * 0.12, time + 0.85);
    gain.gain.linearRampToValueAtTime(vel * 0.10, time + dur - 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.3);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.violinBus);
    gain.connect(this.reverbSend);

    this.trackSource(osc, () => {
      osc.disconnect();
      lp.disconnect();
      gain.disconnect();
    });

    osc.start(time);
    osc.stop(time + dur + 0.38);
  }

  private scheduleStep(step: number, time: number) {
    const cycle = Math.floor(step / (STEPS_PER_CHORD * PROGRESSION.length));
    const chordIdx = Math.floor(step / STEPS_PER_CHORD) % PROGRESSION.length;
    const chordStep = step % STEPS_PER_CHORD; // 0..11
    const barStep = step % STEPS_PER_BAR;     // 0..5
    const chord = PROGRESSION[chordIdx];

    // Crescimento emocional orgânico:
    // Ciclo 0: íntimo (guitarra + piano + violino delicado)
    // Ciclos ímpares: intenso e emocionante (violino mais agudo + harmonia + violoncelo)
    const isSwell = cycle % 2 === 1;
    const human = () => (Math.random() - 0.5) * 0.011;

    // 1. Guitarra acústica em balanço contínuo 6/8 (dedilhado natural e respirável)
    const arpFreq = chord.guitarArp[barStep];
    const isThumb = barStep === 0 || barStep === 3;
    const guitarVel = barStep === 0 ? 0.92 : barStep === 3 ? 0.72 : 0.56 + (barStep % 2) * 0.08;
    // Pequeno detalhe de variação Dsus4 -> D no acorde 4
    const guitarNote =
      chordIdx === 3 && chordStep >= 6 && barStep === 3 ? 369.99 : arpFreq;
    this.triggerGuitarPluck(guitarNote, time + human(), guitarVel, isThumb);

    // 2. Fundo quente de piano em cada metade do acorde (apoia a guitarra e o violino)
    if (chordStep === 0) {
      chord.pianoBass.forEach((f, i) => {
        this.triggerPianoNote(f, time + i * 0.025, EIGHTH_DUR * 12, 0.52 - i * 0.08, -0.18);
      });
      chord.pianoMid.slice(0, 3).forEach((f, i) => {
        this.triggerPianoNote(f, time + 0.04 + i * 0.032, EIGHTH_DUR * 10, 0.34 - i * 0.03, (i - 1) * 0.16);
      });
      // Cama de violoncelo nas passagens emotivas
      this.triggerCelloBed(chord.celloRoot, time, EIGHTH_DUR * 11.8, isSwell ? 0.88 : 0.52);
    } else if (chordStep === 6) {
      // Respiração suave do piano no segundo compasso 6/8
      const midNote = chordIdx === 3 ? 369.99 : chord.pianoMid[2];
      this.triggerPianoNote(chord.pianoBass[0], time, EIGHTH_DUR * 6.5, 0.34, -0.12);
      this.triggerPianoNote(midNote, time + 0.035, EIGHTH_DUR * 6.5, 0.28, 0.1);
      if (chord.pianoMid[3]) {
        this.triggerPianoNote(
          chordIdx === 3 ? 293.66 : chord.pianoMid[3],
          time + 0.075,
          EIGHTH_DUR * 6,
          0.26,
          0.2
        );
      }
    }

    // 3. Violino solo expressivo (entra com ternura e cresce na segunda volta)
    const melody = isSwell ? chord.violinSwell : chord.violinPhrase;
    for (const note of melody) {
      if (note.step === chordStep) {
        const noteDur = EIGHTH_DUR * note.dur;
        this.triggerViolinNote(
          note.freq,
          time + 0.015,
          noteDur,
          note.vel * (isSwell ? 1.0 : 0.88),
          note.slideFrom,
          0.18
        );
        if (isSwell && 'harmony' in note && typeof note.harmony === 'number') {
          this.triggerViolinNote(
            note.harmony,
            time + 0.035,
            noteDur,
            note.vel * 0.44,
            undefined,
            -0.06
          );
        }
      }
    }
  }

  private scheduler = () => {
    if (!this.isPlaying || !this.ctx || document.hidden) return;
    const scheduleAheadTime = 0.28;
    while (this.nextStepTime < this.ctx.currentTime + scheduleAheadTime) {
      this.scheduleStep(this.currentStep, this.nextStepTime);
      this.nextStepTime += EIGHTH_DUR;
      this.currentStep += 1;
    }
  };

  private startScheduler() {
    this.clearScheduler();
    this.scheduler();
    this.schedulerTimer = window.setInterval(this.scheduler, 70);
  }

  private clearScheduler() {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  public async start(): Promise<boolean> {
    if (this.fadeOutTimer !== null) {
      window.clearTimeout(this.fadeOutTimer);
      this.fadeOutTimer = null;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;
    this.ensureVisibilityListener();

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
    } catch {
      return false;
    }

    this.isPlaying = true;
    this.nextStepTime = ctx.currentTime + 0.07;

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.62, now + 1.05);

    this.startScheduler();
    return true;
  }

  public stop(): void {
    this.isPlaying = false;
    this.clearScheduler();

    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

    this.fadeOutTimer = window.setTimeout(() => {
      if (!this.isPlaying) {
        this.activeSources.forEach((src) => {
          try {
            src.stop();
          } catch {
            // Source already stopped
          }
        });
        this.activeSources.clear();
        this.currentStep = 0;
        if (ctx.state === 'running') {
          void ctx.suspend();
        }
      }
      this.fadeOutTimer = null;
    }, 780);
  }

  public dispose(): void {
    this.stop();
    if (this.visibilityHandler) {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
  }
}

export const ambientAudio = new MuieAmbientAudioEngine();
