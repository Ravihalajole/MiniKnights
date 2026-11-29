import { Tile, type TileId } from '../types';

export const SOLID_TILES: ReadonlySet<number> = new Set([Tile.Wall, Tile.Door, Tile.Crumble]);

export function isSolidTile(t: number): boolean {
  return SOLID_TILES.has(t);
}

export function isLava(t: number): boolean {
  return t === Tile.Lava;
}

export function isChasm(t: number): boolean {
  return t === Tile.Chasm;
}

export function isBush(t: number): boolean {
  return t === Tile.Bush;
}

export function isSpike(t: number): boolean {
  return t === Tile.Spike;
}

export function isPad(t: number): boolean {
  return t === Tile.Pad;
}

export function isTeleport(t: number): boolean {
  return t === Tile.Teleport;
}

export const TILE_LABEL: Record<TileId, string> = {
  [Tile.Floor]: 'floor',
  [Tile.Wall]: 'wall',
  [Tile.Lava]: 'lava',
  [Tile.Chasm]: 'chasm',
  [Tile.Bush]: 'bush',
  [Tile.Spike]: 'spike',
  [Tile.Pad]: 'pad',
  [Tile.Teleport]: 'teleport',
  [Tile.Door]: 'door',
  [Tile.Crumble]: 'crumble',
};
