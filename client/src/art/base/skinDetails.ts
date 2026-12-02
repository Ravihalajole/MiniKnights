/**
 * Optional pattern renderers for the detailed skins.
 *
 * The base body paints a flat tone from `SkinDef.body`; a detailed skin adds
 * clipped torso/head patterns and unclipped overlays on top of that same body.
 * Renderers are registered by `patternId`, so the shared catalog stays free of
 * canvas code and the server never imports this module.
 */
import type { SkinDef } from '@shared';
import type { CharacterPalette, ToneRamp } from './palette';
import type { Dir } from './pose';
import type { Skeleton } from './skeleton';

export interface DetailedSkinDef extends SkinDef {
  readonly patternId: string;
  readonly accent: ToneRamp;
  readonly secondary?: ToneRamp;
}

export interface SkinRenderer {
  /** Clipped inside the torso barrel, after base cel shading. */
  readonly drawTorso?: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    skin: DetailedSkinDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
  /** Clipped inside the head egg, after base cel shading and before the face. */
  readonly drawHead?: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    skin: DetailedSkinDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
  /** Unclipped over the head (hoods, ears, antennae, stems, collars). */
  readonly drawHeadOverlay?: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    skin: DetailedSkinDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
  /** Unclipped over the torso (zippers, collars, fleece cuffs, buttons). */
  readonly drawTorsoOverlay?: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    skin: DetailedSkinDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
  /** Behind the torso (tails, mini wings, hood drapes). */
  readonly drawBackOverlay?: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    skin: DetailedSkinDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
}

const SKIN_RENDERERS = new Map<string, SkinRenderer>();

export function registerSkinRenderer(patternId: string, renderer: SkinRenderer): void {
  SKIN_RENDERERS.set(patternId, renderer);
}

export function getSkinRenderer(patternId: string | undefined): SkinRenderer | undefined {
  return patternId === undefined ? undefined : SKIN_RENDERERS.get(patternId);
}

export function asDetailedSkin(skin: SkinDef): DetailedSkinDef | null {
  if (skin.patternId === undefined || skin.accent === undefined) return null;
  return skin as DetailedSkinDef;
}
