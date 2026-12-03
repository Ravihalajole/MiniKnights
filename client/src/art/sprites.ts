import Phaser from 'phaser';
import { RENDER_SCALE, decodeLook, sanitizeLook, type Look, type WeaponDef } from '@shared';
import { C, css } from './palette';
import { ellipse, makeTexture, outline, rect, softShadow } from './pixel';
import { drawBaseCharacter } from './base';
import { DIRS, FRAMES, STATES, type AnimState, type Dir } from './anim';

export type { AnimState, Dir } from './anim';
export { DIRS, FRAMES, STATES } from './anim';

/** Boot sole line on the 48×48 grid. */
const GROUND = 44;

/**
 * Player art is authored on a 48×48 pixel grid and stored at `RENDER_SCALE`
 * times that grid, so a phone draws real pixels instead of upscaling a 48 px
 * sheet. The world still treats the figure as 48 units tall.
 */
export const PLAYER_GRID = 48;
/**
 * Tall hats and hair (traffic cone, spiral curl, propeller beanie…) reach
 * about seven grid units above the 48×48 design box. Frames keep that headroom
 * so nothing is clipped; the extra pixels sit above the original grid and do
 * not move the feet.
 */
export const PLAYER_TOP_PAD = 10;
export const PLAYER_FRAME_H = PLAYER_GRID + PLAYER_TOP_PAD;
/** Storage multiplier for the animation frames. */
export const PLAYER_FRAME_SCALE = RENDER_SCALE;
/** Storage multiplier for the large profile portrait (3× design, then denser). */
export const PLAYER_ART_SCALE = 3 * RENDER_SCALE;
export const PLAYER_FRAME_TEX = Math.round(PLAYER_GRID * PLAYER_FRAME_SCALE);
export const PLAYER_TEX = Math.round(PLAYER_GRID * PLAYER_ART_SCALE);
export const PLAYER_WORLD_PX = 48;
export const PLAYER_DISPLAY_SCALE = PLAYER_WORLD_PX / PLAYER_FRAME_TEX;
/**
 * Origin Y that keeps the body centred on the original grid despite the extra
 * top padding: grid y=24 is the old texture centre.
 */
export const PLAYER_ORIGIN_Y = (PLAYER_GRID / 2 + PLAYER_TOP_PAD) / PLAYER_FRAME_H;
/** World-space offset from the sprite centre down to the boot soles. */
export const PLAYER_SHADOW_Y = GROUND - PLAYER_GRID / 2;
/** Legacy 32-unit scale: UI code multiplies its old pixel targets by this. */
export const PLAYER_UI_SCALE = 32 / PLAYER_FRAME_TEX;

/** Cosmetic look that is actually drawn; the wire value is validated first. */
function resolveLook(lookValue: number): Look {
  return decodeLook(sanitizeLook(lookValue));
}

export function playerKey(dir: Dir, state: AnimState, frame: number, look = 0): string {
  const packed = sanitizeLook(look);
  return packed === 0
    ? `p_default_${dir}_${state}_${frame}`
    : `p_l${packed}_${dir}_${state}_${frame}`;
}

function paintFrame(scene: Phaser.Scene, look: Look, lookValue: number, dir: Dir, state: AnimState, frame: number): void {
  makeTexture(
    scene,
    playerKey(dir, state, frame, lookValue),
    PLAYER_GRID,
    PLAYER_FRAME_H,
    (ctx) => {
      ctx.translate(0, PLAYER_TOP_PAD);
      drawBaseCharacter(ctx, { dir, state, frame, look });
    },
    { artScale: PLAYER_FRAME_SCALE, superSample: 2 },
  );
}

function generateLookTextures(scene: Phaser.Scene, look: Look, lookValue: number): void {
  for (const dir of DIRS) {
    for (const state of STATES) {
      const count = FRAMES[state];
      for (let frame = 0; frame < count; frame++) {
        paintFrame(scene, look, lookValue, dir, state, frame);
      }
    }
  }
}

/**
 * Forge every animation frame for one look. Textures are global to the Phaser
 * game, so a look only costs memory once per session.
 */
export function ensurePlayerLook(scene: Phaser.Scene, lookValue: number): void {
  const packed = sanitizeLook(lookValue);
  if (scene.textures.exists(playerKey('down', 'idle', 0, packed))) return;
  generateLookTextures(scene, resolveLook(packed), packed);
}

/** A single-frame portrait for the profile screen. */
export function paintPlayerPreview(scene: Phaser.Scene, lookValue: number, frame: number): string {
  const packed = sanitizeLook(lookValue);
  const key = `pv_${packed}_${frame}`;
  const look = resolveLook(packed);
  makeTexture(
    scene,
    key,
    PLAYER_GRID,
    PLAYER_FRAME_H,
    (ctx) => {
      ctx.translate(0, PLAYER_TOP_PAD);
      drawBaseCharacter(ctx, { dir: 'down', state: 'idle', frame, look });
    },
    { artScale: PLAYER_ART_SCALE, superSample: 2 },
  );
  return key;
}

/**
 * Small square portrait for inventory cells. Cached per packed look and drawn
 * at 3× the 48-grid, which is plenty for a ~56 px thumbnail at 2× backing.
 */
export function paintLookThumb(scene: Phaser.Scene, lookValue: number, dir: Dir = 'down'): string {
  const packed = sanitizeLook(lookValue);
  const key = `th_${packed}_${dir}`;
  if (scene.textures.exists(key)) return key;
  const look = resolveLook(packed);
  // Thumbnails are square; shrink about the boot line so tall hats still fit.
  const fit = PLAYER_GRID / PLAYER_FRAME_H;
  makeTexture(
    scene,
    key,
    PLAYER_GRID,
    PLAYER_GRID,
    (ctx) => {
      ctx.translate(0, PLAYER_GRID);
      ctx.scale(fit, fit);
      ctx.translate(0, -PLAYER_GRID);
      drawBaseCharacter(ctx, { dir, state: 'idle', frame: 0, look });
    },
    { artScale: 3, superSample: 2 },
  );
  return key;
}

export function generatePlayerTextures(scene: Phaser.Scene): void {
  generateLookTextures(scene, resolveLook(0), 0);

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
