/**
 * One shared base character. Every player uses the same body and the same
 * movement/health stats; identity comes from the layered cosmetic slots below.
 *
 * A "look" is packed into one integer so it can ride the wire alongside a
 * player without bloating snapshots. Each slot gets four bits, which leaves
 * room for up to sixteen entries per slot:
 *
 *   bits  0-3   skin
 *   bits  4-7   outfit
 *   bits  8-11  headwear
 *   bits 12-15  face
 *   bits 16-19  back accessory
 *   bits 20-23  held item
 *   bits 24-27  trail
 */

export interface ToneRamp {
  readonly light: string;
  readonly base: string;
  readonly shadow: string;
}

import type { Rarity } from './types';

export interface CosmeticDef {
  readonly id: number;
  readonly name: string;
  readonly rarity: Rarity;
  readonly unlockLevel: number;
}

export interface SkinDef extends CosmeticDef {
  readonly body: ToneRamp;
  readonly outline: string;
}

export type OutfitKind = 'mannequin' | 'tunic' | 'jacket' | 'robe' | 'vest' | 'poncho';

export interface OutfitDef extends CosmeticDef {
  readonly kind: OutfitKind;
  readonly primary: ToneRamp;
  readonly accent: ToneRamp;
}

export type HeadwearKind = 'none' | 'cap' | 'beanie' | 'helm' | 'crown' | 'horns';

export interface HeadwearDef extends CosmeticDef {
  readonly kind: HeadwearKind;
  readonly primary: ToneRamp;
  readonly accent: ToneRamp;
}

export type FaceKind = 'blank' | 'dots' | 'happy' | 'fierce' | 'visor' | 'wink';

export interface FaceDef extends CosmeticDef {
  readonly kind: FaceKind;
  readonly accent: string;
}

export type BackKind = 'backpack' | 'cape' | 'wings' | 'quiver' | 'banner';

export interface BackDef extends CosmeticDef {
  readonly kind: BackKind;
  readonly primary: ToneRamp;
  readonly accent: ToneRamp;
}

export type HeldKind = 'none' | 'sword' | 'staff' | 'dagger' | 'wrench' | 'pistol' | 'lantern';

export interface HeldDef extends CosmeticDef {
  readonly kind: HeldKind;
  readonly primary: ToneRamp;
  readonly accent: ToneRamp;
}

export type TrailKind = 'none' | 'dust' | 'sparks' | 'petals' | 'afterimage';

export interface TrailDef extends CosmeticDef {
  readonly kind: TrailKind;
  readonly color: string;
  readonly accent: string;
}

export const SKINS: readonly SkinDef[] = [
  {
    id: 0,
    name: 'Porcelain',
    rarity: 'common',
    unlockLevel: 1,
    body: { base: '#e5e0d8', shadow: '#cbc4b8', light: '#f5f2ec' },
    outline: '#2b272e',
  },
  {
    id: 1,
    name: 'Bronze',
    rarity: 'common',
    unlockLevel: 2,
    body: { base: '#c58b59', shadow: '#9c673b', light: '#dfa878' },
    outline: '#332218',
  },
  {
    id: 2,
    name: 'Jade',
    rarity: 'rare',
    unlockLevel: 5,
    body: { base: '#8bc4a7', shadow: '#629c80', light: '#b3e0c9' },
    outline: '#1d3328',
  },
  {
    id: 3,
    name: 'Ember',
    rarity: 'rare',
    unlockLevel: 8,
    body: { base: '#d97654', shadow: '#ad5133', light: '#f29b7c' },
    outline: '#381b15',
  },
  {
    id: 4,
    name: 'Shadow',
    rarity: 'epic',
    unlockLevel: 12,
    body: { base: '#5f5b70', shadow: '#413d50', light: '#7f7b94' },
    outline: '#191721',
  },
  {
    id: 5,
    name: 'Gold',
    rarity: 'epic',
    unlockLevel: 16,
    body: { base: '#e2bd56', shadow: '#b89132', light: '#f7db83' },
    outline: '#382a10',
  },
];

export const OUTFITS: readonly OutfitDef[] = [
  {
    id: 0,
    name: 'Mannequin',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'mannequin',
    primary: { base: '#e5e0d8', shadow: '#cbc4b8', light: '#f5f2ec' },
    accent: { base: '#7d736a', shadow: '#5b534c', light: '#9c9288' },
  },
  {
    id: 1,
    name: 'Scout Tunic',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'tunic',
    primary: { base: '#547a63', shadow: '#3b5947', light: '#739c83' },
    accent: { base: '#c79552', shadow: '#9c7036', light: '#e0b372' },
  },
  {
    id: 2,
    name: 'Arena Jacket',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'jacket',
    primary: { base: '#4c6d8f', shadow: '#354f6b', light: '#6a8eb3' },
    accent: { base: '#e09148', shadow: '#b56e2e', light: '#f2af6d' },
  },
  {
    id: 3,
    name: 'Mystic Robe',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'robe',
    primary: { base: '#6c568c', shadow: '#4f3d69', light: '#8c74b0' },
    accent: { base: '#deb759', shadow: '#b38e37', light: '#f2d37e' },
  },
  {
    id: 4,
    name: 'Vanguard Vest',
    rarity: 'rare',
    unlockLevel: 9,
    kind: 'vest',
    primary: { base: '#7d8794', shadow: '#5b6470', light: '#a0aab8' },
    accent: { base: '#c9574d', shadow: '#9e3b33', light: '#e3776d' },
  },
  {
    id: 5,
    name: 'Nomad Poncho',
    rarity: 'epic',
    unlockLevel: 14,
    kind: 'poncho',
    primary: { base: '#b85c48', shadow: '#8c3f30', light: '#d67b67' },
    accent: { base: '#ebd5a7', shadow: '#c7ae7d', light: '#faecc8' },
  },
];

export const HEADWEAR: readonly HeadwearDef[] = [
  {
    id: 0,
    name: 'None',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'none',
    primary: { base: '#e5e0d8', shadow: '#cbc4b8', light: '#f5f2ec' },
    accent: { base: '#7d736a', shadow: '#5b534c', light: '#9c9288' },
  },
  {
    id: 1,
    name: 'Field Cap',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'cap',
    primary: { base: '#4d7298', shadow: '#365373', light: '#6c92ba' },
    accent: { base: '#e8c15a', shadow: '#bd983a', light: '#fae087' },
  },
  {
    id: 2,
    name: 'Knit Beanie',
    rarity: 'common',
    unlockLevel: 4,
    kind: 'beanie',
    primary: { base: '#c45b52', shadow: '#993e36', light: '#df7b72' },
    accent: { base: '#ede6d8', shadow: '#ccc3b4', light: '#faf6ed' },
  },
  {
    id: 3,
    name: 'Arena Helm',
    rarity: 'rare',
    unlockLevel: 7,
    kind: 'helm',
    primary: { base: '#9da7b5', shadow: '#727c8a', light: '#c3ccd9' },
    accent: { base: '#59b5c9', shadow: '#398b9e', light: '#87d8eb' },
  },
  {
    id: 4,
    name: 'Champion Crown',
    rarity: 'epic',
    unlockLevel: 13,
    kind: 'crown',
    primary: { base: '#e6be50', shadow: '#bd942b', light: '#fae07d' },
    accent: { base: '#d9534f', shadow: '#ab3633', light: '#f27975' },
  },
  {
    id: 5,
    name: 'Twin Horns',
    rarity: 'epic',
    unlockLevel: 15,
    kind: 'horns',
    primary: { base: '#594e5c', shadow: '#3c3340', light: '#7a6d7d' },
    accent: { base: '#e6b873', shadow: '#bd8f4c', light: '#f7d297' },
  },
];

export const FACES: readonly FaceDef[] = [
  { id: 0, name: 'Blank', rarity: 'common', unlockLevel: 1, kind: 'blank', accent: '#e08d8d' },
  { id: 1, name: 'Classic', rarity: 'common', unlockLevel: 1, kind: 'dots', accent: '#e08d8d' },
  { id: 2, name: 'Cheerful', rarity: 'common', unlockLevel: 3, kind: 'happy', accent: '#ed9595' },
  { id: 3, name: 'Fierce', rarity: 'rare', unlockLevel: 6, kind: 'fierce', accent: '#d96b52' },
  { id: 4, name: 'Cyber Visor', rarity: 'rare', unlockLevel: 10, kind: 'visor', accent: '#62d9e8' },
  { id: 5, name: 'Cheeky Wink', rarity: 'epic', unlockLevel: 12, kind: 'wink', accent: '#f097a8' },
];

export const BACKS: readonly BackDef[] = [
  {
    id: 0,
    name: 'Utility Pack',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'backpack',
    primary: { base: '#9b9187', shadow: '#776e65', light: '#b8afa5' },
    accent: { base: '#6e655d', shadow: '#4f4842', light: '#8c837a' },
  },
  {
    id: 1,
    name: 'Arena Cape',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'cape',
    primary: { base: '#b84b4b', shadow: '#8c3232', light: '#d66d6d' },
    accent: { base: '#e3bd5b', shadow: '#ba9436', light: '#f7d983' },
  },
  {
    id: 2,
    name: 'Aero Wings',
    rarity: 'epic',
    unlockLevel: 11,
    kind: 'wings',
    primary: { base: '#e8eef5', shadow: '#becad9', light: '#ffffff' },
    accent: { base: '#79b8d9', shadow: '#528eb0', light: '#a3d5f0' },
  },
  {
    id: 3,
    name: 'Ranger Quiver',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'quiver',
    primary: { base: '#8c6244', shadow: '#66432b', light: '#ad805f' },
    accent: { base: '#d95b4e', shadow: '#ab3c32', light: '#f07f73' },
  },
  {
    id: 4,
    name: 'Clan Banner',
    rarity: 'epic',
    unlockLevel: 14,
    kind: 'banner',
    primary: { base: '#48749c', shadow: '#315475', light: '#6794bd' },
    accent: { base: '#e6c25e', shadow: '#bd9837', light: '#fae089' },
  },
];

export const HELDS: readonly HeldDef[] = [
  {
    id: 0,
    name: 'Empty Hands',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'none',
    primary: { base: '#aeb6c2', shadow: '#7c8594', light: '#d6dde6' },
    accent: { base: '#946846', shadow: '#6b482d', light: '#b58660' },
  },
  {
    id: 1,
    name: 'Arena Blade',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'sword',
    primary: { base: '#c4cdd9', shadow: '#8e99a8', light: '#e8eef5' },
    accent: { base: '#d9a44a', shadow: '#ad7d2d', light: '#f2c372' },
  },
  {
    id: 2,
    name: 'Aether Staff',
    rarity: 'rare',
    unlockLevel: 4,
    kind: 'staff',
    primary: { base: '#8c6343', shadow: '#634329', light: '#ad8260' },
    accent: { base: '#62d1e0', shadow: '#3a9fad', light: '#99ecf7' },
  },
  {
    id: 3,
    name: 'Quick Dagger',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'dagger',
    primary: { base: '#b0bac7', shadow: '#7d8896', light: '#d9e0eb' },
    accent: { base: '#596370', shadow: '#3d454f', light: '#788494' },
  },
  {
    id: 4,
    name: 'Heavy Wrench',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'wrench',
    primary: { base: '#8e9aa8', shadow: '#636e7a', light: '#b4c0cf' },
    accent: { base: '#d9783b', shadow: '#ad5721', light: '#f09860' },
  },
  {
    id: 5,
    name: 'Spark Pistol',
    rarity: 'rare',
    unlockLevel: 8,
    kind: 'pistol',
    primary: { base: '#5c6675', shadow: '#3f4754', light: '#7c8796' },
    accent: { base: '#e8b34a', shadow: '#bd8a28', light: '#fae084' },
  },
  {
    id: 6,
    name: 'Soul Lantern',
    rarity: 'epic',
    unlockLevel: 12,
    kind: 'lantern',
    primary: { base: '#635c6b', shadow: '#433d4a', light: '#857d8f' },
    accent: { base: '#f5cc5d', shadow: '#d49d2f', light: '#fff0a6' },
  },
];

export const TRAILS: readonly TrailDef[] = [
  { id: 0, name: 'None', rarity: 'common', unlockLevel: 1, kind: 'none', color: '#ffffff', accent: '#ffffff' },
  { id: 1, name: 'Arena Dust', rarity: 'common', unlockLevel: 2, kind: 'dust', color: '#d9cfc1', accent: '#f2ece1' },
  { id: 2, name: 'Volt Sparks', rarity: 'rare', unlockLevel: 6, kind: 'sparks', color: '#f5c74c', accent: '#fff2a6' },
  { id: 3, name: 'Blossom Petals', rarity: 'rare', unlockLevel: 9, kind: 'petals', color: '#f099b0', accent: '#ffd1de' },
  { id: 4, name: 'Phase Echo', rarity: 'epic', unlockLevel: 14, kind: 'afterimage', color: '#6ec6e6', accent: '#b8ecff' },
];

export type LookSlot = 'skin' | 'outfit' | 'headwear' | 'face' | 'back' | 'held' | 'trail';

export interface Look {
  skin: number;
  outfit: number;
  headwear: number;
  face: number;
  back: number;
  held: number;
  trail: number;
}

export const DEFAULT_LOOK: Look = {
  skin: 0,
  outfit: 0,
  headwear: 0,
  face: 0,
  back: 0,
  held: 0,
  trail: 0,
};

/** Four bits per slot. */
export const LOOK_SLOT_BITS = 4;
export const MAX_LOOK = 0xfffffff;

const SLOT_ORDER: readonly LookSlot[] = ['skin', 'outfit', 'headwear', 'face', 'back', 'held', 'trail'];
const SLOT_MASK = 0xf;

export const LOOK_SLOTS: readonly { slot: LookSlot; label: string }[] = [
  { slot: 'skin', label: 'SKIN' },
  { slot: 'outfit', label: 'OUTFIT' },
  { slot: 'headwear', label: 'HEAD' },
  { slot: 'face', label: 'FACE' },
  { slot: 'back', label: 'BACK' },
  { slot: 'held', label: 'HAND' },
  { slot: 'trail', label: 'TRAIL' },
];

export function lookSlotItems(slot: LookSlot): readonly CosmeticDef[] {
  switch (slot) {
    case 'skin':
      return SKINS;
    case 'outfit':
      return OUTFITS;
    case 'headwear':
      return HEADWEAR;
    case 'face':
      return FACES;
    case 'back':
      return BACKS;
    case 'held':
      return HELDS;
    case 'trail':
      return TRAILS;
  }
}

export function encodeLook(look: Partial<Look>): number {
  let packed = 0;
  for (let i = 0; i < SLOT_ORDER.length; i += 1) {
    const slot = SLOT_ORDER[i]!;
    const items = lookSlotItems(slot);
    const value = clampIndex(look[slot] ?? 0, items.length - 1);
    packed |= (value & SLOT_MASK) << (i * LOOK_SLOT_BITS);
  }
  return packed;
}

export function decodeLook(value: number): Look {
  const raw = Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
  const out: Look = { ...DEFAULT_LOOK };
  for (let i = 0; i < SLOT_ORDER.length; i += 1) {
    const slot = SLOT_ORDER[i]!;
    const items = lookSlotItems(slot);
    const max = items.length - 1;
    const slotValue = (raw >>> (i * LOOK_SLOT_BITS)) & SLOT_MASK;
    out[slot] = Math.min(max, slotValue);
  }
  return out;
}

/** Accept only a fully valid packed look. Used by the server before relaying. */
export function isValidLook(value: unknown): value is number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > MAX_LOOK) return false;
  const look = decodeLook(value);
  return encodeLook(look) === value;
}

export function sanitizeLook(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return encodeLook(decodeLook(value));
}

/** Fall back to the default for any cosmetic the player has not unlocked yet. */
export function clampLookToLevel(value: unknown, level: number): number {
  const look = decodeLook(sanitizeLook(value));
  const packed: Partial<Look> = {};
  for (const slot of SLOT_ORDER) {
    const id = look[slot];
    packed[slot] = isLookUnlocked(slot, id, level) ? id : 0;
  }
  return encodeLook(packed);
}

export function isLookUnlocked(slot: LookSlot, id: number, level: number): boolean {
  const item = lookSlotItems(slot)[id];
  return item !== undefined && item.unlockLevel <= level;
}

function clampIndex(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(max, Math.max(0, Math.trunc(value)));
}

function safeLookup<T extends CosmeticDef>(list: readonly T[], id: number): T {
  const fallback = list[0];
  if (fallback === undefined) throw new Error('Catalog cannot be empty');
  if (!Number.isFinite(id)) return fallback;
  const idx = Math.trunc(id);
  const direct = list[idx];
  if (direct !== undefined && direct.id === idx) return direct;
  for (let i = 0; i < list.length; i += 1) {
    const item = list[i];
    if (item !== undefined && item.id === idx) return item;
  }
  return fallback;
}

export function getSkin(id: number): SkinDef {
  return safeLookup(SKINS, id);
}

export function getOutfit(id: number): OutfitDef {
  return safeLookup(OUTFITS, id);
}

export function getHeadwear(id: number): HeadwearDef {
  return safeLookup(HEADWEAR, id);
}

export function getFace(id: number): FaceDef {
  return safeLookup(FACES, id);
}

export function getBack(id: number): BackDef {
  return safeLookup(BACKS, id);
}

export function getHeld(id: number): HeldDef {
  return safeLookup(HELDS, id);
}

export function getTrail(id: number): TrailDef {
  return safeLookup(TRAILS, id);
}

/** Every player shares one body and one stat line. */
export const BASE_SPEED = 155;
export const BASE_MAX_HP = 120;
