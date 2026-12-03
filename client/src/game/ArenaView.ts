import Phaser from 'phaser';
import { MAP_PX_H, MAP_PX_W, RENDER_SCALE, TILE_SIZE, Tile, type MapDef } from '@shared';
import { C } from '../art/palette';
import { ART_INV } from '../art/pixel';
import { paintWallShadows } from '../art/tileShade';
import { drawParkBackdrop } from './parkBackdrop';

interface Torch {
  img: Phaser.GameObjects.Image;
  phase: number;
}

/**
 * The SVG background is rasterized at runtime, which can fail silently on a
 * low-memory device and leave an empty texture. Sample a few pixels so the
 * arena can fall back to a drawn backdrop instead of showing a black map.
 */
function textureUsable(scene: Phaser.Scene, key: string): boolean {
  if (!scene.textures.exists(key)) return false;
  const tex = scene.textures.get(key);
  if (!tex || tex.key === '__MISSING') return false;
  const source = tex.getSourceImage() as
    | HTMLImageElement
    | HTMLCanvasElement
    | ImageBitmap
    | undefined;
  if (!source) return false;
  const img = source as HTMLImageElement;
  const w = Number(img.naturalWidth ?? img.width ?? 0);
  const h = Number(img.naturalHeight ?? img.height ?? 0);
  if (w < 2 || h < 2) return false;
  if (typeof document === 'undefined') return true;
  try {
    const probe = document.createElement('canvas');
    probe.width = 16;
    probe.height = 16;
    const ctx = probe.getContext('2d', { willReadFrequently: true });
    if (!ctx) return true;
    ctx.drawImage(source as CanvasImageSource, 0, 0, 16, 16);
    const data = ctx.getImageData(0, 0, 16, 16).data;
    let painted = 0;
    let luma = 0;
    let bright = 0;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3]!;
      if (a <= 8) continue;
      painted++;
      const l = (data[i]! + data[i + 1]! + data[i + 2]!) / 3;
      luma += l;
      if (l > 90) bright++;
    }
    // Reject an empty texture, a mostly transparent one, and one that
    // rasterized dark (a failed SVG gradient often leaves black fills). The
    // park art is a bright daytime scene, so a low average luma or too few
    // bright pixels means the raster is broken.
    return painted > 200 && luma / painted > 60 && bright / painted > 0.3;
  } catch {
    // A failed decode or a tainted canvas is not usable. The park art is a
    // same-origin data URI, so an exception here means the raster is broken.
    return false;
  }
}

/**
 * Static arena map: floor tiles, props and torches. The server owns the match;
 * sudden-death crumble and prop breaks arrive as events and repaint in place.
 */
export class ArenaView {
  private torches: Torch[] = [];
  private props = new Map<number, Phaser.GameObjects.Image[]>();
  private rt: Phaser.GameObjects.RenderTexture | null = null;
  private map: MapDef;
  private readonly isPark: boolean;
  private readonly scene: Phaser.Scene;
  private lavaTiles = new Map<string, Phaser.GameObjects.Image>();

  constructor(scene: Phaser.Scene, map: MapDef) {
    this.map = map;
    this.scene = scene;
    this.isPark = map.id === 'park';
    if (this.isPark) {
      // Smooth-vector background. Sudden-death lava is drawn as individual
      // tiles, so no full-size overlay texture is needed (and no large render
      // target that can fail on a memory-tight phone). If the rasterized SVG
      // is missing or unusable, draw the same layout from the tile grid.
      if (textureUsable(scene, 'park_bg')) {
        scene.add
          .image(0, 0, 'park_bg')
          .setOrigin(0, 0)
          .setDisplaySize(MAP_PX_W, MAP_PX_H)
          .setDepth(0);
      } else {
        console.warn('[MK] park background unusable; drawing the fallback backdrop');
        drawParkBackdrop(scene, map);
      }
    } else {
      // The map is baked at the denser texture scale and displayed back at the
      // original world size, so every tile keeps its exact world footprint.
      this.rt = scene.add
        .renderTexture(0, 0, MAP_PX_W * RENDER_SCALE, MAP_PX_H * RENDER_SCALE)
        .setOrigin(0, 0)
        .setScale(ART_INV)
        .setDepth(0);
      this.rt.beginDraw();
      for (let y = 0; y < map.height; y++) {
        for (let x = 0; x < map.width; x++) {
          this.batch(map.tiles[y * map.width + x] ?? Tile.Floor, x, y);
        }
      }
      paintWallShadows(this.rt, map);
      this.rt.endDraw();
    }

    for (const def of map.props) {
      if (def.kind === 'torch') {
        const img = scene.add
          .image(def.x + 16, def.y + 16, 'torch_0')
          .setScale(ART_INV)
          .setOrigin(0.5)
          .setDepth(def.y + 20);
        this.torches.push({ img, phase: (def.id * 1.7) % 2 });
        continue;
      }
      const key =
        def.kind === 'crate'
          ? 'crate_0'
          : def.kind === 'barrel'
            ? 'barrel_0'
            : def.kind === 'pillar'
              ? 'pillar_0'
              : def.kind === 'dummy'
                ? 'dummy'
                : null;
      if (!key) continue;
      const shadow = scene.add
        .image(def.x + def.w / 2, def.y + def.h - 3, 'fx_shadow')
        .setScale((def.w / 32) * ART_INV, (def.h / 32) * ART_INV)
        .setAlpha(0.55)
        .setDepth(def.y - 1);
      const img = scene.add
        .image(def.x + def.w / 2, def.y + def.h / 2, key)
        .setScale(ART_INV)
        .setOrigin(0.5)
        .setDepth(def.y + def.h);
      this.props.set(def.id, [img, shadow]);
    }

    if (!this.isPark) {
      const glow = scene.add
        .image(MAP_PX_W / 2, MAP_PX_H / 2, 'fx_glow')
        .setTint(C.ember)
        .setScale(9 * ART_INV, 6 * ART_INV)
        .setAlpha(0.05)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(780);
      void glow;
    }
  }

  private batch(t: number, x: number, y: number): void {
    const rt = this.rt;
    if (!rt) return;
    const px = x * TILE_SIZE * RENDER_SCALE;
    const py = y * TILE_SIZE * RENDER_SCALE;
    const variant = (x * 7 + y * 13) % 3;
    if (t === Tile.Wall) rt.batchDraw(`tile_wall_${variant}`, px, py);
    else if (t === Tile.Chasm) rt.batchDraw('tile_chasm', px, py);
    else if (t === Tile.Door) rt.batchDraw('tile_door', px, py);
    else if (t === Tile.Lava) rt.batchDraw('tile_lava_0', px, py);
    else if (t === Tile.Bush) rt.batchDraw('tile_bush_0', px, py);
    else if (t === Tile.Spike) rt.batchDraw('tile_spike_0', px, py);
    else if (t === Tile.Pad) rt.batchDraw('tile_pad', px, py);
    else if (t === Tile.Teleport) rt.batchDraw('tile_teleport_0', px, py);
    else rt.batchDraw(`tile_floor_${variant}`, px, py);
  }

  /**
   * Repaint a tile and its neighbours, then re-stamp the surrounding wall
   * shadows so a lava/crumble tile does not leave a stale shadow behind.
   */
  setTile(x: number, y: number, t: number): void {
    const { width, height, tiles } = this.map;
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    tiles[y * width + x] = t;
    if (this.isPark) {
      // The vector background owns the base art; only the sudden-death lava
      // overlay needs adding. The server never converts lava back to floor.
      if (t !== Tile.Lava) return;
      const key = `${x},${y}`;
      if (this.lavaTiles.has(key)) return;
      const img = this.scene.add
        .image(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2, 'tile_lava_0')
        .setScale(ART_INV)
        .setDepth(1);
      this.lavaTiles.set(key, img);
      return;
    }
    const rt = this.rt;
    if (!rt) return;
    const x0 = Math.max(0, x - 1);
    const y0 = Math.max(0, y - 1);
    const x1 = Math.min(width - 1, x + 1);
    const y1 = Math.min(height - 1, y + 1);
    rt.beginDraw();
    for (let vy = y0; vy <= y1; vy++) {
      for (let vx = x0; vx <= x1; vx++) {
        rt.batchDraw(
          this.tileKey(tiles[vy * width + vx] ?? Tile.Floor, vx, vy),
          vx * TILE_SIZE * RENDER_SCALE,
          vy * TILE_SIZE * RENDER_SCALE,
        );
      }
    }
    paintWallShadows(rt, this.map, { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
    rt.endDraw();
  }

  private tileKey(t: number, x: number, y: number): string {
    const variant = (x * 7 + y * 13) % 3;
    if (t === Tile.Lava) return 'tile_lava_0';
    if (t === Tile.Chasm) return 'tile_chasm';
    if (t === Tile.Wall) return `tile_wall_${variant}`;
    if (t === Tile.Bush) return 'tile_bush_0';
    if (t === Tile.Spike) return 'tile_spike_0';
    if (t === Tile.Pad) return 'tile_pad';
    if (t === Tile.Teleport) return 'tile_teleport_0';
    return `tile_floor_${variant}`;
  }

  /** Hide a destroyed barrel, crate or pillar by its map prop id. */
  breakProp(id: number): void {
    const parts = this.props.get(id);
    if (!parts) return;
    for (const p of parts) p.destroy();
    this.props.delete(id);
  }

  update(time: number): void {
    for (const t of this.torches) {
      const frame = Math.floor(time / 190 + t.phase) % 2;
      t.img.setTexture(`torch_${frame}`);
    }
  }
}
