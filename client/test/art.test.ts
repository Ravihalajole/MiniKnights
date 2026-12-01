import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({ default: {} }));

import { generateAllTextures, requiredKeys } from '../src/art/textures';
import { KNIGHT_SHEET_KEY, KNIGHT_SIDE_KEY } from '../src/art/player/bitmap';
import { ensurePlayerLook, paintPlayerPreview, playerKey } from '../src/art/sprites';
import { DIRS, FRAMES, STATES } from '../src/art/sprites';
import { encodeLook } from '@shared';

/**
 * Minimal 2D context that records nothing and never throws. The art pass only
 * needs canvas calls to be accepted; pixel correctness is checked on device.
 */
class FakeGradient {
  addColorStop(): void {
    /* gradient stop */
  }
}

class FakeContext {
  globalAlpha = 1;
  fillStyle = '#000';
  strokeStyle = '#000';
  lineWidth = 1;
  lineCap = 'butt';
  lineJoin = 'miter';
  imageSmoothingEnabled = false;

  fillRect(): void {}
  clearRect(): void {}
  drawImage(): void {}
  beginPath(): void {}
  moveTo(): void {}
  lineTo(): void {}
  quadraticCurveTo(): void {}
  closePath(): void {}
  fill(): void {}
  stroke(): void {}
  arc(): void {}
  ellipse(): void {}
  save(): void {}
  restore(): void {}
  translate(): void {}
  scale(): void {}
  createLinearGradient(): FakeGradient {
    return new FakeGradient();
  }
  createRadialGradient(): FakeGradient {
    return new FakeGradient();
  }
  getImageData(_x: number, _y: number, w: number, h: number) {
    return { data: new Uint8ClampedArray(w * h * 4) };
  }
  putImageData(): void {}
}

class FakeTexture {
  private ctx = new FakeContext();
  getContext(): FakeContext {
    return this.ctx;
  }
  refresh(): void {}
}

function fakeScene() {
  // The knight sheet is a loaded image, not a forged canvas texture, so seed
  // the cache with it and hand back a stand-in source image.
  const keys = new Set<string>([KNIGHT_SHEET_KEY, KNIGHT_SIDE_KEY]);
  const sheet = {};
  return {
    textures: {
      exists: (key: string) => keys.has(key),
      remove: (key: string) => keys.delete(key),
      createCanvas: (key: string) => {
        keys.add(key);
        return new FakeTexture();
      },
      get: (key: string) =>
        key === KNIGHT_SHEET_KEY || key === KNIGHT_SIDE_KEY
          ? { getSourceImage: () => sheet }
          : undefined,
    },
    // Exposed for assertions.
    _keys: keys,
  };
}

describe('procedural art pass', () => {
  it('generates every audited texture without throwing', () => {
    const scene = fakeScene();
    const audit = generateAllTextures(scene as never);
    expect(audit.missing).toEqual([]);
    expect(audit.total).toBe(requiredKeys().length);
    expect(audit.total).toBeGreaterThan(140);
    for (const key of requiredKeys()) {
      expect(scene._keys.has(key), key).toBe(true);
    }
  });

  it('forges on-demand frames for a custom avatar look', () => {
    const scene = fakeScene();
    generateAllTextures(scene as never);
    const look = encodeLook({ color: 3, pattern: 2, hat: 4 });
    // The knight has no hat slot, so its effective key drops the hat bits.
    const knightLook = encodeLook({ color: 3, pattern: 2, hat: 0 });
    expect(scene._keys.has(playerKey('knight', 'down', 'idle', 0, knightLook))).toBe(false);

    ensurePlayerLook(scene as never, 'knight', look);
    for (const dir of DIRS) {
      for (const state of STATES) {
        for (let frame = 0; frame < FRAMES[state]; frame++) {
          expect(scene._keys.has(playerKey('knight', dir, state, frame, knightLook)), `${dir}/${state}/${frame}`).toBe(true);
        }
      }
    }
    // The default class set is untouched and still uses the historical key.
    expect(scene._keys.has(playerKey('knight', 'down', 'idle', 0))).toBe(true);

    const preview = paintPlayerPreview(scene as never, 'knight', look, 0);
    expect(scene._keys.has(preview)).toBe(true);
    expect(preview).toContain('pv_knight');
  });

  it('keeps the modern control glyphs in the audit', () => {
    const keys = requiredKeys();
    for (const key of ['icon_fire', 'icon_dash', 'icon_swap', 'icon_grab', 'icon_reload']) {
      expect(keys).toContain(key);
    }
    // The unused skill glyph is still forged so future classes can opt in.
    expect(keys).toContain('icon_skill');
  });
});
