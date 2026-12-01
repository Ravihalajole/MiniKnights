import type { ClassId, Palette } from './types';

const SKIN = 0xf0b48a;
const SKIN_DARK = 0xc47f58;
const SKIN_LIGHT = 0xffd9b8;
const VOID = 0x0b0e14;

/** Neutral sprite inks shared by every class. */
export const PSPAL = {
  ink: 0x0b0e14,
  inkSoft: 0x1b2230,
  white: 0xf7faff,
  black: 0x000000,
};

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

/** Fixed gear materials. Only the cloth colour is player-customisable. */
const MATERIALS: Record<ClassId, Materials> = {
  knight: {
    metal: 0x9aa8bc,
    metalDark: 0x5a6880,
    metalLight: 0xd9e0ea,
    leather: 0x7a4b2a,
    leatherDark: 0x4c2e19,
    leatherLight: 0xa9713f,
    trim: 0xf2c14e,
    trimDark: 0xa97c22,
    boot: 0x4a3524,
    hair: 0x6b4a2f,
  },
  wizard: {
    metal: 0xd9c9ff,
    metalDark: 0x7a5fb0,
    metalLight: 0xf0e6ff,
    leather: 0x5a4632,
    leatherDark: 0x392c1f,
    leatherLight: 0x8a7052,
    trim: 0xf2c14e,
    trimDark: 0xa97c22,
    boot: 0x2a2140,
    hair: 0xe8eef7,
  },
  rogue: {
    metal: 0xc9d6de,
    metalDark: 0x6d7d88,
    metalLight: 0xeef4f8,
    leather: 0x3f5142,
    leatherDark: 0x26332a,
    leatherLight: 0x5e7462,
    trim: 0xc9a24a,
    trimDark: 0x8a6a22,
    boot: 0x3a2a1e,
    hair: 0x2a2118,
  },
  engineer: {
    metal: 0xa8b4c4,
    metalDark: 0x5f6c7d,
    metalLight: 0xd6dee8,
    leather: 0x7a4a25,
    leatherDark: 0x4d2e15,
    leatherLight: 0xa9713f,
    trim: 0xf2c14e,
    trimDark: 0xa97c22,
    boot: 0x4a3524,
    hair: 0x8a4a22,
  },
};

function mix(a: number, b: number, t: number): number {
  const k = Math.max(0, Math.min(1, t));
  const r = Math.round(((a >> 16) & 0xff) * (1 - k) + ((b >> 16) & 0xff) * k);
  const g = Math.round(((a >> 8) & 0xff) * (1 - k) + ((b >> 8) & 0xff) * k);
  const bl = Math.round((a & 0xff) * (1 - k) + (b & 0xff) * k);
  return (r << 16) | (g << 8) | bl;
}

/** Pull a colour towards black (shadow) or white (highlight). */
export function shade(color: number, amount: number): number {
  return mix(color, 0x000000, amount);
}

export function tint(color: number, amount: number): number {
  return mix(color, 0xffffff, amount);
}

export function buildPalette(classId: ClassId, cloth: number, classColor: number, accent: number): Palette {
  const m = MATERIALS[classId];
  return {
    cloth,
    clothDark: shade(cloth, 0.34),
    clothLight: tint(cloth, 0.22),
    classColor,
    classDark: shade(classColor, 0.34),
    classLight: tint(classColor, 0.28),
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
    glow: accent,
    void: VOID,
  };
}
