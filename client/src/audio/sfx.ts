import { SynthKit, type PlayOpts } from './synth';

type Recipe = (k: SynthKit, pitch: number, pan: number) => void;

const P = (base: number, pitch: number): number => Math.max(1, base * pitch);

/** 26 synthesized SFX recipes from docs/04_ART_AND_AUDIO_SPEC.md §7.2. */
export const RECIPES: Record<string, Recipe> = {
  ui_click: (k, p, pan) => {
    k.tone('square', P(880, p), P(660, p), 0.05, 0.1, { pan });
  },
  ui_confirm: (k, p, pan) => {
    k.tone('square', P(660, p), P(990, p), 0.07, 0.11, { pan });
    k.tone('square', P(990, p), P(1320, p), 0.09, 0.09, { pan, delay: 0.07 });
  },
  ui_error: (k, p, pan) => {
    k.tone('sawtooth', P(180, p), P(120, p), 0.2, 0.14, { pan });
    k.tone('sawtooth', P(190, p), P(130, p), 0.2, 0.08, { pan, detune: 12 });
  },
  pistol: (k, p, pan) => {
    k.noise(0.06, 0.32, { pan, type: 'lowpass', f0: 3000 * p, f1: 800 });
    k.tone('sine', P(160, p), P(60, p), 0.09, 0.32, { pan });
  },
  smg: (k, p, pan) => {
    k.noise(0.035, 0.2, { pan, type: 'lowpass', f0: 4200 * p, f1: 1200 });
    k.tone('square', P(220, p), P(120, p), 0.04, 0.1, { pan });
  },
  shotgun: (k, p, pan) => {
    k.noise(0.17, 0.45, { pan, type: 'lowpass', f0: 2000 * p, f1: 260 });
    k.tone('sine', P(100, p), P(40, p), 0.22, 0.45, { pan });
    k.tone('sawtooth', P(90, p), P(50, p), 0.12, 0.18, { pan });
  },
  burst_rifle: (k, p, pan) => {
    for (let i = 0; i < 3; i++) {
      k.noise(0.03, 0.16, { pan, delay: i * 0.06, type: 'highpass', f0: 1500 * p, f1: 900 });
      k.tone('square', P(220, p), P(110, p), 0.04, 0.1, { pan, delay: i * 0.06 });
    }
  },
  arcane: (k, p, pan) => {
    k.tone('sine', P(520, p), P(900, p), 0.22, 0.18, { pan });
    k.tone('triangle', P(780, p), P(1200, p), 0.18, 0.09, { pan, delay: 0.02 });
    k.noise(0.16, 0.06, { pan, type: 'highpass', f0: 3000, f1: 5000 });
  },
  frost: (k, p, pan) => {
    k.tone('triangle', P(1200, p), P(700, p), 0.25, 0.16, { pan });
    k.noise(0.2, 0.07, { pan, type: 'highpass', f0: 4000, f1: 2500 });
  },
  crossbow: (k, p, pan) => {
    k.noise(0.04, 0.28, { pan, type: 'lowpass', f0: 2200 * p, f1: 600 });
    k.tone('sine', P(180, p), P(90, p), 0.08, 0.28, { pan });
    k.noise(0.12, 0.1, { pan, type: 'highpass', f0: 3000, f1: 1800, delay: 0.03 });
  },
  sawblade: (k, p, pan) => {
    k.tone('sawtooth', P(300, p), P(260, p), 0.3, 0.14, { pan, detune: 18 });
    k.noise(0.25, 0.1, { pan, type: 'bandpass', f0: 1400, f1: 1800, q: 6 });
  },
  grenade_launch: (k, p, pan) => {
    k.tone('sine', P(130, p), P(60, p), 0.16, 0.32, { pan });
    k.noise(0.1, 0.18, { pan, type: 'lowpass', f0: 1200, f1: 300 });
  },
  laser: (k, p, pan) => {
    k.tone('sawtooth', P(1400, p), P(400, p), 0.2, 0.2, { pan });
    k.tone('square', P(900, p), P(300, p), 0.18, 0.08, { pan, detune: 20 });
    k.noise(0.18, 0.08, { pan, type: 'bandpass', f0: 2200, f1: 1200, q: 3 });
  },
  grapple: (k, p, pan) => {
    k.noise(0.2, 0.16, { pan, type: 'bandpass', f0: 500, f1: 2500, q: 4 });
    k.tone('square', P(800, p), P(600, p), 0.04, 0.1, { pan, delay: 0.18 });
    k.tone('square', P(900, p), P(700, p), 0.04, 0.08, { pan, delay: 0.24 });
  },
  minigun: (k, p, pan) => {
    for (let i = 0; i < 6; i++) {
      k.noise(0.03, 0.14, {
        pan,
        delay: i * 0.055,
        type: 'lowpass',
        f0: 3000 * p,
        f1: 900,
        playbackRate: 1 + i * 0.02,
      });
    }
  },
  flamethrower: (k, p, pan) => {
    k.noise(0.4, 0.2, { pan, type: 'lowpass', f0: 900 * p, f1: 380 });
    k.noise(0.3, 0.1, { pan, type: 'lowpass', f0: 600, f1: 200 });
  },
  explosion: (k, p, pan) => {
    k.noise(0.5, 0.5, { pan, type: 'lowpass', f0: 800 * p, f1: 80 });
    k.tone('sine', P(70, p), P(35, p), 0.45, 0.45, { pan });
    k.tone('sawtooth', P(120, p), P(40, p), 0.3, 0.16, { pan });
  },
  hit: (k, p, pan) => {
    k.tone('square', P(320, p), P(240, p), 0.05, 0.18, { pan });
    k.noise(0.04, 0.12, { pan, type: 'highpass', f0: 1200, f1: 800 });
  },
  quack: (k, p, pan) => {
    k.tone('sawtooth', P(420, p), P(280, p), 0.12, 0.14, { pan });
    k.tone('square', P(560, p), P(340, p), 0.09, 0.09, { pan, delay: 0.02 });
    k.noise(0.08, 0.05, { pan, type: 'bandpass', f0: 900, f1: 500, q: 5 });
  },
  crit_kill: (k, p, pan) => {
    k.tone('square', P(400, p), P(300, p), 0.05, 0.18, { pan });
    k.tone('sine', P(1200, p), P(1800, p), 0.18, 0.16, { pan, delay: 0.02 });
    k.tone('sine', P(80, p), P(40, p), 0.2, 0.3, { pan });
  },
  dash: (k, p, pan) => {
    k.noise(0.16, 0.2, { pan, type: 'bandpass', f0: 300 * p, f1: 2500, q: 2 });
    k.tone('sine', P(400, p), P(900, p), 0.12, 0.08, { pan });
  },
  reload: (k, p, pan) => {
    k.tone('square', P(500, p), P(400, p), 0.03, 0.1, { pan });
    k.noise(0.06, 0.1, { pan, type: 'highpass', f0: 2000, f1: 1200 });
    k.tone('square', P(700, p), P(500, p), 0.03, 0.09, { pan, delay: 0.18 });
  },
  pickup: (k, p, pan) => {
    k.tone('sine', P(660, p), P(660, p), 0.05, 0.12, { pan });
    k.tone('sine', P(880, p), P(880, p), 0.05, 0.12, { pan, delay: 0.05 });
    k.tone('sine', P(1320, p), P(1320, p), 0.07, 0.12, { pan, delay: 0.1 });
  },
  heal_revive: (k, p, pan) => {
    for (const f of [440, 554, 659]) k.tone('sine', P(f, p), P(f, p), 0.5, 0.09, { pan, attack: 0.05 });
  },
  trap: (k, p, pan) => {
    k.noise(0.08, 0.22, { pan, type: 'bandpass', f0: 2500, f1: 1500, q: 5 });
    k.tone('square', P(200, p), P(120, p), 0.08, 0.16, { pan });
  },
  boss_roar: (k, p, pan) => {
    k.tone('sawtooth', P(70, p), P(55, p), 1.2, 0.3, { pan });
    k.tone('sawtooth', P(105, p), P(80, p), 1.1, 0.18, { pan, detune: 14 });
    k.noise(0.8, 0.14, { pan, type: 'lowpass', f0: 320, f1: 120 });
  },
  round_stinger: (k, p, pan) => {
    k.tone('square', P(440, p), P(440, p), 0.18, 0.1, { pan });
    k.tone('square', P(523, p), P(523, p), 0.18, 0.1, { pan, delay: 0.12 });
    k.tone('square', P(659, p), P(659, p), 0.22, 0.1, { pan, delay: 0.24 });
    k.tone('sine', P(220, p), P(220, p), 0.9, 0.07, { pan, attack: 0.1 });
  },
};

export const SFX_KEYS = Object.keys(RECIPES);

export function weaponSfx(id: string): string {
  switch (id) {
    case 'wrench_shotgun':
    case 'scatter_shotgun':
      return 'shotgun';
    case 'hornet_smg':
      return 'smg';
    case 'trident':
      return 'burst_rifle';
    case 'arcane_staff':
      return 'arcane';
    case 'frost_wand':
      return 'frost';
    case 'crossbow':
      return 'crossbow';
    case 'sawblade':
      return 'sawblade';
    case 'plasma_grenades':
      return 'grenade_launch';
    case 'laser_beam':
      return 'laser';
    case 'grapple':
      return 'grapple';
    case 'minigun':
      return 'minigun';
    case 'dragon_breath':
      return 'flamethrower';
    default:
      return 'pistol';
  }
}

class SfxEngine {
  private ctx: AudioContext | null = null;
  private kit: SynthKit | null = null;
  private master: GainNode | null = null;
  private active = 0;
  private unlocked = false;
  muted = false;
  volume = 0.8;

  ensure(): boolean {
    if (this.ctx) return true;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) {
      console.warn('[MK] Web Audio unavailable; running silent');
      return false;
    }
    try {
      const ctx = new Ctor();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.knee.value = 6;
      comp.ratio.value = 12;
      comp.attack.value = 0.003;
      comp.release.value = 0.12;
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : this.volume;
      comp.connect(master);
      master.connect(ctx.destination);
      this.ctx = ctx;
      this.master = master;
      this.kit = new SynthKit(ctx, comp);
      return true;
    } catch (err) {
      console.error('[MK] audio init failed', err);
      return false;
    }
  }

  unlock(): void {
    this.unlocked = true;
    if (!this.ensure()) return;
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch((err) => console.warn('[MK] audio resume failed', err));
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.master && this.ctx && !this.muted) {
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  play(key: string, opts: PlayOpts = {}): void {
    const recipe = RECIPES[key];
    if (!recipe) {
      console.warn(`[MK] unknown sfx "${key}"`);
      return;
    }
    // Never create an AudioContext before a user gesture: Chrome blocks it and logs.
    if (!this.unlocked) return;
    if (!this.ensure() || !this.kit) return;
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
    if (this.muted) return;
    if (this.active > 20 && !opts.priority) return;
    this.active++;
    window.setTimeout(() => {
      this.active = Math.max(0, this.active - 1);
    }, 1200);
    try {
      recipe(this.kit, opts.pitch ?? 1, opts.pan ?? 0);
      if (opts.volume !== undefined && this.master && this.ctx) {
        // Per-sound volume is baked into the recipe; this nudges the master briefly.
        const v = Math.max(0, Math.min(1, opts.volume));
        this.master.gain.setTargetAtTime(v * this.volume, this.ctx.currentTime, 0.01);
        this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime + 0.12, 0.05);
      }
    } catch (err) {
      console.error(`[MK] sfx "${key}" failed`, err);
    }
  }
}

export const Sfx = new SfxEngine();
