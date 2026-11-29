import Phaser from 'phaser';
import { CAM_DEADZONE_H, CAM_DEADZONE_W, CAM_LOOKAHEAD_PX, CAM_ZOOM, MAP_PX_H, MAP_PX_W } from '@shared';

/** Smooth follow camera with deadzone, aim look-ahead and clamped bounds. */
export class CameraRig {
  private cam: Phaser.Cameras.Scene2D.Camera;
  private scene: Phaser.Scene;
  private look = new Phaser.Math.Vector2();
  private shakeZoom = 0;
  private holdZoom = 0;
  private holdUntil = 0;

  constructor(scene: Phaser.Scene, cam: Phaser.Cameras.Scene2D.Camera) {
    this.scene = scene;
    this.cam = cam;
    cam.setBounds(0, 0, MAP_PX_W, MAP_PX_H);
    cam.setZoom(CAM_ZOOM);
    cam.roundPixels = true;
    cam.centerOn(MAP_PX_W / 2, MAP_PX_H / 2);
  }

  snapTo(x: number, y: number): void {
    this.cam.centerOn(x, y);
    this.look.set(x, y);
  }

  /** Restrict the camera to one dungeon room (or the whole map when omitted). */
  setRoomBounds(x: number, y: number, w: number, h: number): void {
    this.cam.setBounds(x, y, w, h);
  }

  /** Extra zoom-in punch (weapon kick, death). */
  punch(amount: number): void {
    this.shakeZoom = Math.min(0.12, this.shakeZoom + amount);
  }

  /** Cinematic zoom that overrides the normal camera zoom for `ms`. */
  focusZoom(zoom: number, ms: number): void {
    this.holdZoom = zoom;
    this.holdUntil = this.scene.time.now + ms;
  }

  update(dt: number, x: number, y: number, vx: number, vy: number, aimAngle: number): void {
    const cam = this.cam;
    const wantLookX = Math.cos(aimAngle) * CAM_LOOKAHEAD_PX * 0.55 + vx * 0.06;
    const wantLookY = Math.sin(aimAngle) * CAM_LOOKAHEAD_PX * 0.55 + vy * 0.06;
    const k = 1 - Math.exp(-dt * 5);
    this.look.x += (wantLookX - this.look.x) * k;
    this.look.y += (wantLookY - this.look.y) * k;

    const targetX = x + this.look.x;
    const targetY = y + this.look.y;
    const halfW = cam.width / (2 * cam.zoom);
    const halfH = cam.height / (2 * cam.zoom);
    let wantScrollX = targetX - halfW;
    let wantScrollY = targetY - halfH;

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
      cam.setZoom(CAM_ZOOM + this.shakeZoom);
    } else if (Math.abs(cam.zoom - CAM_ZOOM) > 0.001) {
      this.shakeZoom = 0;
      const zk = 1 - Math.exp(-dt * 6);
      const next = cam.zoom + (CAM_ZOOM - cam.zoom) * zk;
      cam.setZoom(Math.abs(next - CAM_ZOOM) < 0.002 ? CAM_ZOOM : next);
    }

    void this.scene;
  }
}
