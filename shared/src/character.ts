/**
 * One shared base character. Every player uses the same body and the same
 * movement/health stats; identity comes from the layered cosmetic slots below.
 *
 * A "look" is packed into one integer so it can ride the wire alongside a
 * player without bloating snapshots. The slots are mixed-radix digits (in the
 * order skin, outfit, headwear, face, back, accessory, trail), so each catalog
 * can grow without wasting bits. The full look still fits in a safe integer:
 * 39 × 6 × 39 × 39 × 39 × 31 × 5 values.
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
  /** Client-only pattern renderer id; absent on the six flat-tone base skins. */
  readonly patternId?: string;
  /** Detail color used by the pattern renderer. */
  readonly accent?: ToneRamp;
  /** Optional third color for two-tone patterns. */
  readonly secondary?: ToneRamp;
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
  /** Client-only hair renderer id; absent on the six built-in hats. */
  readonly patternId?: string;
  /** Optional third color used by the hair renderer. */
  readonly secondary?: ToneRamp;
}

export type FaceKind = 'blank' | 'dots' | 'happy' | 'fierce' | 'visor' | 'wink';

export interface FaceDef extends CosmeticDef {
  readonly kind: FaceKind;
  readonly accent: string;
  /** Client-only face renderer id; absent on the six built-in faces. */
  readonly patternId?: string;
  /** Optional second color used by the pattern renderer. */
  readonly secondary?: string;
}

export type BackKind = 'none' | 'backpack' | 'cape' | 'wings' | 'quiver' | 'banner';

export interface BackDef extends CosmeticDef {
  readonly kind: BackKind;
  readonly primary: ToneRamp;
  readonly accent: ToneRamp;
  /** Client-only back renderer id; absent on the six built-in backs. */
  readonly patternId?: string;
  /** Optional third color used by the back renderer. */
  readonly secondary?: ToneRamp;
}

/** Worn accessories replace the old held-item slot. */
export interface AccessoryDef extends CosmeticDef {
  readonly primary: ToneRamp;
  readonly accent: ToneRamp;
  /** Client-only accessory renderer id; absent on the bare default. */
  readonly patternId?: string;
  /** Optional third color used by the accessory renderer. */
  readonly secondary?: ToneRamp;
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
  {
    id: 6,
    name: 'Strawberry Milk',
    rarity: 'rare',
    unlockLevel: 3,
    patternId: 'strawberry_milk',
    body: { base: '#fbd3df', shadow: '#ebb0c3', light: '#fff0f5' },
    outline: '#5e2c3e',
    accent: { base: '#e84d6a', shadow: '#bf324e', light: '#ff7a92' },
    secondary: { base: '#6ab868', shadow: '#4a8f49', light: '#93d991' },
  },
  {
    id: 7,
    name: 'Frog Onesie',
    rarity: 'rare',
    unlockLevel: 4,
    patternId: 'frog_onesie',
    body: { base: '#7ec96b', shadow: '#5aa349', light: '#a7e695' },
    outline: '#244021',
    accent: { base: '#f5f0d5', shadow: '#d9d1b0', light: '#fffdf0' },
    secondary: { base: '#f29ea9', shadow: '#d47986', light: '#ffc2ca' },
  },
  {
    id: 8,
    name: 'Knitted Plushie',
    rarity: 'rare',
    unlockLevel: 5,
    patternId: 'knitted_plushie',
    body: { base: '#e8d8c3', shadow: '#ccb79d', light: '#f7ede0' },
    outline: '#4f3d2d',
    accent: { base: '#c97b63', shadow: '#a35a43', light: '#e39b84' },
    secondary: { base: '#8fa89b', shadow: '#6b8577', light: '#b2c9bd' },
  },
  {
    id: 9,
    name: 'Calico Cat',
    rarity: 'common',
    unlockLevel: 2,
    patternId: 'calico_cat',
    body: { base: '#f7f2e8', shadow: '#dfd6c5', light: '#ffffff' },
    outline: '#362923',
    accent: { base: '#e38c49', shadow: '#bd6a2d', light: '#f7ab6d' },
    secondary: { base: '#4a403d', shadow: '#302826', light: '#695c58' },
  },
  {
    id: 10,
    name: 'Pastel Sunset Cloud',
    rarity: 'epic',
    unlockLevel: 10,
    patternId: 'pastel_sunset',
    body: { base: '#f7b7c6', shadow: '#d991a7', light: '#ffe0e8' },
    outline: '#423154',
    accent: { base: '#a59ce0', shadow: '#7f75bd', light: '#cbc4f5' },
    secondary: { base: '#ffd49c', shadow: '#e0b072', light: '#ffebc9' },
  },
  {
    id: 11,
    name: 'Fuzzy Bumblebee',
    rarity: 'rare',
    unlockLevel: 6,
    patternId: 'bumblebee',
    body: { base: '#f7cf4d', shadow: '#d4a82a', light: '#ffe885' },
    outline: '#2b241d',
    accent: { base: '#38302c', shadow: '#211b18', light: '#574c47' },
    secondary: { base: '#e3f4ff', shadow: '#b5d9f0', light: '#ffffff' },
  },
  {
    id: 12,
    name: 'Peach Fuzz',
    rarity: 'common',
    unlockLevel: 3,
    patternId: 'peach_fuzz',
    body: { base: '#ffbfa0', shadow: '#e39676', light: '#ffe0cf' },
    outline: '#593026',
    accent: { base: '#f78d99', shadow: '#d46875', light: '#ffb3bc' },
    secondary: { base: '#79bd6a', shadow: '#559647', light: '#a3de95' },
  },
  {
    id: 13,
    name: 'Teddy Bear Fleece',
    rarity: 'rare',
    unlockLevel: 7,
    patternId: 'teddy_fleece',
    body: { base: '#ba8456', shadow: '#946238', light: '#d6a274' },
    outline: '#3b2414',
    accent: { base: '#ebd4b5', shadow: '#cbb08e', light: '#faecd7' },
    secondary: { base: '#d96c6c', shadow: '#b04a4a', light: '#f29191' },
  },
  {
    id: 14,
    name: 'Bunny Pajama',
    rarity: 'rare',
    unlockLevel: 8,
    patternId: 'bunny_pajama',
    body: { base: '#c2dcf5', shadow: '#9bbad9', light: '#e3f1ff' },
    outline: '#31445c',
    accent: { base: '#f7c1d0', shadow: '#d99bae', light: '#ffe0e9' },
    secondary: { base: '#ffffff', shadow: '#dbe6f2', light: '#ffffff' },
  },
  {
    id: 15,
    name: 'Sakura Blossom',
    rarity: 'epic',
    unlockLevel: 11,
    patternId: 'sakura_blossom',
    body: { base: '#fce4ec', shadow: '#e3c1cd', light: '#fff5f8' },
    outline: '#4a2b36',
    accent: { base: '#f59cb6', shadow: '#d47491', light: '#ffc2d4' },
    secondary: { base: '#6e4944', shadow: '#4d302c', light: '#8f645e' },
  },
  {
    id: 16,
    name: 'Pink Axolotl Suit',
    rarity: 'rare',
    unlockLevel: 6,
    patternId: 'pink_axolotl',
    body: { base: '#ffb8d1', shadow: '#e38fae', light: '#ffd9e7' },
    outline: '#59273b',
    accent: { base: '#eb5489', shadow: '#bd3364', light: '#ff82ae' },
    secondary: { base: '#fff0f5', shadow: '#e6cbd5', light: '#ffffff' },
  },
  {
    id: 17,
    name: 'Cardboard Box Armor',
    rarity: 'common',
    unlockLevel: 3,
    patternId: 'cardboard_box',
    body: { base: '#c99b6b', shadow: '#a17548', light: '#e0b88d' },
    outline: '#3d2817',
    accent: { base: '#e6d3a8', shadow: '#c4af82', light: '#f5e7c6' },
    secondary: { base: '#7d4c2c', shadow: '#59331a', light: '#9e6844' },
  },
  {
    id: 18,
    name: 'Missing Texture',
    rarity: 'epic',
    unlockLevel: 12,
    patternId: 'missing_texture',
    body: { base: '#f024f0', shadow: '#ba12ba', light: '#ff70ff' },
    outline: '#120d17',
    accent: { base: '#1a1621', shadow: '#0d0a12', light: '#322b3d' },
  },
  {
    id: 19,
    name: 'Bubble Wrap Suit',
    rarity: 'rare',
    unlockLevel: 7,
    patternId: 'bubble_wrap',
    body: { base: '#d9eff5', shadow: '#b0d5e0', light: '#f2fcff' },
    outline: '#365663',
    accent: { base: '#ffffff', shadow: '#cbe4ed', light: '#ffffff' },
  },
  {
    id: 20,
    name: 'Giant Banana',
    rarity: 'rare',
    unlockLevel: 5,
    patternId: 'giant_banana',
    body: { base: '#fae04b', shadow: '#d9b926', light: '#fff28c' },
    outline: '#423514',
    accent: { base: '#6b4d2b', shadow: '#4a3319', light: '#8c6940' },
    secondary: { base: '#b8d455', shadow: '#91ad34', light: '#d6ed82' },
  },
  {
    id: 21,
    name: 'Stick-Figure Doodle',
    rarity: 'common',
    unlockLevel: 4,
    patternId: 'stick_doodle',
    body: { base: '#faf9f5', shadow: '#e0ded5', light: '#ffffff' },
    outline: '#1f1e24',
    accent: { base: '#242329', shadow: '#121114', light: '#4a4854' },
    secondary: { base: '#e05348', shadow: '#b5382f', light: '#f57c73' },
  },
  {
    id: 22,
    name: 'Crumpled Tin Foil',
    rarity: 'rare',
    unlockLevel: 9,
    patternId: 'tin_foil',
    body: { base: '#c4ccd6', shadow: '#8c96a3', light: '#edf2f7' },
    outline: '#2e3540',
    accent: { base: '#ffffff', shadow: '#a9b3bf', light: '#ffffff' },
    secondary: { base: '#6f7987', shadow: '#515a66', light: '#939eab' },
  },
  {
    id: 23,
    name: 'Caution-Tape Mummy',
    rarity: 'rare',
    unlockLevel: 8,
    patternId: 'caution_mummy',
    body: { base: '#f5c72c', shadow: '#cca016', light: '#ffe16e' },
    outline: '#242018',
    accent: { base: '#26231e', shadow: '#14120f', light: '#423d35' },
  },
  {
    id: 24,
    name: 'Green Screen Suit',
    rarity: 'epic',
    unlockLevel: 11,
    patternId: 'green_screen',
    body: { base: '#00b844', shadow: '#008c33', light: '#3be072' },
    outline: '#093819',
    accent: { base: '#ffffff', shadow: '#c7f5d6', light: '#ffffff' },
    secondary: { base: '#121c15', shadow: '#080d0a', light: '#2b3d30' },
  },
  {
    id: 25,
    name: 'Brick Wall',
    rarity: 'common',
    unlockLevel: 5,
    patternId: 'brick_wall',
    body: { base: '#b85442', shadow: '#8c392b', light: '#d67463' },
    outline: '#361a15',
    accent: { base: '#ded5c5', shadow: '#bfb5a4', light: '#f2ece1' },
    secondary: { base: '#759e54', shadow: '#527537', light: '#9bc27a' },
  },
  {
    id: 26,
    name: 'Inflated Balloon Suit',
    rarity: 'rare',
    unlockLevel: 7,
    patternId: 'balloon_sumo',
    body: { base: '#f06478', shadow: '#c44155', light: '#ff96a5' },
    outline: '#42161e',
    accent: { base: '#fff5f7', shadow: '#e6cfd4', light: '#ffffff' },
    secondary: { base: '#3d5894', shadow: '#263a69', light: '#5f7ec2' },
  },
  {
    id: 27,
    name: 'Wet Paint Splatters',
    rarity: 'common',
    unlockLevel: 4,
    patternId: 'paint_splatters',
    body: { base: '#f5f4f0', shadow: '#dbd8cf', light: '#ffffff' },
    outline: '#2b2a30',
    accent: { base: '#e84a5f', shadow: '#bd2f42', light: '#ff7a8c' },
    secondary: { base: '#3ea8e6', shadow: '#237eb5', light: '#75caff' },
  },
  {
    id: 28,
    name: 'Fuzzy Monster Suit',
    rarity: 'epic',
    unlockLevel: 13,
    patternId: 'fuzzy_monster',
    body: { base: '#b594c7', shadow: '#8d6ba1', light: '#d6baf0' },
    outline: '#2f1f3b',
    accent: { base: '#f5e6d8', shadow: '#d9c4b0', light: '#fff7f0' },
    secondary: { base: '#69c9b0', shadow: '#44a189', light: '#96ebd5' },
  },
  {
    id: 29,
    name: 'Liquid Chrome Y2K',
    rarity: 'epic',
    unlockLevel: 15,
    patternId: 'liquid_chrome',
    body: { base: '#b8c3d4', shadow: '#5e6b80', light: '#f5f9ff' },
    outline: '#1e2430',
    accent: { base: '#ffffff', shadow: '#8c9cb3', light: '#ffffff' },
    secondary: { base: '#46546b', shadow: '#273142', light: '#7385a3' },
  },
  {
    id: 30,
    name: 'Baggy Streetwear Hoodie',
    rarity: 'rare',
    unlockLevel: 6,
    patternId: 'streetwear_hoodie',
    body: { base: '#3d424d', shadow: '#272b33', light: '#5a6170' },
    outline: '#16181f',
    accent: { base: '#e85d3f', shadow: '#bd3f24', light: '#ff856b' },
    secondary: { base: '#e6e4dc', shadow: '#c2bfb4', light: '#ffffff' },
  },
  {
    id: 31,
    name: 'VHS Static Glitch',
    rarity: 'epic',
    unlockLevel: 14,
    patternId: 'vhs_glitch',
    body: { base: '#494e5c', shadow: '#2d313b', light: '#6e758a' },
    outline: '#12131a',
    accent: { base: '#3bf0e4', shadow: '#1fb5ab', light: '#99fff8' },
    secondary: { base: '#ff3877', shadow: '#c41a50', light: '#ff85ab' },
  },
  {
    id: 32,
    name: 'Retro Low-Poly PS1',
    rarity: 'epic',
    unlockLevel: 12,
    patternId: 'low_poly_ps1',
    body: { base: '#7d8fa8', shadow: '#516178', light: '#a9bcd6' },
    outline: '#1f2633',
    accent: { base: '#e08b4f', shadow: '#b56731', light: '#f7b07c' },
    secondary: { base: '#59a886', shadow: '#3a7d60', light: '#82cfa9' },
  },
  {
    id: 33,
    name: 'Holographic Foil',
    rarity: 'epic',
    unlockLevel: 16,
    patternId: 'holo_foil',
    body: { base: '#d9c7f7', shadow: '#b09bd6', light: '#f2ebff' },
    outline: '#342c4a',
    accent: { base: '#8ce6f5', shadow: '#5cbcd1', light: '#c9f8ff' },
    secondary: { base: '#ffe28a', shadow: '#dbb856', light: '#fff4c4' },
  },
  {
    id: 34,
    name: 'Thermal Heat-Map',
    rarity: 'epic',
    unlockLevel: 15,
    patternId: 'thermal_vision',
    body: { base: '#34268c', shadow: '#1b1259', light: '#5746b8' },
    outline: '#110a33',
    accent: { base: '#f5425d', shadow: '#c2233b', light: '#ff7a8e' },
    secondary: { base: '#ffe24d', shadow: '#f09c26', light: '#ffffff' },
  },
  {
    id: 35,
    name: 'Coquette Ribbon',
    rarity: 'rare',
    unlockLevel: 8,
    patternId: 'coquette_ribbon',
    body: { base: '#fcebf0', shadow: '#e3cbd3', light: '#ffffff' },
    outline: '#593341',
    accent: { base: '#f59ab5', shadow: '#d1718e', light: '#ffc4d6' },
    secondary: { base: '#ffffff', shadow: '#e8dce0', light: '#ffffff' },
  },
  {
    id: 36,
    name: 'Cyberpunk Wireframe',
    rarity: 'epic',
    unlockLevel: 15,
    patternId: 'cyber_wireframe',
    body: { base: '#191d2e', shadow: '#0d101c', light: '#28304d' },
    outline: '#3df5ff',
    accent: { base: '#3df5ff', shadow: '#1ab8c4', light: '#b3fcff' },
    secondary: { base: '#ff36ab', shadow: '#c4197c', light: '#ff8fd0' },
  },
  {
    id: 37,
    name: 'Meme-Collage Print',
    rarity: 'rare',
    unlockLevel: 9,
    patternId: 'meme_collage',
    body: { base: '#f2e8cf', shadow: '#d6c8a7', light: '#fff9eb' },
    outline: '#242029',
    accent: { base: '#ff595e', shadow: '#cf363b', light: '#ff8f92' },
    secondary: { base: '#ffca3a', shadow: '#d6a218', light: '#ffe28a' },
  },
  {
    id: 38,
    name: 'Clean Beige Tracksuit',
    rarity: 'common',
    unlockLevel: 3,
    patternId: 'beige_tracksuit',
    body: { base: '#dfd3c3', shadow: '#c2b39f', light: '#f2eae0' },
    outline: '#453c33',
    accent: { base: '#f7f3ed', shadow: '#d9d1c5', light: '#ffffff' },
    secondary: { base: '#9e8e7b', shadow: '#7a6c5b', light: '#bdad99' },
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
  {
    id: 6,
    name: 'Twin Space Buns',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'beanie',
    patternId: 'space_buns',
    primary: { base: '#4a3845', shadow: '#30222c', light: '#6e5667' },
    accent: { base: '#f58ca8', shadow: '#cc6481', light: '#ffb8cc' },
  },
  {
    id: 7,
    name: 'Fluffy Cloud Afro',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'beanie',
    patternId: 'cloud_afro',
    primary: { base: '#3d302c', shadow: '#261c19', light: '#5c4943' },
    accent: { base: '#705a53', shadow: '#4f3e38', light: '#8f756d' },
  },
  {
    id: 8,
    name: 'Soft Wolf Cut',
    rarity: 'rare',
    unlockLevel: 4,
    kind: 'beanie',
    patternId: 'wolf_cut',
    primary: { base: '#594842', shadow: '#3d2f2b', light: '#7d6860' },
    accent: { base: '#ffd166', shadow: '#d6a63c', light: '#ffe8a6' },
    secondary: { base: '#ff7fa3', shadow: '#d6567b', light: '#ffb0c7' },
  },
  {
    id: 9,
    name: 'Tiny Green Sprout',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'horns',
    patternId: 'green_sprout',
    primary: { base: '#6bc45e', shadow: '#48993d', light: '#99e68e' },
    accent: { base: '#4a7a3e', shadow: '#305427', light: '#6ba35d' },
  },
  {
    id: 10,
    name: 'Low Twin Pigtails',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'beanie',
    patternId: 'low_pigtails',
    primary: { base: '#b8764b', shadow: '#8c532e', light: '#d99a6f' },
    accent: { base: '#e85d6b', shadow: '#bd3b48', light: '#ff8a96' },
  },
  {
    id: 11,
    name: 'Classic Blunt Bob',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'beanie',
    patternId: 'classic_bob',
    primary: { base: '#2e2b36', shadow: '#1a1821', light: '#4d4859' },
    accent: { base: '#6e6880', shadow: '#4b4659', light: '#928ba6' },
  },
  {
    id: 12,
    name: 'Braided Flower Crown',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'crown',
    patternId: 'flower_crown',
    primary: { base: '#d9b36c', shadow: '#b08943', light: '#f2d394' },
    accent: { base: '#ff94b2', shadow: '#d66b89', light: '#ffc4d6' },
    secondary: { base: '#7ec977', shadow: '#579e51', light: '#a9e6a3' },
  },
  {
    id: 13,
    name: 'Messy High Bun',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'beanie',
    patternId: 'messy_high_bun',
    primary: { base: '#7d523d', shadow: '#593625', light: '#a37158' },
    accent: { base: '#d98a5b', shadow: '#b06438', light: '#f2ad83' },
  },
  {
    id: 14,
    name: 'Curly Bob & Headband',
    rarity: 'rare',
    unlockLevel: 4,
    kind: 'beanie',
    patternId: 'curly_headband',
    primary: { base: '#5e3d35', shadow: '#3d241e', light: '#855a50' },
    accent: { base: '#b3e3d5', shadow: '#84bda9', light: '#daf5ed' },
  },
  {
    id: 15,
    name: 'Heart Ahoge',
    rarity: 'rare',
    unlockLevel: 3,
    kind: 'horns',
    patternId: 'heart_ahoge',
    primary: { base: '#d96e8c', shadow: '#ad4966', light: '#f59ab4' },
    accent: { base: '#ffd1e0', shadow: '#e0a4b8', light: '#fff0f5' },
  },
  {
    id: 16,
    name: 'Pastel Ombre Waves',
    rarity: 'epic',
    unlockLevel: 9,
    kind: 'beanie',
    patternId: 'pastel_ombre_waves',
    primary: { base: '#f5b5d8', shadow: '#cf8bb0', light: '#ffd9ee' },
    accent: { base: '#a6d8f5', shadow: '#79b3d6', light: '#d1efff' },
    secondary: { base: '#cdb8f5', shadow: '#a28bd1', light: '#e8ddff' },
  },
  {
    id: 17,
    name: 'Gravity Pompadour',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'cap',
    patternId: 'gravity_pompadour',
    primary: { base: '#2a2838', shadow: '#171521', light: '#4d4a66' },
    accent: { base: '#6f6b91', shadow: '#4b4866', light: '#9a96bf' },
  },
  {
    id: 18,
    name: 'Giant Spiral Curl',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'horns',
    patternId: 'giant_spiral_curl',
    primary: { base: '#e0a94c', shadow: '#b5802b', light: '#f7ca77' },
    accent: { base: '#fff0c4', shadow: '#e0c784', light: '#ffffff' },
  },
  {
    id: 19,
    name: 'Instant Ramen Hair',
    rarity: 'rare',
    unlockLevel: 7,
    kind: 'beanie',
    patternId: 'ramen_hair',
    primary: { base: '#f5d273', shadow: '#cfa846', light: '#ffeba8' },
    accent: { base: '#ffffff', shadow: '#e0d6c8', light: '#ffffff' },
    secondary: { base: '#ff7096', shadow: '#d6496f', light: '#ffa8bf' },
  },
  {
    id: 20,
    name: 'Shiny Bald Gleam',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'none',
    patternId: 'shiny_bald',
    primary: { base: '#ffffff', shadow: '#e6e2dc', light: '#ffffff' },
    accent: { base: '#fff8d6', shadow: '#ebd994', light: '#ffffff' },
  },
  {
    id: 21,
    name: 'Bird Nest & Egg',
    rarity: 'epic',
    unlockLevel: 10,
    kind: 'crown',
    patternId: 'birds_nest',
    primary: { base: '#8c6239', shadow: '#614122', light: '#b08254' },
    accent: { base: '#96e0f5', shadow: '#6bb8cf', light: '#ccf4ff' },
    secondary: { base: '#593b1f', shadow: '#3b2511', light: '#7a5430' },
  },
  {
    id: 22,
    name: 'Chia-Pet Turf',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'beanie',
    patternId: 'chia_turf',
    primary: { base: '#5eb84d', shadow: '#3d8c2f', light: '#8ce07b' },
    accent: { base: '#a8eb6e', shadow: '#7ec445', light: '#d2ffab' },
  },
  {
    id: 23,
    name: 'Traffic-Cone Hair',
    rarity: 'rare',
    unlockLevel: 8,
    kind: 'helm',
    patternId: 'traffic_cone',
    primary: { base: '#ff6d29', shadow: '#cf4c11', light: '#ff9a69' },
    accent: { base: '#f2f5f7', shadow: '#c5cfd6', light: '#ffffff' },
  },
  {
    id: 24,
    name: 'Rainbow Clown Afro',
    rarity: 'epic',
    unlockLevel: 11,
    kind: 'beanie',
    patternId: 'rainbow_clown_afro',
    primary: { base: '#ff5263', shadow: '#cf3040', light: '#ff8a96' },
    accent: { base: '#4dc9ff', shadow: '#289ccf', light: '#99e2ff' },
    secondary: { base: '#ffe047', shadow: '#d6b420', light: '#fff299' },
  },
  {
    id: 25,
    name: 'Upside-Down Broom',
    rarity: 'rare',
    unlockLevel: 7,
    kind: 'helm',
    patternId: 'upside_down_broom',
    primary: { base: '#d9b566', shadow: '#ad893e', light: '#f2d48f' },
    accent: { base: '#c9493e', shadow: '#992d24', light: '#e87268' },
  },
  {
    id: 26,
    name: 'Melting Ice Cream Scoop',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'beanie',
    patternId: 'ice_cream_scoop',
    primary: { base: '#ffb8cc', shadow: '#db8ea5', light: '#ffdeea' },
    accent: { base: '#e83b54', shadow: '#b51f36', light: '#ff7085' },
    secondary: { base: '#fff5e0', shadow: '#e0d2b6', light: '#ffffff' },
  },
  {
    id: 27,
    name: 'Static-Shock Spikes',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'horns',
    patternId: 'static_shock',
    primary: { base: '#ffe04d', shadow: '#d6b220', light: '#fff4a6' },
    accent: { base: '#62e6ff', shadow: '#2bb8d6', light: '#ccf7ff' },
  },
  {
    id: 28,
    name: 'Fluffy Broccoli Taper',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'beanie',
    patternId: 'broccoli_taper',
    primary: { base: '#4a382c', shadow: '#2e2118', light: '#6e5646' },
    accent: { base: '#6e5646', shadow: '#4a382c', light: '#947865' },
  },
  {
    id: 29,
    name: 'Two-Tone Split Dye',
    rarity: 'rare',
    unlockLevel: 7,
    kind: 'beanie',
    patternId: 'split_dye',
    primary: { base: '#24222b', shadow: '#121017', light: '#433f52' },
    accent: { base: '#3dff9e', shadow: '#1ac972', light: '#a3ffd1' },
  },
  {
    id: 30,
    name: 'Y2K Liberty Spikes',
    rarity: 'epic',
    unlockLevel: 10,
    kind: 'horns',
    patternId: 'liberty_spikes',
    primary: { base: '#ff3b8d', shadow: '#cc1d67', light: '#ff85b8' },
    accent: { base: '#211d29', shadow: '#0e0c14', light: '#3f384d' },
  },
  {
    id: 31,
    name: 'Dragon Braids',
    rarity: 'epic',
    unlockLevel: 12,
    kind: 'beanie',
    patternId: 'dragon_braids',
    primary: { base: '#2e2b3d', shadow: '#1a1826', light: '#4d4866' },
    accent: { base: '#e8c156', shadow: '#bd952f', light: '#ffe38f' },
    secondary: { base: '#d94854', shadow: '#ab2a35', light: '#f57a84' },
  },
  {
    id: 32,
    name: 'Curtain Bangs',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'beanie',
    patternId: 'curtain_bangs',
    primary: { base: '#6b4c3b', shadow: '#4a3225', light: '#8f6a56' },
    accent: { base: '#8f6a56', shadow: '#6b4c3b', light: '#b38c76' },
  },
  {
    id: 33,
    name: 'Anime Protagonist Spikes',
    rarity: 'epic',
    unlockLevel: 11,
    kind: 'horns',
    patternId: 'anime_spikes',
    primary: { base: '#2c5ca8', shadow: '#1a3c75', light: '#5587d6' },
    accent: { base: '#8cbdff', shadow: '#5b92db', light: '#c7e0ff' },
  },
  {
    id: 34,
    name: 'Sleek Clean Bun',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'beanie',
    patternId: 'sleek_clean_bun',
    primary: { base: '#362b27', shadow: '#1f1815', light: '#594842' },
    accent: { base: '#e8d7c5', shadow: '#c7b29d', light: '#fff2e6' },
  },
  {
    id: 35,
    name: 'Jellyfish Haircut',
    rarity: 'epic',
    unlockLevel: 10,
    kind: 'beanie',
    patternId: 'jellyfish_cut',
    primary: { base: '#38304d', shadow: '#221c33', light: '#5a4f78' },
    accent: { base: '#99d6ff', shadow: '#65aedb', light: '#ccf0ff' },
  },
  {
    id: 36,
    name: 'Messy Alt Fringe',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'beanie',
    patternId: 'alt_fringe',
    primary: { base: '#211e29', shadow: '#110f17', light: '#3e394d' },
    accent: { base: '#b048ff', shadow: '#8124cc', light: '#d699ff' },
  },
  {
    id: 37,
    name: 'Coquette Ribbon Braids',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'beanie',
    patternId: 'coquette_braids',
    primary: { base: '#d9b589', shadow: '#b38c5f', light: '#f2d6b3' },
    accent: { base: '#ff9cb8', shadow: '#d6728f', light: '#ffcce0' },
  },
  {
    id: 38,
    name: 'Dyed Pattern Buzz Cut',
    rarity: 'epic',
    unlockLevel: 9,
    kind: 'cap',
    patternId: 'buzz_pattern',
    primary: { base: '#f0e2c4', shadow: '#cfbda0', light: '#fff6e3' },
    accent: { base: '#ff5c93', shadow: '#cc3568', light: '#ff99bc' },
    secondary: { base: '#2b2429', shadow: '#141013', light: '#4d414a' },
  },
];

export const FACES: readonly FaceDef[] = [
  { id: 0, name: 'Blank', rarity: 'common', unlockLevel: 1, kind: 'blank', accent: '#e08d8d' },
  { id: 1, name: 'Classic', rarity: 'common', unlockLevel: 1, kind: 'dots', accent: '#e08d8d' },
  { id: 2, name: 'Cheerful', rarity: 'common', unlockLevel: 3, kind: 'happy', accent: '#ed9595' },
  { id: 3, name: 'Fierce', rarity: 'rare', unlockLevel: 6, kind: 'fierce', accent: '#d96b52' },
  { id: 4, name: 'Cyber Visor', rarity: 'rare', unlockLevel: 10, kind: 'visor', accent: '#62d9e8' },
  { id: 5, name: 'Cheeky Wink', rarity: 'epic', unlockLevel: 12, kind: 'wink', accent: '#f097a8' },
{
    id: 6,
    name: 'Classic :3 Cat Smile',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'dots',
    patternId: 'cat_smile',
    accent: '#f294a5',
  },
  {
    id: 7,
    name: 'Sparkling Starry Eyes',
    rarity: 'rare',
    unlockLevel: 4,
    kind: 'happy',
    patternId: 'anime_starry',
    accent: '#ffe26a',
    secondary: '#69c9ff',
  },
  {
    id: 8,
    name: 'Sleepy Snot Bubble',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'dots',
    patternId: 'sleepy_snot',
    accent: '#b8e8ff',
    secondary: '#e8a2b0',
  },
  {
    id: 9,
    name: 'Happy Closed-Eye (^‿^)',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'happy',
    patternId: 'happy_closed',
    accent: '#f598a6',
  },
  {
    id: 10,
    name: 'Watery Puppy Eyes',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'dots',
    patternId: 'puppy_eyes',
    accent: '#8cd8ff',
    secondary: '#f29eb0',
  },
  {
    id: 11,
    name: 'Heart-Shaped Pupils',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'happy',
    patternId: 'heart_pupils',
    accent: '#ff4f7b',
    secondary: '#ffa8bf',
  },
  {
    id: 12,
    name: 'Button Eyes & Freckles',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'dots',
    patternId: 'button_freckles',
    accent: '#c47b5a',
    secondary: '#f29ca8',
  },
  {
    id: 13,
    name: 'Shy Blushing (>.<)',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'happy',
    patternId: 'shy_blush',
    accent: '#ff7d95',
  },
  {
    id: 14,
    name: 'Drooling Over Food',
    rarity: 'rare',
    unlockLevel: 7,
    kind: 'happy',
    patternId: 'drool_food',
    accent: '#8fe2ff',
    secondary: '#f58ca3',
  },
  {
    id: 15,
    name: 'Cheeky Tongue Wink',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'wink',
    patternId: 'tongue_wink',
    accent: '#ff738f',
    secondary: '#f59eb3',
  },
{
    id: 16,
    name: 'Kawaii Shiny Oval Eyes',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'happy',
    patternId: 'kawaii_oval',
    accent: '#ff9cb5',
    secondary: '#99d6ff',
  },
  {
    id: 17,
    name: 'Giant Googly Eyes',
    rarity: 'rare',
    unlockLevel: 4,
    kind: 'dots',
    patternId: 'googly_eyes',
    accent: '#ffffff',
    secondary: '#18181f',
  },
  {
    id: 18,
    name: 'Hyper-Realistic Face',
    rarity: 'epic',
    unlockLevel: 12,
    kind: 'fierce',
    patternId: 'hyper_realistic',
    accent: '#c96f73',
    secondary: '#527a96',
  },
  {
    id: 19,
    name: 'Upside-Down Face',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'dots',
    patternId: 'upside_down',
    accent: '#f094a8',
  },
  {
    id: 20,
    name: 'Derpy Cross-Eyed',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'wink',
    patternId: 'derpy_cross',
    accent: '#ff708d',
    secondary: '#ffffff',
  },
  {
    id: 21,
    name: 'Buffering Spinner Eyes',
    rarity: 'epic',
    unlockLevel: 10,
    kind: 'visor',
    patternId: 'buffering_eyes',
    accent: '#4de3ff',
    secondary: '#95a3b8',
  },
  {
    id: 22,
    name: 'Completely Blank',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'blank',
    patternId: 'completely_blank',
    accent: '#e5e0d8',
  },
  {
    id: 23,
    name: 'Badly Drawn Sharpie',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'dots',
    patternId: 'sharpie_smiley',
    accent: '#1a1a21',
  },
  {
    id: 24,
    name: 'Mismatched Cartoon Eyes',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'dots',
    patternId: 'mismatched_eyes',
    accent: '#ffffff',
    secondary: '#ff8da1',
  },
  {
    id: 25,
    name: 'Screaming "O" Mouth',
    rarity: 'rare',
    unlockLevel: 7,
    kind: 'fierce',
    patternId: 'screaming_o',
    accent: '#d9485e',
    secondary: '#ff8ea1',
  },
{
    id: 26,
    name: 'Tiny Center Face',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'dots',
    patternId: 'tiny_center',
    accent: '#f298a8',
  },
  {
    id: 27,
    name: 'Pixel Censor Bar',
    rarity: 'rare',
    unlockLevel: 8,
    kind: 'visor',
    patternId: 'censor_bar',
    accent: '#141418',
    secondary: '#363640',
  },
  {
    id: 28,
    name: 'Bombastic Side-Eye',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'fierce',
    patternId: 'bombastic_side_eye',
    accent: '#ffffff',
  },
  {
    id: 29,
    name: 'Overconfident Rizz',
    rarity: 'epic',
    unlockLevel: 10,
    kind: 'wink',
    patternId: 'rizz_smirk',
    accent: '#fff3a1',
  },
  {
    id: 30,
    name: '1000-Yard Stare',
    rarity: 'rare',
    unlockLevel: 9,
    kind: 'fierce',
    patternId: 'thousand_yard',
    accent: '#ffffff',
    secondary: '#7a758a',
  },
  {
    id: 31,
    name: 'Crying-Laughing',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'happy',
    patternId: 'crying_laughing',
    accent: '#5cd6ff',
    secondary: '#ff708c',
  },
  {
    id: 32,
    name: 'Deadpan Skull',
    rarity: 'epic',
    unlockLevel: 11,
    kind: 'fierce',
    patternId: 'deadpan_skull',
    accent: '#211e26',
    secondary: '#ffffff',
  },
  {
    id: 33,
    name: 'Deal With It Shades',
    rarity: 'epic',
    unlockLevel: 13,
    kind: 'visor',
    patternId: 'deal_with_it',
    accent: '#111116',
    secondary: '#ffffff',
  },
  {
    id: 34,
    name: 'Chiseled Sigma',
    rarity: 'epic',
    unlockLevel: 14,
    kind: 'fierce',
    patternId: 'sigma_squint',
    accent: '#7a707d',
  },
  {
    id: 35,
    name: 'Shocked Meme Face',
    rarity: 'rare',
    unlockLevel: 7,
    kind: 'fierce',
    patternId: 'shocked_meme',
    accent: '#ffffff',
    secondary: '#f0788c',
  },
{
    id: 36,
    name: 'Unimpressed (-_-)',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'dots',
    patternId: 'unimpressed_flat',
    accent: '#7a7280',
  },
  {
    id: 37,
    name: 'Nervously Sweating',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'fierce',
    patternId: 'nervous_cooked',
    accent: '#6edbff',
    secondary: '#d97a8c',
  },
  {
    id: 38,
    name: 'Red Laser Eyes',
    rarity: 'epic',
    unlockLevel: 15,
    kind: 'fierce',
    patternId: 'red_laser_eyes',
    accent: '#ff2436',
    secondary: '#fff5b8',
  },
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
  {
    // Appended last so every saved look keeps the cosmetic it was wearing.
    id: 5,
    name: 'Default',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'none',
    primary: { base: '#9b9187', shadow: '#776e65', light: '#b8afa5' },
    accent: { base: '#6e655d', shadow: '#4f4842', light: '#8c837a' },
  },
  {
    id: 6,
    name: 'Ita Bag (Pins & Plush)',
    rarity: 'rare',
    unlockLevel: 4,
    kind: 'backpack',
    patternId: 'ita_bag',
    primary: { base: '#f7b2c9', shadow: '#d689a3', light: '#ffdbe7' },
    accent: { base: '#e8f7ff', shadow: '#c2e2f2', light: '#ffffff' },
    secondary: { base: '#ffe275', shadow: '#d6b645', light: '#fff4ba' },
  },
  {
    id: 7,
    name: 'Strawberry Mini Pack',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'backpack',
    patternId: 'strawberry_pack',
    primary: { base: '#e84863', shadow: '#bd2b44', light: '#ff7d93' },
    accent: { base: '#6bc45e', shadow: '#48993d', light: '#99e68e' },
    secondary: { base: '#fff0b8', shadow: '#e0cc89', light: '#ffffff' },
  },
  {
    id: 8,
    name: 'Tiny Fairy Wings',
    rarity: 'epic',
    unlockLevel: 9,
    kind: 'wings',
    patternId: 'tiny_fairy_wings',
    primary: { base: '#ccf5ff', shadow: '#96d8eb', light: '#ffffff' },
    accent: { base: '#ffd4f0', shadow: '#e0a4cb', light: '#fff2fa' },
  },
  {
    id: 9,
    name: 'Sleeping Back Cat',
    rarity: 'epic',
    unlockLevel: 10,
    kind: 'backpack',
    patternId: 'sleeping_cat',
    primary: { base: '#f2a45a', shadow: '#cc7f37', light: '#ffc68c' },
    accent: { base: '#fff2e0', shadow: '#e0ccb4', light: '#ffffff' },
    secondary: { base: '#c96f32', shadow: '#9c4e1a', light: '#e89358' },
  },
  {
    id: 10,
    name: 'Hugging Teddy Bear',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'backpack',
    patternId: 'hugging_teddy',
    primary: { base: '#b88254', shadow: '#8f5e35', light: '#d9a477' },
    accent: { base: '#f0d9ba', shadow: '#cfb491', light: '#fff0db' },
    secondary: { base: '#e05868', shadow: '#b53847', light: '#ff8a98' },
  },
  {
    id: 11,
    name: 'Giant Pastel Bow',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'cape',
    patternId: 'giant_back_bow',
    primary: { base: '#ffb5d2', shadow: '#db8aa9', light: '#ffdeeb' },
    accent: { base: '#ffe3ef', shadow: '#e6bfd0', light: '#ffffff' },
  },
  {
    id: 12,
    name: 'Mini Picnic Basket',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'backpack',
    patternId: 'picnic_basket',
    primary: { base: '#d9a86c', shadow: '#b07f45', light: '#f2ca94' },
    accent: { base: '#e85858', shadow: '#bd3535', light: '#ff8a8a' },
    secondary: { base: '#ffffff', shadow: '#e0d8cc', light: '#ffffff' },
  },
  {
    id: 13,
    name: 'Cloud & Tiny Rainbow',
    rarity: 'epic',
    unlockLevel: 11,
    kind: 'wings',
    patternId: 'cloud_rainbow',
    primary: { base: '#ffffff', shadow: '#d6e4f2', light: '#ffffff' },
    accent: { base: '#ff7088', shadow: '#d64b62', light: '#ffa8b8' },
    secondary: { base: '#73d6ff', shadow: '#47aed9', light: '#b8ebff' },
  },
  {
    id: 14,
    name: 'Spotted Mushroom Cap',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'backpack',
    patternId: 'mushroom_cap',
    primary: { base: '#de4545', shadow: '#b02828', light: '#ff7878' },
    accent: { base: '#fff7e8', shadow: '#e0d4be', light: '#ffffff' },
  },
  {
    id: 15,
    name: 'Bee Wings & Honey Pot',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'wings',
    patternId: 'bee_honey_pot',
    primary: { base: '#d99143', shadow: '#ad6b24', light: '#f2b36b' },
    accent: { base: '#ffd942', shadow: '#d6b01c', light: '#fff099' },
    secondary: { base: '#e0f5ff', shadow: '#b3dcf0', light: '#ffffff' },
  },
  {
    id: 16,
    name: 'Mini Frog-Face Pouch',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'backpack',
    patternId: 'frog_pouch',
    primary: { base: '#79c968', shadow: '#54a345', light: '#a3e693' },
    accent: { base: '#f59eb0', shadow: '#d47488', light: '#ffc7d2' },
    secondary: { base: '#ffffff', shadow: '#dce3db', light: '#ffffff' },
  },
  {
    id: 17,
    name: 'Kitchen Toaster',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'backpack',
    patternId: 'kitchen_toaster',
    primary: { base: '#c9d4de', shadow: '#96a5b3', light: '#edf4fa' },
    accent: { base: '#e0b070', shadow: '#b58445', light: '#f7d29c' },
    secondary: { base: '#383d47', shadow: '#1f2229', light: '#5c6373' },
  },
  {
    id: 18,
    name: 'Oversized AA Battery',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'backpack',
    patternId: 'aa_battery',
    primary: { base: '#2b2d36', shadow: '#17181f', light: '#4a4e5e' },
    accent: { base: '#d99b43', shadow: '#ad7424', light: '#f5be6e' },
    secondary: { base: '#c9d1db', shadow: '#949eab', light: '#eef2f7' },
  },
  {
    id: 19,
    name: 'Cardboard Jetpack',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'backpack',
    patternId: 'cardboard_jetpack',
    primary: { base: '#c99b6b', shadow: '#9e7246', light: '#e3ba8f' },
    accent: { base: '#a6aeb8', shadow: '#79828c', light: '#cfd6de' },
    secondary: { base: '#ff7038', shadow: '#cf4817', light: '#ffad7a' },
  },
  {
    id: 20,
    name: 'Literal Wooden Door',
    rarity: 'rare',
    unlockLevel: 7,
    kind: 'banner',
    patternId: 'wooden_door',
    primary: { base: '#9e6b43', shadow: '#734929', light: '#bf8b62' },
    accent: { base: '#e8c156', shadow: '#bd952f', light: '#ffe08a' },
  },
  {
    id: 21,
    name: 'Giant Soup Spoon',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'banner',
    patternId: 'giant_spoon',
    primary: { base: '#cdd6e0', shadow: '#9aa5b3', light: '#f2f7fc' },
    accent: { base: '#ffffff', shadow: '#dce3eb', light: '#ffffff' },
  },
  {
    id: 22,
    name: 'Metal Garbage Can',
    rarity: 'common',
    unlockLevel: 4,
    kind: 'backpack',
    patternId: 'garbage_can',
    primary: { base: '#9aa4b0', shadow: '#6f7985', light: '#c3ccd6' },
    accent: { base: '#79838f', shadow: '#535c66', light: '#a3adb8' },
  },
  {
    id: 23,
    name: 'Giant Wind-Up Key',
    rarity: 'epic',
    unlockLevel: 10,
    kind: 'backpack',
    patternId: 'windup_key',
    primary: { base: '#f0c44d', shadow: '#c49723', light: '#ffe28a' },
    accent: { base: '#fff3ba', shadow: '#e0c76e', light: '#ffffff' },
  },
  {
    id: 24,
    name: 'Pancake Stack',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'backpack',
    patternId: 'pancake_stack',
    primary: { base: '#e3aa62', shadow: '#b87f39', light: '#f7ca8d' },
    accent: { base: '#ffe56b', shadow: '#d9bc3b', light: '#fff6b8' },
    secondary: { base: '#9e5024', shadow: '#733513', light: '#c47141' },
  },
  {
    id: 25,
    name: 'Fire Extinguisher Jetpack',
    rarity: 'epic',
    unlockLevel: 11,
    kind: 'backpack',
    patternId: 'extinguisher_jetpack',
    primary: { base: '#de3b46', shadow: '#ab2029', light: '#ff6e78' },
    accent: { base: '#343842', shadow: '#1c1e24', light: '#575d6e' },
    secondary: { base: '#f0f5fa', shadow: '#c5d2de', light: '#ffffff' },
  },
  {
    id: 26,
    name: 'Mini Shopping Cart',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'backpack',
    patternId: 'shopping_cart',
    primary: { base: '#c4cdd9', shadow: '#8e99a8', light: '#edf3fa' },
    accent: { base: '#e84855', shadow: '#bd2b37', light: '#ff808b' },
  },
  {
    id: 27,
    name: 'Giant #2 Pencil',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'banner',
    patternId: 'giant_pencil',
    primary: { base: '#ffd43b', shadow: '#d4ab17', light: '#fff099' },
    accent: { base: '#ff87a2', shadow: '#d65e79', light: '#ffc2d1' },
    secondary: { base: '#f2cfa0', shadow: '#cca674', light: '#ffe8c7' },
  },
  {
    id: 28,
    name: 'Plushie Keychain Bag',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'backpack',
    patternId: 'plush_keychain_bag',
    primary: { base: '#d9b8f5', shadow: '#b08ad4', light: '#f0e0ff' },
    accent: { base: '#ff9ec2', shadow: '#d67499', light: '#ffd4e4' },
    secondary: { base: '#ffe26a', shadow: '#d6b63b', light: '#fff4ba' },
  },
  {
    id: 29,
    name: 'Techwear Sling Bag',
    rarity: 'rare',
    unlockLevel: 7,
    kind: 'backpack',
    patternId: 'techwear_sling',
    primary: { base: '#2c303b', shadow: '#171921', light: '#4a5063' },
    accent: { base: '#ff6b35', shadow: '#cc4514', light: '#ff9e7a' },
  },
  {
    id: 30,
    name: 'Holographic Neon Wings',
    rarity: 'epic',
    unlockLevel: 12,
    kind: 'wings',
    patternId: 'holo_neon_wings',
    primary: { base: '#4df5ff', shadow: '#1ab8c4', light: '#b8fcff' },
    accent: { base: '#ff42b8', shadow: '#c41d86', light: '#ffa3dd' },
    secondary: { base: '#ffe659', shadow: '#d4b826', light: '#fff5b8' },
  },
  {
    id: 31,
    name: 'Potted Monstera Pack',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'backpack',
    patternId: 'potted_monstera',
    primary: { base: '#c97b52', shadow: '#9e5732', light: '#e89d76' },
    accent: { base: '#55ba59', shadow: '#358c39', light: '#85e089' },
  },
  {
    id: 32,
    name: 'Streamer Ring Light',
    rarity: 'rare',
    unlockLevel: 8,
    kind: 'banner',
    patternId: 'streamer_ring_light',
    primary: { base: '#ffffff', shadow: '#dce3eb', light: '#ffffff' },
    accent: { base: '#ff70c8', shadow: '#d4469d', light: '#ffbae6' },
    secondary: { base: '#343842', shadow: '#1c1e24', light: '#575d6e' },
  },
  {
    id: 33,
    name: 'Clear Y2K Inflatable Bag',
    rarity: 'rare',
    unlockLevel: 7,
    kind: 'backpack',
    patternId: 'clear_y2k_bag',
    primary: { base: '#d9f5ff', shadow: '#a6d8eb', light: '#ffffff' },
    accent: { base: '#ff85c2', shadow: '#d45996', light: '#ffc7e3' },
  },
  {
    id: 34,
    name: 'Gaming PC Tower',
    rarity: 'epic',
    unlockLevel: 13,
    kind: 'backpack',
    patternId: 'gaming_pc_tower',
    primary: { base: '#252833', shadow: '#12141c', light: '#42475c' },
    accent: { base: '#3df5ff', shadow: '#14b8c4', light: '#b8fcff' },
    secondary: { base: '#ff38a8', shadow: '#c41679', light: '#ff94d1' },
  },
  {
    id: 35,
    name: 'Mini Arcade Cabinet',
    rarity: 'epic',
    unlockLevel: 12,
    kind: 'backpack',
    patternId: 'mini_arcade',
    primary: { base: '#3a4678', shadow: '#222b52', light: '#5c6ba8' },
    accent: { base: '#ff5268', shadow: '#cc2b40', light: '#ff96a3' },
    secondary: { base: '#ffe052', shadow: '#d6b420', light: '#fff3a6' },
  },
  {
    id: 36,
    name: 'Giant Boba Tea Cup',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'backpack',
    patternId: 'giant_boba_cup',
    primary: { base: '#e8c499', shadow: '#c29b6d', light: '#fae0be' },
    accent: { base: '#2b221e', shadow: '#140f0d', light: '#4d3e38' },
    secondary: { base: '#ff9ec2', shadow: '#d67499', light: '#ffd4e4' },
  },
  {
    id: 37,
    name: 'Floating Retro CRT TV',
    rarity: 'epic',
    unlockLevel: 13,
    kind: 'backpack',
    patternId: 'retro_crt_tv',
    primary: { base: '#c4ccd6', shadow: '#8c96a6', light: '#edf2f7' },
    accent: { base: '#49e6a6', shadow: '#22b579', light: '#a8ffd9' },
    secondary: { base: '#3d424d', shadow: '#22252b', light: '#5c6373' },
  },
  {
    id: 38,
    name: 'Strapped Skateboard',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'backpack',
    patternId: 'strapped_skateboard',
    primary: { base: '#e85848', shadow: '#bd3526', light: '#ff877a' },
    accent: { base: '#f5d77f', shadow: '#cca949', light: '#fff0bd' },
    secondary: { base: '#2b2d36', shadow: '#14151c', light: '#4d5161' },
  },
];

export const ACCESSORIES: readonly AccessoryDef[] = [
  {
    id: 0,
    name: 'None',
    rarity: 'common',
    unlockLevel: 1,
    primary: { base: '#e5e0d8', shadow: '#cbc4b8', light: '#f5f2ec' },
    accent: { base: '#7d736a', shadow: '#5b534c', light: '#9c9288' },
  },
  {
    id: 1,
    name: 'Cat-Ear Headphones',
    rarity: 'rare',
    unlockLevel: 4,
    patternId: 'cat_ear_headphones',
    primary: { base: '#343240', shadow: '#1d1b26', light: '#535066' },
    accent: { base: '#ff6ba3', shadow: '#cc4177', light: '#ffa8c9' },
  },
  {
    id: 2,
    name: 'Tiny Head Duck',
    rarity: 'rare',
    unlockLevel: 3,
    patternId: 'head_duck',
    primary: { base: '#ffe052', shadow: '#d9b526', light: '#fff3a6' },
    accent: { base: '#ff8533', shadow: '#cc5e14', light: '#ffb37d' },
  },
  {
    id: 3,
    name: 'Oversized Round Glasses',
    rarity: 'common',
    unlockLevel: 1,
    patternId: 'round_glasses',
    primary: { base: '#383230', shadow: '#1f1b1a', light: '#5c5350' },
    accent: { base: '#d4f2ff', shadow: '#a3d8f0', light: '#ffffff' },
  },
  {
    id: 4,
    name: 'Pastel Star Hair Clips',
    rarity: 'common',
    unlockLevel: 2,
    patternId: 'star_hair_clips',
    primary: { base: '#ffe27a', shadow: '#d9b84a', light: '#fff5ba' },
    accent: { base: '#ffa3c4', shadow: '#d67899', light: '#ffd1e2' },
    secondary: { base: '#99e2ff', shadow: '#6bb8d9', light: '#d1f3ff' },
  },
  {
    id: 5,
    name: 'Chunky Knit Scarf',
    rarity: 'common',
    unlockLevel: 2,
    patternId: 'chunky_scarf',
    primary: { base: '#c94f59', shadow: '#99323b', light: '#e87982' },
    accent: { base: '#f5ead6', shadow: '#d6c6aa', light: '#ffffff' },
  },
  {
    id: 6,
    name: 'Daisy Flower Crown',
    rarity: 'rare',
    unlockLevel: 4,
    patternId: 'daisy_crown',
    primary: { base: '#ffffff', shadow: '#dce0e6', light: '#ffffff' },
    accent: { base: '#ffd447', shadow: '#d6a81c', light: '#ffeb99' },
    secondary: { base: '#6cc25b', shadow: '#49943b', light: '#99e38a' },
  },
  {
    id: 7,
    name: 'Nose Band-Aid',
    rarity: 'common',
    unlockLevel: 1,
    patternId: 'nose_bandaid',
    primary: { base: '#f0cfa8', shadow: '#cca67a', light: '#ffe7c9' },
    accent: { base: '#faf0e1', shadow: '#decbb1', light: '#ffffff' },
  },
  {
    id: 8,
    name: 'Shoulder Mini Plushie',
    rarity: 'epic',
    unlockLevel: 9,
    patternId: 'shoulder_plushie',
    primary: { base: '#c48f60', shadow: '#996a41', light: '#e3b286' },
    accent: { base: '#f5e2c8', shadow: '#d6be9e', light: '#fff6e8' },
    secondary: { base: '#e8687a', shadow: '#bd4455', light: '#ff96a5' },
  },
  {
    id: 9,
    name: 'French Beret',
    rarity: 'common',
    unlockLevel: 3,
    patternId: 'french_beret',
    primary: { base: '#b53847', shadow: '#85202c', light: '#d95b6a' },
    accent: { base: '#3d2226', shadow: '#211013', light: '#5c373d' },
  },
  {
    id: 10,
    name: 'Pearl Necklace',
    rarity: 'rare',
    unlockLevel: 5,
    patternId: 'pearl_necklace',
    primary: { base: '#faf7f2', shadow: '#d6cfc5', light: '#ffffff' },
    accent: { base: '#f0d27a', shadow: '#c4a44b', light: '#fff0b3' },
  },
  {
    id: 11,
    name: 'Glowing Angel Halo',
    rarity: 'epic',
    unlockLevel: 10,
    patternId: 'angel_halo',
    primary: { base: '#ffe76b', shadow: '#d9b526', light: '#fff9c4' },
    accent: { base: '#fffbe0', shadow: '#f5dc82', light: '#ffffff' },
  },
  {
    id: 12,
    name: 'Traffic Cone Hat',
    rarity: 'rare',
    unlockLevel: 5,
    patternId: 'traffic_cone_hat',
    primary: { base: '#ff6d29', shadow: '#cf4c11', light: '#ff9a69' },
    accent: { base: '#f2f5f7', shadow: '#c5cfd6', light: '#ffffff' },
  },
  {
    id: 13,
    name: 'Mouth Toast Slice',
    rarity: 'common',
    unlockLevel: 2,
    patternId: 'mouth_toast',
    primary: { base: '#f5dca8', shadow: '#d6b67a', light: '#fff1d1' },
    accent: { base: '#a66838', shadow: '#7a4720', light: '#c98855' },
    secondary: { base: '#ffe66b', shadow: '#d9bc3b', light: '#fff7ba' },
  },
  {
    id: 14,
    name: 'Forehead Plunger',
    rarity: 'rare',
    unlockLevel: 6,
    patternId: 'forehead_plunger',
    primary: { base: '#c9433b', shadow: '#992922', light: '#eb6e67' },
    accent: { base: '#b58453', shadow: '#8a5f34', light: '#d6a674' },
  },
  {
    id: 15,
    name: 'Propeller Beanie',
    rarity: 'common',
    unlockLevel: 3,
    patternId: 'propeller_beanie',
    primary: { base: '#3d82d9', shadow: '#265ea6', light: '#6ba8f5' },
    accent: { base: '#ff5263', shadow: '#cc2f3f', light: '#ff8a96' },
    secondary: { base: '#ffe04d', shadow: '#d6b420', light: '#fff3a6' },
  },
  {
    id: 16,
    name: 'Wet Floor Sign Hat',
    rarity: 'rare',
    unlockLevel: 7,
    patternId: 'wet_floor_hat',
    primary: { base: '#ffd429', shadow: '#d4aa0f', light: '#ffea7a' },
    accent: { base: '#211e1a', shadow: '#0d0b09', light: '#423c34' },
  },
  {
    id: 17,
    name: 'Rubber Ducky Floatie',
    rarity: 'epic',
    unlockLevel: 11,
    patternId: 'ducky_floatie',
    primary: { base: '#ffe047', shadow: '#d6b21c', light: '#fff39e' },
    accent: { base: '#ff8330', shadow: '#cc5c12', light: '#ffb17a' },
  },
  {
    id: 18,
    name: 'Cardboard Crown',
    rarity: 'common',
    unlockLevel: 2,
    patternId: 'cardboard_crown',
    primary: { base: '#c79867', shadow: '#9e7043', light: '#e0b78b' },
    accent: { base: '#e8d8b0', shadow: '#c4b186', light: '#faf0d7' },
    secondary: { base: '#e84a5f', shadow: '#bd2f42', light: '#ff8293' },
  },
  {
    id: 19,
    name: 'Fishbowl Helmet',
    rarity: 'epic',
    unlockLevel: 13,
    patternId: 'fishbowl_helmet',
    primary: { base: '#b5ecff', shadow: '#7ccae6', light: '#ebfbff' },
    accent: { base: '#ff8438', shadow: '#cc5b16', light: '#ffb382' },
    secondary: { base: '#6bc45e', shadow: '#48993d', light: '#99e68e' },
  },
  {
    id: 20,
    name: 'Handlebar Mustache',
    rarity: 'common',
    unlockLevel: 3,
    patternId: 'handlebar_mustache',
    primary: { base: '#4a3228', shadow: '#2e1d16', light: '#6e4e40' },
    accent: { base: '#6e4e40', shadow: '#4a3228', light: '#946e5e' },
  },
  {
    id: 21,
    name: 'Retail Price Tag',
    rarity: 'common',
    unlockLevel: 2,
    patternId: 'retail_price_tag',
    primary: { base: '#faf5e6', shadow: '#ded5bd', light: '#ffffff' },
    accent: { base: '#e84a5f', shadow: '#bd2f42', light: '#ff8090' },
  },
  {
    id: 22,
    name: 'Hip Frying Pan',
    rarity: 'rare',
    unlockLevel: 6,
    patternId: 'hip_frying_pan',
    primary: { base: '#40444f', shadow: '#262930', light: '#636878' },
    accent: { base: '#946846', shadow: '#6b482d', light: '#b58660' },
  },
  {
    id: 23,
    name: 'Floating Speech Bubble',
    rarity: 'rare',
    unlockLevel: 5,
    patternId: 'speech_bubble',
    primary: { base: '#ffffff', shadow: '#dfe4eb', light: '#ffffff' },
    accent: { base: '#2b272e', shadow: '#141217', light: '#4e4854' },
  },
  {
    id: 24,
    name: 'Y2K Speed Sunglasses',
    rarity: 'rare',
    unlockLevel: 7,
    patternId: 'y2k_speed_shades',
    primary: { base: '#c4cdd9', shadow: '#8c96a6', light: '#eef3fa' },
    accent: { base: '#3de0ff', shadow: '#14a6c4', light: '#b3f5ff' },
    secondary: { base: '#ff4da6', shadow: '#c72676', light: '#ff99cc' },
  },
  {
    id: 25,
    name: 'Giant Satin Bow',
    rarity: 'rare',
    unlockLevel: 4,
    patternId: 'giant_satin_bow',
    primary: { base: '#ff8cb0', shadow: '#d66086', light: '#ffc2d6' },
    accent: { base: '#ffe0eb', shadow: '#e0b4c4', light: '#ffffff' },
  },
  {
    id: 26,
    name: 'Shoulder Mini-Me',
    rarity: 'epic',
    unlockLevel: 12,
    patternId: 'shoulder_mini_me',
    primary: { base: '#e5e0d8', shadow: '#cbc4b8', light: '#f5f2ec' },
    accent: { base: '#7d736a', shadow: '#5b534c', light: '#9c9288' },
  },
  {
    id: 27,
    name: 'Low Tiny Sunglasses',
    rarity: 'common',
    unlockLevel: 3,
    patternId: 'tiny_low_shades',
    primary: { base: '#222026', shadow: '#0e0d12', light: '#44404d' },
    accent: { base: '#ff4f79', shadow: '#cc2950', light: '#ff94ad' },
  },
  {
    id: 28,
    name: 'Cyberpunk Neon Visor',
    rarity: 'epic',
    unlockLevel: 11,
    patternId: 'cyber_neon_visor',
    primary: { base: '#252836', shadow: '#13151f', light: '#444963' },
    accent: { base: '#3df5ff', shadow: '#14b8c4', light: '#b8fcff' },
    secondary: { base: '#ff38a8', shadow: '#c41679', light: '#ff94d1' },
  },
  {
    id: 29,
    name: 'Chunky Puffer Beanie',
    rarity: 'common',
    unlockLevel: 3,
    patternId: 'puffer_beanie',
    primary: { base: '#5d8a6e', shadow: '#3e664d', light: '#82b394' },
    accent: { base: '#f0e6d2', shadow: '#cfc2a9', light: '#ffffff' },
  },
  {
    id: 30,
    name: 'Floating Buffering Ring',
    rarity: 'epic',
    unlockLevel: 10,
    patternId: 'floating_buffering',
    primary: { base: '#4de3ff', shadow: '#1fb5d1', light: '#b8f5ff' },
    accent: { base: '#7c8799', shadow: '#525b6b', light: '#aeb8c7' },
  },
];

export const TRAILS: readonly TrailDef[] = [
  { id: 0, name: 'None', rarity: 'common', unlockLevel: 1, kind: 'none', color: '#ffffff', accent: '#ffffff' },
  { id: 1, name: 'Arena Dust', rarity: 'common', unlockLevel: 2, kind: 'dust', color: '#d9cfc1', accent: '#f2ece1' },
  { id: 2, name: 'Volt Sparks', rarity: 'rare', unlockLevel: 6, kind: 'sparks', color: '#f5c74c', accent: '#fff2a6' },
  { id: 3, name: 'Blossom Petals', rarity: 'rare', unlockLevel: 9, kind: 'petals', color: '#f099b0', accent: '#ffd1de' },
  { id: 4, name: 'Phase Echo', rarity: 'epic', unlockLevel: 14, kind: 'afterimage', color: '#6ec6e6', accent: '#b8ecff' },
];

export type LookSlot = 'skin' | 'outfit' | 'headwear' | 'face' | 'back' | 'accessory' | 'trail';

export interface Look {
  skin: number;
  outfit: number;
  headwear: number;
  face: number;
  back: number;
  accessory: number;
  trail: number;
}

export const DEFAULT_LOOK: Look = {
  skin: 0,
  outfit: 0,
  headwear: 0,
  face: 0,
  // 'Default' is appended last so saved look ids never shift.
  back: 5,
  accessory: 0,
  trail: 0,
};

const SLOT_ORDER: readonly LookSlot[] = [
  'skin',
  'outfit',
  'headwear',
  'face',
  'back',
  'accessory',
  'trail',
];

/**
 * Slots are packed as mixed-radix digits, not fixed bit fields: the catalogs
 * outgrew the 32 bits the old layout had. The whole look still fits in one
 * safe integer (and even in a signed 32-bit int).
 */
export const MAX_LOOK = SLOT_ORDER.reduce((acc, slot) => acc * lookSlotItems(slot).length, 1) - 1;

export const LOOK_SLOTS: readonly { slot: LookSlot; label: string }[] = [
  { slot: 'skin', label: 'SKIN' },
  { slot: 'outfit', label: 'OUTFIT' },
  { slot: 'headwear', label: 'HEAD' },
  { slot: 'face', label: 'FACE' },
  { slot: 'back', label: 'BACK' },
  { slot: 'accessory', label: 'ACC' },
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
    case 'accessory':
      return ACCESSORIES;
    case 'trail':
      return TRAILS;
  }
}

export function encodeLook(look: Partial<Look>): number {
  let packed = 0;
  for (const slot of SLOT_ORDER) {
    const items = lookSlotItems(slot);
    const value = clampIndex(look[slot] ?? 0, items.length - 1);
    packed = packed * items.length + value;
  }
  return packed;
}

/** Packed form of {@link DEFAULT_LOOK}; the look a brand-new profile wears. */
export const DEFAULT_LOOK_ID = encodeLook(DEFAULT_LOOK);

export function decodeLook(value: number): Look {
  let remaining = Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
  const out: Look = { ...DEFAULT_LOOK };
  for (let i = SLOT_ORDER.length - 1; i >= 0; i -= 1) {
    const slot = SLOT_ORDER[i]!;
    const items = lookSlotItems(slot);
    out[slot] = Math.min(items.length - 1, remaining % items.length);
    remaining = Math.floor(remaining / items.length);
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
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 0;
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

export function getAccessory(id: number): AccessoryDef {
  return safeLookup(ACCESSORIES, id);
}

export function getTrail(id: number): TrailDef {
  return safeLookup(TRAILS, id);
}

/** Every player shares one body and one stat line. */
export const BASE_SPEED = 155;
export const BASE_MAX_HP = 120;
