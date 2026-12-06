import { ENT, makeEnt } from '@shared';
import { leadOwnBullets } from '../src/net/bulletLead';

function bullet(id: number, x: number, y: number, vx: number, vy: number, owner: number) {
  return makeEnt(id, ENT.Bullet, x, y, vx, vy, Math.atan2(vy, vx), 0, 0, 0, 0, owner);
}

describe('own bullet lead', () => {
  it('moves your bullets along their velocity by the render delay', () => {
    const ents = new Map([[7, bullet(7, 100, 100, 600, 300, 1)]]);
    leadOwnBullets(ents, 1, 83);
    const e = ents.get(7)!;
    expect(e[2]).toBeCloseTo(100 + 600 * 0.083, 5);
    expect(e[3]).toBeCloseTo(100 + 300 * 0.083, 5);
  });

  it('leaves another player’s bullets where the snapshot put them', () => {
    const ents = new Map([[7, bullet(7, 100, 100, 600, 0, 2)]]);
    leadOwnBullets(ents, 1, 83);
    expect(ents.get(7)![2]).toBe(100);
  });

  it('never touches players or props', () => {
    const ents = new Map([
      [1, makeEnt(1, ENT.Player, 50, 50, 600, 0, 0, 100, 100, 0, 0, 0)],
      [9, makeEnt(9, ENT.Crate, 80, 80, 0, 0, 0, 0, 0, 0, 0, 0)],
    ]);
    leadOwnBullets(ents, 1, 83);
    expect(ents.get(1)![2]).toBe(50);
    expect(ents.get(9)![2]).toBe(80);
  });

  it('sits still when the delayed clock is not behind', () => {
    const ents = new Map([[7, bullet(7, 100, 100, 600, 0, 1)]]);
    leadOwnBullets(ents, 1, 0);
    leadOwnBullets(ents, 1, -40);
    expect(ents.get(7)![2]).toBe(100);
  });

  it('caps the lead so a stalled clock cannot fling bullets', () => {
    const ents = new Map([[7, bullet(7, 0, 0, 1000, 0, 1)]]);
    leadOwnBullets(ents, 1, 10_000);
    expect(ents.get(7)![2]).toBeCloseTo(250, 5);
  });
});
