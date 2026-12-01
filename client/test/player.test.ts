import { describe, expect, it, vi } from 'vitest';
import { RENDER_SCALE } from '@shared';

// The sprite module pulls in the scale constants from Phaser; stub it so the
// rig can be exercised as plain canvas code.
vi.mock('phaser', () => ({ default: {} }));

import { css } from '../src/art/palette';
import { buildPalette } from '../src/art/player/palette';
import { drawPlayerFrame } from '../src/art/player/frame';
import {
  DIRS,
  FRAMES,
  IDLE_FRAME_TIME,
  STATES,
  WALK_FRAME_TIME,
  frameTime,
  poseFor,
  type AnimState,
  type Dir,
} from '../src/art/player/pose';
import { GROUND, buildSkeleton } from '../src/art/player/rig';
import {
  PLAYER_DISPLAY_SCALE,
  PLAYER_FRAME_TEX,
  PLAYER_GRID,
  PLAYER_TEX,
  PLAYER_UI_SCALE,
  PLAYER_WORLD_PX,
} from '../src/art/sprites';
import type { Look } from '../src/art/player/types';

const CLASSES = ['knight', 'wizard', 'rogue', 'engineer'] as const;
type ClassId = (typeof CLASSES)[number];

/** Canvas 2D context that records which colours were actually painted. */
class RecordingContext {
  globalAlpha = 1;
  fillStyle = '#000000';
  strokeStyle = '#000000';
  lineWidth = 1;
  lineCap = 'butt';
  lineJoin = 'miter';
  readonly canvas = { width: 96, height: 96 };
  /** Every colour handed to fill() or stroke(), in paint order. */
  readonly paints: { color: string; alpha: number }[] = [];

  beginPath(): void {}
  moveTo(): void {}
  lineTo(): void {}
  quadraticCurveTo(): void {}
  closePath(): void {}
  arc(): void {}
  ellipse(): void {}
  save(): void {}
  restore(): void {}
  translate(): void {}
  scale(): void {}
  drawImage(): void {
    // The bitmap knight only draws the supplied sheet; record that fact so a
    // test can tell it apart from the procedural classes.
    this.paints.push({ color: 'bitmap', alpha: 1 });
  }
  getImageData(_x: number, _y: number, w: number, h: number): ImageData {
    return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h } as ImageData;
  }
  putImageData(): void {}
  fillRect(): void {
    // The pixel-art primitives paint with fillRect rather than paths.
    this.paints.push({ color: String(this.fillStyle), alpha: this.globalAlpha });
  }

  clearRect(): void {}

  fill(): void {
    this.paints.push({ color: String(this.fillStyle), alpha: this.globalAlpha });
  }

  stroke(): void {
    this.paints.push({ color: String(this.strokeStyle), alpha: this.globalAlpha });
  }
}

const FAKE_BITMAP = {} as CanvasImageSource;

function paint(classId: ClassId, dir: Dir, state: AnimState, frame: number, look: Look) {
  const ctx = new RecordingContext();
  drawPlayerFrame(ctx as unknown as CanvasRenderingContext2D, {
    classId,
    dir,
    state,
    frame,
    look,
    palette: buildPalette(classId, 0x4fa3ff, 0x4fa3ff, 0xf7faff),
    bitmap: classId === 'knight' ? FAKE_BITMAP : undefined,
  });
  return ctx.paints;
}

const NO_LOOK: Look = { color: 0, pattern: 0, hat: 0 };

describe('player animation timing', () => {
  it('holds the authored frame counts', () => {
    expect(FRAMES).toEqual({ idle: 4, walk: 8, attack: 1, dash: 1 });
    expect(DIRS).toEqual(['down', 'up', 'side']);
    expect(STATES).toEqual(['idle', 'walk', 'attack', 'dash']);
  });

  it('speeds the walk cycle up with movement and clamps it', () => {
    expect(frameTime('walk', 150)).toBeCloseTo(WALK_FRAME_TIME, 5);
    expect(frameTime('walk', 300)).toBeLessThan(frameTime('walk', 200));
    expect(frameTime('walk', -10)).toBeGreaterThan(WALK_FRAME_TIME);
    expect(frameTime('walk', 5000)).toBeGreaterThanOrEqual(WALK_FRAME_TIME / 1.8 - 1e-9);
    // Idle never speeds up, whatever the speed value is.
    expect(frameTime('idle', 900)).toBe(IDLE_FRAME_TIME);
  });

  it('gives every idle and walk frame a distinct pose', () => {
    for (const state of ['idle', 'walk'] as const) {
      const seen = new Set<string>();
      for (let frame = 0; frame < FRAMES[state]; frame++) {
        seen.add(JSON.stringify(poseFor(state, frame)));
      }
      expect(seen.size, state).toBe(FRAMES[state]);
    }
  });

  it('plants a foot on every walk frame and lifts the swinging one', () => {
    for (let frame = 0; frame < FRAMES.walk; frame++) {
      const p = poseFor('walk', frame);
      // Exactly one leg is planted on the floor in every frame of the cycle.
      expect(Math.min(p.liftL, p.liftR)).toBe(0);
      // Arms always counter-swing against the legs.
      expect(Math.sign(p.armL)).not.toBe(Math.sign(p.legL));
    }
    // Frames 0 and 4 are the contacts: legs widest, body lowest. Bob is in
    // units down, so the contact frame has the larger value.
    const contact = poseFor('walk', 0);
    const passing = poseFor('walk', 2);
    expect(contact.legL).toBeCloseTo(1, 5);
    expect(contact.bob).toBeGreaterThan(passing.bob);
    expect(passing.liftL + passing.liftR).toBeGreaterThan(contact.liftL + contact.liftR);
  });
});

describe('player skeleton', () => {
  it('keeps the planted foot on the shared ground line in every direction', () => {
    for (const dir of DIRS) {
      for (let frame = 0; frame < FRAMES.walk; frame++) {
        const f = buildSkeleton(poseFor('walk', frame), dir);
        // The ankle sits one row above the sole so the boot can cover it.
        const feet = [f.legA.c.y, f.legB.c.y];
        expect(Math.max(...feet), `${dir}/${frame}`).toBeCloseTo(GROUND - 1, 5);
      }
    }
  });

  it('stacks head above chest above hip', () => {
    for (const dir of DIRS) {
      const f = buildSkeleton(poseFor('idle', 0), dir);
      expect(f.head.y).toBeLessThan(f.chest.y);
      expect(f.chest.y).toBeLessThan(f.hip.y);
      expect(f.hip.y).toBeLessThan(GROUND - 1);
    }
  });

  it('separates the legs in profile so they do not fuse into one column', () => {
    const f = buildSkeleton(poseFor('walk', 0), 'side');
    expect(Math.abs(f.legA.c.x - f.legB.c.x)).toBeGreaterThan(4);
    // The flat views keep each foot on its own side of the body.
    const front = buildSkeleton(poseFor('walk', 0), 'down');
    expect(front.legA.c.x).not.toBeCloseTo(front.legB.c.x, 2);
    expect(Math.min(front.legA.c.x, front.legB.c.x)).toBeLessThan(front.cx);
    expect(Math.max(front.legA.c.x, front.legB.c.x)).toBeGreaterThan(front.cx);
  });
});

describe('player palette and rendering', () => {
  it('gives each class its own materials, not just a recolour', () => {
    const pals = CLASSES.map((c) => buildPalette(c, 0x4fa3ff, 0x4fa3ff, 0xf7faff));
    expect(new Set(pals.map((p) => p.metal)).size).toBeGreaterThan(2);
    expect(new Set(pals.map((p) => p.leather)).size).toBeGreaterThan(2);
    expect(new Set(pals.map((p) => p.hair)).size).toBeGreaterThan(2);
    expect(new Set(pals.map((p) => p.boot)).size).toBeGreaterThan(2);
  });

  it('paints the signature material of every procedural class', () => {
    const signature = {
      wizard: 'trim',
      rogue: 'leather',
      engineer: 'metal',
    } as const;
    for (const classId of ['wizard', 'rogue', 'engineer'] as const) {
      const paints = paint(classId, 'down', 'idle', 0, NO_LOOK);
      const colors = new Set(paints.map((p) => p.color));
      const pal = buildPalette(classId, 0x4fa3ff, 0x4fa3ff, 0xf7faff);
      expect(colors.has(css(pal.cloth)), `${classId} cloth`).toBe(true);
      expect(colors.has(css(pal[signature[classId]])), `${classId} ${signature[classId]}`).toBe(true);
      // The wizard and the rogue show a face; the engineer is fully helmed.
      if (classId === 'wizard' || classId === 'rogue') {
        expect(colors.has(css(pal.skin)), `${classId} skin`).toBe(true);
      }
      expect(paints.length, classId).toBeGreaterThan(40);
    }

    // The knight is the bitmap class: one sheet draw, not procedural paints.
    const knight = paint('knight', 'down', 'idle', 0, NO_LOOK);
    expect(knight.map((p) => p.color)).toEqual(['bitmap']);
  });

  it('draws a different headgear for each cosmetic hat on hat-wearing classes', () => {
    for (const classId of CLASSES) {
      const signatures = new Set<string>();
      for (const hat of [0, 1, 2, 3, 4]) {
        const paints = paint(classId, 'down', 'idle', 0, { color: 0, pattern: 0, hat });
        signatures.add(paints.map((p) => p.color).join(','));
      }
      // The knight's great helm is part of the sheet, so hats are disabled.
      expect(signatures.size, classId).toBe(classId === 'knight' ? 1 : 5);
    }
  });

  it('adds a real garment for each cosmetic pattern', () => {
    const plain = paint('knight', 'down', 'idle', 0, NO_LOOK).length;
    for (const pattern of [1, 2, 3]) {
      const worn = paint('knight', 'down', 'idle', 0, { color: 0, pattern, hat: 0 }).length;
      expect(worn, `pattern ${pattern}`).toBeGreaterThan(plain);
    }
  });

  it('keeps the texture scale consistent with the world size', () => {
    expect(PLAYER_GRID).toBe(48);
    // Frames are forged at the render density; the portrait is 3× design.
    expect(PLAYER_FRAME_TEX).toBe(Math.round(48 * RENDER_SCALE));
    expect(PLAYER_TEX).toBe(Math.round(144 * RENDER_SCALE));
    expect(PLAYER_WORLD_PX).toBe(48);
    // The sprite is displayed back at its 48-unit world height.
    expect(PLAYER_DISPLAY_SCALE).toBeCloseTo(1 / RENDER_SCALE, 5);
    expect(PLAYER_UI_SCALE * PLAYER_FRAME_TEX).toBeCloseTo(32, 5);
    expect(PLAYER_DISPLAY_SCALE * PLAYER_FRAME_TEX).toBeCloseTo(48, 5);
    // Denser frames still fit comfortably: ~6 MB for all 168 defaults at 2×.
    expect(168 * PLAYER_FRAME_TEX * PLAYER_FRAME_TEX * 4).toBeLessThan(8 * 1024 * 1024);
    // Feet sit on the ground line in authoring units.
    expect(GROUND).toBe(44);
  });
});
