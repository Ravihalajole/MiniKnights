import type Phaser from 'phaser';
import {
  CAM_DEADZONE_H,
  CAM_DEADZONE_W,
  CAM_LOOKAHEAD_PUSH_PX,
  CAM_LOOKAHEAD_PX,
  CAM_ZOOM,
  MAP_PX_H,
  MAP_PX_W,
  RENDER_SCALE,
} from '@shared';

/**
 * Smooth follow camera with deadzone, aim look-ahead and clamped bounds.
 *
 * Phaser's `scrollX/scrollY` are measured in unscaled world pixels and the zoom
 * is applied around the centre of the viewport. Centring on a world point is
 * therefore `point - viewport / 2`, **not** `point - displaySize / 2`. Using the
 * zoomed size (the old code) pushed the player towards the top-left: with the
 * default 1.6 zoom they sat 20% from each edge, so walking up reached the top of
 * the screen long before the map did.
 */
export class CameraRig {
  private cam: Phaser.Cameras.Scene2D.Camera;
  private scene: Phaser.Scene;
  private look = { x: 0, y: 0 };
  private shakeZoom = 0;
  private holdZoom = 0;
  private holdUntil = 0;
  /** Design zoom multiplied into the denser backing store. */
  private readonly baseZoom = CAM_ZOOM * RENDER_SCALE;

  constructor(
    scene: Phaser.Scene,
    cam: Phaser.Cameras.Scene2D.Camera,
    mapW: number = MAP_PX_W,
    mapH: number = MAP_PX_H,
  ) {
    this.scene = scene;
    this.cam = cam;
    cam.setBounds(0, 0, mapW, mapH);
    cam.setZoom(this.baseZoom);
    cam.roundPixels = true;
    cam.centerOn(mapW / 2, mapH / 2);
  }

  /** Jump straight to a point (spawn, respawn) without dragging the view over. */
  snapTo(x: number, y: number): void {
    this.look.x = 0;
    this.look.y = 0;
    this.cam.centerOn(x, y);
  }

  /** Extra zoom-in punch (weapon kick, death), authored in design zoom units. */
  punch(amount: number): void {
    this.shakeZoom = Math.min(0.12 * RENDER_SCALE, this.shakeZoom + amount * RENDER_SCALE);
  }

  /** Cinematic zoom that overrides the normal camera zoom for `ms`. */
  focusZoom(zoom: number, ms: number): void {
    this.holdZoom = zoom * RENDER_SCALE;
    this.holdUntil = this.scene.time.now + ms;
  }

  update(
    dt: number,
    x: number,
    y: number,
    vx: number,
    vy: number,
    aimAngle: number,
    look = 0,
  ): void {
    const cam = this.cam;
    const push = CAM_LOOKAHEAD_PUSH_PX * Math.max(0, Math.min(1, look));
    const wantLookX = Math.cos(aimAngle) * (CAM_LOOKAHEAD_PX * 0.55 + push) + vx * 0.06;
    const wantLookY = Math.sin(aimAngle) * (CAM_LOOKAHEAD_PX * 0.55 + push) + vy * 0.06;
    const k = 1 - Math.exp(-dt * 5);
    this.look.x += (wantLookX - this.look.x) * k;
    this.look.y += (wantLookY - this.look.y) * k;

    const targetX = x + this.look.x;
    const targetY = y + this.look.y;
    let wantScrollX = targetX - cam.width / 2;
    let wantScrollY = targetY - cam.height / 2;

    const dx = wantScrollX - cam.scrollX;
    const dy = wantScrollY - cam.scrollY;
    const dzX = CAM_DEADZONE_W / 2;
    const dzY = CAM_DEADZONE_H / 2;
    if (Math.abs(dx) > dzX) wantScrollX = cam.scrollX + dx - Math.sign(dx) * dzX;
    else wantScrollX = cam.scrollX;
    if (Math.abs(dy) > dzY) wantScrollY = cam.scrollY + dy - Math.sign(dy) * dzY;
    else wantScrollY = cam.scrollY;

    const lerp = 1 - Math.exp(-dt * 7.2);
    cam.scrollX += (wantScrollX - cam.scrollX) * lerp;
    cam.scrollY += (wantScrollY - cam.scrollY) * lerp;

    if (this.scene.time.now < this.holdUntil) {
      const zk = 1 - Math.exp(-dt * 7);
      cam.setZoom(cam.zoom + (this.holdZoom - cam.zoom) * zk);
    } else if (this.shakeZoom > 0.0005) {
      this.shakeZoom *= Math.exp(-dt * 9);
      cam.setZoom(this.baseZoom + this.shakeZoom);
    } else if (Math.abs(cam.zoom - this.baseZoom) > 0.001) {
      this.shakeZoom = 0;
      const zk = 1 - Math.exp(-dt * 6);
      const next = cam.zoom + (this.baseZoom - cam.zoom) * zk;
      cam.setZoom(Math.abs(next - this.baseZoom) < 0.002 ? this.baseZoom : next);
    }
  }
}
