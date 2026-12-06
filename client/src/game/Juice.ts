import Phaser from 'phaser';
import { MAX_DAMAGE_NUMBERS, MAX_PARTICLES, RENDER_SCALE } from '@shared';
import { C } from '../art/palette';
import { ART_INV } from '../art/pixel';
import { PLAYER_ORIGIN_Y } from '../art/sprites';
import { qualityConfig } from '../quality';
import { loadSettings } from '../settings';

interface Particle {
  img: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  gravity: number;
  drag: number;
  spin: number;
  active: boolean;
}

interface Casing {
  img: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  rot: number;
  life: number;
  active: boolean;
}

interface NumberFx {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  active: boolean;
}

export class Juice {
  private scene: Phaser.Scene;
  private cam: Phaser.Cameras.Scene2D.Camera;
  private particles: Particle[] = [];
  private casings: Casing[] = [];
  private numbers: NumberFx[] = [];
  private hitStopMs = 0;
  private showNumbers = true;
  private particleScale = 1;
  private casingsOn = true;

  constructor(scene: Phaser.Scene, cam: Phaser.Cameras.Scene2D.Camera) {
    this.scene = scene;
    this.cam = cam;
    const settings = loadSettings();
    this.showNumbers = settings.damageNumbers;
    const quality = qualityConfig();
    this.particleScale = quality.particleScale;
    this.casingsOn = quality.casings;
    // Low quality also allocates a smaller pool, so a phone does not pay for
    // particles, casings or damage numbers it will never draw.
    const particleCount = Math.max(32, Math.ceil(MAX_PARTICLES * this.particleScale));
    const casingCount = quality.casings ? 64 : 0;
    const numberCount = this.showNumbers ? MAX_DAMAGE_NUMBERS : 0;

    for (let i = 0; i < particleCount; i++) {
      const img = scene.add.image(0, 0, 'fx_pixel').setScale(ART_INV).setVisible(false).setDepth(815);
      this.particles.push({ img, vx: 0, vy: 0, life: 0, maxLife: 1, gravity: 0, drag: 0, spin: 0, active: false });
    }
    for (let i = 0; i < casingCount; i++) {
      const img = scene.add.image(0, 0, 'fx_casing').setScale(ART_INV).setVisible(false).setDepth(25);
      this.casings.push({ img, vx: 0, vy: 0, rot: 0, life: 0, active: false });
    }
    for (let i = 0; i < numberCount; i++) {
      const text = scene.add
        .text(0, 0, '', {
          fontFamily: 'monospace',
          fontSize: '13px',
          color: '#ffffff',
          stroke: '#0b0e14',
          strokeThickness: 3,
          resolution: RENDER_SCALE,
        })
        .setOrigin(0.5)
        .setDepth(820)
        .setVisible(false);
      this.numbers.push({ text, vy: -40, life: 0, active: false });
    }
  }

  get frozen(): boolean {
    return this.hitStopMs > 0;
  }

  hitStop(ms: number): void {
    this.hitStopMs = Math.min(160, Math.max(this.hitStopMs, ms));
  }

  flash(color: number = 0xffffff, alpha = 0.25, ms = 70): void {
    const r = Math.round(((color >> 16) & 0xff) * alpha);
    const g = Math.round(((color >> 8) & 0xff) * alpha);
    const b = Math.round((color & 0xff) * alpha);
    this.cam.flash(ms, r, g, b, false);
  }

  burst(
    x: number,
    y: number,
    count: number,
    color: number,
    speed: number,
    life = 0.35,
    texture = 'fx_pixel',
    scale = 2,
  ): void {
    const n = Math.max(1, Math.round(count * this.particleScale));
    for (let i = 0; i < n; i++) {
      const p = this.particles.find((q) => !q.active);
      if (!p) return;
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.8);
      p.active = true;
      p.life = life * (0.7 + Math.random() * 0.6);
      p.maxLife = p.life;
      p.vx = Math.cos(a) * s;
      p.vy = Math.sin(a) * s;
      p.gravity = 220;
      p.drag = 3;
      p.spin = 0;
      p.img
        .setTexture(texture)
        .setPosition(x, y)
        .setTint(color)
        .setAlpha(1)
        .setScale(scale * ART_INV)
        .setRotation(a)
        .setVisible(true);
    }
  }

  dust(x: number, y: number, count = 4): void {
    const n = Math.max(1, Math.round(count * this.particleScale));
    for (let i = 0; i < n; i++) {
      const p = this.particles.find((q) => !q.active);
      if (!p) return;
      const a = Math.random() * Math.PI * 2;
      p.active = true;
      p.life = 0.35 + Math.random() * 0.2;
      p.maxLife = p.life;
      p.vx = Math.cos(a) * 30;
      p.vy = Math.sin(a) * 30 - 10;
      p.gravity = -10;
      p.drag = 2;
      p.spin = 0;
      p.img
        .setTexture('fx_smoke')
        .setPosition(x, y)
        .setTint(0x9aa8bc)
        .setAlpha(0.5)
        .setScale(0.6 * ART_INV)
        .setVisible(true);
    }
  }

  casing(x: number, y: number, angle: number): void {
    if (!this.casingsOn) return;
    const c = this.casings.find((q) => !q.active);
    if (!c) return;
    c.active = true;
    c.life = 0.8;
    c.vx = Math.cos(angle + Math.PI / 2) * (60 + Math.random() * 70);
    c.vy = Math.sin(angle + Math.PI / 2) * (60 + Math.random() * 70) - 80;
    c.rot = Math.random() * Math.PI;
    c.img.setPosition(x, y).setAlpha(1).setRotation(c.rot).setVisible(true);
  }

  damageNumber(x: number, y: number, amount: number, color: number = C.white, crit = false): void {
    if (!this.showNumbers) return;
    const n = this.numbers.find((q) => !q.active);
    if (!n) return;
    n.active = true;
    n.life = 0.7;
    n.vy = -42;
    n.text
      .setText(crit ? `${Math.round(amount)}!` : `${Math.round(amount)}`)
      .setPosition(x + (Math.random() * 10 - 5), y - 12)
      .setColor(`#${color.toString(16).padStart(6, '0')}`)
      .setFontSize(crit ? 16 : 13)
      .setAlpha(1)
      .setScale(1.35)
      .setVisible(true);
    this.scene.tweens.add({ targets: n.text, scale: 1, duration: 80, ease: 'Quad.out' });
  }

  /**
   * A short streak leaving the muzzle along the shot.
   *
   * The authoritative bullet only enters the interpolated buffer one delay
   * later, so without this the gun flashes and then nothing moves for ~80 ms.
   * The streak ends roughly where the bullet first appears, which hides the
   * hand-off between local feedback and the server's projectile.
   */
  tracer(x: number, y: number, angle: number, color: number, length = 52): void {
    const img = this.scene.add
      .image(x + Math.cos(angle) * 18, y + Math.sin(angle) * 18, 'fx_bullet')
      .setRotation(angle)
      .setOrigin(0, 0.5)
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(817)
      .setDisplaySize(length, 3)
      .setAlpha(0.85);
    this.scene.tweens.add({
      targets: img,
      alpha: 0,
      duration: 90,
      onComplete: () => img.destroy(),
    });
  }

  muzzle(x: number, y: number, angle: number, color: number, scale = 1): void {
    const img = this.scene.add
      .image(x, y, 'fx_muzzle')
      .setRotation(angle)
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(818)
      .setScale(scale * ART_INV)
      .setAlpha(0.95);
    this.scene.tweens.add({
      targets: img,
      alpha: 0,
      scale: scale * 0.6 * ART_INV,
      duration: 70,
      onComplete: () => img.destroy(),
    });
  }

  ring(x: number, y: number, color: number, scale = 1): void {
    const img = this.scene.add
      .image(x, y, 'fx_ring')
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(816)
      .setScale(scale * 0.4 * ART_INV)
      .setAlpha(0.9);
    this.scene.tweens.add({
      targets: img,
      scale: scale * 1.6 * ART_INV,
      alpha: 0,
      duration: 280,
      onComplete: () => img.destroy(),
    });
  }

  afterimage(texture: string, x: number, y: number, flipX: boolean, tint: number): void {
    const img = this.scene.add
      .image(x, y, texture)
      .setFlipX(flipX)
      .setTint(tint)
      .setAlpha(0.5)
      .setScale(ART_INV)
      .setOrigin(0.5, PLAYER_ORIGIN_Y)
      .setDepth(18);
    this.scene.tweens.add({ targets: img, alpha: 0, duration: 180, onComplete: () => img.destroy() });
  }

  update(dt: number): void {
    if (this.hitStopMs > 0) this.hitStopMs = Math.max(0, this.hitStopMs - dt * 1000);

    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.img.setVisible(false);
        continue;
      }
      p.vx -= p.vx * p.drag * dt;
      p.vy -= p.vy * p.drag * dt;
      p.vy += p.gravity * dt;
      p.img.x += p.vx * dt;
      p.img.y += p.vy * dt;
      p.img.alpha = Math.max(0, p.life / p.maxLife);
      if (p.spin) p.img.rotation += p.spin * dt;
    }

    for (const c of this.casings) {
      if (!c.active) continue;
      c.life -= dt;
      if (c.life <= 0) {
        c.active = false;
        c.img.setVisible(false);
        continue;
      }
      c.vy += 700 * dt;
      c.img.x += c.vx * dt;
      c.img.y += c.vy * dt;
      c.img.rotation += 9 * dt;
      c.img.alpha = Math.min(1, c.life / 0.3);
    }

    for (const n of this.numbers) {
      if (!n.active) continue;
      n.life -= dt;
      if (n.life <= 0) {
        n.active = false;
        n.text.setVisible(false);
        continue;
      }
      n.text.y += n.vy * dt;
      n.vy += 40 * dt;
      n.text.alpha = Math.min(1, n.life / 0.25);
    }
  }
}
