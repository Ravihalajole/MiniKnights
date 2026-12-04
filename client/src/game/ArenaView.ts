import Phaser from 'phaser';
import { MAP_PX_H, MAP_PX_W, RENDER_SCALE, TILE_SIZE, Tile, type MapDef, type PropDef } from '@shared';
import { C } from '../art/palette';
import { ART_INV } from '../art/pixel';
import { paintWallShadows } from '../art/tileShade';
import { addParkPropOverlays } from '../art/parkOverlay';
import { drawParkBackdrop } from './parkBackdrop';
import { textureUsable } from './textureCheck';

interface Torch {
  img: Phaser.GameObjects.Image;
  phase: number;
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
        // Only the tall art is re-drawn near its own baseline, so knights pass
        // behind trees, lamps and stone walls instead of over their tops.
        addParkPropOverlays(scene);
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
      this.addWallTops(map);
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
      this.addProp(def);
    }

    if (this.isPark) {
      // The Park backdrop no longer bakes spike beds; the game's own trap sprite
      // replaces the old thorns, so the trap reads the same as every other map.
      for (let y = 0; y < map.height; y++) {
        for (let x = 0; x < map.width; x++) {
          if ((map.tiles[y * map.width + x] ?? Tile.Floor) !== Tile.Spike) continue;
          scene.add
            .image(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2, 'tile_spike_0')
            .setScale(ART_INV)
            .setDepth(2);
        }
      }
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

  /**
   * Baked walls live at depth 0, so a knight whose boots overlap the wall's lit
   * top face used to be drawn on top of the stone. Copy each wall tile that has
   * walkable ground to its north to the tile's own baseline depth instead.
   */
  private addWallTops(map: MapDef): void {
    const scene = this.scene;
    const solid = (x: number, y: number): boolean =>
      x < 0 || y < 0 || x >= map.width || y >= map.height
        ? true
        : (map.tiles[y * map.width + x] ?? Tile.Wall) === Tile.Wall;
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        if (!solid(x, y)) continue;
        if (solid(x, y - 1)) continue;
        scene.add
          .image(x * TILE_SIZE, y * TILE_SIZE, `tile_wall_${(x * 7 + y * 13) % 3}`)
          .setOrigin(0, 0)
          .setScale(ART_INV)
          .setDepth((y + 1) * TILE_SIZE);
      }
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

  /**
   * Re-draw every breakable prop. A new round restores the server's solid
   * rects, so the visuals must come back too or prediction collides with an
   * invisible crate.
   */
  restoreProps(): void {
    for (const parts of this.props.values()) {
      for (const p of parts) p.destroy();
    }
    this.props.clear();
    for (const def of this.map.props) {
      if (def.kind === 'torch') continue;
      this.addProp(def);
    }
  }

  private addProp(def: PropDef): void {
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
    if (!key) return;
    const scene = this.scene;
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

  update(time: number): void {
    for (const t of this.torches) {
      const frame = Math.floor(time / 190 + t.phase) % 2;
      t.img.setTexture(`torch_${frame}`);
    }
  }
}
