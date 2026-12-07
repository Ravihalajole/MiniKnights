import { describe, expect, it } from 'vitest';
import {
  DASH_IFRAMES,
  DASH_SPEED,
  DASH_TIME,
  PLAYER_DASH_DISTANCE,
  PLAYER_DASH_TIME,
  stepBody,
  makeBody,
  circleHitsGrid,
  raycastGrid,
  isSolidTile,
  Tile,
} from '@shared';

const alwaysFree = () => true;

describe('movement', () => {
  it('accelerates toward the requested direction', () => {
    const b = makeBody(100, 100);
    for (let i = 0; i < 10; i++) stepBody(b, { mx: 1, my: 0, dash: false }, 1 / 30, 150, alwaysFree);
    expect(b.x).toBeGreaterThan(110);
    expect(b.y).toBeCloseTo(100, 4);
  });

  it('dashes exactly 100 px and grants i-frames', () => {
    const b = makeBody(0, 0);
    const first = stepBody(b, { mx: 1, my: 0, dash: true }, 1 / 30, 150, alwaysFree);
    expect(first.dashStarted).toBe(true);
    expect(b.iframe).toBeGreaterThan(0);
    while (b.dashTime > 0) {
      stepBody(b, { mx: 0, my: 0, dash: false }, 1 / 30, 150, alwaysFree);
    }
    expect(b.x).toBeCloseTo(100, 1);
    expect(PLAYER_DASH_DISTANCE).toBe(100);
    expect(b.iframe).toBeLessThanOrEqual(DASH_IFRAMES);
  });

  it('dashes the same distance at any frame rate', () => {
    const travel = (dt: number): number => {
      const b = makeBody(0, 0);
      stepBody(b, { mx: 1, my: 0, dash: true }, dt, 150, alwaysFree);
      while (b.dashTime > 0) stepBody(b, { mx: 0, my: 0, dash: false }, dt, 150, alwaysFree);
      return b.x;
    };
    expect(travel(1 / 30)).toBeCloseTo(100, 1);
    expect(travel(1 / 60)).toBeCloseTo(100, 1);
    expect(travel(1 / 120)).toBeCloseTo(100, 1);
  });

  it('keeps a bounce-pad launch at the full dash length', () => {
    const b = makeBody(0, 0);
    b.dashTime = DASH_TIME;
    b.dashDirX = 1;
    b.dashDirY = 0;
    while (b.dashTime > 0) {
      stepBody(b, { mx: 0, my: 0, dash: false }, 1 / 30, 150, alwaysFree);
    }
    expect(b.x).toBeCloseTo(DASH_SPEED * DASH_TIME, 1);
  });

  it('stops at a wall instead of tunnelling', () => {
    const b = makeBody(20, 20);
    const canOccupy = (x: number) => x < 30;
    for (let i = 0; i < 60; i++) stepBody(b, { mx: 1, my: 0, dash: false }, 1 / 30, 150, canOccupy);
    expect(b.x).toBeLessThan(30);
  });

  it('does not start a dash while on cooldown', () => {
    const b = makeBody(0, 0);
    stepBody(b, { mx: 1, my: 0, dash: true }, 1 / 30, 150, alwaysFree);
    for (let i = 0; i < 10; i++) stepBody(b, { mx: 1, my: 0, dash: false }, 1 / 30, 150, alwaysFree);
    const second = stepBody(b, { mx: 0, my: 1, dash: true }, 1 / 30, 150, alwaysFree);
    expect(second.dashStarted).toBe(false);
  });
});

describe('collision', () => {
  it('detects a circle inside a wall tile', () => {
    const solid = (tx: number, ty: number) => tx === 2 && ty === 1;
    expect(circleHitsGrid(80, 48, 8, 10, 10, 32, solid)).toBe(true);
    expect(circleHitsGrid(48, 48, 8, 10, 10, 32, solid)).toBe(false);
  });

  it('raycasts to the first wall with a normal', () => {
    const solid = (tx: number) => tx >= 3;
    const hit = raycastGrid(0, 16, 200, 16, 32, solid);
    expect(hit.hit).toBe(true);
    expect(hit.nx).toBe(-1);
    expect(hit.x).toBeCloseTo(96, 0);
  });

  it('treats walls as solid and lava as walkable', () => {
    expect(isSolidTile(Tile.Wall)).toBe(true);
    expect(isSolidTile(Tile.Lava)).toBe(false);
  });

  describe('one-tile gaps', () => {
    // A horizontal wall with a single 32 px doorway at column 5. The body only
    // fits while its 11 px centre is inside a 10 px window, which a thumbstick
    // rarely lands on exactly.
    const w = 12;
    const h = 12;
    const tiles = new Uint8Array(w * h);
    for (let x = 0; x < w; x++) tiles[5 * w + x] = Tile.Wall;
    tiles[5 * w + 5] = Tile.Floor;
    const solid = (tx: number, ty: number): boolean => {
      if (tx < 0 || ty < 0 || tx >= w || ty >= h) return true;
      return tiles[ty * w + tx] === Tile.Wall;
    };
    const can = (x: number, y: number): boolean =>
      !circleHitsGrid(x, y, 11, w, h, 32, solid);
    const walk = (x: number, y: number, mx: number, my: number): { x: number; y: number } => {
      const b = makeBody(x, y);
      for (let i = 0; i < 90; i++) stepBody(b, { mx, my, dash: false }, 1 / 30, 150, can);
      return { x: b.x, y: b.y };
    };

    it('pulls a near-centred diagonal push into the doorway', () => {
      // 20 px left of centre, pressing mostly north.
      const end = walk(156, 256, 0.5, -0.866);
      expect(end.y).toBeLessThan(160);
    });

    it('unwedges a body already caught on the doorway corner', () => {
      // Exactly the state that used to freeze: both axes blocked, body just
      // inside the gap but 1.5 px past the 10 px fitting window.
      const end = walk(182.5, 200, 0.2, -0.98);
      expect(end.y).toBeLessThan(160);
    });

    it('does not magnetise a body running along a solid wall', () => {
      const b = makeBody(64, 240);
      for (let i = 0; i < 60; i++) stepBody(b, { mx: 1, my: 0.12, dash: false }, 1 / 30, 150, can);
      expect(b.x).toBeGreaterThan(250);
    });
  });
});
