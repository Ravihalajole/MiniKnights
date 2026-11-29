import {
  DUNGEON_W,
  Tile,
  buildDungeon,
  lockRoom,
  makeDungeonCollision,
  roomAt,
  unlockRoom,
  validateDungeon,
} from '@shared';

describe('dungeon generation', () => {
  it('builds 200 seeds that pass every structural check', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const floor = buildDungeon(seed);
      const check = validateDungeon(floor);
      if (!check.ok) throw new Error(`seed ${seed}: ${check.errors.slice(0, 4).join(' | ')}`);
      expect(floor.rooms).toHaveLength(9);
      expect(floor.doors).toHaveLength(12);
      expect(floor.rooms[floor.startRoom]?.type).toBe('start');
      expect(floor.rooms[floor.bossRoom]?.type).toBe('boss');
    }
  });

  it('is deterministic for the same seed and differs across seeds', () => {
    const a = buildDungeon(424242);
    const b = buildDungeon(424242);
    expect(a.theme).toBe(b.theme);
    expect(Array.from(a.tiles)).toEqual(Array.from(b.tiles));
    expect(JSON.stringify(a.props)).toBe(JSON.stringify(b.props));
    expect(JSON.stringify(a.rooms)).toBe(JSON.stringify(b.rooms));
    expect(JSON.stringify(a.doors)).toBe(JSON.stringify(b.doors));

    // The 3×3 grid geometry is fixed; seeds vary the start, types, theme and props.
    const layouts = new Set<string>();
    for (let seed = 424242; seed < 424262; seed++) {
      const f = buildDungeon(seed);
      layouts.add(`${f.startRoom}:${f.bossRoom}:${f.rooms.map((r) => r.type).join(',')}:${f.theme}`);
    }
    expect(layouts.size).toBeGreaterThan(1);
  });

  it('places 3-tile-wide doors between adjacent rooms', () => {
    const floor = buildDungeon(7);
    for (const door of floor.doors) {
      expect(door.tiles).toHaveLength(6);
      const a = floor.rooms[door.roomA]!;
      const b = floor.rooms[door.roomB]!;
      expect(Math.abs(a.col - b.col) + Math.abs(a.row - b.row)).toBe(1);
      for (const idx of door.tiles) expect(floor.tiles[idx]).toBe(Tile.Door);
    }
  });

  it('seals a room while locked and reopens it after the wave', () => {
    const floor = buildDungeon(99);
    const collision = makeDungeonCollision(floor);
    const start = floor.rooms[floor.startRoom]!;
    const door = floor.doors.find((d) => d.roomA === start.id || d.roomB === start.id)!;
    const tile = door.tiles[0]!;
    const tx = tile % DUNGEON_W;
    const ty = Math.floor(tile / DUNGEON_W);
    expect(collision.isSolidTile(tx, ty)).toBe(false);

    const locked = lockRoom(floor, 0, start.id);
    collision.setLockedMask(locked);
    expect(collision.isSolidTile(tx, ty)).toBe(true);
    expect(collision.canOccupy((tx + 0.5) * 32, (ty + 0.5) * 32)).toBe(false);

    collision.setLockedMask(unlockRoom(floor, locked, start.id));
    expect(collision.isSolidTile(tx, ty)).toBe(false);
  });

  it('maps world points to rooms', () => {
    const floor = buildDungeon(5);
    for (const room of floor.rooms) {
      const px = (room.x + 8) * 32;
      const py = (room.y + 8) * 32;
      expect(roomAt(floor, px, py)?.id).toBe(room.id);
    }
    expect(roomAt(floor, -40, -40)).toBeNull();
  });
});
