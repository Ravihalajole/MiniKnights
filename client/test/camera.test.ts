import {
  CAM_DEADZONE_H,
  CAM_DEADZONE_W,
  CAM_LOOKAHEAD_PX,
  CAM_ZOOM,
  RENDER_SCALE,
} from '@shared';
import { CameraRig } from '../src/game/CameraRig';

/**
 * Minimal stand-in for Phaser's camera. It mirrors the parts the rig uses and
 * Phaser's scroll semantics: scroll is unscaled and zoom is applied around the
 * centre of the viewport, so the visible world starts at
 * `scroll + width/2 - displayWidth/2`.
 */
class FakeCamera {
  scrollX = 0;
  scrollY = 0;
  // Same backing-store size as the real canvas (960x540 design at RENDER_SCALE).
  width = 1920;
  height = 1080;
  zoom = 1;
  roundPixels = false;
  bounds = { x: 0, y: 0, width: 0, height: 0 };

  setBounds(x: number, y: number, width: number, height: number): void {
    this.bounds = { x, y, width, height };
  }

  setZoom(zoom: number): void {
    this.zoom = zoom;
  }

  centerOn(x: number, y: number): void {
    this.scrollX = x - this.width / 2;
    this.scrollY = y - this.height / 2;
  }
}

const scene = { time: { now: 1000 } } as never;

function makeRig(mapW = 1536, mapH = 1152): { cam: FakeCamera; rig: CameraRig } {
  const cam = new FakeCamera();
  const rig = new CameraRig(scene, cam as never, mapW, mapH);
  return { cam, rig };
}

function settle(rig: CameraRig, x: number, y: number, aim = 0, frames = 300): void {
  for (let i = 0; i < frames; i++) rig.update(1 / 60, x, y, 0, 0, aim);
}

/** Where the hero lands on screen, using Phaser's worldView formula. */
function heroScreen(cam: FakeCamera, x: number, y: number): { x: number; y: number } {
  const displayW = cam.width / cam.zoom;
  const displayH = cam.height / cam.zoom;
  const viewX = cam.scrollX + cam.width / 2 - displayW / 2;
  const viewY = cam.scrollY + cam.height / 2 - displayH / 2;
  return { x: (x - viewX) * cam.zoom, y: (y - viewY) * cam.zoom };
}

describe('camera rig', () => {
  it('clamps to the map it was given, not the arena defaults', () => {
    const { cam } = makeRig(3072, 2304);
    expect(cam.bounds).toEqual({ x: 0, y: 0, width: 3072, height: 2304 });
    // Design zoom multiplied into the denser backing store.
    expect(cam.zoom).toBe(CAM_ZOOM * RENDER_SCALE);
  });

  it('allows the view to rise above the map when asked', () => {
    const cam = new FakeCamera();
    new CameraRig(scene, cam as never, 1536, 1152, 52);
    // The pad only extends the top edge; the bottom still ends at the map.
    expect(cam.bounds).toEqual({ x: 0, y: -52, width: 1536, height: 1152 + 52 });
    expect(cam.bounds.y + cam.bounds.height).toBe(1152);
  });

  it('keeps the hero in the centre of the rendered view', () => {
    // Aim up: look-ahead is vertical only, so the X axis must stay dead centre.
    const horizontal = makeRig();
    horizontal.rig.snapTo(768, 576);
    settle(horizontal.rig, 768, 576, Math.PI / 2);
    expect(heroScreen(horizontal.cam, 768, 576).x).toBeCloseTo(horizontal.cam.width / 2, 4);

    // Aim right: look-ahead is horizontal only, so the Y axis must stay centred.
    const vertical = makeRig();
    vertical.rig.snapTo(768, 576);
    settle(vertical.rig, 768, 576, 0);
    expect(heroScreen(vertical.cam, 768, 576).y).toBeCloseTo(vertical.cam.height / 2, 4);
  });

  it('does not drift after snapTo', () => {
    const { cam, rig } = makeRig();
    rig.snapTo(500, 400);
    const startX = cam.scrollX;
    const startY = cam.scrollY;
    // Aim up for X, then aim right for Y, so look-ahead does not mask drift.
    settle(rig, 500, 400, Math.PI / 2, 240);
    // A stale (500,400) look offset used to aim the camera at (1000,800).
    expect(cam.scrollX).toBeCloseTo(startX, 4);
    rig.snapTo(500, 400);
    settle(rig, 500, 400, 0, 240);
    expect(cam.scrollY).toBeCloseTo(startY, 4);
  });

  it('ignores small movements inside the dead zone', () => {
    const { cam, rig } = makeRig();
    rig.snapTo(768, 576);
    settle(rig, 768, 576, Math.PI / 2);
    const before = cam.scrollX;
    rig.update(1 / 60, 768 + CAM_DEADZONE_W / 2 - 4, 576, 0, 0, Math.PI / 2);
    expect(cam.scrollX).toBe(before);
  });

  it('moves the view up when aiming up, so the hero can see ahead', () => {
    const { cam, rig } = makeRig();
    rig.snapTo(768, 500);
    settle(rig, 768, 500);
    const centred = heroScreen(cam, 768, 500).y;
    settle(rig, 768, 500, -Math.PI / 2, 300);
    const aimingUp = heroScreen(cam, 768, 500).y;
    expect(aimingUp).toBeGreaterThan(centred + 20);
    expect(aimingUp).toBeLessThan(cam.height);
  });

  it('cannot settle further than the dead zone from centre', () => {
    const { cam, rig } = makeRig();
    rig.snapTo(768, 576);
    settle(rig, 768, 576);
    // Walk up 200 px, then stand still while the camera catches up.
    settle(rig, 768, 376, 0, 300);
    const p = heroScreen(cam, 768, 376);
    const drift = cam.height / 2 - p.y;
    expect(drift).toBeLessThanOrEqual((CAM_DEADZONE_H / 2) * cam.zoom + 1);
  });

  it('leads the view by a fixed amount in the aim direction', () => {
    const { cam, rig } = makeRig();
    rig.snapTo(768, 500);
    settle(rig, 768, 500);
    const centred = heroScreen(cam, 768, 500).y;
    settle(rig, 768, 500, -Math.PI / 2);
    const aimingUp = heroScreen(cam, 768, 500).y;
    // The lead is the fixed 0.55 x CAM_LOOKAHEAD_PX in world pixels, less the
    // half deadzone the rig settles inside; there is no drag-distance term any
    // more, so the frame cannot slide under a thumb pushed out to fire.
    const lead = (CAM_LOOKAHEAD_PX * 0.55 - CAM_DEADZONE_H / 2) * cam.zoom;
    expect(aimingUp - centred).toBeCloseTo(lead, 0);
    // Only the facing's horizontal component may move the frame, and the
    // deadzone keeps that within half a deadzone of centre.
    const heroX = heroScreen(cam, 768, 500).x;
    expect(Math.abs(heroX - cam.width / 2)).toBeLessThanOrEqual(
      (CAM_DEADZONE_W / 2) * cam.zoom + 1,
    );
  });

  it('keeps an extreme sprint lead inside the visible band', () => {
    const { cam, rig } = makeRig();
    rig.snapTo(768, 576);
    for (let i = 0; i < 300; i++) rig.update(1 / 60, 768, 576, 0, -4000, 0);
    const p = heroScreen(cam, 768, 576).y;
    expect(p).toBeGreaterThan(0);
    expect(p).toBeLessThan(cam.height);
  });
});
