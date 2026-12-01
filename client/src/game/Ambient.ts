import Phaser from 'phaser';
import { C } from '../art/palette';
import { ART_INV } from '../art/pixel';

interface Mote {
  img: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  phase: number;
  baseAlpha: number;
  ember: boolean;
}

/** Sparse embers and dust that drift through the camera view. */
export class Ambient {
  private scene: Phaser.Scene;
  private cam: Phaser.Cameras.Scene2D.Camera;
  private motes: Mote[] = [];
  private count = 26;

  constructor(scene: Phaser.Scene, cam: Phaser.Cameras.Scene2D.Camera, count = 26) {
    this.scene = scene;
    this.cam = cam;
    this.count = count;
    for (let i = 0; i < count; i++) {
      const ember = i % 3 === 0;
      const img = scene.add
        .image(0, 0, 'fx_pixel')
        .setDepth(780)
        .setTint(ember ? C.ember : C.silver)
        .setBlendMode(ember ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL)
        .setScale((ember ? 1.4 : 1) * ART_INV)
        .setAlpha(0.5);
      const m: Mote = {
        img,
        vx: 0,
        vy: 0,
        phase: Math.random() * Math.PI * 2,
        baseAlpha: ember ? 0.5 : 0.16,
        ember,
      };
      this.reset(m, true);
      this.motes.push(m);
    }
  }

  private reset(m: Mote, anywhere: boolean): void {
    const cam = this.cam;
    const halfW = cam.width / (2 * cam.zoom);
    const halfH = cam.height / (2 * cam.zoom);
    const cx = cam.scrollX + halfW;
    const cy = cam.scrollY + halfH;
    m.img.x = cx + (Math.random() * 2 - 1) * halfW;
    m.img.y = anywhere ? cy + (Math.random() * 2 - 1) * halfH : cy + halfH + 10;
    m.vx = (Math.random() * 2 - 1) * (m.ember ? 12 : 5);
    m.vy = m.ember ? -18 - Math.random() * 24 : -4 - Math.random() * 8;
    m.phase = Math.random() * Math.PI * 2;
  }

  update(dt: number, time: number): void {
    const cam = this.cam;
    const halfW = cam.width / (2 * cam.zoom);
    const halfH = cam.height / (2 * cam.zoom);
    const cx = cam.scrollX + halfW;
    const cy = cam.scrollY + halfH;

    for (const m of this.motes) {
      m.img.x += m.vx * dt + Math.sin(time * 0.0012 + m.phase) * 6 * dt;
      m.img.y += m.vy * dt;
      m.img.alpha = m.baseAlpha * (0.55 + 0.45 * Math.sin(time * 0.003 + m.phase));
      if (
        Math.abs(m.img.x - cx) > halfW + 40 ||
        Math.abs(m.img.y - cy) > halfH + 40
      ) {
        this.reset(m, false);
      }
    }
    void this.scene;
  }

  setDensity(n: number): void {
    this.count = n;
    for (let i = 0; i < this.motes.length; i++) {
      const m = this.motes[i];
      if (!m) continue;
      m.img.setVisible(i < n);
    }
  }
}
