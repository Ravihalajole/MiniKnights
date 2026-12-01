import type { ClassId } from '@shared';
import type { Dir } from './pose';

/** Cosmetic look data, mirroring the packed wire value. */
export interface Look {
  color: number;
  pattern: number;
  hat: number;
}

export type HeroClass = ClassId;

/**
 * Colours handed to the outfit painters. Class colours are fixed; `cloth` is
 * the only part a player can recolour, so class identity never depends on it.
 */
export interface Palette {
  cloth: number;
  clothDark: number;
  clothLight: number;
  classColor: number;
  classDark: number;
  classLight: number;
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
}

export interface OutfitArgs {
  ctx: CanvasRenderingContext2D;
  f: import('./rig').Skeleton;
  pal: Palette;
  look: Look;
  dir: Dir;
}
