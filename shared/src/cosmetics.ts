/**
 * Player avatar cosmetics. A "look" is packed into one small integer so it can
 * ride the wire alongside a player without bloating snapshots.
 *
 *   bits 0-3  suit colour (0 = class colour)
 *   bits 4-5  suit pattern
 *   bits 6-8  headgear
 */
import { CLASSES } from './classes';
import type { ClassId } from './types';

export interface AvatarColorDef {
  id: number;
  name: string;
  /** Fixed suit colour; id 0 is replaced by the class colour. */
  color: number;
  /** Player level required to wear it. */
  level: number;
}

export interface AvatarPatternDef {
  id: number;
  name: string;
  level: number;
}

export interface AvatarHatDef {
  id: number;
  name: string;
  level: number;
}

export const AVATAR_COLORS: AvatarColorDef[] = [
  { id: 0, name: 'CLASS', color: 0x000000, level: 1 },
  { id: 1, name: 'CRIMSON', color: 0xe0445c, level: 1 },
  { id: 2, name: 'AZURE', color: 0x4fa3ff, level: 1 },
  { id: 3, name: 'MINT', color: 0x3be08c, level: 2 },
  { id: 4, name: 'AMBER', color: 0xffb13b, level: 3 },
  { id: 5, name: 'VIOLET', color: 0xb36bff, level: 5 },
  { id: 6, name: 'ROSE', color: 0xff7ab0, level: 7 },
  { id: 7, name: 'ONYX', color: 0x394457, level: 8 },
  { id: 8, name: 'BONE', color: 0xe8eef7, level: 10 },
];

export const AVATAR_PATTERNS: AvatarPatternDef[] = [
  { id: 0, name: 'PLAIN', level: 1 },
  { id: 1, name: 'STRIPE', level: 2 },
  { id: 2, name: 'BELT', level: 4 },
  { id: 3, name: 'GLOW', level: 7 },
];

export const AVATAR_HATS: AvatarHatDef[] = [
  { id: 0, name: 'CLASS', level: 1 },
  { id: 1, name: 'BARE', level: 1 },
  { id: 2, name: 'BEANIE', level: 3 },
  { id: 3, name: 'CAP', level: 5 },
  { id: 4, name: 'CROWN', level: 9 },
];

export interface Look {
  color: number;
  pattern: number;
  hat: number;
}

export const DEFAULT_LOOK = 0;
export const MAX_LOOK = 0x1ff;

export function encodeLook(look: Partial<Look>): number {
  const color = clampIndex(look.color ?? 0, AVATAR_COLORS.length - 1);
  const pattern = clampIndex(look.pattern ?? 0, AVATAR_PATTERNS.length - 1);
  const hat = clampIndex(look.hat ?? 0, AVATAR_HATS.length - 1);
  return (color & 0xf) | ((pattern & 0x3) << 4) | ((hat & 0x7) << 6);
}

export function decodeLook(value: number): Look {
  const raw = Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  return {
    color: Math.min(AVATAR_COLORS.length - 1, (raw & 0xf) as number),
    pattern: Math.min(AVATAR_PATTERNS.length - 1, ((raw >> 4) & 0x3) as number),
    hat: Math.min(AVATAR_HATS.length - 1, ((raw >> 6) & 0x7) as number),
  };
}

/** Accept only a fully valid packed look. Used by the server before relaying. */
export function isValidLook(value: unknown): value is number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > MAX_LOOK) return false;
  const look = decodeLook(value);
  const packed = encodeLook(look);
  return packed === value;
}

export function sanitizeLook(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_LOOK;
  const look = decodeLook(value);
  return encodeLook(look);
}

/** Fall back to the default for any cosmetic the player has not unlocked yet. */
export function clampLookToLevel(value: unknown, level: number): number {
  const look = decodeLook(sanitizeLook(value));
  return encodeLook({
    color: isColorUnlocked(look.color, level) ? look.color : 0,
    pattern: isPatternUnlocked(look.pattern, level) ? look.pattern : 0,
    hat: isHatUnlocked(look.hat, level) ? look.hat : 0,
  });
}

/** Suit colour for a class/look pair. Colour 0 keeps the class palette. */
export function suitColor(classId: ClassId, value: number): number {
  const look = decodeLook(value);
  return look.color === 0 ? CLASSES[classId].color : AVATAR_COLORS[look.color]!.color;
}

export function isColorUnlocked(id: number, level: number): boolean {
  return (AVATAR_COLORS[id]?.level ?? 99) <= level;
}

export function isPatternUnlocked(id: number, level: number): boolean {
  return (AVATAR_PATTERNS[id]?.level ?? 99) <= level;
}

export function isHatUnlocked(id: number, level: number): boolean {
  return (AVATAR_HATS[id]?.level ?? 99) <= level;
}

function clampIndex(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(max, Math.max(0, Math.round(value)));
}
