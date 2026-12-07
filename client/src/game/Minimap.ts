import Phaser from 'phaser';
import { MAP_PX_H, MAP_PX_W, RENDER_SCALE, TILE_SIZE, Tile, type MapDef } from '@shared';
import { C, css, mix } from '../art/palette';
import { ART_INV, makeTexture } from '../art/pixel';
import type { Player } from './Player';
import type { PropSystem } from './Props';
import { textureUsable } from './textureCheck';

const CELL = 3;

/** 144×108 radar: pre-rendered map, live props, player dot and viewport rect. */
export class Minimap {
  private scene: Phaser.Scene;
  private map: MapDef;
  private base: Phaser.GameObjects.Image;
  private dynamic: Phaser.GameObjects.Graphics;
  private frame: Phaser.GameObjects.Graphics;
  private title: Phaser.GameObjects.Text;
  private width: number;
  private height: number;
  private x: number;
  private y: number;
  private next = 0;

  constructor(scene: Phaser.Scene, map: MapDef, x: number, y: number) {
    this.scene = scene;
    this.map = map;
    this.x = x;
    this.y = y;
    this.width = map.width * CELL;
    this.height = map.height * CELL;

    this.base = this.parkArt(scene, map, x, y) ?? this.drawnBase(scene, map, x, y);
    this.dynamic = scene.add.graphics().setDepth(11);
    this.frame = scene.add.graphics().setDepth(12);

    this.title = scene.add
      .text(x - 3, y - 19, map.name.toUpperCase(), {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#9aa8bc',
        resolution: RENDER_SCALE,
      })
      .setDepth(13);

    const plateW = Math.max(66, this.title.width + 10);
    this.frame.lineStyle(2, C.steel, 0.9);
    this.frame.strokeRect(x - 3, y - 3, this.width + 6, this.height + 6);
    this.frame.lineStyle(1, C.void, 1);
    this.frame.strokeRect(x - 5, y - 5, this.width + 10, this.height + 10);
    this.frame.fillStyle(C.ink, 0.72);
    this.frame.fillRect(x - 5, y - 20, plateW, 14);
  }

  /**
   * The Park's baked backdrop is already a readable top-down illustration, so
   * shrink that instead of hand-colouring tiles. The old procedural base only
   * painted non-floor tiles over a near-black fill, which turned the Park (all
   * floor, grass and paths) into a black rectangle.
   */
  private parkArt(
    scene: Phaser.Scene,
    map: MapDef,
    x: number,
    y: number,
  ): Phaser.GameObjects.Image | null {
    if (map.id !== 'park' || !textureUsable(scene, 'park_bg')) return null;
    return scene.add
      .image(x, y, 'park_bg')
      .setOrigin(0, 0)
      .setDisplaySize(this.width, this.height)
      .setDepth(10);
  }

  private drawnBase(scene: Phaser.Scene, map: MapDef, x: number, y: number): Phaser.GameObjects.Image {
    const key = `minimap_base_${map.id}`;
    const park = map.id === 'park';
    // Grass reads as ground, stone reads as wall; the pond is blue rather than
    // the void black used for pits in the industrial arenas.
    const floor = park ? mix(C.leaf, C.white, 0.28) : C.slate;
    makeTexture(
      scene,
      key,
      this.width,
      this.height,
      (ctx) => {
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = css(C.ink);
        ctx.fillRect(0, 0, this.width, this.height);
        for (let ty = 0; ty < map.height; ty++) {
          for (let tx = 0; tx < map.width; tx++) {
            const t = map.tiles[ty * map.width + tx] ?? Tile.Floor;
            let color: number | null = tileColor(t, park);
            if (color === null) color = floor;
            ctx.fillStyle = css(color);
            ctx.fillRect(tx * CELL, ty * CELL, CELL, CELL);
          }
        }
      },
      { artScale: RENDER_SCALE, superSample: 1, nearest: true },
    );
    return scene.add.image(x, y, key).setOrigin(0, 0).setScale(ART_INV).setDepth(10);
  }

  update(
    time: number,
    player: Player,
    props: PropSystem,
    cam: Phaser.Cameras.Scene2D.Camera,
    rivals: () => readonly { x: number; y: number }[] = () => [],
  ): void {
    if (time < this.next) return;
    this.next = time + 100;

    const g = this.dynamic;
    g.clear();

    for (const p of props.radarDots) {
      g.fillStyle(p.color, 0.9);
      g.fillRect(this.x + (p.x / TILE_SIZE) * CELL - 1, this.y + (p.y / TILE_SIZE) * CELL - 1, 2, 2);
    }

    // Battle-royale rivals: red dots show how many fights are left and roughly
    // where, without revealing their aim. The player's dot stays white.
    for (const r of rivals()) {
      const rx = this.x + (r.x / MAP_PX_W) * this.width;
      const ry = this.y + (r.y / MAP_PX_H) * this.height;
      g.fillStyle(C.void, 0.9);
      g.fillCircle(rx, ry, 3.2);
      g.fillStyle(C.blood, 1);
      g.fillCircle(rx, ry, 2);
    }

    const px = this.x + (player.body.x / MAP_PX_W) * this.width;
    const py = this.y + (player.body.y / MAP_PX_H) * this.height;
    g.fillStyle(C.void, 0.9);
    g.fillCircle(px, py, 4);
    g.fillStyle(player.dead ? C.blood : C.white, 1);
    g.fillCircle(px, py, 2.2);
    g.lineStyle(1, C.ice, 0.8);
    g.strokeCircle(px, py, 5);

    const view = cam.worldView;
    const vx = this.x + (view.x / MAP_PX_W) * this.width;
    const vy = this.y + (view.y / MAP_PX_H) * this.height;
    const viewW = (view.width / MAP_PX_W) * this.width;
    const viewH = (view.height / MAP_PX_H) * this.height;
    g.lineStyle(1, C.silver, 0.4);
    g.strokeRect(vx, vy, viewW, viewH);

    void this.scene;
  }

  destroy(): void {
    this.base.destroy();
    this.dynamic.destroy();
    this.frame.destroy();
    this.title.destroy();
  }
}

function tileColor(t: number, park: boolean): number | null {
  if (t === Tile.Wall) return C.stone;
  if (t === Tile.Door) return C.stoneLit;
  if (t === Tile.Lava) return C.lava;
  if (t === Tile.Chasm) return park ? C.blue : C.void;
  if (t === Tile.Bush) return C.moss;
  if (t === Tile.Spike) return C.steel;
  if (t === Tile.Pad) return C.ice;
  if (t === Tile.Teleport) return C.arcane;
  if (t === Tile.Crumble) return C.stoneLit;
  return null;
}
