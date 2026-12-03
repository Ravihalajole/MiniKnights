import raw from './park.svg?raw';

/**
 * Raster size for the park backdrop. The SVG is authored at 1536×1152 (1:1
 * world pixels); 4/3× that keeps it crisp under the camera zoom without the
 * 28 MB texture a full 2× raster needs. A large texture can fail to allocate
 * on a memory-tight phone, which used to leave the Park black.
 */
export const PARK_BG_W = 2048;
export const PARK_BG_H = 1536;

/**
 * The park arena is a deliberate style break: one smooth-vector SVG drawn
 * under the regular chibi sprites. The live crates and barrels are drawn by
 * ArenaView, so the SVG's `dynamic-props` group is stripped before rasterizing.
 */
const clean = raw
  .replace(/<g id="dynamic-props">[\s\S]*?<\/g>\s*/, '')
  .replace(/width="\d+"\s+height="\d+"/, `width="${PARK_BG_W}" height="${PARK_BG_H}"`);

export const PARK_BG_DATA_URI = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(clean)}`;
