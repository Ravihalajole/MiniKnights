import { loadSettings } from './settings';

export type Quality = 'high' | 'low';

export interface QualityConfig {
  quality: Quality;
  /** Lightmap repaint interval in ms. */
  lightingMs: number;
  /** Draw the additive torch glow sprites. */
  torchGlows: boolean;
  /** Include lava tiles in the lightmap. */
  lavaLights: boolean;
  /** Drifting ember/dust motes. */
  ambientParticles: number;
  /** Multiplier applied to particle burst counts. */
  particleScale: number;
  /** Ejected shell casings (purely cosmetic). */
  casings: boolean;
  /** Drop shadows under fighters. */
  shadows: boolean;
}

/** Pure so the quality tiers can be unit-tested without a DOM. */
export function qualityFrom(lowPerf: boolean, perfParam?: string | null): Quality {
  if (perfParam === 'low' || perfParam === 'high') return perfParam;
  return lowPerf ? 'low' : 'high';
}

export function currentQuality(): Quality {
  const param = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('perf') : null;
  return qualityFrom(loadSettings().lowPerf, param);
}

export function qualityConfig(quality: Quality = currentQuality()): QualityConfig {
  if (quality === 'low') {
    return {
      quality,
      lightingMs: 120,
      torchGlows: false,
      lavaLights: false,
      ambientParticles: 8,
      particleScale: 0.45,
      casings: false,
      shadows: false,
    };
  }
  return {
    quality,
    lightingMs: 80,
    torchGlows: true,
    lavaLights: true,
    ambientParticles: 18,
    particleScale: 1,
    casings: true,
    shadows: true,
  };
}
