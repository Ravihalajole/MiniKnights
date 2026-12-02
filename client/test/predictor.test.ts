import { BTN, DT, ENT, buildFoundry, makeEnt, skillStats } from '@shared';
import { Predictor } from '../src/net/Predictor';

const map = buildFoundry();
const spawn = map.spawns[0]!;
const speed = skillStats(0).speed;

function makePredictor(): Predictor {
  return new Predictor(map, spawn.x, spawn.y, speed);
}

describe('Predictor', () => {
  it('moves immediately on the fixed tick without waiting for a snapshot', () => {
    const p = makePredictor();
    const x0 = p.body.x;
    for (let i = 1; i <= 5; i++) p.apply({ seq: i, mx: 1, my: 0, btn: 0 });
    expect(p.body.x).toBeGreaterThan(x0 + 20);
    expect(p.body.vx).toBeGreaterThan(0);
  });

  it('snaps to the authoritative position and replays unacked input only', () => {
    const p = makePredictor();
    for (let i = 1; i <= 6; i++) p.apply({ seq: i, mx: 1, my: 0, btn: 0 });
    const serverX = p.body.x + 4;
    p.reconcile(serverX, spawn.y, 0, 0, 3, 0, false, true);
    // Three commands (4, 5, 6) were replayed from the authoritative position.
    expect(p.body.x).toBeGreaterThan(serverX);
    expect(p.body.x).toBeLessThan(serverX + speed * DT * 3 + 1);
  });

  it('freezes prediction while dead and resumes on respawn', () => {
    const p = makePredictor();
    p.reconcile(spawn.x, spawn.y, 0, 0, 0, 0, false, false);
    const x0 = p.body.x;
    for (let i = 1; i <= 5; i++) p.apply({ seq: i, mx: 1, my: 0, btn: 0 });
    expect(p.body.x).toBe(x0);
    p.reconcile(spawn.x + 64, spawn.y, 0, 0, 0, 0, false, true);
    p.apply({ seq: 6, mx: 1, my: 0, btn: 0 });
    expect(p.body.x).toBeGreaterThan(spawn.x + 64);
  });

  it('keeps the dash cooldown from the server', () => {
    const p = makePredictor();
    p.reconcile(spawn.x, spawn.y, 0, 0, 0, 1.2, false, true);
    expect(p.body.dashCd).toBeCloseTo(1.2, 3);
    const blocked = p.body.x;
    p.apply({ seq: 1, mx: 1, my: 0, btn: BTN.DASH });
    expect(p.body.x - blocked).toBeLessThan(10);

    p.reconcile(spawn.x, spawn.y, 0, 0, 0, 0, false, true);
    const x0 = p.body.x;
    p.apply({ seq: 2, mx: 1, my: 0, btn: BTN.DASH });
    expect(p.body.x - x0).toBeGreaterThan(20);
    expect(p.isDashing).toBe(true);
  });

  it('never predicts through the arena walls', () => {
    const p = new Predictor(map, 80, 80, speed);
    for (let i = 1; i <= 200; i++) p.apply({ seq: i, mx: -1, my: -1, btn: 0 });
    expect(p.body.x).toBeGreaterThan(0);
    expect(p.body.y).toBeGreaterThan(0);
    expect(p.collision.canOccupy(p.body.x, p.body.y)).toBe(true);
  });

  it('produces player entities of the wire shape', () => {
    const e = makeEnt(1, ENT.Player, spawn.x, spawn.y, 0, 0, 0, 100, 100, 0, 0, 0);
    expect(e).toHaveLength(12);
    expect(e[1]).toBe(ENT.Player);
  });
});
