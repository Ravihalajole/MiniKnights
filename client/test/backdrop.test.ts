import { readFileSync } from 'node:fs';
import { coverRect, coversView } from '../src/ui/backdrop';

function jpegSize(buf: Buffer): { width: number; height: number } {
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = buf[i + 1];
    if (marker === 0xd8 || marker === 0xd9) {
      i += 2;
      continue;
    }
    const length = (buf[i + 2] << 8) | buf[i + 3];
    const isSof =
      marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isSof) {
      return { height: (buf[i + 5] << 8) | buf[i + 6], width: (buf[i + 7] << 8) | buf[i + 8] };
    }
    i += 2 + length;
  }
  throw new Error('JPEG has no SOF marker');
}

describe('menu background cover maths', () => {
  it('fits the 16:9 design exactly', () => {
    const rect = coverRect(2000, 1116, 960, 540);
    expect(rect.width).toBeGreaterThanOrEqual(960);
    expect(rect.height).toBeGreaterThanOrEqual(540);
    expect(rect.x).toBeLessThanOrEqual(0.01);
    expect(rect.y).toBeLessThanOrEqual(0.01);
    expect(coversView(rect, 960, 540)).toBe(true);
  });

  it('crops wide phone screens without leaving gaps', () => {
    const rect = coverRect(2000, 1116, 1170, 540, 0.5, 0.46);
    expect(rect.width).toBeCloseTo(1170, 4);
    expect(rect.height).toBeGreaterThan(540);
    expect(coversView(rect, 1170, 540)).toBe(true);
    // The focal point stays at the same fraction of the screen.
    expect(rect.y + rect.height * 0.46).toBeCloseTo(540 * 0.46, 4);
  });

  it('crops tall views horizontally instead', () => {
    const rect = coverRect(2000, 1116, 960, 640);
    expect(rect.height).toBeCloseTo(640, 4);
    expect(rect.width).toBeGreaterThan(960);
    expect(coversView(rect, 960, 640)).toBe(true);
  });

  it('survives missing dimensions', () => {
    const rect = coverRect(0, 0, 960, 540);
    expect(rect.width).toBeGreaterThan(0);
    expect(rect.height).toBeGreaterThan(0);
    expect(coversView(rect, 960, 540)).toBe(true);
  });
});

describe('menu background asset', () => {
  const buf = readFileSync(new URL('../public/art/menu-hall.jpg', import.meta.url));

  it('ships a JPEG', () => {
    expect(buf[0]).toBe(0xff);
    expect(buf[1]).toBe(0xd8);
    expect(buf.length).toBeGreaterThan(100_000);
  });

  it('is wide enough for full-bleed art', () => {
    const { width, height } = jpegSize(buf);
    expect(width).toBeGreaterThanOrEqual(1280);
    expect(width / height).toBeGreaterThan(1.6);
    expect(width / height).toBeLessThan(2.0);
  });
});
