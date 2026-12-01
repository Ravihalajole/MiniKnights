import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  KNIGHT_CELL_PX,
  KNIGHT_COLS,
  KNIGHT_ROWS,
  knightFrame,
  knightRow,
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
    expect(knightFrame('up', 'attack', 0).col).toBe(3);
    expect(knightFrame('up', 'dash', 0).col).toBe(3);

    // Eight walk frames are carried by two drawn contacts, two frames each.
    const walk = Array.from({ length: FRAMES.walk }, (_, i) =>
      knightFrame('side', 'walk' as AnimState, i).col,
    );
    expect(walk).toEqual([1, 1, 2, 2, 1, 1, 2, 2]);
  });

  it('keeps every pose inside the 4×3 sheet', () => {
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
    expect(width).toBe(KNIGHT_CELL_PX * KNIGHT_COLS);
    expect(height).toBe(KNIGHT_CELL_PX * KNIGHT_ROWS);
  });
});
