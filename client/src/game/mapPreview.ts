import Phaser from 'phaser';
import { TILE_SIZE, Tile, buildParkFauna, type MapDef } from '@shared';
import { C } from '../art/palette';

interface Palette {
  floorA: number;
  floorB: number;
  wall: number;
  water: number;
  lava: number;
  plant: number;
  hazard: number;
  pad: number;
  teleport: number;
  door: number;
  crate: number;
  barrel: number;
  torch: number;
  pillar: number;
  dummy: number;
}

/** Readable minimap colours per arena, not the in-game tile textures. */
const PALETTES: Record<string, Palette> = {
  foundry: {
    floorA: 0x3b2a21,
    floorB: 0x33231b,
    wall: 0x171b21,
    water: 0x1d3a4a,
    lava: 0xc94a17,
    plant: 0x405520,
    hazard: 0x8b95a3,
    pad: 0x3ec6d8,
    teleport: 0x8f7bd8,
    door: 0x6b4a2b,
    crate: 0xd9a441,
    barrel: 0xb45309,
    torch: 0xf59e0b,
    pillar: 0x64748b,
    dummy: 0xe7e5e4,
  },
  ruins: {
    floorA: 0x2f3d28,
    floorB: 0x283522,
    wall: 0x121a10,
    water: 0x1d5a73,
    lava: 0xc94a17,
    plant: 0x4d7226,
    hazard: 0xa8a29e,
    pad: 0x22d3ee,
    teleport: 0x8f7bd8,
    door: 0x6b4a2b,
    crate: 0xd9a441,
    barrel: 0xb45309,
    torch: 0xf59e0b,
    pillar: 0x64748b,
    dummy: 0xe7e5e4,
  },
  park: {
    floorA: 0x5b8746,
    floorB: 0x65954c,
    wall: 0x33512a,
    water: 0x2f7fa3,
    lava: 0xc94a17,
    plant: 0x38622a,
    hazard: 0xb0a58a,
    pad: 0x22d3ee,
    teleport: 0x8f7bd8,
    door: 0x6b4a2b,
    crate: 0xd9a441,
    barrel: 0xb45309,
    torch: 0xf59e0b,
    pillar: 0x64748b,
    dummy: 0xe7e5e4,
  },
};

const FALLBACK = PALETTES['foundry']!;

/**
 * Draws the real collision grid as a small map. Uses flat colours instead of
 * tile textures so the preview stays sharp at any card size and does not need
 * the art pipeline to finish first.
 */
export function drawMapPreview(
  scene: Phaser.Scene,
  map: MapDef,
  x: number,
  y: number,
  w: number,
  h: number,
): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  const palette = PALETTES[map.id] ?? FALLBACK;
  const cell = Math.min(w / map.width, h / map.height);
  const ox = x + (w - map.width * cell) / 2;
  const oy = y + (h - map.height * cell) / 2;

  g.fillStyle(C.void, 1);
  g.fillRect(x, y, w, h);
  g.fillStyle(palette.floorA, 1);
  g.fillRect(ox, oy, map.width * cell, map.height * cell);

  for (let ty = 0; ty < map.height; ty++) {
    for (let tx = 0; tx < map.width; tx++) {
      const tile = map.tiles[ty * map.width + tx] ?? Tile.Wall;
      const px = ox + tx * cell;
      const py = oy + ty * cell;
      let color = (tx + ty) % 2 === 0 ? palette.floorA : palette.floorB;
      if (tile === Tile.Wall) color = palette.wall;
      else if (tile === Tile.Chasm) color = palette.water;
      else if (tile === Tile.Lava) color = palette.lava;
      else if (tile === Tile.Bush) color = palette.plant;
      else if (tile === Tile.Spike) color = palette.hazard;
      else if (tile === Tile.Door) color = palette.door;
      else if (tile === Tile.Pad) color = palette.pad;
      else if (tile === Tile.Teleport) color = palette.teleport;
      else if (tile === Tile.Crumble) color = palette.floorB;
      g.fillStyle(color, 1);
      g.fillRect(px, py, cell + 0.5, cell + 0.5);
    }
  }

  for (const prop of map.props) {
    const cx = ox + ((prop.x + prop.w / 2) / TILE_SIZE) * cell;
    const cy = oy + ((prop.y + prop.h / 2) / TILE_SIZE) * cell;
    const color =
      prop.kind === 'crate'
        ? palette.crate
        : prop.kind === 'barrel'
          ? palette.barrel
          : prop.kind === 'torch'
            ? palette.torch
            : prop.kind === 'pillar'
              ? palette.pillar
              : palette.dummy;
    g.fillStyle(color, 1);
    g.fillCircle(cx, cy, Math.max(1.2, cell * 0.22));
  }

  g.lineStyle(2, C.steel, 0.35);
  g.strokeRect(x + 1, y + 1, w - 2, h - 2);
  return g;
}

/** Short hazard summary for a map card. */
export function mapTraits(map: MapDef): string {
  const counts = new Map<string, number>();
  const add = (name: string): void => {
    counts.set(name, (counts.get(name) ?? 0) + 1);
  };
  for (const tile of map.tiles) {
    if (tile === Tile.Lava || tile === Tile.Chasm || tile === Tile.Spike || tile === Tile.Pad) {
      add(tile === Tile.Lava ? 'LAVA' : tile === Tile.Chasm ? 'WATER' : tile === Tile.Spike ? 'SPIKES' : 'PADS');
    }
  }
  const ducks = buildParkFauna(map).length;
  if (ducks > 0) counts.set('DUCKS', ducks);
  const order = ['LAVA', 'WATER', 'SPIKES', 'PADS', 'DUCKS'];
  return order
    .filter((name) => counts.has(name))
    .map((name) => `${name} ${counts.get(name)}`)
    .join('  ·  ');
}
