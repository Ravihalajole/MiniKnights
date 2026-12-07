import { describe, expect, it } from 'vitest';
import { Tile, WEAPONS, type BodyState } from '@shared';
import { BotBrain, type BotTarget } from '../src/game/BotBrain';
import type { Player } from '../src/game/Player';
import type { World } from '../src/game/World';

const TILE = 32;

/** Minimal stand-in for the parts of World the brain reads. */
class FakeWorld {
  readonly map = { width: 40, height: 30 };
  private walls = new Set<string>();
  private lava = new Set<string>();

  wall(tx: number, ty: number): void {
    this.walls.add(`${tx},${ty}`);
  }

  lavaAt(tx: number, ty: number): void {
    this.lava.add(`${tx},${ty}`);
  }

  isSolidTile = (tx: number, ty: number): boolean => this.walls.has(`${tx},${ty}`);

  tileAtWorld = (x: number, y: number): number => {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    if (this.lava.has(`${tx},${ty}`)) return Tile.Lava;
    if (this.walls.has(`${tx},${ty}`)) return Tile.Wall;
    return Tile.Floor;
  };

  canOccupy = (x: number, y: number): boolean => {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    return !this.walls.has(`${tx},${ty}`) && !this.lava.has(`${tx},${ty}`);
  };

  raycast = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
  ): { hit: boolean; t: number; x: number; y: number } => {
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      if (this.isSolidTile(Math.floor(x / TILE), Math.floor(y / TILE))) {
        return { hit: true, t, x, y };
      }
    }
    return { hit: false, t: 1, x: x1, y: y1 };
  };
}

function fakePlayer(x: number, y: number, id = 2): { target: BotTarget; body: BodyState } {
  const body = { x, y, vx: 0, vy: 0, dashCd: 0, dashTime: 0, iframe: 0 } as BodyState;
  const player = {
    body,
    dead: false,
    def: WEAPONS['pistol']!,
  } as unknown as Player;
  return { target: { id, player }, body };
}

function fakeBot(x: number, y: number): Player {
  return {
    body: { x, y, vx: 0, vy: 0, dashCd: 0, dashTime: 0, iframe: 0 } as BodyState,
    def: WEAPONS['pistol']!,
    dead: false,
  } as unknown as Player;
}

function run(
  brain: BotBrain,
  targets: BotTarget[],
  seconds: number,
): { fired: boolean; dashed: boolean; moves: { x: number; y: number }[] } {
  let fired = false;
  let dashed = false;
  const moves: { x: number; y: number }[] = [];
  const dt = 1 / 30;
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    const frame = brain.update(dt, i * dt * 1000, targets);
    if (frame.firing) fired = true;
    if (frame.dashPressed) dashed = true;
    moves.push({ x: frame.moveX, y: frame.moveY });
  }
  return { fired, dashed, moves };
}

describe('battle-royale bot brain', () => {
  it('acquires a visible target, moves and opens fire', () => {
    const world = new FakeWorld();
    const bot = fakeBot(100, 100);
    const brain = new BotBrain(world as unknown as World, bot, { id: 1, rng: () => 0.3 });
    const { target } = fakePlayer(300, 100);
    const result = run(brain, [target], 2);
    expect(result.fired).toBe(true);
    expect(result.moves.some((m) => Math.hypot(m.x, m.y) > 0.2)).toBe(true);
  });

  it('sees a wall and does not shoot through it', () => {
    const world = new FakeWorld();
    for (let ty = 0; ty < world.map.height; ty++) world.wall(8, ty);
    const bot = fakeBot(100, 100);
    const brain = new BotBrain(world as unknown as World, bot, { id: 1, rng: () => 0.3 });
    const { target } = fakePlayer(400, 100);
    const result = run(brain, [target], 2);
    expect(result.fired).toBe(false);
    // It should still try to route around the wall.
    expect(result.moves.some((m) => Math.hypot(m.x, m.y) > 0.2)).toBe(true);
  });

  it('backs away when a target is inside its preferred range', () => {
    const world = new FakeWorld();
    const bot = fakeBot(200, 200);
    const brain = new BotBrain(world as unknown as World, bot, { id: 1, rng: () => 0.3 });
    const { target } = fakePlayer(250, 200);
    const result = run(brain, [target], 1.2);
    const avgX = result.moves.slice(15).reduce((sum, m) => sum + m.x, 0) / (result.moves.length - 15);
    expect(avgX).toBeLessThan(0);
  });

  it('switches to the next living rival when its target dies', () => {
    const world = new FakeWorld();
    const bot = fakeBot(200, 200);
    const brain = new BotBrain(world as unknown as World, bot, { id: 1, rng: () => 0.3 });
    const first = fakePlayer(320, 200, 2);
    const second = fakePlayer(200, 340, 3);
    // Aim at the first for a moment, then kill it.
    brain.update(1 / 30, 0, [first.target, second.target]);
    first.target.player.dead = true;
    let angle = 0;
    for (let i = 0; i < 10; i++) {
      const frame = brain.update(1 / 30, i * 33, [first.target, second.target]);
      angle = frame.aimAngle;
    }
    const want = Math.atan2(second.body.y - 200, second.body.x - 200);
    expect(Math.abs(angle - want)).toBeLessThan(0.25);
  });

  it('dashes when a shot is coming in', () => {
    const world = new FakeWorld();
    const bot = fakeBot(200, 200);
    const brain = new BotBrain(world as unknown as World, bot, {
      id: 1,
      rng: () => 0,
      threatNear: () => true,
    });
    const { target } = fakePlayer(320, 200);
    const result = run(brain, [target], 1);
    expect(result.dashed).toBe(true);
  });

  it('does not sprint into lava', () => {
    const world = new FakeWorld();
    for (let ty = 6; ty < 12; ty++) world.lavaAt(7, ty);
    const bot = fakeBot(100, 200);
    const brain = new BotBrain(world as unknown as World, bot, { id: 1, rng: () => 0.3 });
    const { target } = fakePlayer(400, 200);
    // Run a while and check the brain never asks to step onto the lava tile
    // directly ahead of its body at that moment.
    for (let i = 0; i < 60; i++) {
      const frame = brain.update(1 / 30, i * 33, [target]);
      const px = bot.body.x + frame.moveX * 26;
      const py = bot.body.y + frame.moveY * 26;
      expect(world.tileAtWorld(px, py)).not.toBe(Tile.Lava);
    }
  });
});
