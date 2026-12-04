import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({ default: {} }));

import { ARENA_IDS, buildArena } from '@shared';
import { drawMapPreview, mapTraits } from '../src/game/mapPreview';

class FakeGraphics {
  rects = 0;
  circles = 0;
  fillStyle(): void {}
  fillRect(): void {
    this.rects++;
  }
  fillCircle(): void {
    this.circles++;
  }
  lineStyle(): void {}
  strokeRect(): void {}
}

function fakeScene(): { scene: Parameters<typeof drawMapPreview>[0]; graphics: FakeGraphics } {
  const graphics = new FakeGraphics();
  const scene = {
    add: {
      graphics: () => graphics,
    },
  } as unknown as Parameters<typeof drawMapPreview>[0];
  return { scene, graphics };
}

describe('arena map previews', () => {
  it('draws every arena grid and its props', () => {
    for (const id of ARENA_IDS) {
      const map = buildArena(id);
      const { scene, graphics } = fakeScene();
      drawMapPreview(scene, map, 0, 0, 480, 360);
      expect(graphics.rects).toBeGreaterThan(map.width * map.height);
      expect(graphics.circles).toBe(map.props.length);
    }
  });

  it('summarises the hazards each arena actually contains', () => {
    expect(mapTraits(buildArena('foundry'))).toContain('LAVA');
    expect(mapTraits(buildArena('foundry'))).toContain('SPIKES');
    expect(mapTraits(buildArena('ruins'))).toContain('WATER');
    expect(mapTraits(buildArena('park'))).toContain('WATER');
    expect(mapTraits(buildArena('park'))).toContain('PADS');
    expect(mapTraits(buildArena('park'))).toContain('DUCKS 7');
  });
});
