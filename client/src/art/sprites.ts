import Phaser from 'phaser';
import { CLASSES, type ClassId, type WeaponDef } from '@shared';
import { C, css, darken, lighten } from './palette';
import { ellipse, line, makeTexture, outline, polygon, rect, roundRect, softShadow } from './pixel';

export type Dir = 'down' | 'up' | 'side';
export type AnimState = 'idle' | 'walk' | 'attack' | 'dash';
export const DIRS: Dir[] = ['down', 'up', 'side'];
export const STATES: AnimState[] = ['idle', 'walk', 'attack', 'dash'];
export const FRAMES: Record<AnimState, number> = { idle: 2, walk: 4, attack: 1, dash: 1 };

/** Player art is painted at 2× so it can be shown 1.5× larger, smoothly. */
export const PLAYER_ART_SCALE = 2;
export const PLAYER_WORLD_SCALE = 1.5;
export const PLAYER_DISPLAY_SCALE = PLAYER_WORLD_SCALE / PLAYER_ART_SCALE;


/**
 * Among Us-inspired chibi crewmates: one rounded bean body, big glass visor,
 * stubby animated legs and a backpack. Class identity lives in the headgear
 * and chest badge so every silhouette reads at phone size.
 */
function drawLegs(
  ctx: CanvasRenderingContext2D,
  dir: Dir,
  step: number,
  bob: number,
  color: number,
): void {
  const leg = darken(color, 0.4);
  const boot = darken(color, 0.62);
  if (dir === 'side') {
    roundRect(ctx, 11, 23 + bob + Math.max(0, step), 5, 6, 2, leg);
    roundRect(ctx, 17, 23 + bob + Math.max(0, -step), 5, 6, 2, leg);
    roundRect(ctx, 10, 27 + bob + Math.max(0, step), 6, 3, 1.5, boot);
    roundRect(ctx, 17, 27 + bob + Math.max(0, -step), 6, 3, 1.5, boot);
    return;
  }
  roundRect(ctx, 9, 23 + bob + Math.max(0, step), 6, 6, 2, leg);
  roundRect(ctx, 17, 23 + bob + Math.max(0, -step), 6, 6, 2, leg);
  roundRect(ctx, 9, 27 + bob + Math.max(0, step), 6, 3, 1.5, boot);
  roundRect(ctx, 17, 27 + bob + Math.max(0, -step), 6, 3, 1.5, boot);
}

function drawBackpack(ctx: CanvasRenderingContext2D, dir: Dir, bob: number, color: number): void {
  const pack = darken(color, 0.28);
  const rim = darken(color, 0.5);
  if (dir === 'side') {
    roundRect(ctx, 4, 10 + bob, 7, 13, 3, rim);
    roundRect(ctx, 5, 11 + bob, 5, 11, 2.5, pack);
    roundRect(ctx, 6, 12 + bob, 2, 8, 1, lighten(color, 0.18), 0.5);
  } else {
    roundRect(ctx, 4, 10 + bob, 7, 13, 3, rim);
    roundRect(ctx, 5, 11 + bob, 5, 11, 2.5, pack);
    roundRect(ctx, 6, 12 + bob, 2, 8, 1, lighten(color, 0.18), 0.5);
  }
}

function drawBody(ctx: CanvasRenderingContext2D, dir: Dir, bob: number, color: number): void {
  const belly = darken(color, 0.16);
  const rim = lighten(color, 0.22);
  if (dir === 'side') {
    roundRect(ctx, 9, 6 + bob, 15, 21, 7, color);
    roundRect(ctx, 9, 19 + bob, 15, 8, 6, belly);
    roundRect(ctx, 10, 8 + bob, 3, 13, 2, rim, 0.45);
    return;
  }
  roundRect(ctx, 8, 6 + bob, 16, 21, 7, color);
  roundRect(ctx, 8, 19 + bob, 16, 8, 6, belly);
  roundRect(ctx, 9, 8 + bob, 3, 13, 2, rim, 0.45);
  roundRect(ctx, 18, 9 + bob, 4, 10, 2, darken(color, 0.24), 0.35);
  // Suit seam and a small chest lamp keep the bean from reading as flat.
  line(ctx, 16, 19 + bob, 16, 27 + bob, darken(color, 0.38), 0.8, 0.65);
  ellipse(ctx, 13, 20 + bob, 1.4, 1.4, lighten(color, 0.55), 0.85);
}

function drawVisor(ctx: CanvasRenderingContext2D, dir: Dir, bob: number): void {
  if (dir === 'up') {
    roundRect(ctx, 10, 9 + bob, 13, 9, 4.5, darken(C.ice, 0.7));
    roundRect(ctx, 11, 10 + bob, 11, 7, 3.5, darken(C.ice, 0.5));
    roundRect(ctx, 13, 12 + bob, 7, 2, 1, C.steel, 0.55);
    return;
  }
  const x = dir === 'side' ? 13 : 9;
  const w = dir === 'side' ? 12 : 14;
  roundRect(ctx, x, 9 + bob, w, 9, 4.5, darken(C.ice, 0.72));
  roundRect(ctx, x + 1, 10 + bob, w - 2, 7, 3.5, C.ice);
  roundRect(ctx, x + 1, 10 + bob, w - 2, 3, 2, C.white, 0.55);
  roundRect(ctx, x + 2, 11 + bob, Math.max(3, w * 0.32), 1.5, 0.75, C.white, 0.9);
  rect(ctx, x + w - 3, 13 + bob, 2, 2, C.blue, 0.5);
}

function drawKnight(
  ctx: CanvasRenderingContext2D,
  dir: Dir,
  bob: number,
  color: number,
): void {
  // Plumed helm with cheek guards and a gold crest.
  roundRect(ctx, 7, 5 + bob, 18, 5, 2.5, C.steel);
  roundRect(ctx, 8, 5 + bob, 16, 2, 1, C.silver);
  roundRect(ctx, 6, 8 + bob, 3, 5, 1.5, C.stone);
  roundRect(ctx, 23, 8 + bob, 3, 5, 1.5, C.stone);
  polygon(ctx, [[16, 0 + bob], [20, 6 + bob], [12, 6 + bob]], C.gold);
  rect(ctx, 15, 2 + bob, 2, 4, C.white, 0.7);
  if (dir !== 'up') {
    ellipse(ctx, 26.5, 16 + bob, 3, 4.5, C.silver);
    ellipse(ctx, 26.5, 15 + bob, 2, 2.5, C.bone, 0.7);
  }
  // Chest crest
  polygon(ctx, [[16, 19 + bob], [19, 21 + bob], [16, 24 + bob], [13, 21 + bob]], C.gold, 0.9);
  rect(ctx, 15, 20 + bob, 2, 2, C.white, 0.8);
}

function drawWizard(
  ctx: CanvasRenderingContext2D,
  dir: Dir,
  bob: number,
  color: number,
): void {
  // Wide brim + tall crooked hat.
  roundRect(ctx, 6, 6 + bob, 20, 3, 1.5, darken(color, 0.28));
  polygon(ctx, [[11, 7 + bob], [21, 7 + bob], [18, 0 + bob], [15, 3 + bob]], color);
  polygon(ctx, [[18, 0 + bob], [21, 7 + bob], [17, 7 + bob]], darken(color, 0.24));
  rect(ctx, 12, 5 + bob, 9, 2, C.gold);
  rect(ctx, 16, 2 + bob, 2, 2, C.white, 0.85);
  // Star badge
  polygon(ctx, [[16, 18 + bob], [18, 21 + bob], [16, 24 + bob], [14, 21 + bob]], C.ice, 0.9);
  ellipse(ctx, 16, 21 + bob, 1.5, 1.5, C.white);
}

function drawRogue(
  ctx: CanvasRenderingContext2D,
  dir: Dir,
  bob: number,
  color: number,
): void {
  // Hood with pointed ears, shadowed face, and a leaf clasp.
  roundRect(ctx, 7, 4 + bob, 18, 10, 6, darken(C.moss, 0.2));
  polygon(ctx, [[7, 6 + bob], [8, 0 + bob], [12, 5 + bob]], color);
  polygon(ctx, [[25, 6 + bob], [24, 0 + bob], [20, 5 + bob]], color);
  roundRect(ctx, 8, 5 + bob, 16, 3, 1.5, lighten(color, 0.12), 0.4);
  if (dir !== 'up') {
    roundRect(ctx, 11, 18 + bob, 11, 3, 1.5, darken(color, 0.55), 0.85);
    ellipse(ctx, 16, 22 + bob, 2, 2, C.leaf);
    line(ctx, 13, 23 + bob, 20, 20 + bob, C.leaf, 1, 0.7);
  } else {
    rect(ctx, 15, 20 + bob, 2, 4, C.leaf, 0.8);
  }
}

function drawEngineer(
  ctx: CanvasRenderingContext2D,
  dir: Dir,
  bob: number,
  color: number,
): void {
  // Hard hat with a bright brim and a wrench chest badge.
  roundRect(ctx, 8, 2 + bob, 16, 7, 4, C.gold);
  roundRect(ctx, 10, 3 + bob, 5, 3, 1.5, C.white, 0.45);
  roundRect(ctx, 6, 7 + bob, 20, 2, 1, C.orange);
  rect(ctx, 15, 0 + bob, 2, 4, C.orange);
  if (dir === 'up') {
    roundRect(ctx, 11, 11 + bob, 10, 8, 3, C.slate);
    rect(ctx, 15, 13 + bob, 2, 4, C.steel);
  }
  ellipse(ctx, 16, 21 + bob, 3, 3, C.steel);
  rect(ctx, 15, 19 + bob, 2, 5, C.silver);
  rect(ctx, 16, 21 + bob, 3, 2, C.silver);
}

function drawBodyFrame(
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
  drawBackpack(ctx, dir, bob, color);
  drawLegs(ctx, dir, step, bob, color);
  drawBody(ctx, dir, bob, color);
  // Headgear first, then the visor, so hoods and helmets frame the glass.
  if (classId === 'knight') drawKnight(ctx, dir, bob, color);
  else if (classId === 'wizard') drawWizard(ctx, dir, bob, color);
  else if (classId === 'rogue') drawRogue(ctx, dir, bob, color);
  else drawEngineer(ctx, dir, bob, color);
  drawVisor(ctx, dir, bob);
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
          makeTexture(
            scene,
            playerKey(classId, dir, state, frame),
            32,
            32,
            (ctx) => {
              drawBodyFrame(ctx, classId, dir, state, frame);
              outline(ctx, 32, 32, C.void);
            },
            { artScale: PLAYER_ART_SCALE, superSample: 2 },
          );
        }
      }
    }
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
