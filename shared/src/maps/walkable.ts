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
  /** Stop a destroyed prop from blocking movement and bullets. */
  breakProp: (id: number) => void;
  /** Re-add every solid prop (round reset / rematch). */
  restoreProps: () => void;
}

/**
 * One collision model for the client prediction, the server and the bots.
 * Solid props are removed from the live rect list when they break, so a
 * destroyed crate stops blocking movement, bullets and prediction in the same
 * tick instead of leaving an invisible wall behind.
 */
export function makeMapCollision(map: MapDef): MapCollision {
  const propRects = new Map<number, SolidRect>();
  const solidRects: SolidRect[] = [];
  const addProps = (): void => {
    propRects.clear();
    solidRects.length = 0;
    for (const p of map.props) {
      if (!p.solid) continue;
      const rect = { x: p.x, y: p.y, w: p.w, h: p.h };
      propRects.set(p.id, rect);
      solidRects.push(rect);
    }
  };
  addProps();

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

  const breakProp = (id: number): void => {
    const rect = propRects.get(id);
    if (!rect) return;
    propRects.delete(id);
    const i = solidRects.indexOf(rect);
    if (i >= 0) solidRects.splice(i, 1);
  };

  return { isSolidTile, isSolidAt, canOccupy, solidRects, breakProp, restoreProps: addProps };
}

/**
 * A chasm tile touching walkable ground is the shallow rim of a pond; a tile
 * surrounded by more chasm is open water. Used by the Park's pond rule.
 */
export function isChasmEdge(map: MapDef, tx: number, ty: number): boolean {
  const neighbours: readonly [number, number][] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (const [dx, dy] of neighbours) {
    const x = tx + dx;
    const y = ty + dy;
    if (x < 0 || y < 0 || x >= map.width || y >= map.height) continue;
    const t = map.tiles[y * map.width + x] ?? Tile.Wall;
    if (t !== Tile.Chasm && t !== Tile.Wall && t !== Tile.Door && t !== Tile.Crumble) return true;
  }
  return false;
}
