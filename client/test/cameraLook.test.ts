import { describe, expect, it } from 'vitest';
import { clampLook, keepHeroInFrame } from '../src/game/cameraLook';

/** World strip visible on the standard 1920x1080 canvas at the design zoom. */
const VIEW_W = 1920 / 3.2;
const VIEW_H = 1080 / 3.2;

describe('camera look clamping', () => {
  it('leaves ordinary look-ahead untouched', () => {
    expect(clampLook(120, -50, VIEW_W, VIEW_H)).toEqual({ x: 120, y: -50 });
  });

  it('bounds an extreme lead to a share of the view', () => {
    const capped = clampLook(0, 193, VIEW_W, VIEW_H);
    expect(capped.y).toBeCloseTo(VIEW_H * 0.27, 5);
    expect(clampLook(0, -193, VIEW_W, VIEW_H).y).toBeCloseTo(-VIEW_H * 0.27, 5);
    expect(clampLook(400, 0, VIEW_W, VIEW_H).x).toBeCloseTo(VIEW_W * 0.35, 5);
  });

  it('leaves the fixed aim lead well inside the band at every drag length', () => {
    // The lead never grows with the aim pad, so the same 53 px lead is used
    // whether the thumb sits past the dead zone or past the fire ring.
    const lead = 96 * 0.55;
    expect(clampLook(0, lead, VIEW_W, VIEW_H).y).toBeCloseTo(lead, 5);
  });

  it('scales the band with the view instead of using fixed pixels', () => {
    expect(clampLook(999, -999, 60, 40)).toEqual({ x: 21, y: -10.8 });
    // A zero-size viewport cannot show a band at all.
    expect(clampLook(999, -999, 0, 0)).toEqual({ x: 0, y: 0 });
  });
});

describe('camera frame guard', () => {
  const SCREEN_W = 1920;
  const SCREEN_H = 1080;
  const ZOOM = 3.2;
  const SHOW_W = SCREEN_W / ZOOM;
  const SHOW_H = SCREEN_H / ZOOM;
  const heroY = 500;
  // Scroll x = 0 shows world 660..1260, so this is dead centre horizontally.
  const heroX = 960;

  /** Scroll that puts the hero at a given share of the visible strip. */
  function scrollFor(shareY: number): { x: number; y: number } {
    // Phaser scroll semantics: viewTop = scroll + (screenH - showH) / 2.
    const viewTop = heroY - shareY * SHOW_H;
    return { x: 0, y: viewTop - (SCREEN_H - SHOW_H) / 2 };
  }

  function share(hero: number, scroll: number, screen: number, show: number): number {
    const view = scroll + (screen - show) / 2;
    return (hero - view) / show;
  }

  it('leaves a centred knight alone', () => {
    const s = scrollFor(0.5);
    expect(keepHeroInFrame(heroX, heroY, s.x, s.y, SCREEN_W, SCREEN_H, ZOOM)).toEqual(s);
  });

  it('pulls the camera back when the knight nears the top edge', () => {
    // Aiming down while walking up used to land the knight near the top.
    const s = scrollFor(0.04);
    const guarded = keepHeroInFrame(heroX, heroY, s.x, s.y, SCREEN_W, SCREEN_H, ZOOM);
    const top = share(heroY, guarded.y, SCREEN_H, SHOW_H);
    expect(top).toBeCloseTo(0.18, 5);
    // Half a 48 px body above the centre still clears the top HUD strip (8%).
    expect(top * SHOW_H - 24).toBeGreaterThan(0.08 * SHOW_H);
  });

  it('pulls the camera back when the knight nears the bottom edge', () => {
    const s = scrollFor(0.97);
    const guarded = keepHeroInFrame(heroX, heroY, s.x, s.y, SCREEN_W, SCREEN_H, ZOOM);
    expect(share(heroY, guarded.y, SCREEN_H, SHOW_H)).toBeCloseTo(0.82, 5);
  });

  it('guards the horizontal edges too', () => {
    const viewLeft = (SCREEN_W - SHOW_W) / 2;
    const s = { x: heroX - viewLeft - 0.02 * SHOW_W, y: 0 };
    const guarded = keepHeroInFrame(heroX, heroY, s.x, s.y, SCREEN_W, SCREEN_H, ZOOM);
    expect(share(heroX, guarded.x, SCREEN_W, SHOW_W)).toBeCloseTo(0.08, 5);
  });

  it('scales the margin with the zoomed view', () => {
    const s = scrollFor(0.02);
    const guarded = keepHeroInFrame(heroX, heroY, s.x, s.y, SCREEN_W, SCREEN_H, ZOOM * 2);
    const displayH = SCREEN_H / (ZOOM * 2);
    const viewTop = guarded.y + (SCREEN_H - displayH) / 2;
    expect((heroY - viewTop) / displayH).toBeCloseTo(0.18, 5);
  });
});
