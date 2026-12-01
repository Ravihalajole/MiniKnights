import type { ClassId } from '@shared';

/** Packed cosmetic look, as decoded from the wire. */
export interface Look {
  color: number;
  pattern: number;
  hat: number;
}

/**
 * Flat colour set for one sprite. Every material carries base / shadow / light
 * so the pixel art can shade with three tones and no gradients.
 */
export interface Palette {
  /** Player-tintable garment. */
  cloth: number;
  clothDark: number;
  clothLight: number;
  /** Fixed class accent. */
  classColor: number;
  classDark: number;
  classLight: number;
  /** Secondary accent (plume, hat stars, goggle glass). */
  accent: number;
  metal: number;
  metalDark: number;
  metalLight: number;
  leather: number;
  leatherDark: number;
  leatherLight: number;
  trim: number;
  trimDark: number;
  skin: number;
  skinDark: number;
  skinLight: number;
  hair: number;
  boot: number;
  glow: number;
  /** The universal outline ink. */
  void: number;
}

export type { ClassId };
