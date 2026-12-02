// base/palette.ts

export interface ToneRamp {
  readonly base: string;
  readonly shadow: string;
  readonly light: string;
}

export interface CharacterPalette {
  readonly outline: string;
  readonly body: ToneRamp;
  readonly harness: ToneRamp;
  readonly backpack: ToneRamp;
  readonly outfitPrimary: ToneRamp;
  readonly outfitAccent: ToneRamp;
  readonly metal: ToneRamp;
  readonly wood: ToneRamp;
  readonly groundShadow: string;
}

export const DEFAULT_PALETTE: CharacterPalette = {
  outline: '#2b272e',
  body: {
    base: '#e5e0d8',
    shadow: '#cbc4b8',
    light: '#f5f2ec',
  },
  harness: {
    base: '#7d736a',
    shadow: '#5b534c',
    light: '#9c9288',
  },
  backpack: {
    base: '#9b9187',
    shadow: '#776e65',
    light: '#b8afa5',
  },
  outfitPrimary: {
    base: '#54738e',
    shadow: '#3b5369',
    light: '#7294b0',
  },
  outfitAccent: {
    base: '#d98c4a',
    shadow: '#b06a30',
    light: '#efa96b',
  },
  metal: {
    base: '#aeb6c2',
    shadow: '#7c8594',
    light: '#d6dde6',
  },
  wood: {
    base: '#946846',
    shadow: '#6b482d',
    light: '#b58660',
  },
  groundShadow: 'rgba(34, 29, 38, 0.24)',
};

export function applySkinToPalette(
  palette: CharacterPalette,
  skinBody: ToneRamp,
  skinOutline?: string
): CharacterPalette {
  return {
    outline: skinOutline ?? palette.outline,
    body: skinBody,
    harness: palette.harness,
    backpack: palette.backpack,
    outfitPrimary: palette.outfitPrimary,
    outfitAccent: palette.outfitAccent,
    metal: palette.metal,
    wood: palette.wood,
    groundShadow: palette.groundShadow,
  };
}
