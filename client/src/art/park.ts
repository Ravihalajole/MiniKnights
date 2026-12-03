import raw from './park.svg?raw';

/**
 * The park arena is a deliberate style break: one smooth-vector SVG drawn
 * under the regular chibi sprites. The live crates and barrels are drawn by
 * ArenaView, so the SVG's `dynamic-props` group is stripped before rasterizing.
 */
const clean = raw.replace(/<g id="dynamic-props">[\s\S]*?<\/g>\s*/, '');

export const PARK_BG_DATA_URI = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(clean)}`;
