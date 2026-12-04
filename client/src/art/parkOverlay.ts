import type Phaser from 'phaser';
import { PARK_PROPS, PARK_PROPS_SCALE } from './parkProps';

/**
 * Re-draw the tall baked Park art (trees and stone walls) at the depth of each
 * prop's own footprint.
 *
 * The backdrop is a single image at depth 0, so a knight standing north of a
 * tree was always painted on top of its canopy. These overlays are the same
 * pixels from `park.svg` (tall props only) at `(row + 1) * TILE_SIZE`, which
 * puts them after a knight standing above the prop and before one below it.
 *
 * Bushes, lamps, bins and furniture are deliberately left in the backdrop:
 * they are too low to hide a knight, and lifting them made them look like they
 * were floating over the character.
 *
 * Kept apart from `park.ts` so the art constants stay importable in Node tests
 * without booting Phaser.
 */
export function addParkPropOverlays(
  scene: Phaser.Scene,
  key = 'park_props',
): Phaser.GameObjects.Image[] {
  if (!scene.textures.exists(key)) return [];
  const texture = scene.textures.get(key);
  const out: Phaser.GameObjects.Image[] = [];
  for (const [frame, x, y, depth, fx, fy, w, h] of PARK_PROPS) {
    // `load.image` gives the atlas a single __BASE frame; register each packed
    // rect so `image(x, y, key, frame)` can address it.
    if (!texture.has(frame)) texture.add(frame, 0, fx, fy, w, h);
    out.push(
      scene.add
        .image(x, y, key, frame)
        .setOrigin(0, 0)
        .setScale(PARK_PROPS_SCALE)
        .setDepth(depth),
    );
  }
  return out;
}
