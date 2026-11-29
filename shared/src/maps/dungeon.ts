import { Rng } from '../rng';
import { TILE_SIZE } from '../constants';
import { Tile, type MapDef, type PropDef, type Vec2 } from '../types';

/** 3×3 rooms of 32×24 tiles. The whole floor is 96×72 tiles (3072×2304 px). */
export const DUNGEON_ROOMS = 3;
export const DUNGEON_ROOM_W = 32;
export const DUNGEON_ROOM_H = 24;
export const DUNGEON_W = DUNGEON_ROOMS * DUNGEON_ROOM_W;
export const DUNGEON_H = DUNGEON_ROOMS * DUNGEON_ROOM_H;
export const DUNGEON_DOOR_SPAN = 3;

export type DungeonTheme = 'keep' | 'ember' | 'frozen';
export const DUNGEON_THEMES: DungeonTheme[] = ['keep', 'ember', 'frozen'];

export type RoomType = 'start' | 'combat' | 'gauntlet' | 'treasure' | 'shrine' | 'boss';

export interface DungeonRoom {
  id: number;
  col: number;
  row: number;
  type: RoomType;
  name: string;
  /** Top-left tile of the room (walls included). */
  x: number;
  y: number;
  w: number;
  h: number;
  /** World-pixel points: player spawns (start) or enemy spawn markers. */
  spawns: Vec2[];
}

export interface DungeonDoor {
  id: number;
  roomA: number;
  roomB: number;
  /** Tile indices of the 3×2 door slab. */
  tiles: number[];
  /** World-pixel bounding box, used by the renderer. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DungeonFloor extends MapDef {
  floor: number;
  themeName: string;
  themeIndex: number;
  rooms: DungeonRoom[];
  doors: DungeonDoor[];
  startRoom: number;
  bossRoom: number;
  /** Deterministic per-room prop layout, kept for tests. */
  roomProps: number[][];
}

const NAMES: Record<DungeonTheme, string[]> = {
  keep: [
    'ASHEN GATE', 'CHAIN HALL', 'SUNKEN NAVE', 'CROOKED STAIR', 'BELL CHAMBER',
    'CISTERN', 'WARDEN WALK', 'COLD FORGE', 'THRONE OF DUST',
  ],
  ember: [
    'CINDER GATE', 'SLAG HALL', 'MOLTEN NAVE', 'BROKEN FLUE', 'FURNACE HEART',
    'TAR PIT', 'WARDEN WALK', 'EMBER VAULT', 'THRONE OF COALS',
  ],
  frozen: [
    'FROST GATE', 'GLASS HALL', 'DROWNED NAVE', 'CRACKED STAIR', 'ICE CHAPEL',
    'BLUE CISTERN', 'WARDEN WALK', 'PALE FORGE', 'THRONE OF RIME',
  ],
};

const ROOM_TYPE_LABEL: Record<RoomType, string> = {
  start: 'CAMP',
  combat: 'WAVE',
  gauntlet: 'GAUNTLET',
  treasure: 'VAULT',
  shrine: 'SHRINE',
  boss: 'BOSS',
};

/** Room-type label shown on the HUD, e.g. "VAULT". */
export function roomTypeLabel(type: RoomType): string {
  return ROOM_TYPE_LABEL[type];
}

function edgeRooms(): number[] {
  const out: number[] = [];
  for (let r = 0; r < DUNGEON_ROOMS; r++) {
    for (let c = 0; c < DUNGEON_ROOMS; c++) {
      if (r === 0 || c === 0 || r === DUNGEON_ROOMS - 1 || c === DUNGEON_ROOMS - 1) {
        out.push(r * DUNGEON_ROOMS + c);
      }
    }
  }
  return out;
}

function shortestPath(from: number, to: number): number[] {
  const prev = new Array<number>(DUNGEON_ROOMS * DUNGEON_ROOMS).fill(-1);
  const seen = new Array<boolean>(prev.length).fill(false);
  const queue: number[] = [from];
  seen[from] = true;
  while (queue.length > 0) {
    const id = queue.shift() as number;
    if (id === to) break;
    const c = id % DUNGEON_ROOMS;
    const r = Math.floor(id / DUNGEON_ROOMS);
    for (const [nc, nr] of [[c + 1, r], [c, r + 1], [c - 1, r], [c, r - 1]] as [number, number][]) {
      if (nc < 0 || nr < 0 || nc >= DUNGEON_ROOMS || nr >= DUNGEON_ROOMS) continue;
      const n = nr * DUNGEON_ROOMS + nc;
      if (seen[n]) continue;
      seen[n] = true;
      prev[n] = id;
      queue.push(n);
    }
  }
  const path: number[] = [];
  let cur = to;
  while (cur !== -1) {
    path.unshift(cur);
    if (cur === from) break;
    cur = prev[cur] ?? -1;
  }
  return path;
}

function roomCenter(room: DungeonRoom): Vec2 {
  return {
    x: (room.x + room.w / 2) * TILE_SIZE,
    y: (room.y + room.h / 2) * TILE_SIZE,
  };
}

function spawnGrid(room: DungeonRoom): Vec2[] {
  const out: Vec2[] = [];
  const cols = [6, 16, 25];
  const rows = [6, 12, 18];
  for (const ry of rows) {
    for (const rx of cols) {
      out.push({ x: (room.x + rx) * TILE_SIZE, y: (room.y + ry) * TILE_SIZE });
    }
  }
  return out;
}

function prop(id: number, kind: PropDef['kind'], tx: number, ty: number, w: number, h: number, solid: boolean, hp?: number): PropDef {
  return { id, kind, x: tx * TILE_SIZE, y: ty * TILE_SIZE, w: w * TILE_SIZE, h: h * TILE_SIZE, solid, hp };
}

function buildRooms(rng: Rng, theme: DungeonTheme): { rooms: DungeonRoom[]; start: number; boss: number } {
  const start = rng.pick(edgeRooms());
  const sc = start % DUNGEON_ROOMS;
  const sr = Math.floor(start / DUNGEON_ROOMS);
  const boss = (DUNGEON_ROOMS - 1 - sr) * DUNGEON_ROOMS + (DUNGEON_ROOMS - 1 - sc);
  const path = shortestPath(start, boss);
  const types: RoomType[] = new Array(DUNGEON_ROOMS * DUNGEON_ROOMS).fill('combat');
  for (const id of path) types[id] = 'combat';
  types[start] = 'start';
  types[boss] = 'boss';
  if (path.length >= 4) {
    const mid = path[Math.floor(path.length / 2)] as number;
    if (mid !== start && mid !== boss) types[mid] = 'gauntlet';
  }
  const offPath: number[] = [];
  for (let i = 0; i < types.length; i++) if (!path.includes(i) && i !== start && i !== boss) offPath.push(i);
  rng.shuffle(offPath);
  if (offPath[0] !== undefined) types[offPath[0]] = 'treasure';
  if (offPath[1] !== undefined) types[offPath[1]] = 'shrine';

  const names = [...NAMES[theme]];
  rng.shuffle(names);
  const rooms: DungeonRoom[] = [];
  for (let r = 0; r < DUNGEON_ROOMS; r++) {
    for (let c = 0; c < DUNGEON_ROOMS; c++) {
      const id = r * DUNGEON_ROOMS + c;
      const type = types[id] as RoomType;
      const room: DungeonRoom = {
        id,
        col: c,
        row: r,
        type,
        name: names[id % names.length] as string,
        x: c * DUNGEON_ROOM_W,
        y: r * DUNGEON_ROOM_H,
        w: DUNGEON_ROOM_W,
        h: DUNGEON_ROOM_H,
        spawns: [],
      };
      room.spawns = spawnGrid(room);
      rooms.push(room);
    }
  }
  return { rooms, start, boss };
}

function carveRooms(tiles: Uint8Array, rooms: DungeonRoom[]): void {
  for (const room of rooms) {
    for (let y = room.y + 1; y < room.y + room.h - 1; y++) {
      for (let x = room.x + 1; x < room.x + room.w - 1; x++) {
        tiles[y * DUNGEON_W + x] = Tile.Floor;
      }
    }
  }
}

function buildDoors(tiles: Uint8Array): DungeonDoor[] {
  const doors: DungeonDoor[] = [];
  let id = 0;
  for (let r = 0; r < DUNGEON_ROOMS; r++) {
    for (let c = 0; c < DUNGEON_ROOMS; c++) {
      const roomA = r * DUNGEON_ROOMS + c;
      // East neighbour.
      if (c + 1 < DUNGEON_ROOMS) {
        const wx = (c + 1) * DUNGEON_ROOM_W;
        const wy = r * DUNGEON_ROOM_H + Math.floor(DUNGEON_ROOM_H / 2) - 1;
        const tilesOut: number[] = [];
        for (let dy = 0; dy < DUNGEON_DOOR_SPAN; dy++) {
          for (let dx = 0; dx < 2; dx++) {
            const tx = wx - 1 + dx;
            const ty = wy + dy;
            tiles[ty * DUNGEON_W + tx] = Tile.Door;
            tilesOut.push(ty * DUNGEON_W + tx);
          }
        }
        doors.push({
          id: id++,
          roomA,
          roomB: roomA + 1,
          tiles: tilesOut,
          x: (wx - 1) * TILE_SIZE,
          y: wy * TILE_SIZE,
          w: 2 * TILE_SIZE,
          h: DUNGEON_DOOR_SPAN * TILE_SIZE,
        });
      }
      // South neighbour.
      if (r + 1 < DUNGEON_ROOMS) {
        const wy = (r + 1) * DUNGEON_ROOM_H;
        const wx = c * DUNGEON_ROOM_W + Math.floor(DUNGEON_ROOM_W / 2) - 1;
        const tilesOut: number[] = [];
        for (let dx = 0; dx < DUNGEON_DOOR_SPAN; dx++) {
          for (let dy = 0; dy < 2; dy++) {
            const tx = wx + dx;
            const ty = wy - 1 + dy;
            tiles[ty * DUNGEON_W + tx] = Tile.Door;
            tilesOut.push(ty * DUNGEON_W + tx);
          }
        }
        doors.push({
          id: id++,
          roomA,
          roomB: roomA + DUNGEON_ROOMS,
          tiles: tilesOut,
          x: wx * TILE_SIZE,
          y: (wy - 1) * TILE_SIZE,
          w: DUNGEON_DOOR_SPAN * TILE_SIZE,
          h: 2 * TILE_SIZE,
        });
      }
    }
  }
  return doors;
}

function buildProps(rooms: DungeonRoom[], rng: Rng): { props: PropDef[]; roomProps: number[][] } {
  const props: PropDef[] = [];
  const roomProps: number[][] = rooms.map(() => []);
  let id = 1;
  const add = (room: DungeonRoom, p: PropDef): void => {
    props.push(p);
    (roomProps[room.id] as number[]).push(p.id);
  };
  for (const room of rooms) {
    // Two torches on the top wall, one on the bottom wall.
    add(room, prop(id++, 'torch', room.x + 3, room.y, 1, 1, false));
    add(room, prop(id++, 'torch', room.x + room.w - 4, room.y, 1, 1, false));
    add(room, prop(id++, 'torch', room.x + Math.floor(room.w / 2), room.y + room.h - 1, 1, 1, false));

    if (room.type === 'combat' || room.type === 'gauntlet') {
      add(room, prop(id++, 'crate', room.x + 5, room.y + 5, 1, 1, true, 25));
      add(room, prop(id++, 'crate', room.x + room.w - 6, room.y + 6, 1, 1, true, 25));
      add(room, prop(id++, 'barrel', room.x + room.w - 7, room.y + room.h - 7, 1, 1, true, 30));
      add(room, prop(id++, 'pillar', room.x + 15, room.y + 11, 2, 2, true, 80));
    } else if (room.type === 'treasure') {
      add(room, prop(id++, 'chest', room.x + Math.floor(room.w / 2) - 1, room.y + Math.floor(room.h / 2), 1, 1, false));
    } else if (room.type === 'shrine') {
      add(room, prop(id++, 'shrine', room.x + Math.floor(room.w / 2) - 1, room.y + Math.floor(room.h / 2), 1, 1, false));
    } else if (room.type === 'boss') {
      for (const [dx, dy] of [[6, 6], [room.w - 8, 6], [6, room.h - 8], [room.w - 8, room.h - 8]] as [number, number][]) {
        add(room, prop(id++, 'pillar', room.x + dx, room.y + dy, 2, 2, false, 80));
      }
    }
    // Small deterministic flavour crates in the start camp.
    if (room.type === 'start') {
      add(room, prop(id++, 'crate', room.x + 5, room.y + room.h - 7, 1, 1, true, 25));
      add(room, prop(id++, 'barrel', room.x + room.w - 6, room.y + 5, 1, 1, true, 30));
    }
    void rng;
  }
  return { props, roomProps };
}

/**
 * Deterministic floor: same seed -> identical tiles, props, rooms and doors on
 * the server, every client and the bots.
 */
export function buildDungeon(seed: number, floor = 1): DungeonFloor {
  const rng = new Rng(seed >>> 0);
  const themeIndex = Math.floor(rng.float() * DUNGEON_THEMES.length) % DUNGEON_THEMES.length;
  const theme = DUNGEON_THEMES[themeIndex] as DungeonTheme;
  const { rooms, start, boss } = buildRooms(rng, theme);
  const tiles = new Uint8Array(DUNGEON_W * DUNGEON_H);
  tiles.fill(Tile.Wall);
  carveRooms(tiles, rooms);
  const doors = buildDoors(tiles);
  const { props, roomProps } = buildProps(rooms, rng);
  const startRoom = rooms[start] as DungeonRoom;
  const playerSpawns: Vec2[] = [
    { x: (startRoom.x + 14) * TILE_SIZE, y: (startRoom.y + 11) * TILE_SIZE },
    { x: (startRoom.x + 17) * TILE_SIZE, y: (startRoom.y + 11) * TILE_SIZE },
    { x: (startRoom.x + 14) * TILE_SIZE, y: (startRoom.y + 13) * TILE_SIZE },
    { x: (startRoom.x + 17) * TILE_SIZE, y: (startRoom.y + 13) * TILE_SIZE },
  ];
  return {
    id: 'dungeon',
    name: `${theme.toUpperCase()} DEPTHS`,
    seed,
    floor,
    theme,
    themeName: theme === 'keep' ? 'STONE KEEP' : theme === 'ember' ? 'EMBER DEPTHS' : 'FROZEN VAULT',
    themeIndex,
    width: DUNGEON_W,
    height: DUNGEON_H,
    tileSize: TILE_SIZE,
    tiles,
    props,
    spawns: playerSpawns,
    rooms,
    doors,
    startRoom: start,
    bossRoom: boss,
    roomProps,
  };
}

export function roomAt(floor: DungeonFloor, x: number, y: number): DungeonRoom | null {
  const tx = Math.floor(x / TILE_SIZE);
  const ty = Math.floor(y / TILE_SIZE);
  for (const room of floor.rooms) {
    if (tx >= room.x && tx < room.x + room.w && ty >= room.y && ty < room.y + room.h) return room;
  }
  return null;
}

export function roomCenterPx(room: DungeonRoom): Vec2 {
  return roomCenter(room);
}
