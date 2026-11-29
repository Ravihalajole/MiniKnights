import Phaser from 'phaser';
import { CLASSES, type ClassId, type WeaponDef } from '@shared';
import { C, css } from './palette';
import { ellipse, makeTexture, outline, rect, shade, polygon } from './pixel';

export type Dir = 'down' | 'up' | 'side';
export type AnimState = 'idle' | 'walk' | 'attack' | 'dash';
export const DIRS: Dir[] = ['down', 'up', 'side'];
export const STATES: AnimState[] = ['idle', 'walk', 'attack', 'dash'];
export const FRAMES: Record<AnimState, number> = { idle: 2, walk: 4, attack: 1, dash: 1 };

const SKIN = C.sand;
const PANTS = C.slate;
const BOOT = C.void;

function drawLegs(ctx: CanvasRenderingContext2D, dir: Dir, step: number, bob: number): void {
  if (dir === 'side') {
    rect(ctx, 13, 21 + bob, 4, 6, PANTS);
    rect(ctx, 17, 21 + bob + (step > 0 ? 1 : 0), 4, 6, PANTS);
    rect(ctx, 12, 27 + bob, 5, 3, BOOT);
    rect(ctx, 17, 27 + bob, 5, 3, BOOT);
    return;
  }
  rect(ctx, 10, 21 + bob + Math.max(0, step), 5, 6, PANTS);
  rect(ctx, 17, 21 + bob + Math.max(0, -step), 5, 6, PANTS);
  rect(ctx, 9, 27 + bob + Math.max(0, step), 6, 3, BOOT);
  rect(ctx, 17, 27 + bob + Math.max(0, -step), 6, 3, BOOT);
}

function drawKnight(ctx: CanvasRenderingContext2D, dir: Dir, bob: number, color: number): void {
  rect(ctx, 9, 10 + bob, 14, 12, color);
  rect(ctx, 11, 11 + bob, 10, 6, C.silver);
  rect(ctx, 12, 13 + bob, 8, 2, C.bone, 0.55);
  rect(ctx, 9, 20 + bob, 14, 2, C.ink);
  rect(ctx, 6, 11 + bob, 4, 5, C.steel);
  rect(ctx, 22, 11 + bob, 4, 5, C.steel);
  rect(ctx, 10, 1 + bob, 12, 6, C.steel);
  rect(ctx, 11, 5 + bob, 10, 2, C.void);
  rect(ctx, 14, 6 + bob, 2, 1, C.ice);
  rect(ctx, 18, 6 + bob, 2, 1, C.ice);
  rect(ctx, 15, 0 + bob, 2, 3, color);
  if (dir === 'up') {
    rect(ctx, 10, 1 + bob, 12, 7, C.steel);
    rect(ctx, 12, 2 + bob, 8, 4, C.stone);
  } else if (dir === 'side') {
    rect(ctx, 12, 1 + bob, 10, 6, C.steel);
    rect(ctx, 18, 5 + bob, 4, 2, C.void);
  }
}

function drawWizard(ctx: CanvasRenderingContext2D, dir: Dir, bob: number, color: number): void {
  polygon(ctx, [[9, 22 + bob], [23, 22 + bob], [21, 28 + bob], [11, 28 + bob]], color);
  rect(ctx, 10, 10 + bob, 12, 12, color);
  rect(ctx, 12, 12 + bob, 8, 7, C.ink, 0.35);
  rect(ctx, 12, 18 + bob, 8, 1, C.gold, 0.7);
  rect(ctx, 7, 10 + bob, 4, 4, color);
  rect(ctx, 21, 10 + bob, 4, 4, color);
  rect(ctx, 11, 3 + bob, 10, 8, SKIN);
  rect(ctx, 12, 8 + bob, 8, 4, C.bone);
  rect(ctx, 13, 10 + bob, 6, 2, C.bone);
  rect(ctx, 6, 1 + bob, 20, 3, color);
  rect(ctx, 11, 0 + bob, 10, 2, color);
  rect(ctx, 14, 0 + bob, 4, 1, C.ice);
  if (dir !== 'up') {
    rect(ctx, 14, 6 + bob, 2, 2, C.ice);
    rect(ctx, 18, 6 + bob, 2, 2, C.ice);
  }
}

function drawRogue(ctx: CanvasRenderingContext2D, dir: Dir, bob: number, color: number): void {
  rect(ctx, 10, 10 + bob, 12, 12, C.moss);
  rect(ctx, 11, 12 + bob, 10, 5, color, 0.55);
  rect(ctx, 9, 20 + bob, 14, 2, C.ink);
  rect(ctx, 8, 11 + bob, 3, 6, color);
  rect(ctx, 21, 11 + bob, 3, 6, color);
  rect(ctx, 10, 1 + bob, 12, 9, color);
  rect(ctx, 9, 4 + bob, 14, 3, color);
  rect(ctx, 12, 8 + bob, 9, 3, C.slate);
  if (dir !== 'up') {
    rect(ctx, 14, 6 + bob, 2, 1, C.toxic);
    rect(ctx, 18, 6 + bob, 2, 1, C.toxic);
  }
  rect(ctx, 10, 11 + bob, 12, 2, C.leaf);
  if (dir === 'side') rect(ctx, 21, 7 + bob, 2, 2, C.toxic);
}

function drawEngineer(ctx: CanvasRenderingContext2D, dir: Dir, bob: number, color: number): void {
  rect(ctx, 9, 10 + bob, 14, 12, color);
  rect(ctx, 11, 12 + bob, 10, 6, C.steel);
  rect(ctx, 9, 20 + bob, 14, 2, C.ink);
  rect(ctx, 6, 12 + bob, 4, 8, C.stone);
  rect(ctx, 22, 12 + bob, 4, 4, C.steel);
  rect(ctx, 10, 2 + bob, 12, 8, SKIN);
  rect(ctx, 9, 0 + bob, 14, 4, color);
  rect(ctx, 9, 3 + bob, 14, 2, C.ink);
  rect(ctx, 11, 5 + bob, 4, 3, C.ink);
  rect(ctx, 18, 5 + bob, 4, 3, C.ink);
  rect(ctx, 12, 6 + bob, 2, 1, C.ice);
  rect(ctx, 19, 6 + bob, 2, 1, C.ice);
  if (dir === 'up') {
    rect(ctx, 11, 3 + bob, 10, 7, C.slate);
    rect(ctx, 14, 4 + bob, 4, 4, C.stone);
  }
  rect(ctx, 15, 9 + bob, 2, 2, C.rust);
}

function drawBody(
  ctx: CanvasRenderingContext2D,
  classId: ClassId,
  dir: Dir,
  state: AnimState,
  frame: number,
): void {
  const color = CLASSES[classId].color;
  const bob = state === 'idle' && frame === 1 ? -1 : 0;
  const step = state === 'walk' ? ([0, 2, 0, -2][frame] ?? 0) : 0;
  const lean = state === 'attack' ? 1 : 0;
  ctx.save();
  ctx.translate(dir === 'side' ? lean : 0, dir === 'up' ? -lean : lean);
  if (state === 'dash') ctx.translate(0, 1);
  drawLegs(ctx, dir, step, bob);
  if (classId === 'knight') drawKnight(ctx, dir, bob, color);
  else if (classId === 'wizard') drawWizard(ctx, dir, bob, color);
  else if (classId === 'rogue') drawRogue(ctx, dir, bob, color);
  else drawEngineer(ctx, dir, bob, color);
  ctx.restore();
}

export function playerKey(classId: ClassId, dir: Dir, state: AnimState, frame: number): string {
  return `p_${classId}_${dir}_${state}_${frame}`;
}

export function generatePlayerTextures(scene: Phaser.Scene): void {
  for (const classId of Object.keys(CLASSES) as ClassId[]) {
    for (const dir of DIRS) {
      for (const state of STATES) {
        const count = FRAMES[state];
        for (let frame = 0; frame < count; frame++) {
          makeTexture(scene, playerKey(classId, dir, state, frame), 32, 32, (ctx) => {
            drawBody(ctx, classId, dir, state, frame);
            outline(ctx, 32, 32, C.void);
          });
        }
      }
    }
  }

  makeTexture(scene, 'shadow', 32, 12, (ctx) => {
    ellipse(ctx, 16, 6, 12, 4, C.void, 0.35);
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
      // stock / grip
      rect(ctx, x0, midY - 1, style.stock, 4, C.wood);
      rect(ctx, x0 + 1, midY + 3, 3, 4, C.wood);
      rect(ctx, x0 + 1, midY + 3, 3, 1, C.woodLit);
      // body
      rect(ctx, x0 + style.stock - 2, midY - style.thick / 2, style.len, style.thick, C.steel);
      rect(ctx, x0 + style.stock - 1, midY - style.thick / 2, style.len - 2, 1, C.silver);
      // barrel
      rect(ctx, x0 + style.stock + style.len - 3, midY - 1, 6, 2, C.slate);
      // accent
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
      outline(ctx, 44, 14, C.void);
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
