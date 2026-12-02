import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  KNIGHT_CELL_PX,
  KNIGHT_COLS,
  KNIGHT_DASH_COL,
  KNIGHT_ROWS,
  KNIGHT_SIDE_WALK_ORDER,
  KNIGHT_WALK_FIRST,
  KNIGHT_WALK_LAST,
  knightFrame,
  knightRow,
  knightWalkTime,
} from '../src/art/player/bitmap';
import { FRAMES, type AnimState, type Dir } from '../src/art/player/pose';

/**
 * The knight is the only bitmap class, so the sheet itself is part of the
 * contract. These checks pin the grid the runtime slices and the committed
 * asset dimensions, which catches a mis-cropped replacement sheet long before
 * it reaches a phone.
 */
describe('bitmap knight sheet', () => {
  it('maps the three directions onto the three rows', () => {
    expect(knightRow('down')).toBe(0);
    expect(knightRow('side')).toBe(1);
    expect(knightRow('up')).toBe(2);
  });

  it('uses the supplied idle, walk and dash columns', () => {
    expect(knightFrame('down', 'idle', 0).col).toBe(0);
    expect(knightFrame('side', 'idle', 3).col).toBe(0);
    expect(knightFrame('down', 'attack', 0).col).toBe(KNIGHT_DASH_COL);
    expect(knightFrame('up', 'dash', 0).col).toBe(KNIGHT_DASH_COL);

    // The back-view dash reads as a crouch, so an attack facing away from the
    // camera keeps the idle drawing instead of showing it.
    expect(knightFrame('up', 'attack', 0)).toEqual({ col: 0, row: 2 });

    // Eight drawn walk frames occupy columns 1..8 in every direction.
    expect(KNIGHT_WALK_FIRST).toBe(1);
    expect(KNIGHT_WALK_LAST).toBe(8);
    expect(
      Array.from({ length: FRAMES.walk }, (_, i) => knightFrame('down', 'walk', i).col),
    ).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);

    // The side row is stored in drawing order, which holds the same lifted
    // foot twice and stalls the loop. The playback order must visit all eight
    // cells exactly once and alternate the support foot, so no two consecutive
    // frames show the same leg lifted.
    const side = Array.from({ length: FRAMES.walk }, (_, i) =>
      knightFrame('side', 'walk', i).col,
    );
    expect(side).toEqual([1, 2, 3, 4, 7, 6, 5, 8]);
    expect(new Set(side).size).toBe(FRAMES.walk);
    expect(KNIGHT_SIDE_WALK_ORDER).toHaveLength(FRAMES.walk);
    for (let i = 0; i < side.length; i++) {
      expect(side[i], `frame ${i} repeats`).not.toBe(side[(i + 1) % side.length]);
    }
  });

  it('holds the front and back walk frames longer than the side', () => {
    const base = 0.09;
    expect(knightWalkTime('side', base)).toBe(base);
    expect(knightWalkTime('down', base)).toBeCloseTo(base * 1.5);
    expect(knightWalkTime('up', base)).toBeCloseTo(base * 1.5);
  });

  it('keeps every pose inside the 10×3 sheet', () => {
    for (const dir of ['down', 'side', 'up'] as Dir[]) {
      for (const state of ['idle', 'walk', 'attack', 'dash'] as AnimState[]) {
        for (let frame = 0; frame < FRAMES[state]; frame++) {
          const cell = knightFrame(dir, state, frame);
          expect(cell.col).toBeGreaterThanOrEqual(0);
          expect(cell.col).toBeLessThan(KNIGHT_COLS);
          expect(cell.row).toBeGreaterThanOrEqual(0);
          expect(cell.row).toBeLessThan(KNIGHT_ROWS);
        }
      }
    }
  });

  it('ships a sheet with one 288 px cell per pose', () => {
    const path = fileURLToPath(new URL('../public/art/knight-sheet.png', import.meta.url));
    const png = readFileSync(path);
    expect(png.subarray(1, 4).toString('ascii')).toBe('PNG');
    const width = png.readUInt32BE(16);
    const height = png.readUInt32BE(20);
    expect(KNIGHT_CELL_PX).toBe(288);
    expect(KNIGHT_COLS).toBe(10);
    expect(width).toBe(KNIGHT_CELL_PX * KNIGHT_COLS);
    expect(height).toBe(KNIGHT_CELL_PX * KNIGHT_ROWS);
  });
});
