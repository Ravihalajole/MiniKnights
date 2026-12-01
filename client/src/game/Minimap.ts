import Phaser from 'phaser';
import { MAP_PX_H, MAP_PX_W, RENDER_SCALE, TILE_SIZE, Tile, type MapDef } from '@shared';
import { C, css } from '../art/palette';
import { ART_INV, makeTexture } from '../art/pixel';
import type { Player } from './Player';
import type { PropSystem } from './Props';

const CELL = 3;

/** 144×108 radar: pre-rendered map, live props, player dot and viewport rect. */
export class Minimap {
  private scene: Phaser.Scene;
  private map: MapDef;
  private base: Phaser.GameObjects.Image;
  private dynamic: Phaser.GameObjects.Graphics;
  private frame: Phaser.GameObjects.Graphics;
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

    const key = 'minimap_base';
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
            let color: number | null = null;
            if (t === Tile.Wall || t === Tile.Door) color = C.stone;
            else if (t === Tile.Lava) color = C.lava;
            else if (t === Tile.Chasm) color = C.void;
            else if (t === Tile.Bush) color = C.moss;
            else if (t === Tile.Spike) color = C.steel;
            else if (t === Tile.Pad) color = C.ice;
            else if (t === Tile.Teleport) color = C.arcane;
            else if (t === Tile.Crumble) color = C.stoneLit;
            if (color === null) continue;
            ctx.fillStyle = css(color);
            ctx.fillRect(tx * CELL, ty * CELL, CELL, CELL);
          }
        }
      },
      { artScale: RENDER_SCALE, superSample: 1, nearest: true },
    );

    this.base = scene.add.image(x, y, key).setOrigin(0, 0).setScale(ART_INV).setDepth(10);
    this.dynamic = scene.add.graphics().setDepth(11);
    this.frame = scene.add.graphics().setDepth(12);
    this.frame.lineStyle(2, C.steel, 0.9);
    this.frame.strokeRect(x - 3, y - 3, this.width + 6, this.height + 6);
    this.frame.lineStyle(1, C.void, 1);
    this.frame.strokeRect(x - 5, y - 5, this.width + 10, this.height + 10);
    this.frame.fillStyle(C.ink, 0.65);
    this.frame.fillRect(x - 5, y - 20, 66, 14);
    scene.add
      .text(x - 3, y - 19, 'FOUNDRY', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#9aa8bc',
        resolution: RENDER_SCALE,
      })
      .setDepth(13);
  }

  update(time: number, player: Player, props: PropSystem, cam: Phaser.Cameras.Scene2D.Camera): void {
    if (time < this.next) return;
    this.next = time + 100;

    const g = this.dynamic;
    g.clear();

    for (const p of props.radarDots) {
      g.fillStyle(p.color, 0.9);
      g.fillRect(this.x + (p.x / TILE_SIZE) * CELL - 1, this.y + (p.y / TILE_SIZE) * CELL - 1, 2, 2);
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
  }
}
