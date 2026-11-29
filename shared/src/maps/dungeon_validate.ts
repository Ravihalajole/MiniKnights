import { PLAYER_RADIUS, TILE_SIZE } from '../constants';
import { circleRectOverlap } from '../collision';
import { Tile } from '../types';
import { DUNGEON_H, DUNGEON_W, DUNGEON_DOOR_SPAN, type DungeonFloor } from './dungeon';
import { makeDungeonCollision } from './dungeon_collision';

export interface DungeonCheck {
  ok: boolean;
  errors: string[];
  reachableTiles: number;
  floorTiles: number;
}

/**
 * Structural checks for generated floors. Run for every seed in the test suite
 * and for the live floor before a room is created. A failed floor never starts.
 */
export function validateDungeon(floor: DungeonFloor): DungeonCheck {
  const errors: string[] = [];
  const { tiles, rooms, doors, props, spawns } = floor;

  if (tiles.length !== DUNGEON_W * DUNGEON_H) {
    errors.push(`tile count ${tiles.length} != ${DUNGEON_W * DUNGEON_H}`);
  }
  if (floor.width !== DUNGEON_W || floor.height !== DUNGEON_H) {
    errors.push(`floor size ${floor.width}×${floor.height} != ${DUNGEON_W}×${DUNGEON_H}`);
  }
  if (rooms.length !== 9) errors.push(`room count ${rooms.length} != 9`);
  if (floor.startRoom === floor.bossRoom) errors.push('start and boss share a room');
  if (rooms[floor.startRoom]?.type !== 'start') errors.push('start room is not type start');
  if (rooms[floor.bossRoom]?.type !== 'boss') errors.push('boss room is not type boss');

  const sc = floor.startRoom % 3;
  const sr = Math.floor(floor.startRoom / 3);
  const bc = floor.bossRoom % 3;
  const br = Math.floor(floor.bossRoom / 3);
  if (sc + bc !== 2 || sr + br !== 2) errors.push('boss is not opposite the start room');

  // Every room interior must be plain floor, and every room must have walls.
  for (const room of rooms) {
    for (let y = room.y + 1; y < room.y + room.h - 1; y++) {
      for (let x = room.x + 1; x < room.x + room.w - 1; x++) {
        if ((tiles[y * DUNGEON_W + x] ?? 1) !== Tile.Floor) {
          errors.push(`room ${room.id} interior is not floor at ${x},${y}`);
          y = room.y + room.h;
          break;
        }
      }
    }
    for (let x = room.x; x < room.x + room.w; x++) {
      for (const y of [room.y, room.y + room.h - 1]) {
        const t = tiles[y * DUNGEON_W + x] ?? 1;
        if (t !== Tile.Wall && t !== Tile.Door) errors.push(`room ${room.id} border is open at ${x},${y}`);
      }
    }
    for (let y = room.y; y < room.y + room.h; y++) {
      for (const x of [room.x, room.x + room.w - 1]) {
        const t = tiles[y * DUNGEON_W + x] ?? 1;
        if (t !== Tile.Wall && t !== Tile.Door) errors.push(`room ${room.id} border is open at ${x},${y}`);
      }
    }
  }

  // Door slabs: 3 wide, 2 deep, Tile.Door, joining two adjacent rooms.
  if (doors.length !== 12) errors.push(`door count ${doors.length} != 12`);
  const doorIds = new Set<number>();
  for (const door of doors) {
    if (doorIds.has(door.id)) errors.push(`duplicate door ${door.id}`);
    doorIds.add(door.id);
    if (door.tiles.length !== DUNGEON_DOOR_SPAN * 2) {
      errors.push(`door ${door.id} has ${door.tiles.length} tiles`);
    }
    for (const idx of door.tiles) {
      if (tiles[idx] !== Tile.Door) errors.push(`door ${door.id} tile ${idx} is not a door`);
    }
    const a = rooms[door.roomA];
    const b = rooms[door.roomB];
    if (!a || !b) {
      errors.push(`door ${door.id} has a missing room`);
      continue;
    }
    const adjacent = Math.abs(a.col - b.col) + Math.abs(a.row - b.row) === 1;
    if (!adjacent) errors.push(`door ${door.id} joins non-adjacent rooms`);
  }

  // Props in bounds, unique ids, not on doors or spawns, not sealing a doorway.
  const ids = new Set<number>();
  const doorTiles = new Set<number>();
  for (const d of doors) for (const t of d.tiles) doorTiles.add(t);
  for (const p of props) {
    if (ids.has(p.id)) errors.push(`duplicate prop id ${p.id}`);
    ids.add(p.id);
    if (p.x < 0 || p.y < 0 || p.x + p.w > DUNGEON_W * TILE_SIZE || p.y + p.h > DUNGEON_H * TILE_SIZE) {
      errors.push(`prop ${p.kind}#${p.id} is out of bounds`);
    }
    if (p.hp !== undefined && p.hp <= 0) errors.push(`prop ${p.kind}#${p.id} has hp ${p.hp}`);
    if (!p.solid) continue;
    const tx0 = Math.floor(p.x / TILE_SIZE);
    const ty0 = Math.floor(p.y / TILE_SIZE);
    const tx1 = Math.floor((p.x + p.w - 1) / TILE_SIZE);
    const ty1 = Math.floor((p.y + p.h - 1) / TILE_SIZE);
    for (let ty = ty0 - 2; ty <= ty1 + 2; ty++) {
      for (let tx = tx0 - 2; tx <= tx1 + 2; tx++) {
        if (doorTiles.has(ty * DUNGEON_W + tx)) {
          errors.push(`prop ${p.kind}#${p.id} blocks a doorway`);
          ty = ty1 + 3;
          break;
        }
      }
    }
    for (let i = 0; i < spawns.length; i++) {
      const s = spawns[i] as { x: number; y: number };
      if (circleRectOverlap(s.x, s.y, PLAYER_RADIUS, p.x, p.y, p.w, p.h)) {
        errors.push(`prop ${p.kind}#${p.id} covers spawn ${i}`);
      }
    }
  }

  // Player spawns on walkable floor.
  for (let i = 0; i < spawns.length; i++) {
    const s = spawns[i] as { x: number; y: number };
    const tx = Math.floor(s.x / TILE_SIZE);
    const ty = Math.floor(s.y / TILE_SIZE);
    if ((tiles[ty * DUNGEON_W + tx] ?? 1) !== Tile.Floor) errors.push(`spawn ${i} is not on floor`);
  }

  // Flood fill from the start spawn with all doors open.
  const collision = makeDungeonCollision(floor);
  const seen = new Uint8Array(DUNGEON_W * DUNGEON_H);
  const start = spawns[0] ?? { x: 0, y: 0 };
  const sx = Math.floor(start.x / TILE_SIZE);
  const sy = Math.floor(start.y / TILE_SIZE);
  const queue: number[] = [sy * DUNGEON_W + sx];
  seen[sy * DUNGEON_W + sx] = 1;
  let reachable = 0;
  while (queue.length > 0) {
    const idx = queue.pop() as number;
    reachable++;
    const x = idx % DUNGEON_W;
    const y = Math.floor(idx / DUNGEON_W);
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as [number, number][]) {
      if (nx < 0 || ny < 0 || nx >= DUNGEON_W || ny >= DUNGEON_H) continue;
      const n = ny * DUNGEON_W + nx;
      if (seen[n]) continue;
      if (collision.isSolidTile(nx, ny)) continue;
      seen[n] = 1;
      queue.push(n);
    }
  }
  for (const room of rooms) {
    const cx = Math.floor((room.x + room.w / 2));
    const cy = Math.floor((room.y + room.h / 2));
    if (!seen[cy * DUNGEON_W + cx]) errors.push(`room ${room.id} is unreachable`);
  }
  for (const room of rooms) {
    for (let i = 0; i < room.spawns.length; i++) {
      const s = room.spawns[i] as { x: number; y: number };
      const tx = Math.floor(s.x / TILE_SIZE);
      const ty = Math.floor(s.y / TILE_SIZE);
      if (!seen[ty * DUNGEON_W + tx]) {
        errors.push(`room ${room.id} spawn ${i} is unreachable`);
        break;
      }
    }
  }

  let floorTiles = 0;
  for (let i = 0; i < tiles.length; i++) if (tiles[i] !== Tile.Wall) floorTiles++;

  const treasure = rooms.filter((r) => r.type === 'treasure').length;
  const shrine = rooms.filter((r) => r.type === 'shrine').length;
  if (treasure < 1 || treasure > 2) errors.push(`treasure rooms ${treasure} outside 1..2`);
  if (shrine < 1) errors.push('no shrine room');

  const bossPillars = props.filter((p) => p.kind === 'pillar' && !p.solid).length;
  if (bossPillars < 4) errors.push(`boss room has ${bossPillars} pillars`);

  return { ok: errors.length === 0, errors, reachableTiles: reachable, floorTiles };
}
