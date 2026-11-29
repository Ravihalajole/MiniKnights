import { circleRectOverlap, circleHitsGrid } from '../collision';
import { PLAYER_RADIUS, TILE_SIZE } from '../constants';
import { Tile, type MapDef } from '../types';

export interface SolidRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MapCollision {
  isSolidTile: (tx: number, ty: number) => boolean;
  isSolidAt: (x: number, y: number) => boolean;
  canOccupy: (x: number, y: number) => boolean;
  canOccupyRadius?: (x: number, y: number, radius: number) => boolean;
  solidRects: SolidRect[];
}

/**
 * One collision model for the client prediction, the server and the bots.
 * Solid props are static in Phase 3 (they only block movement and bullets).
 */
export function makeMapCollision(map: MapDef): MapCollision {
  const solidRects: SolidRect[] = map.props
    .filter((p) => p.solid)
    .map((p) => ({ x: p.x, y: p.y, w: p.w, h: p.h }));

  const isSolidTile = (tx: number, ty: number): boolean => {
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return true;
    const t = map.tiles[ty * map.width + tx] ?? Tile.Wall;
    return t === Tile.Wall || t === Tile.Door || t === Tile.Crumble;
  };

  const isSolidAt = (x: number, y: number): boolean =>
    isSolidTile(Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE));

  const canOccupy = (x: number, y: number): boolean => {
    if (circleHitsGrid(x, y, PLAYER_RADIUS, map.width, map.height, TILE_SIZE, isSolidTile)) return false;
    for (const r of solidRects) {
      if (circleRectOverlap(x, y, PLAYER_RADIUS, r.x, r.y, r.w, r.h)) return false;
    }
    return true;
  };

  return { isSolidTile, isSolidAt, canOccupy, solidRects };
}
