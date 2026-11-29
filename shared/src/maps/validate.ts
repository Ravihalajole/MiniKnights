import { PLAYER_RADIUS } from '../constants';
import { circleRectOverlap } from '../collision';
import type { MapDef } from '../types';
import { isSolidTile } from './tiles';

export interface ValidationResult {
  ok: boolean;
  errors: string[];
  reachableTiles: number;
  walkableTiles: number;
}

/**
 * Structural checks run at server boot and in unit tests.
 * A map that fails must never reach gameplay.
 */
export function validateMap(map: MapDef): ValidationResult {
  const errors: string[] = [];
  const { width: w, height: h, tiles, props, spawns } = map;

  if (tiles.length !== w * h) errors.push(`tile count ${tiles.length} != ${w * h}`);
  if (w !== 48 || h !== 36) errors.push(`unexpected size ${w}×${h} (expected 48×36)`);
  if (spawns.length < 2) errors.push('at least 2 spawns required');

  const tileAt = (tx: number, ty: number): number => {
    if (tx < 0 || ty < 0 || tx >= w || ty >= h) return 1;
    return tiles[ty * w + tx] ?? 1;
  };
  const solid = (tx: number, ty: number): boolean => isSolidTile(tileAt(tx, ty));

  // Spawns must be on walkable, non-hazard floor and clear of solid props.
  spawns.forEach((s, i) => {
    const tx = Math.floor(s.x / map.tileSize);
    const ty = Math.floor(s.y / map.tileSize);
    if (solid(tx, ty)) errors.push(`spawn ${i} is inside a solid tile`);
    for (const p of props) {
      if (!p.solid) continue;
      if (circleRectOverlap(s.x, s.y, PLAYER_RADIUS, p.x, p.y, p.w, p.h)) {
        errors.push(`spawn ${i} overlaps prop ${p.kind}#${p.id}`);
      }
    }
  });

  // Props must be in bounds and have unique ids.
  const ids = new Set<number>();
  for (const p of props) {
    if (ids.has(p.id)) errors.push(`duplicate prop id ${p.id}`);
    ids.add(p.id);
    if (p.x < 0 || p.y < 0 || p.x + p.w > w * map.tileSize || p.y + p.h > h * map.tileSize) {
      errors.push(`prop ${p.kind}#${p.id} is out of bounds`);
    }
    if (p.hp !== undefined && p.hp <= 0) errors.push(`prop ${p.kind}#${p.id} has hp ${p.hp}`);
  }

  // Flood fill from spawn 0 across all non-solid tiles.
  let walkableTiles = 0;
  for (let i = 0; i < tiles.length; i++) if (!isSolidTile(tiles[i] ?? 1)) walkableTiles++;

  const start = spawns[0];
  let reachableTiles = 0;
  if (start) {
    const sx = Math.floor(start.x / map.tileSize);
    const sy = Math.floor(start.y / map.tileSize);
    const seen = new Uint8Array(w * h);
    const queue: number[] = [sy * w + sx];
    seen[sy * w + sx] = 1;
    while (queue.length) {
      const idx = queue.pop() as number;
      reachableTiles++;
      const x = idx % w;
      const y = Math.floor(idx / w);
      const neighbors = [idx - 1, idx + 1, idx - w, idx + w];
      const nx = [x - 1, x + 1, x, x];
      const ny = [y, y, y - 1, y + 1];
      for (let k = 0; k < 4; k++) {
        const n = neighbors[k] as number;
        const px = nx[k] as number;
        const py = ny[k] as number;
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        if (seen[n]) continue;
        if (solid(px, py)) continue;
        seen[n] = 1;
        queue.push(n);
      }
    }

    for (let i = 0; i < spawns.length; i++) {
      const s = spawns[i] as { x: number; y: number };
      const tx = Math.floor(s.x / map.tileSize);
      const ty = Math.floor(s.y / map.tileSize);
      if (!seen[ty * w + tx]) errors.push(`spawn ${i} is unreachable from spawn 0`);
    }
  }

  if (walkableTiles - reachableTiles > 0) {
    errors.push(`${walkableTiles - reachableTiles} walkable tiles are unreachable`);
  }

  const crates = props.filter((p) => p.kind === 'crate').length;
  const barrels = props.filter((p) => p.kind === 'barrel').length;
  if (crates < 4) errors.push('map needs at least 4 crates');
  if (barrels < 3) errors.push('map needs at least 3 barrels');

  return { ok: errors.length === 0, errors, reachableTiles, walkableTiles };
}
