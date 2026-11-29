import { describe, expect, it } from 'vitest';
import {
  DASH_IFRAMES,
  DASH_TIME,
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

  it('dashes ~150 px and grants i-frames', () => {
    const b = makeBody(0, 0);
    const ticks = Math.round(DASH_TIME * 30);
    const first = stepBody(b, { mx: 1, my: 0, dash: true }, 1 / 30, 150, alwaysFree);
    expect(first.dashStarted).toBe(true);
    expect(b.iframe).toBeGreaterThan(0);
    for (let i = 1; i < ticks; i++) stepBody(b, { mx: 1, my: 0, dash: false }, 1 / 30, 150, alwaysFree);
    expect(b.x).toBeGreaterThan(120);
    expect(b.x).toBeLessThan(170);
    expect(b.iframe).toBeLessThanOrEqual(DASH_IFRAMES);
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
});
