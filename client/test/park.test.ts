import { readFileSync } from 'node:fs';
import { GAME_VERSION, Tile, buildPark } from '@shared';
import { PARK_BG_H, PARK_BG_URL, PARK_BG_W } from '../src/art/park';
import {
  PARK_PROPS,
  PARK_PROPS_H,
  PARK_PROPS_SCALE,
  PARK_PROPS_W,
} from '../src/art/parkProps';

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

  it('ships the tall-prop atlas the occlusion layer indexes', () => {
    const png = readFileSync('client/public/art/park_props.png');
    expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(png.readUInt32BE(16)).toBe(PARK_PROPS_W);
    expect(png.readUInt32BE(20)).toBe(PARK_PROPS_H);
    expect(PARK_PROPS_SCALE).toBeCloseTo(0.75, 6);
    expect(PARK_PROPS.length).toBeGreaterThan(50);
    for (const [frame, x, y, depth, fx, fy, w, h] of PARK_PROPS) {
      expect(frame).toMatch(/^p\d+$/);
      expect(fx).toBeGreaterThanOrEqual(0);
      expect(fy).toBeGreaterThanOrEqual(0);
      expect(fx + w).toBeLessThanOrEqual(PARK_PROPS_W);
      expect(fy + h).toBeLessThanOrEqual(PARK_PROPS_H);
      expect(w).toBeGreaterThan(0);
      expect(h).toBeGreaterThan(0);
      // Overlays must sit on a tile baseline so depth sorting agrees with the
      // tile the prop stands on.
      expect(depth % 32).toBe(0);
      // Displayed size, in world pixels, matches the frame's stored size.
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + w * PARK_PROPS_SCALE).toBeLessThanOrEqual(1536 + 40);
      expect(y + h * PARK_PROPS_SCALE).toBeLessThanOrEqual(1152 + 40);
    }
  });

  it('only lifts tall trees and walls over knights', () => {
    // Bushes, lamps, bins and furniture stay baked into the ground layer: they
    // are too low to hide a knight, and lifting them made them look like they
    // were painted over the character.
    const tall = new Set(['stone_wall', 'stone_wall_corner', 'tree_round', 'tree_tall', 'tree_willow']);
    for (const [frame, , , , , , , , source] of PARK_PROPS) {
      expect(
        tall.has(source) || source.startsWith('perimeter_south_'),
        `${frame} (${source}) must stay in the backdrop`,
      ).toBe(true);
    }
  });

  it('paints a bush on every Bush tile and leaves spike beds to the trap sprite', () => {
    const map = buildPark();
    const svg = readFileSync('client/src/art/park.svg', 'utf8');
    const uses = [...svg.matchAll(/<use href="#(\w+)" transform="translate\((\d+) (\d+)\)"/g)];
    const bushes = new Set<string>();
    const bakedSpikes = new Set<string>();
    for (const [, name, sx, sy] of uses) {
      const key = `${Number(sx) / 32},${Number(sy) / 32}`;
      if (name === 'spike_trap' || name === 'thorn_bed') bakedSpikes.add(key);
      else if (name?.startsWith('bush')) bushes.add(key);
    }
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const tile = map.tiles[y * map.width + x];
        const key = `${x},${y}`;
        if (tile === Tile.Bush) expect(bushes.has(key), `missing bush at ${key}`).toBe(true);
        // Spike beds are dynamic: the game's own animated trap sprite is drawn
        // by World/ArenaView, so the baked art must stay clear of those tiles.
        else if (tile === Tile.Spike) {
          expect(bakedSpikes.has(key), `baked spike art left at ${key}`).toBe(false);
        } else if (bushes.has(key) || bakedSpikes.has(key)) {
          throw new Error(`park art has a hazard on walkable tile ${key}`);
        }
      }
    }
  });
});
