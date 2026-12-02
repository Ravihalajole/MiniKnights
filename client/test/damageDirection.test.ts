import { describe, expect, it } from 'vitest';
import { incomingAngle } from '../src/net/damageDirection';

describe('incoming damage direction', () => {
  it('points from the player toward the shooter', () => {
    expect(incomingAngle(100, 50, 0, 50)).toBeCloseTo(0, 5);
    expect(incomingAngle(0, 100, 0, 0)).toBeCloseTo(Math.PI / 2, 5);
    expect(incomingAngle(-100, 0, 0, 0)).toBeCloseTo(Math.PI, 5);
  });

  it('ignores contact damage with no meaningful direction', () => {
    expect(incomingAngle(3, 4, 0, 0)).toBeNull();
    expect(incomingAngle(0, 0, 0, 0)).toBeNull();
  });
});
