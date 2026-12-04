import {
  DUCK_HP,
  DUCK_RESPAWN_TIME,
  FAUNA_BUMP_COOLDOWN,
  FAUNA_DAMAGE,
  Tile,
  buildPark,
  buildParkFauna,
  damageDuck,
  duckAlive,
  faunaPoseAt,
  isSolidTile,
  makeDuckStates,
  resetDuckStates,
} from '@shared';

const map = buildPark();
const fauna = buildParkFauna(map);

function tileAt(x: number, y: number): number {
  const tx = Math.floor(x / map.tileSize);
  const ty = Math.floor(y / map.tileSize);
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return Tile.Wall;
  return map.tiles[ty * map.width + tx] ?? Tile.Wall;
}

/** Sample one full loop/ping-pong cycle at a fine step. */
function samplePath(index: number): { x: number; y: number }[] {
  const path = fauna[index]!;
  let length = 0;
  const segments = path.mode === 'loop' ? path.points.length : path.points.length - 1;
  for (let i = 0; i < segments; i++) {
    const a = path.points[i]!;
    const b = path.points[(i + 1) % path.points.length]!;
    length += Math.hypot(b.x - a.x, b.y - a.y);
  }
  const cycle = path.mode === 'loop' ? length : length * 2;
  const out: { x: number; y: number }[] = [];
  for (let t = 0; t <= cycle / path.speed; t += 0.05) {
    out.push(faunaPoseAt(path, t));
  }
  return out;
}

describe('park ducks', () => {
  it('puts ducks only on the park map', () => {
    expect(fauna).toHaveLength(9);
    expect(new Set(fauna.map((f) => f.id)).size).toBe(fauna.length);
    expect(fauna.filter((f) => f.kind === 'paddle')).toHaveLength(6);
    expect(fauna.filter((f) => f.kind === 'waddle')).toHaveLength(3);
    expect(buildParkFauna({ ...map, id: 'foundry' })).toHaveLength(0);
  });

  it('keeps paddlers in the water and waddlers on walkable ground', () => {
    fauna.forEach((path, i) => {
      for (const pose of samplePath(i)) {
        const tile = tileAt(pose.x, pose.y);
        if (path.kind === 'paddle') {
          expect(tile, `duck ${path.id} left the pond at ${pose.x},${pose.y}`).toBe(Tile.Chasm);
        } else {
          expect(isSolidTile(tile), `duck ${path.id} walked into a wall`).toBe(false);
          expect(tile, `duck ${path.id} walked into water`).not.toBe(Tile.Chasm);
        }
      }
    });
  });

  it('turns around at the end of a boardwalk', () => {
    const bridge = fauna[6]!;
    // Half a cycle later the duck is heading back the other way.
    const halfCycle = 112 / bridge.speed;
    expect(Math.sign(faunaPoseAt(bridge, 0).vy)).not.toBe(
      Math.sign(faunaPoseAt(bridge, halfCycle).vy),
    );
  });

  it('can be shot down and comes back on its own path', () => {
    const states = makeDuckStates(fauna);
    expect(states).toHaveLength(fauna.length);
    const duck = states[0]!;
    expect(duckAlive(duck, 0)).toBe(true);

    // Chip damage keeps it flying.
    expect(damageDuck(duck, DUCK_HP - 1, 0)).toBe(false);
    expect(duckAlive(duck, 0)).toBe(true);

    // The killing blow downs it for the full timer, and further hits are wasted.
    expect(damageDuck(duck, 5, 1)).toBe(true);
    expect(duckAlive(duck, 1)).toBe(false);
    expect(damageDuck(duck, 5, 1.5)).toBe(false);
    expect(duckAlive(duck, 1 + DUCK_RESPAWN_TIME - 0.01)).toBe(false);

    // Back at full health, still on the deterministic path.
    expect(duckAlive(duck, 1 + DUCK_RESPAWN_TIME)).toBe(true);
    expect(duck.hp).toBe(DUCK_HP);
    expect(faunaPoseAt(fauna[0]!, 1 + DUCK_RESPAWN_TIME).x).toBeTypeOf('number');

    // A round reset revives everything immediately.
    damageDuck(duck, DUCK_HP, 20);
    resetDuckStates(states);
    expect(states.every((s) => s.hp === DUCK_HP && s.deadUntil === 0)).toBe(true);
  });

  it('has a real bump', () => {
    for (const path of fauna) {
      expect(path.damage).toBe(FAUNA_DAMAGE);
      expect(path.knockback).toBeGreaterThan(200);
      expect(path.radius).toBeGreaterThan(0);
    }
    expect(FAUNA_BUMP_COOLDOWN).toBeGreaterThan(0.5);
  });
});
