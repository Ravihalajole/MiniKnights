import { ENT, PVP_INTERP_DELAY_MS, makeEnt } from '@shared';
import { Interpolator } from '../src/net/Interpolator';

function player(id: number, x: number, y: number, aim = 0): ReturnType<typeof makeEnt> {
  return makeEnt(id, ENT.Player, x, y, 0, 0, aim, 100, 100, 0, 0, 0);
}

describe('Interpolator', () => {
  it('renders remote entities in the past and lerps between frames', () => {
    const it = new Interpolator();
    it.push({ tick: 1, time: 1000, ents: [player(2, 100, 100)] });
    it.push({ tick: 2, time: 1066, ents: [player(2, 166, 100)] });
    const mid = it.sample(1000 + 66 + 100, 100);
    const e = mid.get(2)!;
    expect(e[2]).toBeCloseTo(166, 5);
    const early = it.sample(1000 + 100, 100);
    expect(early.get(2)![2]).toBeCloseTo(100, 5);
    const half = it.sample(1000 + 100 + 33, 100);
    expect(half.get(2)![2]).toBeGreaterThan(100);
    expect(half.get(2)![2]).toBeLessThan(166);
  });

  it('supports the shorter 30 Hz PvP delay', () => {
    const it = new Interpolator();
    it.push({ tick: 1, time: 1000, ents: [player(2, 100, 100)] });
    it.push({ tick: 2, time: 1033, ents: [player(2, 133, 100)] });
    // 66 ms behind server time 1082 lands halfway between the two frames.
    const e = it.sample(1082, 66).get(2)!;
    expect(e[2]).toBeCloseTo(116, 5);
  });

  it('always has a future frame at the PvP delay, so players never hold still', () => {
    const it = new Interpolator();
    const step = 1000 / 30;
    let t = 1000;
    for (let i = 0; i < 10; i++) {
      // Every frame arrives 3 ms after the server stamped it.
      it.push({ tick: i, time: t, ents: [player(2, i * 33, 0)] }, t + 3);
      t += step;
    }
    const serverNow = t;
    const delay = it.delayFor(PVP_INTERP_DELAY_MS);
    expect(delay).toBe(PVP_INTERP_DELAY_MS);
    // The render time is strictly behind the newest frame, which is what stops
    // a player from being held at its last known spot between packets.
    expect(serverNow - delay).toBeLessThan(t - step);
    expect(serverNow - delay).toBeGreaterThan(t - step * 3);
  });

  it('interpolates aim across the ±π seam', () => {
    const it = new Interpolator();
    it.push({ tick: 1, time: 1000, ents: [player(2, 0, 0, 3.1)] });
    it.push({ tick: 2, time: 1100, ents: [player(2, 0, 0, -3.1)] });
    const e = it.sample(1000 + 50 + 100, 100).get(2)!;
    const wrapped = Math.abs(e[6]) > 3.13;
    expect(wrapped).toBe(true);
  });

  it('extrapolates non-player bodies at most 90 ms when snapshots starve', () => {
    const it = new Interpolator();
    const ent = makeEnt(2, ENT.Bullet, 0, 0, 100, 0, 0, 100, 100, 0, 0, 0);
    it.push({ tick: 1, time: 1000, ents: [ent] });
    it.push({ tick: 2, time: 1100, ents: [makeEnt(2, ENT.Bullet, 100, 0, 100, 0, 0, 100, 100, 0, 0, 0)] });
    const far = it.sample(1000 + 1000 + 100, 100).get(2)!;
    expect(far[2]).toBeCloseTo(100 + 100 * 0.09, 3);
  });

  it('holds a player at its last known position instead of snapping back', () => {
    const it = new Interpolator();
    it.push({ tick: 1, time: 1000, ents: [player(2, 100, 100)] });
    it.push({ tick: 2, time: 1100, ents: [player(2, 140, 100)] });
    const far = it.sample(1000 + 1000 + 100, 100).get(2)!;
    expect(far[2]).toBe(140);
  });

  it('grows the buffer when snapshots arrive in a late burst', () => {
    const it = new Interpolator();
    // Three frames are held up for 100 ms, then arrive almost together.
    it.push({ tick: 1, time: 1000, ents: [player(2, 0, 0)] }, 1000, 1000);
    it.push({ tick: 2, time: 1033, ents: [player(2, 33, 0)] }, 1033, 1100);
    it.push({ tick: 3, time: 1066, ents: [player(2, 66, 0)] }, 1066, 1101);
    const base = it.delayFor(66);
    expect(base).toBeGreaterThan(66);
    expect(base).toBeLessThanOrEqual(160);
  });

  it('returns the only sample when the buffer is cold', () => {
    const it = new Interpolator();
    it.push({ tick: 1, time: 5000, ents: [player(2, 42, 43)] });
    const e = it.sample(4000).get(2)!;
    expect(e[2]).toBe(42);
    expect(e[3]).toBe(43);
  });

  it('drops entities that vanished from the newer frame', () => {
    const it = new Interpolator();
    it.push({ tick: 1, time: 1000, ents: [player(2, 10, 10), player(3, 20, 20)] });
    it.push({ tick: 2, time: 1066, ents: [player(2, 20, 10)] });
    const out = it.sample(1000 + 66 + 100, 100);
    expect(out.has(3)).toBe(false);
    expect(out.has(2)).toBe(true);
  });
});
