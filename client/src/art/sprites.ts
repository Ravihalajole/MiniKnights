import Phaser from 'phaser';
import { CLASSES, RENDER_SCALE, decodeLook, sanitizeLook, suitColor, type ClassId, type WeaponDef } from '@shared';
import { C, css } from './palette';
import { ellipse, makeTexture, outline, rect, softShadow } from './pixel';
import { drawPlayerFrame } from './player/frame';
import { KNIGHT_SHEET_KEY, KNIGHT_SIDE_KEY } from './player/bitmap';
import { buildPalette } from './player/palette';
import { DIRS, FRAMES, STATES, type AnimState, type Dir } from './player/pose';
import { GROUND } from './player/rig';
import type { Look, Palette } from './player/types';

export type { AnimState, Dir } from './player/pose';
export { DIRS, FRAMES, STATES } from './player/pose';

/**
 * Player art is authored on a 48×48 pixel grid and stored at `RENDER_SCALE`
 * times that grid, so a phone draws real pixels instead of upscaling a 48 px
 * sheet. The world still treats the figure as 48 units tall.
 */
export const PLAYER_GRID = 48;
/** Storage multiplier for the animation frames. */
export const PLAYER_FRAME_SCALE = RENDER_SCALE;
/** Storage multiplier for the large profile portrait (3× design, then denser). */
export const PLAYER_ART_SCALE = 3 * RENDER_SCALE;
export const PLAYER_FRAME_TEX = Math.round(PLAYER_GRID * PLAYER_FRAME_SCALE);
export const PLAYER_TEX = Math.round(PLAYER_GRID * PLAYER_ART_SCALE);
export const PLAYER_WORLD_PX = 48;
export const PLAYER_DISPLAY_SCALE = PLAYER_WORLD_PX / PLAYER_FRAME_TEX;
/** World-space offset from the sprite centre down to the boot soles. */
export const PLAYER_SHADOW_Y = GROUND - PLAYER_GRID / 2;
/** Legacy 32-unit scale: UI code multiplies its old pixel targets by this. */
export const PLAYER_UI_SCALE = 32 / PLAYER_FRAME_TEX;

export function playerPalette(classId: ClassId, lookValue = 0): Palette {
  const def = CLASSES[classId];
  return buildPalette(classId, suitColor(classId, lookValue), def.color, def.accent);
}

export function playerKey(
  classId: ClassId,
  dir: Dir,
  state: AnimState,
  frame: number,
  look = 0,
): string {
  return look === 0
    ? `p_${classId}_${dir}_${state}_${frame}`
    : `p_${classId}_l${look}_${dir}_${state}_${frame}`;
}

/** Cosmetic look that is actually drawn; the wire value is validated first. */
function resolveLook(lookValue: number): Look {
  return decodeLook(sanitizeLook(lookValue));
}

/** Loaded bitmap knight sheet; the knight cannot be drawn without it. */
function knightSheet(scene: Phaser.Scene): CanvasImageSource {
  if (!scene.textures.exists(KNIGHT_SHEET_KEY)) {
    throw new Error(`[MK] knight sheet "${KNIGHT_SHEET_KEY}" is not loaded`);
  }
  const source = scene.textures.get(KNIGHT_SHEET_KEY).getSourceImage();
  if (!source) throw new Error(`[MK] knight sheet "${KNIGHT_SHEET_KEY}" has no image`);
  return source as CanvasImageSource;
}

/**
 * The baked side walk strip is optional at paint time: if it is not cached the
 * knight falls back to the two side contacts on the main sheet. Boot still
 * preloads it and `requiredKeys` audits it, so a shipped build always has it.
 */
function knightSideSheet(scene: Phaser.Scene): CanvasImageSource | undefined {
  if (!scene.textures.exists(KNIGHT_SIDE_KEY)) return undefined;
  const source = scene.textures.get(KNIGHT_SIDE_KEY).getSourceImage();
  return (source as CanvasImageSource | undefined) ?? undefined;
}

function paintFrame(scene: Phaser.Scene, classId: ClassId, look: Look, dir: Dir, state: AnimState, frame: number): void {
  const bitmap = classId === 'knight' ? knightSheet(scene) : undefined;
  const sideBitmap = classId === 'knight' ? knightSideSheet(scene) : undefined;
  makeTexture(
    scene,
    playerKey(classId, dir, state, frame, encodeKeyLook(classId, look)),
    PLAYER_GRID,
    PLAYER_GRID,
    (ctx) => {
      drawPlayerFrame(ctx, {
        classId,
        dir,
        state,
        frame,
        look,
        palette: playerPalette(classId, encodeKeyLook(classId, look)),
        bitmap,
        sideBitmap,
      });
      outline(ctx, C.void);
    },
    { artScale: PLAYER_FRAME_SCALE, superSample: 1, nearest: true },
  );
}

/**
 * Pack a look for a texture key. The knight has no hat slot (the great helm is
 * part of the bitmap and the suit colour recolours the whole armour), so the
 * hat bits are dropped to avoid forging identical textures per hat.
 */
function encodeKeyLook(classId: ClassId, look: Look): number {
  const hat = classId === 'knight' ? 0 : look.hat;
  return (look.color & 0xf) | ((look.pattern & 0x3) << 4) | ((hat & 0x7) << 6);
}

function generateLookTextures(scene: Phaser.Scene, classId: ClassId, look: Look): void {
  for (const dir of DIRS) {
    for (const state of STATES) {
      const count = FRAMES[state];
      for (let frame = 0; frame < count; frame++) {
        paintFrame(scene, classId, look, dir, state, frame);
      }
    }
  }
}

/**
 * Forge every animation frame for one class/look pair. Textures are global to
 * the Phaser game, so a look only costs memory once per session.
 */
export function ensurePlayerLook(scene: Phaser.Scene, classId: ClassId, lookValue: number): void {
  const look = resolveLook(lookValue);
  if (scene.textures.exists(playerKey(classId, 'down', 'idle', 0, encodeKeyLook(classId, look)))) return;
  generateLookTextures(scene, classId, look);
}

/** A single-frame portrait for the profile screen. */
export function paintPlayerPreview(
  scene: Phaser.Scene,
  classId: ClassId,
  lookValue: number,
  frame: number,
): string {
  const look = resolveLook(lookValue);
  const key = `pv_${classId}_${encodeKeyLook(classId, look)}_${frame}`;
  const bitmap = classId === 'knight' ? knightSheet(scene) : undefined;
  const sideBitmap = classId === 'knight' ? knightSideSheet(scene) : undefined;
  makeTexture(
    scene,
    key,
    PLAYER_GRID,
    PLAYER_GRID,
    (ctx) => {
      drawPlayerFrame(ctx, {
        classId,
        dir: 'down',
        state: 'idle',
        frame,
        look,
        palette: playerPalette(classId, encodeKeyLook(classId, look)),
        bitmap,
        sideBitmap,
      });
      outline(ctx, C.void);
    },
    { artScale: PLAYER_ART_SCALE, superSample: 1, nearest: true },
  );
  return key;
}

export function generatePlayerTextures(scene: Phaser.Scene): void {
  const look = resolveLook(0);
  for (const classId of Object.keys(CLASSES) as ClassId[]) {
    generateLookTextures(scene, classId, look);
  }

  makeTexture(scene, 'shadow', 32, 12, (ctx) => {
    softShadow(ctx, 16, 6, 13, 5, 0.5);
  });
}

const WEAPON_STYLE: Record<string, { len: number; thick: number; stock: number }> = {
  pistol: { len: 12, thick: 4, stock: 4 },
  wrench_shotgun: { len: 18, thick: 5, stock: 7 },
  hornet_smg: { len: 14, thick: 4, stock: 6 },
  trident: { len: 18, thick: 4, stock: 6 },
  arcane_staff: { len: 20, thick: 3, stock: 2 },
  frost_wand: { len: 16, thick: 3, stock: 2 },
  crossbow: { len: 18, thick: 3, stock: 4 },
  scatter_shotgun: { len: 20, thick: 6, stock: 8 },
  sawblade: { len: 16, thick: 5, stock: 4 },
  plasma_grenades: { len: 13, thick: 6, stock: 5 },
  laser_beam: { len: 22, thick: 4, stock: 5 },
  grapple: { len: 15, thick: 3, stock: 4 },
  minigun: { len: 20, thick: 7, stock: 7 },
  dragon_breath: { len: 17, thick: 6, stock: 6 },
};

export function weaponKey(id: string): string {
  return `wpn_${id}`;
}

export function generateWeaponTextures(scene: Phaser.Scene, weapons: WeaponDef[]): void {
  for (const w of weapons) {
    const style = WEAPON_STYLE[w.id] ?? { len: 14, thick: 4, stock: 5 };
    makeTexture(scene, weaponKey(w.id), 44, 14, (ctx) => {
      const x0 = 4;
      const midY = 7;
      rect(ctx, x0, midY - 1, style.stock, 4, C.wood);
      rect(ctx, x0 + 1, midY + 3, 3, 4, C.wood);
      rect(ctx, x0 + 1, midY + 3, 3, 1, C.woodLit);
      rect(ctx, x0 + style.stock - 2, midY - style.thick / 2, style.len, style.thick, C.steel);
      rect(ctx, x0 + style.stock - 1, midY - style.thick / 2, style.len - 2, 1, C.silver);
      rect(ctx, x0 + style.stock + style.len - 3, midY - 1, 6, 2, C.slate);
      rect(ctx, x0 + style.stock + 1, midY - style.thick / 2, 3, style.thick, w.color, 0.9);
      if (w.kind === 'arcane' || w.kind === 'grenade') {
        ellipse(ctx, x0 + style.stock + style.len + 3, midY, 3, 3, w.glow);
        ellipse(ctx, x0 + style.stock + style.len + 3, midY, 2, 2, C.white);
      } else if (w.kind === 'saw') {
        ellipse(ctx, x0 + style.stock + style.len + 2, midY, 5, 5, C.silver);
        ellipse(ctx, x0 + style.stock + style.len + 2, midY, 2, 2, C.void);
      } else if (w.kind === 'grapple') {
        rect(ctx, x0 + style.stock + style.len + 2, midY - 3, 2, 6, C.silver);
        rect(ctx, x0 + style.stock + style.len + 1, midY - 3, 4, 1, C.silver);
        rect(ctx, x0 + style.stock + style.len + 1, midY + 2, 4, 1, C.silver);
      } else if (w.kind === 'flame') {
        rect(ctx, x0 + style.stock + style.len - 2, midY - 3, 4, 6, C.rust);
      } else if (w.kind === 'laser') {
        rect(ctx, x0 + style.stock + 4, midY - 3, 3, 6, C.rust);
        rect(ctx, x0 + style.stock + 9, midY - 3, 3, 6, C.rust);
      } else if (w.id === 'minigun') {
        rect(ctx, x0 + style.stock + style.len - 2, midY - 3, 7, 1, C.silver);
        rect(ctx, x0 + style.stock + style.len - 2, midY + 2, 7, 1, C.silver);
      }
      outline(ctx, C.void);
    });
  }
}

export function muzzleKey(): string {
  return 'fx_muzzle';
}

export function generateMuzzleTexture(scene: Phaser.Scene): void {
  makeTexture(scene, muzzleKey(), 24, 24, (ctx) => {
    const cx = 12;
    const cy = 12;
    ctx.fillStyle = css(C.white);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? 10 : 4;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ellipse(ctx, cx, cy, 4, 4, C.gold);
    ellipse(ctx, cx, cy, 2, 2, C.white);
  });
}
