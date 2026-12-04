import { circleHitsGrid, circleRectOverlap } from '../collision';
import { PLAYER_RADIUS, TILE_SIZE } from '../constants';
import { Tile } from '../types';
import type { MapCollision, SolidRect } from './walkable';
import type { DungeonFloor } from './dungeon';

export interface DungeonCollision extends MapCollision {
  canOccupyRadius: (x: number, y: number, radius: number) => boolean;
  lockedMask: number;
  setLockedMask: (mask: number) => void;
  isDoorLocked: (doorId: number) => boolean;
  doorIdAt: (tx: number, ty: number) => number;
}

/**
 * Dungeon collision: walls are always solid, door slabs are solid only while
 * the door group is locked. The server and the client predictor share this so
 * a closing door blocks both sides on the same tick.
 */
export function makeDungeonCollision(floor: DungeonFloor): DungeonCollision {
  const doorIdByTile = new Map<number, number>();
  for (const door of floor.doors) {
    for (const idx of door.tiles) doorIdByTile.set(idx, door.id);
  }
  let lockedMask = 0;

  const propRects = new Map<number, SolidRect>();
  const solidRects: SolidRect[] = [];
  const addProps = (): void => {
    propRects.clear();
    solidRects.length = 0;
    for (const p of floor.props) {
      if (!p.solid) continue;
      const rect = { x: p.x, y: p.y, w: p.w, h: p.h };
      propRects.set(p.id, rect);
      solidRects.push(rect);
    }
  };
  addProps();

  const doorIdAt = (tx: number, ty: number): number => {
    if (tx < 0 || ty < 0 || tx >= floor.width || ty >= floor.height) return -1;
    return doorIdByTile.get(ty * floor.width + tx) ?? -1;
  };

  const isDoorLocked = (doorId: number): boolean => doorId >= 0 && (lockedMask & (1 << doorId)) !== 0;

  const isSolidTile = (tx: number, ty: number): boolean => {
    if (tx < 0 || ty < 0 || tx >= floor.width || ty >= floor.height) return true;
    const t = floor.tiles[ty * floor.width + tx] ?? Tile.Wall;
    if (t === Tile.Door) return isDoorLocked(doorIdAt(tx, ty));
    return t === Tile.Wall || t === Tile.Crumble;
  };

  const isSolidAt = (x: number, y: number): boolean =>
    isSolidTile(Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE));

  const canOccupyRadius = (x: number, y: number, radius: number): boolean => {
    if (circleHitsGrid(x, y, radius, floor.width, floor.height, TILE_SIZE, isSolidTile)) return false;
    for (const r of solidRects) {
      if (circleRectOverlap(x, y, radius, r.x, r.y, r.w, r.h)) return false;
    }
    return true;
  };

  const canOccupy = (x: number, y: number): boolean => canOccupyRadius(x, y, PLAYER_RADIUS);

  return {
    isSolidTile,
    isSolidAt,
    canOccupy,
    canOccupyRadius,
    solidRects,
    get lockedMask() {
      return lockedMask;
    },
    setLockedMask: (mask: number) => {
      lockedMask = mask | 0;
    },
    isDoorLocked,
    doorIdAt,
    breakProp: (id: number) => {
      const rect = propRects.get(id);
      if (!rect) return;
      propRects.delete(id);
      const i = solidRects.indexOf(rect);
      if (i >= 0) solidRects.splice(i, 1);
    },
    restoreProps: addProps,
  };
}

/** Door ids incident to a room, used when sealing a room for a wave. */
export function doorsForRoom(floor: DungeonFloor, roomId: number): number[] {
  return floor.doors.filter((d) => d.roomA === roomId || d.roomB === roomId).map((d) => d.id);
}

export function lockRoom(floor: DungeonFloor, mask: number, roomId: number): number {
  let out = mask;
  for (const id of doorsForRoom(floor, roomId)) out |= 1 << id;
  return out;
}

export function unlockRoom(floor: DungeonFloor, mask: number, roomId: number): number {
  let out = mask;
  for (const id of doorsForRoom(floor, roomId)) out &= ~(1 << id);
  return out;
}
