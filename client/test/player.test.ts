import { describe, expect, it, vi } from 'vitest';
import { LOOK_SLOTS, decodeLook, encodeLook, lookSlotItems, type Look } from '@shared';

vi.mock('phaser', () => ({ default: {} }));

import { DEFAULT_PALETTE, drawBaseCharacter } from '../src/art/base';
import { DIRS, FRAMES, STATES } from '../src/art/anim';

/** Counts paint calls so each drawing path can prove it actually drew. */
class RecordingContext {
  fillStyle = '#000';
  strokeStyle = '#000';
  lineWidth = 1;
  lineCap = 'butt';
  lineJoin = 'miter';
  globalAlpha = 1;
  calls = 0;

  beginPath(): void {}
  closePath(): void {}
  moveTo(): void {}
  lineTo(): void {}
  quadraticCurveTo(): void {}
  bezierCurveTo(): void {}
  rect(): void {}
  arc(): void {
    this.calls++;
  }
  ellipse(): void {
    this.calls++;
  }
  fill(): void {
    this.calls++;
  }
  stroke(): void {
    this.calls++;
  }
  fillRect(): void {
    this.calls++;
  }
  strokeRect(): void {}
  clearRect(): void {}
  save(): void {}
  restore(): void {}
  translate(): void {}
  scale(): void {}
  rotate(): void {}
  clip(): void {}
}

function draw(look: Look, dir: (typeof DIRS)[number], state: (typeof STATES)[number], frame: number): number {
  const ctx = new RecordingContext();
  drawBaseCharacter(ctx as unknown as CanvasRenderingContext2D, { dir, state, frame, look, palette: DEFAULT_PALETTE });
  return ctx.calls;
}

const BASE = decodeLook(0);

describe('base character art', () => {
  it('draws every animation frame in every direction', () => {
    for (const dir of DIRS) {
      for (const state of STATES) {
        for (let frame = 0; frame < FRAMES[state]; frame++) {
          expect(draw(BASE, dir, state, frame), `${dir}/${state}/${frame}`).toBeGreaterThan(10);
        }
      }
    }
  });

  it('draws every cosmetic in every slot and direction without throwing', () => {
    for (const { slot } of LOOK_SLOTS) {
      for (const item of lookSlotItems(slot)) {
        const look = decodeLook(encodeLook({ ...BASE, [slot]: item.id }));
        for (const dir of DIRS) {
          expect(draw(look, dir, 'idle', 0), `${slot}/${item.name}/${dir}`).toBeGreaterThan(10);
        }
      }
    }
  });

  it('stacks a fully loaded look into one figure', () => {
    const look = decodeLook(
      encodeLook({ skin: 5, outfit: 5, headwear: 5, face: 5, back: 4, accessory: 6, trail: 4 }),
    );
    expect(draw(look, 'side', 'walk', 3)).toBeGreaterThan(20);
  });

  it('keeps the same skeleton across cosmetic changes', () => {
    const plain = draw(BASE, 'down', 'walk', 2);
    const fancy = draw(decodeLook(encodeLook({ skin: 2, outfit: 4, headwear: 3 })), 'down', 'walk', 2);
    // Extra layers add paint calls; the body itself is never replaced.
    expect(fancy).toBeGreaterThanOrEqual(plain);
  });
});
