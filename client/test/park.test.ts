import { readFileSync } from 'node:fs';
import { PARK_BG_H, PARK_BG_URL, PARK_BG_W } from '../src/art/park';

describe('park background asset', () => {
  it('points at the shipped image and a phone-safe size', () => {
    expect(PARK_BG_URL).toBe('art/park.png');
    expect(PARK_BG_W).toBeGreaterThanOrEqual(1536);
    expect(PARK_BG_W).toBeLessThanOrEqual(2048);
    expect(PARK_BG_H).toBeGreaterThanOrEqual(1152);
    expect(PARK_BG_H).toBeLessThanOrEqual(2048);
  });

  it('ships a PNG whose header matches the declared size', () => {
    const png = readFileSync('client/public/art/park.png');
    // 8-byte signature, then the IHDR chunk (length + type + width/height).
    expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(png.subarray(12, 16).toString('ascii')).toBe('IHDR');
    expect(png.readUInt32BE(16)).toBe(PARK_BG_W);
    expect(png.readUInt32BE(20)).toBe(PARK_BG_H);
    // A blank or solid-colour raster compresses to almost nothing; the real
    // park art is a few hundred KB.
    expect(png.length).toBeGreaterThan(100_000);
  });
});
