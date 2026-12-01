import type Phaser from 'phaser';
import { RENDER_SCALE, TILE_SIZE, Tile } from '@shared';

export interface ShadowGrid {
  width: number;
  height: number;
  tiles: ArrayLike<number>;
}

export interface ShadowRegion {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Bake a soft contact shadow from every wall onto the floor below and to its
 * right. This is what makes walls read as tall solid blocks instead of a
 * differently-coloured floor tile. Call inside `beginDraw()`/`endDraw()`.
 */
export function paintWallShadows(
  rt: Phaser.GameObjects.RenderTexture,
  grid: ShadowGrid,
  region: ShadowRegion = { x: 0, y: 0, w: grid.width, h: grid.height },
): void {
  const solid = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= grid.width || y >= grid.height) return true;
    const t = grid.tiles[y * grid.width + x];
    return t === Tile.Wall || t === Tile.Door || t === Tile.Crumble;
  };

  for (let y = region.y; y < region.y + region.h; y++) {
    for (let x = region.x; x < region.x + region.w; x++) {
      if (grid.tiles[y * grid.width + x] !== Tile.Wall) continue;
      // Baked at the texture density, so RT-local pixels are world × scale.
      const lx = (x - region.x) * TILE_SIZE * RENDER_SCALE;
      const ly = (y - region.y) * TILE_SIZE * RENDER_SCALE;
      if (!solid(x, y + 1)) rt.batchDraw('tile_wall_shade', lx, ly + (TILE_SIZE - 3) * RENDER_SCALE);
      if (!solid(x + 1, y)) rt.batchDraw('tile_wall_shade_side', lx + (TILE_SIZE - 2) * RENDER_SCALE, ly);
    }
  }
}
