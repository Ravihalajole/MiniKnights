import Phaser from 'phaser';
import { TILE_SIZE, Tile, type MapDef } from '@shared';
import { C, mix } from '../art/palette';

export const RADAR_W = 116;
export const RADAR_H = 88;
export const RADAR_MARGIN = 12;
/** World pixels from the player to the edge of the local radar window. */
const RANGE = 300;

export interface RadarBlip {
  x: number;
  y: number;
  aim: number;
  alive: boolean;
}

export interface RadarChest {
  x: number;
  y: number;
  ready: boolean;
}

/**
 * Small local PvP radar in the top-right corner. It shows a cropped window of
 * the arena around the player (not the whole map), teammates/enemies as dots
 * with their facing, and the power crate clamped to the edge when it is out of
 * view. Redrawn at ~11 Hz so it costs almost nothing on a phone.
 */
export class PvpRadar {
  private map: MapDef;
  private x: number;
  private y: number;
  private w = RADAR_W;
  private h = RADAR_H;
  private g: Phaser.GameObjects.Graphics;
  private title: Phaser.GameObjects.Text;
  private next = 0;
  private readonly park: boolean;

  constructor(scene: Phaser.Scene, map: MapDef, x: number, y: number) {
    this.map = map;
    this.park = map.id === 'park';
    this.x = x;
    this.y = y;
    this.g = scene.add.graphics().setDepth(5);
    this.title = scene.add
      .text(x + 6, y + 2, 'RADAR', {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#9aa8bc',
        letterSpacing: 1,
      })
      .setDepth(6);
  }

  update(time: number, px: number, py: number, aim: number, blips: RadarBlip[], chest: RadarChest | null): void {
    if (time < this.next) return;
    this.next = time + 90;

    const g = this.g;
    const { x, y, w, h } = this;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const s = Math.min(w, h) / (RANGE * 2);
    const cell = TILE_SIZE * s;
    g.clear();

    // Park grass is bright, so the local radar must not be a black hole either.
    g.fillStyle(C.ink, 0.86);
    g.fillRect(x, y, w, h);
    g.fillStyle(this.park ? mix(C.leaf, C.white, 0.22) : C.slate, 0.7);
    g.fillRect(x, y, w, h);

    // Only draw tiles whose full cell lands inside the panel; the edge stays a
    // clean frame instead of leaking map pixels over the HUD.
    const tx0 = Math.max(0, Math.floor((px - RANGE) / TILE_SIZE) - 1);
    const tx1 = Math.min(this.map.width - 1, Math.ceil((px + RANGE) / TILE_SIZE) + 1);
    const ty0 = Math.max(0, Math.floor((py - RANGE) / TILE_SIZE) - 1);
    const ty1 = Math.min(this.map.height - 1, Math.ceil((py + RANGE) / TILE_SIZE) + 1);
    const half = cell / 2;
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const t = this.map.tiles[ty * this.map.width + tx] ?? Tile.Floor;
        const color = tileColor(t, this.park);
        if (color === null) continue;
        const sx = cx + (tx * TILE_SIZE + TILE_SIZE / 2 - px) * s;
        const sy = cy + (ty * TILE_SIZE + TILE_SIZE / 2 - py) * s;
        if (sx - half < x || sx + half > x + w || sy - half < y + 12 || sy + half > y + h) continue;
        g.fillStyle(color, t === Tile.Chasm ? 0.95 : 0.85);
        g.fillRect(sx - half, sy - half, cell + 0.4, cell + 0.4);
      }
    }

    for (const b of blips) {
      const bx = cx + (b.x - px) * s;
      const by = cy + (b.y - py) * s;
      const inside = bx > x + 5 && bx < x + w - 5 && by > y + 15 && by < y + h - 5;
      const color = b.alive ? C.blood : C.steel;
      if (inside) {
        g.fillStyle(C.void, 0.85);
        g.fillCircle(bx, by, 3.4);
        g.fillStyle(color, 1);
        g.fillCircle(bx, by, 2.2);
        const a = b.aim;
        g.lineStyle(1, color, 0.85);
        g.lineBetween(bx, by, bx + Math.cos(a) * 5, by + Math.sin(a) * 5);
      } else {
        this.edgeArrow(g, bx, by, cx, cy, color);
      }
    }

    if (chest) {
      const chx = cx + (chest.x - px) * s;
      const chy = cy + (chest.y - py) * s;
      const inside = chx > x + 5 && chx < x + w - 5 && chy > y + 15 && chy < y + h - 5;
      const glow = chest.ready ? 0.65 + 0.35 * Math.sin(time * 0.008) : 0.55;
      if (inside) {
        diamond(g, chx, chy, chest.ready ? 4.6 : 3.6, C.gold, glow);
        g.lineStyle(1, C.void, 0.6);
        g.strokeCircle(chx, chy, 6);
      } else {
        this.edgeArrow(g, chx, chy, cx, cy, C.gold, glow);
      }
    }

    // Self: always the centre of the local window.
    g.fillStyle(C.void, 0.9);
    g.fillCircle(cx, cy, 4.2);
    g.fillStyle(C.gold, 1);
    g.fillCircle(cx, cy, 2.6);
    g.lineStyle(1.2, C.ice, 0.85);
    g.lineBetween(cx, cy, cx + Math.cos(aim) * 8, cy + Math.sin(aim) * 8);

    g.fillStyle(C.ink, 0.85);
    g.fillRect(x, y, 48, 12);
    g.lineStyle(1.5, C.steel, 0.85);
    g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    g.lineStyle(2, C.gold, 0.9);
    g.lineBetween(x + w - 14, y + 0.5, x + w - 0.5, y + 0.5);
    g.lineBetween(x + w - 0.5, y + 0.5, x + w - 0.5, y + 14);
  }

  /** Clamp an off-screen marker to the panel edge and point it outward. */
  private edgeArrow(
    g: Phaser.GameObjects.Graphics,
    bx: number,
    by: number,
    cx: number,
    cy: number,
    color: number,
    alpha = 1,
  ): void {
    const { x, y, w, h } = this;
    const minX = x + 7;
    const maxX = x + w - 7;
    const minY = y + 17;
    const maxY = y + h - 7;
    const ex = Phaser.Math.Clamp(bx, minX, maxX);
    const ey = Phaser.Math.Clamp(by, minY, maxY);
    const a = Math.atan2(by - cy, bx - cx);
    const r = 4.4;
    g.fillStyle(color, alpha);
    g.fillTriangle(
      ex + Math.cos(a) * r * 1.5,
      ey + Math.sin(a) * r * 1.5,
      ex + Math.cos(a + 2.5) * r,
      ey + Math.sin(a + 2.5) * r,
      ex + Math.cos(a - 2.5) * r,
      ey + Math.sin(a - 2.5) * r,
    );
  }

  destroy(): void {
    this.g.destroy();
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

function diamond(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  r: number,
  color: number,
  alpha: number,
): void {
  g.fillStyle(color, alpha);
  g.fillTriangle(x, y - r, x + r, y, x, y + r);
  g.fillTriangle(x, y - r, x - r, y, x, y + r);
}
