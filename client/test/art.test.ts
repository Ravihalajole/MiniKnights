import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({ default: {} }));

import { generateAllTextures, requiredKeys } from '../src/art/textures';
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
  bezierCurveTo(): void {}
  strokeRect(): void {}
  closePath(): void {}
  clip(): void {}
  rotate(): void {}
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
  const keys = new Set<string>();
  return {
    textures: {
      exists: (key: string) => keys.has(key),
      remove: (key: string) => keys.delete(key),
      createCanvas: (key: string) => {
        keys.add(key);
        return new FakeTexture();
      },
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
    expect(audit.total).toBeGreaterThan(110);
    for (const key of requiredKeys()) {
      expect(scene._keys.has(key), key).toBe(true);
    }
  });

  it('forges on-demand frames for a custom layered look', () => {
    const scene = fakeScene();
    generateAllTextures(scene as never);
    const look = encodeLook({ skin: 3, outfit: 2, headwear: 4, face: 1, back: 2, accessory: 3, trail: 2 });
    expect(scene._keys.has(playerKey('down', 'idle', 0, look))).toBe(false);

    ensurePlayerLook(scene as never, look);
    for (const dir of DIRS) {
      for (const state of STATES) {
        for (let frame = 0; frame < FRAMES[state]; frame++) {
          expect(scene._keys.has(playerKey(dir, state, frame, look)), `${dir}/${state}/${frame}`).toBe(true);
        }
      }
    }
    // The default look is still forged at boot.
    expect(scene._keys.has(playerKey('down', 'idle', 0))).toBe(true);

    const preview = paintPlayerPreview(scene as never, look, 0);
    expect(scene._keys.has(preview)).toBe(true);
    expect(preview).toContain('pv_');
  });

  it('keeps the modern control glyphs in the audit', () => {
    const keys = requiredKeys();
    for (const key of ['icon_fire', 'icon_dash', 'icon_swap', 'icon_grab', 'icon_reload']) {
      expect(keys).toContain(key);
    }
    // The skill glyph is forged ahead of the ability runtime.
    expect(keys).toContain('icon_skill');
  });
});
