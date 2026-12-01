import { describe, expect, it } from 'vitest';
import { RENDER_SCALE, Tile } from '@shared';
import { paintWallShadows } from '../src/art/tileShade';

interface Draw {
  key: string;
  x: number;
  y: number;
}

function fakeRt(draws: Draw[]) {
  return {
    batchDraw(key: string, x: number, y: number) {
      draws.push({ key, x, y });
    },
  } as never;
}

describe('wall contact shadows', () => {
  it('casts a shadow below and to the right of a wall', () => {
    const draws: Draw[] = [];
    paintWallShadows(fakeRt(draws), {
      width: 2,
      height: 2,
      tiles: [Tile.Wall, Tile.Floor, Tile.Floor, Tile.Floor],
    });
    expect(draws).toEqual([
      { key: 'tile_wall_shade', x: 0, y: 29 * RENDER_SCALE },
      { key: 'tile_wall_shade_side', x: 30 * RENDER_SCALE, y: 0 },
    ]);
  });

  it('does not shadow another wall tile', () => {
    const draws: Draw[] = [];
    paintWallShadows(fakeRt(draws), { width: 2, height: 1, tiles: [Tile.Wall, Tile.Wall] });
    expect(draws).toEqual([]);
  });

  it('honours the room region used by dungeon rooms', () => {
    const draws: Draw[] = [];
    const tiles = [
      Tile.Floor, Tile.Floor, Tile.Floor, Tile.Floor,
      Tile.Floor, Tile.Wall, Tile.Floor, Tile.Floor,
      Tile.Floor, Tile.Floor, Tile.Floor, Tile.Floor,
    ];
    paintWallShadows(fakeRt(draws), { width: 4, height: 3, tiles }, { x: 1, y: 1, w: 1, h: 1 });
    expect(draws).toEqual([
      { key: 'tile_wall_shade', x: 0, y: 29 * RENDER_SCALE },
      { key: 'tile_wall_shade_side', x: 30 * RENDER_SCALE, y: 0 },
    ]);
  });
});
