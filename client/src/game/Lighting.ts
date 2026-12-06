import Phaser from 'phaser';
import { RENDER_SCALE, Tile, VIEW_H, type MapDef } from '@shared';
import { C } from '../art/palette';
import { ART_INV } from '../art/pixel';
import { qualityConfig, type Quality } from '../quality';
import { gameWidth } from '../view';

interface Light {
  x: number;
  y: number;
  radius: number;
  seed: number;
}

interface Pulse {
  x: number;
  y: number;
  radius: number;
  until: number;
}

/** Per-scene key: two scenes never share one lightmap texture. */
const KEY_PREFIX = 'mk_lightmap_';
/** Lightmap pixels per world pixel; tracks the render density, still tiny. */
const SCALE = 0.25 * RENDER_SCALE;
const DARK = 'rgba(8, 10, 16, 0.72)';
/** Lowest design zoom the camera can reach (focus punches zoom in, not out). */
const MIN_DESIGN_ZOOM = 1.3;
/** Extra coverage so a zoom punch or shake never exposes the map edge. */
const VIEW_MARGIN = 1.1;

/**
 * Cheap, renderer-agnostic lighting: a low-res darkness canvas erased by radial
 * light gradients. Drawn once per quality-tier interval (80 ms high / 120 ms
 * low), which costs far less than per-frame blend passes and looks the same on
 * Canvas and WebGL.
 *
 * The canvas is only as large as the visible viewport and follows the camera,
 * so only the visible arena repaints a few hundred thousand pixels instead of
 * the whole map. That keeps the per-frame cost flat on phones.
 */
export class Lighting {
  private key: string;
  private tex: Phaser.Textures.CanvasTexture;
  private ctx: CanvasRenderingContext2D;
  private image: Phaser.GameObjects.Image;
  private lights: Light[] = [];
  private pulses: Pulse[] = [];
  private nextUpdate = 0;
  private updateMs: number;
  private viewW: number;
  private viewH: number;
  private originX = Number.NaN;
  private originY = Number.NaN;
  private readonly dark: string;

  constructor(scene: Phaser.Scene, map: MapDef, quality: Quality = 'high', dark = DARK) {
    this.dark = dark;
    const cfg = qualityConfig(quality);
    this.updateMs = cfg.lightingMs;
    this.key = `${KEY_PREFIX}${scene.sys.settings.key}`;
    // Cover the widest the camera can see, not the whole map.
    this.viewW = Math.ceil((gameWidth() / MIN_DESIGN_ZOOM) * VIEW_MARGIN);
    this.viewH = Math.ceil((VIEW_H / MIN_DESIGN_ZOOM) * VIEW_MARGIN);
    if (scene.textures.exists(this.key)) scene.textures.remove(this.key);
    const created = scene.textures.createCanvas(
      this.key,
      Math.ceil(this.viewW * SCALE),
      Math.ceil(this.viewH * SCALE),
    );
    if (!created) throw new Error('[MK] could not create the lightmap canvas texture');
    this.tex = created;
    this.ctx = created.getContext();
    this.image = scene.add
      .image(0, 0, this.key)
      .setOrigin(0, 0)
      .setScale(1 / SCALE)
      .setDepth(800);

    for (const p of map.props) {
      if (p.kind !== 'torch') continue;
      const cx = p.x + 16;
      const cy = p.y + 16;
      this.lights.push({ x: cx, y: cy, radius: 170, seed: p.id * 1.7 });
      if (!cfg.torchGlows) continue;
      scene.add
        .image(cx, cy, 'fx_glow')
        .setTint(C.ember)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(810)
        .setScale(1.5 * ART_INV)
        .setAlpha(0.28);
    }

    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        if (map.tiles[y * map.width + x] !== Tile.Lava) continue;
        if (!cfg.lavaLights) continue;
        if (x % 4 !== 0 || y % 4 !== 0) continue;
        this.lights.push({ x: x * 32 + 16, y: y * 32 + 16, radius: 150, seed: x + y });
      }
    }
  }

  /** Temporary additive flash plus a hole in the darkness. */
  pulse(x: number, y: number, radius: number, color: number, durationMs = 220): void {
    const now = this.image.scene.time.now;
    this.pulses.push({ x, y, radius, until: now + durationMs });
    this.nextUpdate = 0;
    const img = this.image.scene.add
      .image(x, y, 'fx_glow')
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(812)
      .setScale((radius / 64) * 0.7 * ART_INV)
      .setAlpha(0.55);
    this.image.scene.tweens.add({
      targets: img,
      alpha: 0,
      scale: (radius / 64) * 1.1 * ART_INV,
      duration: durationMs,
      onComplete: () => img.destroy(),
    });
  }

  update(time: number, px: number, py: number, cam?: Phaser.Cameras.Scene2D.Camera): void {
    if (time < this.nextUpdate) return;
    this.nextUpdate = time + this.updateMs;
    const now = time;
    this.pulses = this.pulses.filter((p) => p.until > now);

    // Keep the lightmap centred on what the camera can see. Falls back to the
    // player when a scene does not pass a camera.
    const view = cam?.worldView;
    const framed = view && view.width > 0 && view.height > 0 ? view : undefined;
    const ox = framed ? framed.centerX - this.viewW / 2 : px - this.viewW / 2;
    const oy = framed ? framed.centerY - this.viewH / 2 : py - this.viewH / 2;
    if (ox !== this.originX || oy !== this.originY) {
      this.originX = ox;
      this.originY = oy;
      this.image.setPosition(ox, oy);
    }

    const ctx = this.ctx;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, this.tex.width, this.tex.height);
    ctx.fillStyle = this.dark;
    ctx.fillRect(0, 0, this.tex.width, this.tex.height);
    ctx.globalCompositeOperation = 'destination-out';

    for (const l of this.lights) {
      const flicker = 0.94 + Math.sin(time * 0.007 + l.seed) * 0.06;
      const radius = l.radius * flicker;
      const lx = l.x - ox;
      const ly = l.y - oy;
      if (lx < -radius || ly < -radius || lx > this.viewW + radius || ly > this.viewH + radius) {
        continue;
      }
      this.cut(lx, ly, radius);
    }
    for (const p of this.pulses) {
      const t = Phaser.Math.Clamp((p.until - now) / 240, 0, 1);
      this.cut(p.x - ox, p.y - oy, p.radius * (0.7 + 0.3 * t));
    }
    this.cut(px - ox, py - oy, 230);

    ctx.globalCompositeOperation = 'source-over';
    this.tex.refresh();
  }

  private cut(x: number, y: number, radius: number): void {
    const ctx = this.ctx;
    const cx = x * SCALE;
    const cy = y * SCALE;
    const r = Math.max(3, radius * SCALE);
    const g = ctx.createRadialGradient(cx, cy, r * 0.18, cx, cy, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.45, 'rgba(0,0,0,0.82)');
    g.addColorStop(0.75, 'rgba(0,0,0,0.35)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  destroy(): void {
    const scene = this.image.scene;
    this.image.destroy();
    if (scene?.textures.exists(this.key)) scene.textures.remove(this.key);
  }
}
