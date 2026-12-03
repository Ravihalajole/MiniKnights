import { PARK_BG_DATA_URI, PARK_BG_H, PARK_BG_W } from '../src/art/park';

describe('park background source', () => {
  it('rasterizes at a size a phone can allocate', () => {
    expect(PARK_BG_W).toBeGreaterThanOrEqual(1536);
    expect(PARK_BG_W).toBeLessThanOrEqual(2048);
    expect(PARK_BG_H).toBeGreaterThanOrEqual(1152);
    expect(PARK_BG_H).toBeLessThanOrEqual(2048);
  });

  it('keeps the layout and drops the live props', () => {
    const svg = decodeURIComponent(PARK_BG_DATA_URI.slice(PARK_BG_DATA_URI.indexOf(',') + 1));
    expect(svg).toContain(`width="${PARK_BG_W}"`);
    expect(svg).toContain(`height="${PARK_BG_H}"`);
    expect(svg).toContain('id="grad_grass"');
    expect(svg).not.toContain('dynamic-props');
    expect(svg).toContain('</svg>');
  });
});
