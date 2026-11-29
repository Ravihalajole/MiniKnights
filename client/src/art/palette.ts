/** Master 24-color palette from docs/04_ART_AND_AUDIO_SPEC.md. */
export const C = {
  void: 0x0b0e14,
  ink: 0x151a24,
  slate: 0x222a38,
  stone: 0x394457,
  stoneLit: 0x4e5c73,
  steel: 0x6b7a91,
  silver: 0x9aa8bc,
  bone: 0xd7dee8,
  white: 0xf7faff,
  moss: 0x2e6b4f,
  leaf: 0x46a86b,
  wood: 0x7a4b2a,
  woodLit: 0xa9713f,
  rust: 0xb4552d,
  ember: 0xff7a2f,
  lava: 0xff3d1f,
  gold: 0xffc94a,
  sand: 0xe8c98a,
  ice: 0x7fe3ff,
  arcane: 0xb36bff,
  blood: 0xe0445c,
  toxic: 0xb7f04a,
  blue: 0x4fa3ff,
  orange: 0xffb13b,
} as const;

export function css(color: number): string {
  return `#${(color >>> 0).toString(16).padStart(6, '0')}`;
}

export function rgba(color: number, alpha: number): string {
  const r = (color >> 16) & 0xff;
  const g = (color >> 8) & 0xff;
  const b = color & 0xff;
  return `rgba(${r},${g},${b},${alpha})`;
}

export const RARITY_COLOR: Record<string, number> = {
  common: C.silver,
  rare: C.blue,
  epic: C.arcane,
};

export const CLASS_COLOR: Record<string, number> = {
  knight: C.blue,
  wizard: C.arcane,
  rogue: 0x3be08c,
  engineer: C.orange,
};
