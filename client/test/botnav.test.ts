import { describe, expect, it } from 'vitest';
import { findPath, nearestOpenTile, type NavGrid } from '../src/game/botnav';

function grid(width: number, height: number, blocked: (tx: number, ty: number) => boolean): NavGrid {
  return { width, height, tileSize: 32, blocked };
}

/** 10×10 room with a wall down the middle and one gap at ty = 5. */
function walled(): NavGrid {
  return grid(10, 10, (tx, ty) => ty === 0 || ty === 9 || tx === 0 || tx === 9 || (tx === 5 && ty !== 5));
}

function center(tile: number): number {
  return tile * 32 + 16;
}

describe('battle-royale bot pathfinding', () => {
  it('routes through the only doorway instead of walking into the wall', () => {
    const path = findPath(walled(), center(2), center(2), center(8), center(2));
    expect(path.length).toBeGreaterThan(0);
    for (const p of path) {
      const tx = Math.floor(p.x / 32);
      const ty = Math.floor(p.y / 32);
      expect(walled().blocked(tx, ty), `blocked tile ${tx},${ty}`).toBe(false);
    }
    // The path has to dip to the gap row at some point.
    expect(path.some((p) => Math.floor(p.y / 32) === 5)).toBe(true);
  });

  it('stops at the reachable tile closest to an unreachable target', () => {
    // Sealed 3×3 box: the goal tile is open but cannot be entered.
    const g = grid(12, 12, (tx, ty) => {
      if (tx === 0 || ty === 0 || tx === 11 || ty === 11) return true;
      const inBox = tx >= 5 && tx <= 7 && ty >= 5 && ty <= 7;
      const isCenter = tx === 6 && ty === 6;
      return inBox && !isCenter;
    });
    const path = findPath(g, center(2), center(2), center(6), center(6));
    expect(path.length).toBeGreaterThan(0);
    const end = path[path.length - 1]!;
    expect(Math.floor(end.x / 32)).toBeLessThan(5);
  });

  it('finds the nearest open tile when a body is wedged in a wall', () => {
    const open = nearestOpenTile(walled(), 5, 3);
    expect(open).not.toBeNull();
    expect(walled().blocked(open!.tx, open!.ty)).toBe(false);
    expect(Math.hypot(open!.tx - 5, open!.ty - 3)).toBeLessThanOrEqual(3);
  });

  it('returns the goal when already standing on it', () => {
    const path = findPath(walled(), center(3), center(3), center(3), center(3));
    expect(path).toHaveLength(1);
    expect(path[0]!.x).toBeCloseTo(center(3), 3);
  });
});
