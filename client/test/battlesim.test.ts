import { describe, expect, it, vi } from 'vitest';
import {
  TILE_SIZE,
  Tile,
  buildArena,
  makeMapCollision,
  raycastGrid,
  type MapDef,
} from '@shared';

vi.mock('phaser', () => {
  class Vector2 {
    constructor(
      public x: number,
      public y: number,
    ) {}
  }
  return {
    default: {
      Math: {
        Vector2,
        Clamp: (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v)),
      },
      BlendModes: { NORMAL: 0, ADD: 1 },
    },
  };
});

// The view needs textures and a renderer; combat does not.
vi.mock('../src/game/PlayerView', () => ({
  PlayerView: class {
    update(): void {}
    flash(): void {}
    setVisible(): void {}
    setWeapon(): void {}
    destroy(): void {}
  },
}));

import { BR_HP_SCALE, BattleRoyale } from '../src/game/BattleRoyale';
import { BotBrain } from '../src/game/BotBrain';
import { Player, type PlayerHooks } from '../src/game/Player';
import { Projectiles } from '../src/game/Projectiles';
import type { World } from '../src/game/World';

/** Deterministic RNG so a failure is reproducible. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Any method call returns the sprite, as Phaser's GameObject API does. */
function fakeGo(): Record<string, unknown> {
  const go: Record<string, unknown> = {};
  for (const key of [
    'setPosition',
    'setScale',
    'setVisible',
    'setDepth',
    'setTexture',
    'setTint',
    'setRotation',
    'setAlpha',
    'setBlendMode',
    'setOrigin',
    'setStrokeStyle',
    'setColor',
    'destroy',
  ]) {
    go[key] = () => go;
  }
  go.rotation = 0;
  return go;
}

function fakeScene(): never {
  const views = new Map<string, { contains: () => boolean }>();
  const scene = {
    add: {
      image: () => fakeGo(),
      sprite: () => fakeGo(),
      text: () => fakeGo(),
      graphics: () => fakeGo(),
      rectangle: () => fakeGo(),
    },
    cameras: { main: { worldView: { contains: () => false } } },
    time: { delayedCall: (_ms: number, cb: () => void) => cb() },
  };
  void views;
  return scene as unknown as never;
}

const noopJuice = {
  dust: () => {},
  damageNumber: () => {},
  burst: () => {},
  ring: () => {},
  hitStop: () => {},
  flash: () => {},
  afterimage: () => {},
  shake: () => {},
} as never;

const noopHooks: PlayerHooks = {
  onShot: () => {},
  onLaser: () => {},
  onDash: () => {},
  onDamage: () => {},
  onDeath: () => {},
  onRespawn: () => {},
  onSwap: () => {},
  onReload: () => {},
};

function fakeWorld(map: MapDef): World {
  const collision = makeMapCollision(map);
  const props = {
    hitTest: () => null,
    hitTestLine: () => [],
    nearest: () => null,
    damage: () => {},
    explode: () => {},
    radarDots: [],
  };
  const world = {
    map,
    props,
    isSolidTile: collision.isSolidTile,
    isSolidAt: collision.isSolidAt,
    canOccupy: collision.canOccupy,
    tileAtWorld: (x: number, y: number): number => {
      const tx = Math.floor(x / TILE_SIZE);
      const ty = Math.floor(y / TILE_SIZE);
      if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return Tile.Wall;
      return map.tiles[ty * map.width + tx] ?? Tile.Wall;
    },
    raycast: (x0: number, y0: number, x1: number, y1: number) =>
      raycastGrid(x0, y0, x1, y1, TILE_SIZE, collision.isSolidTile),
    duckAt: () => null,
    damageDuck: () => {},
  };
  return world as unknown as World;
}

interface MatchOutcome {
  result: string;
  seconds: number;
  /** When the opening countdown ended and the fight actually began. */
  countdown: number;
  eliminations: number;
  battle: BattleRoyale;
}

/** Drives one full match with every knight (human included) on a real brain. */
function simulate(arenaId: 'foundry' | 'ruins' | 'park', seed: number): MatchOutcome {
  const map = buildArena(arenaId);
  const world = fakeWorld(map);
  const scene = fakeScene();
  const rng = mulberry32(seed);
  const projectiles = new Projectiles(scene, noopJuice, {
    explode: () => {},
    grapple: () => {},
    onPlayerHit: (targetId, killed, ownerId) => battle.notePlayerHit(targetId, killed, ownerId),
  });

  // Hooks are per-owner, so the human fires real bullets too.
  const hooksFor = (id: number): PlayerHooks => ({
    ...noopHooks,
    onShot: (def, x, y, angles) => projectiles.fire(def, x, y, angles, id),
    onLaser: (def, x, y, angle) =>
      projectiles.laser(def, x, y, angle, world, world.props, battle.targets(), id),
  });

  const spawn = map.spawns[0]!;
  const human = new Player(
    scene,
    spawn.x,
    spawn.y,
    hooksFor(1),
    noopJuice,
    0,
    0,
    { id: 1, respawns: false, feedback: false, hpScale: BR_HP_SCALE },
  );
  const battle = new BattleRoyale({
    scene,
    world,
    juice: noopJuice,
    projectiles,
    player: human,
    rng,
  });

  // The scene, not BattleRoyale, steps the human; drive that avatar with a
  // brain of its own so the lobby is not shooting a standing target.
  const humanBrain = new BotBrain(world, human, { id: 1, rng });

  const dt = 1 / 30;
  let t = 0;
  let countdown = 0;
  let eliminations = 0;
  let lastAlive = battle.aliveCount;
  const seenDead = new Set<number>();
  for (let i = 0; i < 30 * 150 && battle.result === 'playing'; i++) {
    t += dt;
    battle.update(dt, t * 1000);
    if (!battle.started) continue;
    if (countdown === 0) countdown = t;
    human.update(dt, humanBrain.update(dt, t * 1000, battle.targets()), world.canOccupy, scene);
    projectiles.update(dt, world, world.props, battle.targets());
    battle.checkDeaths();
    if (battle.aliveCount < lastAlive) {
      lastAlive = battle.aliveCount;
      for (const c of battle.contenders) {
        if (c.alive || seenDead.has(c.id)) continue;
        seenDead.add(c.id);
        eliminations++;
      }
    }
  }
  return { result: battle.result, seconds: t, countdown, eliminations, battle };
}

describe('solo battle royale, end to end', () => {
  it.each(['foundry', 'ruins', 'park'] as const)(
    'runs a real match on %s until one side is decided',
    (arenaId) => {
      const { battle, result, seconds, countdown, eliminations } = simulate(arenaId, 0xb47b1e);

      // The lobby holds for three seconds before anyone may move or shoot.
      expect(countdown).toBeCloseTo(3, 1);
      expect(result).not.toBe('playing');
      expect(eliminations).toBeGreaterThan(0);

      // Every fallen knight has a distinct placement; the winner holds #1.
      const placed = battle.contenders.filter((c) => !c.alive).map((c) => c.place);
      expect(new Set(placed).size).toBe(placed.length);
      for (const place of placed) expect(place).toBeGreaterThanOrEqual(1);
      if (result === 'victory') {
        expect(battle.human.alive).toBe(true);
        expect(battle.human.place).toBe(1);
        expect(battle.aliveCount).toBe(1);
      } else {
        expect(battle.human.alive).toBe(false);
        expect(battle.placement).toBe(battle.human.place);
        expect(battle.human.place).toBeGreaterThan(1);
      }

      expect(battle.total).toBe(8);
      // No spawn advantage: every knight starts on the same Rusty Pistol.
      for (const c of battle.contenders) {
        expect(c.player.slots[0].id).toBe('pistol');
      }
      // A real fight has to take real time; raw PvP HP ended it in ~10 s.
      expect(seconds).toBeGreaterThan(15);
      battle.destroy();
    },
    30_000,
  );
});
