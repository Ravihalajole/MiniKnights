/**
 * The Park backdrop ships as a pre-rasterized PNG.
 *
 * It was originally rasterized from `park.svg` at runtime, but Android WebViews
 * failed to decode the large SVG data URI on some devices and left the Park as
 * a black screen. A normal image asset uses the same decode path as the menu
 * art, and 2048×1536 fits the texture limits of every supported phone.
 *
 * The SVG remains the editable source. Run `python3 tools/park-art.py` to
 * regenerate both the flat backdrop (standing props cut out) and the atlas
 * those props are re-drawn from at their own depth.
 */
import { GAME_VERSION } from '@shared';

// The PNG keeps a stable name, so version the request: browsers that cached
// the previous immutable response would otherwise keep the old park art.
export const PARK_BG_URL = `art/park.png?v=${GAME_VERSION}`;
export const PARK_BG_W = 2048;
export const PARK_BG_H = 1536;
