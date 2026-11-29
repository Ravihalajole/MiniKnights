export interface PlayOpts {
  volume?: number;
  pan?: number;
  pitch?: number;
  priority?: boolean;
}

type OscType = OscillatorType;

/** Low-level Web Audio helpers. All sounds are synthesized; no audio files. */
export class SynthKit {
  readonly ctx: AudioContext;
  readonly dest: AudioNode;
  private noiseBuffer: AudioBuffer;

  constructor(ctx: AudioContext, dest: AudioNode) {
    this.ctx = ctx;
    this.dest = dest;
    this.noiseBuffer = this.makeNoise(ctx);
  }

  private makeNoise(ctx: AudioContext): AudioBuffer {
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.2), ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    return buf;
  }

  private panner(pan: number): StereoPannerNode | null {
    if (typeof this.ctx.createStereoPanner !== 'function') return null;
    const p = this.ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    p.connect(this.dest);
    return p;
  }

  tone(
    type: OscType,
    f0: number,
    f1: number,
    dur: number,
    vol: number,
    opts: { pan?: number; delay?: number; attack?: number; detune?: number } = {},
  ): void {
    const t = this.ctx.currentTime + (opts.delay ?? 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, f0), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    if (opts.detune) osc.detune.value = opts.detune;
    const attack = Math.max(0.002, opts.attack ?? 0.006);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    const pan = this.panner(opts.pan ?? 0);
    if (pan) gain.connect(pan);
    else gain.connect(this.dest);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(
    dur: number,
    vol: number,
    opts: {
      pan?: number;
      delay?: number;
      type?: BiquadFilterType;
      f0?: number;
      f1?: number;
      q?: number;
      playbackRate?: number;
    } = {},
  ): void {
    const t = this.ctx.currentTime + (opts.delay ?? 0);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = opts.playbackRate ?? 1;
    const filter = this.ctx.createBiquadFilter();
    filter.type = opts.type ?? 'lowpass';
    filter.frequency.setValueAtTime(opts.f0 ?? 2000, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.f1 ?? 200), t + dur);
    filter.Q.value = opts.q ?? 1;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    const pan = this.panner(opts.pan ?? 0);
    if (pan) gain.connect(pan);
    else gain.connect(this.dest);
    src.start(t);
    src.stop(t + dur + 0.02);
  }
}
