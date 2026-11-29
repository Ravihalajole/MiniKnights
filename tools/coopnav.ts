import {
  ENT,
  TILE_SIZE,
  Tile,
  type DungeonFloor,
  type DungeonRoom,
  type Ent,
  type RunState,
  type Vec2,
} from '../shared/src/index.ts';

/**
 * Tile-grid pathfinding and room routing for the co-op soak bots.
 * Doors are walkable (bots only path once a room is clear); solid props block.
 */
export class Nav {
  private readonly blocked: Uint8Array;

  constructor(private readonly floor: DungeonFloor) {
    const blocked = new Uint8Array(floor.width * floor.height);
    for (let i = 0; i < blocked.length; i++) {
      const t = floor.tiles[i] ?? Tile.Wall;
      if (t === Tile.Wall || t === Tile.Crumble || t === Tile.Chasm || t === Tile.Lava) blocked[i] = 1;
    }
    for (const p of floor.props) {
      if (!p.solid) continue;
      const x0 = Math.floor(p.x / TILE_SIZE);
      const x1 = Math.floor((p.x + p.w) / TILE_SIZE);
      const y0 = Math.floor(p.y / TILE_SIZE);
      const y1 = Math.floor((p.y + p.h) / TILE_SIZE);
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          if (x < 0 || y < 0 || x >= floor.width || y >= floor.height) continue;
          blocked[y * floor.width + x] = 1;
        }
      }
    }
    this.blocked = blocked;
  }

  /** True when the tile under this world point is a wall, prop, lava or chasm. */
  solidAt(x: number, y: number): boolean {
    const tx = Math.floor(x / TILE_SIZE);
    const ty = Math.floor(y / TILE_SIZE);
    if (tx < 0 || ty < 0 || tx >= this.floor.width || ty >= this.floor.height) return true;
    return this.blocked[ty * this.floor.width + tx] === 1;
  }

  /** Nearest walkable tile index, spiralling out from (tx, ty). */
  private walkableNear(tx: number, ty: number): number {
    const { width, height } = this.floor;
    const idx = (x: number, y: number): number => y * width + x;
    if (tx >= 0 && ty >= 0 && tx < width && ty < height && this.blocked[idx(tx, ty)] === 0) return idx(tx, ty);
    for (let r = 1; r <= 8; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const x = tx + dx;
          const y = ty + dy;
          if (x < 0 || y < 0 || x >= width || y >= height) continue;
          if (this.blocked[idx(x, y)] === 0) return idx(x, y);
        }
      }
    }
    return -1;
  }

  /** World-space waypoints from one point to another, or [] when unreachable. */
  path(sx: number, sy: number, gx: number, gy: number): Vec2[] {
    const { width } = this.floor;
    const start = this.walkableNear(Math.floor(sx / TILE_SIZE), Math.floor(sy / TILE_SIZE));
    const goal = this.walkableNear(Math.floor(gx / TILE_SIZE), Math.floor(gy / TILE_SIZE));
    if (start < 0 || goal < 0) return [];
    if (start === goal) return [{ x: gx, y: gy }];
    const prev = new Int32Array(this.blocked.length).fill(-1);
    prev[start] = start;
    const queue = [start];
    const dirs = [1, -1, width, -width];
    for (let i = 0; i < queue.length && prev[goal] === -1; i++) {
      const cur = queue[i]!;
      const x = cur % width;
      for (const step of dirs) {
        const next = cur + step;
        if (next < 0 || next >= this.blocked.length) continue;
        if (step === 1 && x === width - 1) continue;
        if (step === -1 && x === 0) continue;
        if (this.blocked[next] === 1 || prev[next] !== -1) continue;
        prev[next] = cur;
        queue.push(next);
      }
    }
    if (prev[goal] === -1) return [];
    const points: Vec2[] = [];
    for (let id = goal; id !== start; id = prev[id]!) {
      points.push({ x: (id % width) * TILE_SIZE + TILE_SIZE / 2, y: Math.floor(id / width) * TILE_SIZE + TILE_SIZE / 2 });
    }
    points.reverse();
    return points;
  }

  /** Room ids from `from` to `to`; `avoidBoss` keeps the boss room out of the route. */
  roomPath(from: number, to: number, avoidBoss: boolean): number[] {
    const boss = this.floor.bossRoom;
    const adj = new Map<number, number[]>();
    for (const d of this.floor.doors) {
      if (avoidBoss && (d.roomA === boss || d.roomB === boss)) continue;
      (adj.get(d.roomA) ?? adj.set(d.roomA, []).get(d.roomA)!).push(d.roomB);
      (adj.get(d.roomB) ?? adj.set(d.roomB, []).get(d.roomB)!).push(d.roomA);
    }
    const prev = new Map<number, number>();
    prev.set(from, from);
    const queue = [from];
    for (let i = 0; i < queue.length; i++) {
      const id = queue[i]!;
      if (id === to) break;
      for (const next of adj.get(id) ?? []) {
        if (prev.has(next)) continue;
        prev.set(next, id);
        queue.push(next);
      }
    }
    if (!prev.has(to)) return [];
    const path: number[] = [];
    for (let id = to; id !== from; id = prev.get(id)!) path.push(id);
    path.push(from);
    return path.reverse();
  }

  /** Nearest unopened chest or shrine in a room, within `maxDist` of a point. */
  propGoal(roomId: number, x: number, y: number, ents: Ent[], maxDist = 900): { x: number; y: number } | null {
    const room = this.floor.rooms[roomId];
    if (!room) return null;
    const x0 = room.x * TILE_SIZE;
    const y0 = room.y * TILE_SIZE;
    const x1 = (room.x + room.w) * TILE_SIZE;
    const y1 = (room.y + room.h) * TILE_SIZE;
    for (const prop of this.floor.props) {
      if (prop.kind !== 'chest' && prop.kind !== 'shrine') continue;
      if (prop.x < x0 || prop.x >= x1 || prop.y < y0 || prop.y >= y1) continue;
      const ent = ents.find((e) => e[1] === ENT.Prop && e[11] === prop.id);
      if (!ent || ent[9] !== 0) continue;
      if (Math.hypot(prop.x + 16 - x, prop.y + 16 - y) > maxDist) continue;
      return prop;
    }
    return null;
  }

  /** Room id under a world point, or -1 outside every room. */
  roomAt(x: number, y: number): number {
    for (const room of this.floor.rooms) {
      if (
        x >= room.x * TILE_SIZE &&
        x < (room.x + room.w) * TILE_SIZE &&
        y >= room.y * TILE_SIZE &&
        y < (room.y + room.h) * TILE_SIZE
      ) {
        return room.id;
      }
    }
    return -1;
  }

  /** Next door (or room centre) to walk toward: unvisited rooms first, boss last. */
  routeGoal(run: RunState): Vec2 | null {
    const cur = this.floor.rooms[run.roomId];
    if (!cur) return null;
    const visited = new Set(run.visited ?? []);
    const unvisited = this.floor.rooms.filter((r) => !visited.has(r.id) && r.type !== 'boss');
    const target =
      unvisited.length > 0 ? this.closestRoom(cur.id, unvisited, true) : this.floor.rooms[this.floor.bossRoom];
    if (!target) return null;
    const center: Vec2 = {
      x: (target.x + target.w / 2) * TILE_SIZE,
      y: (target.y + target.h / 2) * TILE_SIZE,
    };
    if (target.id === cur.id) return center;
    const path = this.roomPath(cur.id, target.id, target.type !== 'boss');
    const nextId = path.length > 1 ? path[1]! : target.id;
    const door = this.floor.doors.find(
      (d) => (d.roomA === cur.id && d.roomB === nextId) || (d.roomB === cur.id && d.roomA === nextId),
    );
    return door ? { x: door.x + door.w / 2, y: door.y + door.h / 2 } : center;
  }

  closestRoom(from: number, rooms: DungeonRoom[], avoidBoss: boolean): DungeonRoom | null {
    let best: DungeonRoom | null = null;
    let bestLen = Infinity;
    for (const room of rooms) {
      const path = this.roomPath(from, room.id, avoidBoss);
      if (path.length === 0 || path.length >= bestLen) continue;
      bestLen = path.length;
      best = room;
    }
    return best;
  }
}
