/**
 * One shared base character. Every player uses the same body and the same
 * movement/health stats; identity comes from the layered cosmetic slots below.
 *
 * A "look" is packed into one integer so it can ride the wire alongside a
 * player without bloating snapshots. Skin uses six bits for its 39 entries;
 * every other slot gets four bits (up to sixteen entries):
 *
 *   bits  0-5   skin
 *   bits  6-9   outfit
 *   bits 10-13  headwear
 *   bits 14-17  face
 *   bits 18-21  back accessory
 *   bits 22-25  held item
 *   bits 26-29  trail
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
  // 'Default' is appended last so saved look ids never shift.
  back: 5,
  held: 0,
  trail: 0,
};

/** Bit width per slot. Skin needs six bits for the 39-entry catalog; the rest use four. */
const SLOT_BITS: Readonly<Record<LookSlot, number>> = {
  skin: 6,
  outfit: 4,
  headwear: 4,
  face: 6,
  back: 4,
  held: 4,
  trail: 4,
};
export const MAX_LOOK = 0xffffffff;

const SLOT_ORDER: readonly LookSlot[] = ['skin', 'outfit', 'headwear', 'face', 'back', 'held', 'trail'];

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
  let shift = 0;
  for (const slot of SLOT_ORDER) {
    const items = lookSlotItems(slot);
    const value = clampIndex(look[slot] ?? 0, items.length - 1);
    const bits = SLOT_BITS[slot];
    packed |= (value & ((1 << bits) - 1)) << shift;
    shift += bits;
  }
  return packed >>> 0;
}

/** Packed form of {@link DEFAULT_LOOK}; the look a brand-new profile wears. */
export const DEFAULT_LOOK_ID = encodeLook(DEFAULT_LOOK);

export function decodeLook(value: number): Look {
  const raw = Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
  const out: Look = { ...DEFAULT_LOOK };
  let shift = 0;
  for (const slot of SLOT_ORDER) {
    const items = lookSlotItems(slot);
    const bits = SLOT_BITS[slot];
    const slotValue = (raw >>> shift) & ((1 << bits) - 1);
    out[slot] = Math.min(items.length - 1, slotValue);
    shift += bits;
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
