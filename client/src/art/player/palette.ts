import type { ClassId } from '@shared';
import type { Palette } from './types';

const SKIN = 0xe6b088;
const SKIN_DARK = 0xc4835f;
const SKIN_LIGHT = 0xf7d3b0;

interface Materials {
  metal: number;
  metalDark: number;
  metalLight: number;
  leather: number;
  leatherDark: number;
  leatherLight: number;
  trim: number;
  trimDark: number;
  boot: number;
  hair: number;
}

/** Fixed class materials. Only the cloth colour is player-customisable. */
const MATERIALS: Record<ClassId, Materials> = {
  knight: {
    metal: 0x9aa8bc,
    metalDark: 0x4e5c73,
    metalLight: 0xd7dee8,
    leather: 0x7a4b2a,
    leatherDark: 0x4a2c19,
    leatherLight: 0xa9713f,
    trim: 0xffc94a,
    trimDark: 0xb98a1f,
    boot: 0x394457,
    hair: 0x6b4a2f,
  },
  wizard: {
    metal: 0x7fe3ff,
    metalDark: 0x3a5a6b,
    metalLight: 0xc9f4ff,
    leather: 0x5a4632,
    leatherDark: 0x392c1f,
    leatherLight: 0x8a7052,
    trim: 0xffc94a,
    trimDark: 0xb98a1f,
    boot: 0x2a2140,
    hair: 0xe8eef7,
  },
  rogue: {
    metal: 0x8a99ad,
    metalDark: 0x394457,
    metalLight: 0xc7d2e0,
    leather: 0x3a4a3e,
    leatherDark: 0x232e27,
    leatherLight: 0x5c7262,
    trim: 0x9aa8bc,
    trimDark: 0x5c6a7d,
    boot: 0x2a2320,
    hair: 0x2a2118,
  },
  engineer: {
    metal: 0x8a99ad,
    metalDark: 0x4e5c73,
    metalLight: 0xc7d2e0,
    leather: 0x8a5a2e,
    leatherDark: 0x5a3a1c,
    leatherLight: 0xb07a44,
    trim: 0xffb13b,
    trimDark: 0xb97a1f,
    boot: 0x3b2c22,
    hair: 0xb4552d,
  },
};

export function shade(color: number, amount: number): number {
  const k = Math.max(0, Math.min(1, amount));
  const r = Math.round(((color >> 16) & 0xff) * (1 - k));
  const g = Math.round(((color >> 8) & 0xff) * (1 - k));
  const b = Math.round((color & 0xff) * (1 - k));
  return (r << 16) | (g << 8) | b;
}

export function tint(color: number, amount: number): number {
  const k = Math.max(0, Math.min(1, amount));
  const r = Math.round(((color >> 16) & 0xff) * (1 - k) + 255 * k);
  const g = Math.round(((color >> 8) & 0xff) * (1 - k) + 255 * k);
  const b = Math.round((color & 0xff) * (1 - k) + 255 * k);
  return (r << 16) | (g << 8) | b;
}

export function buildPalette(
  classId: ClassId,
  cloth: number,
  classColor: number,
  accent: number,
): Palette {
  const m = MATERIALS[classId];
  // Each class gets a signature eye/lamp glow that reads against its own suit.
  const glow =
    classId === 'wizard' ? accent : classId === 'engineer' ? m.trim : classColor;
  return {
    cloth,
    clothDark: shade(cloth, 0.34),
    clothLight: tint(cloth, 0.3),
    classColor,
    classDark: shade(classColor, 0.35),
    classLight: tint(classColor, 0.3),
    accent,
    metal: m.metal,
    metalDark: m.metalDark,
    metalLight: m.metalLight,
    leather: m.leather,
    leatherDark: m.leatherDark,
    leatherLight: m.leatherLight,
    trim: m.trim,
    trimDark: m.trimDark,
    skin: SKIN,
    skinDark: SKIN_DARK,
    skinLight: SKIN_LIGHT,
    hair: m.hair,
    boot: m.boot,
    glow,
  };
}
