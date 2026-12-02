import Phaser from 'phaser';
import { RENDER_SCALE, TILE_SIZE, Tile, type DungeonFloor, type DungeonRoom } from '@shared';
import { C } from '../art/palette';
import { ART_INV } from '../art/pixel';
import { paintWallShadows } from '../art/tileShade';

interface RoomLayer {
  rt: Phaser.GameObjects.RenderTexture;
  torches: { img: Phaser.GameObjects.Image; phase: number }[];
  props: Map<number, Phaser.GameObjects.Image>;
}

const THEME_TINT: Record<string, number> = {
  keep: 0xffffff,
  ember: 0xffc0a8,
  frozen: 0xa8d8ff,
};

/** Lazy per-room tile renderer. Only the rooms near the player keep a render texture. */
export class DungeonView {
  /** Rooms kept in memory. Each room RT is a few megabytes, so cap the cache. */
  private static readonly MAX_LAYERS = 3;
  private scene: Phaser.Scene;
  private floor: DungeonFloor;
  private layers = new Map<number, RoomLayer>();
  private pending: RoomLayer[] = [];
  private current = -1;
  private doors: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, floor: DungeonFloor) {
    this.scene = scene;
    this.floor = floor;
    this.doors = scene.add.graphics().setDepth(1);
    const glow = scene.add
      .image((floor.width * TILE_SIZE) / 2, (floor.height * TILE_SIZE) / 2, 'fx_glow')
      .setTint(floor.theme === 'ember' ? C.ember : floor.theme === 'frozen' ? C.ice : C.arcane)
      .setScale(20 * ART_INV, 16 * ART_INV)
      .setAlpha(0.035)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(780);
    void glow;
  }

  private build(room: DungeonRoom): RoomLayer {
    const px = room.x * TILE_SIZE;
    const py = room.y * TILE_SIZE;
    const rt = this.scene.add
      .renderTexture(px, py, room.w * TILE_SIZE * RENDER_SCALE, room.h * TILE_SIZE * RENDER_SCALE)
      .setOrigin(0, 0)
      .setScale(ART_INV)
      .setDepth(0);
    rt.beginDraw();
    for (let y = room.y; y < room.y + room.h; y++) {
      for (let x = room.x; x < room.x + room.w; x++) {
        const t = this.floor.tiles[y * this.floor.width + x] ?? Tile.Wall;
        const vx = (x - room.x) * TILE_SIZE * RENDER_SCALE;
        const vy = (y - room.y) * TILE_SIZE * RENDER_SCALE;
        const variant = (x * 7 + y * 13) % 3;
        if (t === Tile.Wall) rt.batchDraw(`tile_wall_${variant}`, vx, vy);
        else if (t === Tile.Door) rt.batchDraw('tile_door', vx, vy);
        else if (t === Tile.Lava) rt.batchDraw('tile_lava_0', vx, vy);
        else rt.batchDraw(`tile_floor_${variant}`, vx, vy);
      }
    }
    paintWallShadows(rt, this.floor, { x: room.x, y: room.y, w: room.w, h: room.h });
    rt.endDraw();
    const tint = THEME_TINT[this.floor.theme];
    if (tint && tint !== 0xffffff) {
      this.scene.add
        .rectangle(px, py, room.w * TILE_SIZE, room.h * TILE_SIZE, tint, 0.1)
        .setOrigin(0, 0)
        .setDepth(1);
    }

    const torches: RoomLayer['torches'] = [];
    const props = new Map<number, Phaser.GameObjects.Image>();
    for (const def of this.floor.props) {
      if (def.x < px || def.x >= px + room.w * TILE_SIZE) continue;
      if (def.y < py || def.y >= py + room.h * TILE_SIZE) continue;
      if (def.kind === 'torch') {
        const img = this.scene.add
          .image(def.x + 16, def.y + 16, 'torch_0')
          .setScale(ART_INV)
          .setOrigin(0.5)
          .setDepth(def.y + 20);
        torches.push({ img, phase: (def.id * 1.7) % 2 });
        continue;
      }
      const key =
        def.kind === 'crate'
          ? 'crate_0'
          : def.kind === 'barrel'
            ? 'barrel_0'
            : def.kind === 'pillar'
              ? 'pillar_0'
              : def.kind === 'chest'
                ? 'chest'
                : def.kind === 'shrine'
                  ? 'shrine'
                  : null;
      if (!key) continue;
      this.scene.add
        .image(def.x + def.w / 2, def.y + def.h - 3, 'fx_shadow')
        .setScale((def.w / 32) * ART_INV, (def.h / 24) * ART_INV)
        .setAlpha(0.5)
        .setDepth(def.y - 1);
      const img = this.scene.add
        .image(def.x + def.w / 2, def.y + def.h / 2, key)
        .setScale(ART_INV)
        .setOrigin(0.5)
        .setDepth(def.y + def.h);
      if (def.kind === 'chest' || def.kind === 'shrine') props.set(def.id, img);
    }
    return { rt, torches, props };
  }

  /** Call every frame with the local room id. */
  update(time: number, roomId: number): void {
    // Drop rooms evicted on the previous frame. Destroying between frames (and
    // never the room being drawn) avoids the Canvas renderer's null-frame case.
    if (this.pending.length > 0) {
      for (const layer of this.pending) this.dropLayer(layer);
      this.pending.length = 0;
    }
    if (roomId !== this.current) {
      this.current = roomId;
      if (!this.layers.has(roomId)) {
        const room = this.floor.rooms[roomId];
        if (room) {
          this.layers.set(roomId, this.build(room));
          this.evict(roomId);
        }
      }
    }
    // Only the room the player is in is on screen; cached rooms keep their last
    // torch frame until they are entered again.
    const active = this.layers.get(this.current);
    if (active) {
      for (const t of active.torches) {
        t.img.setTexture(`torch_${Math.floor(time / 190 + t.phase) % 2}`);
      }
    }
  }

  /** Keep the current room plus the most recent ones; queue the rest for drop. */
  private evict(keepId: number): void {
    while (this.layers.size > DungeonView.MAX_LAYERS) {
      let oldest = -1;
      for (const id of this.layers.keys()) {
        if (id !== keepId) {
          oldest = id;
          break;
        }
      }
      if (oldest < 0) break;
      const layer = this.layers.get(oldest);
      this.layers.delete(oldest);
      if (layer) this.pending.push(layer);
    }
  }

  /** Draw a slab over every sealed door so locked rooms read instantly. */
  setDoorMask(mask: number): void {
    const g = this.doors;
    g.clear();
    for (const door of this.floor.doors) {
      if ((mask & (1 << door.id)) === 0) continue;
      g.fillStyle(0x3a2418, 0.96);
      g.fillRect(door.x, door.y, door.w, door.h);
      g.lineStyle(2, 0xffb13b, 0.7);
      g.strokeRect(door.x + 1, door.y + 1, door.w - 2, door.h - 2);
      for (let i = 0; i < door.w; i += 16) {
        g.lineStyle(1, 0x7a4a24, 0.8);
        g.lineBetween(door.x + i, door.y, door.x + i, door.y + door.h);
      }
    }
  }

  /** Reflect server-side chest/shrine/pillar state on the static prop sprite. */
  setPropState(propId: number, state: number): void {
    for (const layer of this.layers.values()) {
      const img = layer.props.get(propId);
      if (!img) continue;
      img.setTint(state === 1 ? 0x555b66 : 0xffffff).setAlpha(state === 1 ? 0.55 : 1);
    }
  }

  private dropLayer(layer: RoomLayer): void {
    if (layer.rt.scene) layer.rt.destroy();
    for (const t of layer.torches) if (t.img.scene) t.img.destroy();
    for (const img of layer.props.values()) if (img.scene) img.destroy();
  }

  destroy(): void {
    for (const layer of this.layers.values()) this.dropLayer(layer);
    for (const layer of this.pending) this.dropLayer(layer);
    this.layers.clear();
    this.pending.length = 0;
    this.doors.destroy();
  }
}
