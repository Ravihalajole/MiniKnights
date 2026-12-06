import type Phaser from 'phaser';
import {
  CAM_DEADZONE_H,
  CAM_DEADZONE_W,
  CAM_LOOKAHEAD_PX,
  CAM_ZOOM,
  MAP_PX_H,
  MAP_PX_W,
  RENDER_SCALE,
} from '@shared';
import { clampLook, keepHeroInFrame } from './cameraLook';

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
    /**
     * World pixels the camera may show above the map. Arenas spawn knights in
     * a lane against the top wall, where the fixed bounds would pin them under
     * the HUD; the pad lets the view rise just enough to keep them clear.
     */
    padTop = 0,
  ) {
    this.scene = scene;
    this.cam = cam;
    const pad = padTop > 0 ? padTop : 0;
    cam.setBounds(0, pad === 0 ? 0 : -pad, mapW, mapH + pad);
    cam.setZoom(this.baseZoom);
    // Keep world motion sub-pixel. Rounding scroll to whole world pixels at
    // 3.2x zoom turns a smooth follow into 3-pixel steps, which reads as the
    // whole scene vibrating while walking.
    cam.roundPixels = false;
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

  /**
   * Follow the body. The aim look-ahead is a fixed lead in the facing
   * direction: it never grows with how far the aim pad is dragged, so pushing
   * the thumb out to fire cannot slide the world (and the target) under the
   * reticle.
   */
  update(
    dt: number,
    x: number,
    y: number,
    vx: number,
    vy: number,
    aimAngle: number,
  ): void {
    const cam = this.cam;
    const lead = CAM_LOOKAHEAD_PX * 0.55;
    const wantLookX = Math.cos(aimAngle) * lead + vx * 0.06;
    const wantLookY = Math.sin(aimAngle) * lead + vy * 0.06;
    const k = 1 - Math.exp(-dt * 5);
    this.look.x += (wantLookX - this.look.x) * k;
    this.look.y += (wantLookY - this.look.y) * k;
    // Keep the knight inside the frame even with the aim pad at full stretch.
    const capped = clampLook(
      this.look.x,
      this.look.y,
      cam.width / this.baseZoom,
      cam.height / this.baseZoom,
    );
    this.look.x = capped.x;
    this.look.y = capped.y;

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

    // The look cap bounds the target, not where the camera actually settles:
    // deadzone and follow lag can still carry the knight into the HUD. Pin the
    // scroll so the whole character stays inside the picture.
    const guarded = keepHeroInFrame(
      x,
      y,
      cam.scrollX,
      cam.scrollY,
      cam.width,
      cam.height,
      cam.zoom,
    );
    cam.scrollX = guarded.x;
    cam.scrollY = guarded.y;
  }
}
