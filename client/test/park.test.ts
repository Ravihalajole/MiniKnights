import { readFileSync } from 'node:fs';
import { GAME_VERSION, Tile, buildPark } from '@shared';
import { PARK_BG_H, PARK_BG_URL, PARK_BG_W } from '../src/art/park';

describe('park background asset', () => {
  it('points at the shipped image and a phone-safe size', () => {
    expect(PARK_BG_URL).toBe(`art/park.png?v=${GAME_VERSION}`);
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

  it('paints a bush on every Bush tile and a thorn bed on every spike tile', () => {
    const map = buildPark();
    const svg = readFileSync('client/src/art/park.svg', 'utf8');
    const uses = [...svg.matchAll(/<use href="#(\w+)" transform="translate\((\d+) (\d+)\)"/g)];
    const bushes = new Set<string>();
    const spikes = new Set<string>();
    for (const [, name, sx, sy] of uses) {
      const key = `${Number(sx) / 32},${Number(sy) / 32}`;
      if (name === 'thorn_bed') spikes.add(key);
      else if (name?.startsWith('bush')) bushes.add(key);
    }
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const tile = map.tiles[y * map.width + x];
        const key = `${x},${y}`;
        if (tile === Tile.Bush) expect(bushes.has(key), `missing bush at ${key}`).toBe(true);
        else if (tile === Tile.Spike) expect(spikes.has(key), `missing thorn bed at ${key}`).toBe(true);
        else if (bushes.has(key) || spikes.has(key)) {
          throw new Error(`park art has a hazard on walkable tile ${key}`);
        }
      }
    }
  });
});
