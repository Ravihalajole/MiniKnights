import Phaser from 'phaser';
import {
  LAVA_DPS,
  LAVA_SLOW,
  MAP_PX_H,
  MAP_PX_W,
  PAD_COOLDOWN,
  PLAYER_RADIUS,
  POND_EDGE_COOLDOWN,
  POND_EDGE_DAMAGE,
  POND_EDGE_SLOW,
  RENDER_SCALE,
  SPIKE_DAMAGE,
  SPIKE_DOWN_TIME,
  SPIKE_UP_TIME,
  TELEPORT_CHANNEL,
  TILE_SIZE,
  Tile,
  FAUNA_BUMP_COOLDOWN,
  buildParkFauna,
  circleHitsGrid,
  damageDuck as hurtDuck,
  duckAlive,
  faunaPoseAt,
  isChasmEdge,
  makeDuckStates,
  raycastGrid,
  type DuckState,
  type FaunaPath,
  type FaunaPose,
  type GridRayHit,
  type MapDef,
} from '@shared';
import { C } from '../art/palette';
import { ART_INV } from '../art/pixel';
import { addParkPropOverlays } from '../art/parkOverlay';
import { paintWallShadows } from '../art/tileShade';
import { Sfx } from '../audio/sfx';
import type { Juice } from './Juice';
import type { Lighting } from './Lighting';
import { drawParkBackdrop } from './parkBackdrop';
import { PropSystem, type PropHooks } from './Props';
import type { Player } from './Player';
import { textureUsable } from './textureCheck';

interface SpikeTile {
  sprite: Phaser.GameObjects.Image;
  offset: number;
}

/**
 * Per-tile spike phase offset shared by the sprite animation and the damage
 * check, so a trap never looks retracted while it cuts the player.
 */
function spikePhaseOffset(tx: number, ty: number, width: number): number {
  const idx = ((tx + ty * width) % 20 + 20) % 20;
  return idx / 10;
}

export class World {
  readonly map: MapDef;
  readonly props: PropSystem;
  private scene: Phaser.Scene;
  private rt: Phaser.GameObjects.RenderTexture | null;
  private lava: Phaser.GameObjects.Image[] = [];
  private bushes: Phaser.GameObjects.Image[] = [];
  private spikes: SpikeTile[] = [];
  private teleports: Phaser.GameObjects.Image[] = [];
  private teleportPoints: { x: number; y: number }[] = [];
  private teleportChannel = 0;
  private lavaDamageTimer = 0;
  private spikeCd = 0;
  private pondCd = 0;
  private padCd = 0;
  private juice: Juice;
  private lighting: Lighting;
  private fauna: readonly FaunaPath[] = [];
  private faunaSprites: Phaser.GameObjects.Image[] = [];
  private faunaWakes: (Phaser.GameObjects.Image | null)[] = [];
  private faunaPoses: FaunaPose[] = [];
  private duckStates: DuckState[] = [];
  private faunaCd = 0;

  constructor(
    scene: Phaser.Scene,
    map: MapDef,
    juice: Juice,
    lighting: Lighting,
    hooks: PropHooks,
  ) {
    this.scene = scene;
    this.map = map;
    this.juice = juice;
    this.lighting = lighting;
    // The Park ships a baked 2048×1536 backdrop. Building the usual 2×
    // full-map render texture on top of it doubles the largest allocation in
    // the game, which is what used to leave memory-tight phones black.
    this.rt =
      map.id === 'park'
        ? null
        : scene.add
            .renderTexture(0, 0, MAP_PX_W * RENDER_SCALE, MAP_PX_H * RENDER_SCALE)
            .setOrigin(0, 0)
            .setScale(ART_INV)
            .setDepth(0);
    this.props = new PropSystem(scene, map, juice, lighting, hooks);
    this.fauna = buildParkFauna(map);
    this.buildFauna();
    this.buildTiles();
  }

  private buildFauna(): void {
    this.duckStates = makeDuckStates(this.fauna);
    for (const fauna of this.fauna) {
      const scale = (fauna.kind === 'paddle' ? 1.3 : 1.55) * ART_INV;
      this.faunaSprites.push(this.scene.add.image(0, 0, 'duck_0').setScale(scale).setDepth(20));
      this.faunaPoses.push(faunaPoseAt(fauna, 0));
      this.faunaWakes.push(
        fauna.kind === 'paddle'
          ? this.scene.add.image(0, 0, 'fx_ring').setTint(C.ice).setDepth(19)
          : null,
      );
    }
  }

  /**
   * Move the ducks every frame and apply their bump to the local player. The
   * server runs the same pose function for PvP, so a duck that looks like it
   * hit you on screen is the duck that hit you on the server.
   */
  private updateFauna(time: number, dt: number, player: Player): void {
    if (this.fauna.length === 0) return;
    const t = time / 1000;
    this.faunaCd = Math.max(0, this.faunaCd - dt);
    for (let i = 0; i < this.fauna.length; i++) {
      const fauna = this.fauna[i]!;
      const state = this.duckStates[i]!;
      const img = this.faunaSprites[i]!;
      const wake = this.faunaWakes[i];
      if (!duckAlive(state, t)) {
        img.setVisible(false);
        wake?.setVisible(false);
        continue;
      }
      if (!img.visible) img.setVisible(true);
      if (wake && !wake.visible) wake.setVisible(true);
      const pose = faunaPoseAt(fauna, t);
      this.faunaPoses[i] = pose;
      img
        .setTexture(`duck_${Math.floor(t * 4 + i) % 2}`)
        .setPosition(pose.x, pose.y + Math.sin(t * 6 + i) * 1.5)
        .setDepth(pose.y + 2)
        .setFlipX(pose.vx < 0);
      if (wake) {
        wake
          .setPosition(pose.x, pose.y + 4)
          .setDepth(pose.y + 1)
          .setAlpha(0.2 + 0.1 * Math.sin(t * 3 + i))
          .setScale((0.36 + 0.07 * Math.sin(t * 2 + i)) * ART_INV);
      }
    }
    if (player.dead || this.faunaCd > 0) return;
    for (let i = 0; i < this.fauna.length; i++) {
      const fauna = this.fauna[i]!;
      if (!duckAlive(this.duckStates[i]!, t)) continue;
      const pose = this.faunaPoses[i]!;
      const dx = player.body.x - pose.x;
      const dy = player.body.y - pose.y;
      const d = Math.hypot(dx, dy);
      if (d >= fauna.radius + PLAYER_RADIUS || this.faunaCd > 0) continue;
      this.faunaCd = FAUNA_BUMP_COOLDOWN;
      const nx = d > 0.001 ? dx / d : 1;
      const ny = d > 0.001 ? dy / d : 0;
      player.takeDamage(fauna.damage, pose.x, pose.y, true);
      if (player.dead) return;
      player.body.vx = nx * fauna.knockback;
      player.body.vy = ny * fauna.knockback;
      player.body.dashTime = 0;
      this.juice.burst(pose.x, pose.y, 6, C.bone, 80, 0.4, 'fx_pixel', 1);
      Sfx.play('quack', { pitch: 0.95 + (i % 3) * 0.08 });
    }
  }

  /** Index of the first living duck a projectile overlaps, if any. */
  duckAt(x: number, y: number, radius: number): number | null {
    const t = this.scene.time.now / 1000;
    for (let i = 0; i < this.fauna.length; i++) {
      if (!duckAlive(this.duckStates[i]!, t)) continue;
      const pose = this.faunaPoses[i];
      if (!pose) continue;
      if (Math.hypot(x - pose.x, y - pose.y) <= this.fauna[i]!.radius + radius) return i;
    }
    return null;
  }

  /** Gunfire damage on a duck. Returns true when this hit downs it. */
  damageDuck(index: number, amount: number, sx: number, sy: number): boolean {
    const state = this.duckStates[index];
    if (!state) return false;
    const t = this.scene.time.now / 1000;
    if (!duckAlive(state, t)) return false;
    const killed = hurtDuck(state, amount, t);
    const pose = this.faunaPoses[index] ?? { x: sx, y: sy };
    this.juice.damageNumber(pose.x, pose.y - 12, amount, C.bone);
    this.juice.burst(sx, sy, 4, C.bone, 110, 0.3, 'fx_pixel', 1.4);
    if (!killed) return false;
    this.faunaSprites[index]?.setVisible(false);
    this.faunaWakes[index]?.setVisible(false);
    this.juice.burst(pose.x, pose.y, 14, C.bone, 140, 0.6, 'fx_pixel', 2);
    Sfx.play('quack', { pitch: 0.8, volume: 0.9 });
    return true;
  }

  private buildParkBackdrop(): void {
    if (textureUsable(this.scene, 'park_bg')) {
      this.scene.add
        .image(0, 0, 'park_bg')
        .setOrigin(0, 0)
        .setDisplaySize(MAP_PX_W, MAP_PX_H)
        .setDepth(0);
      addParkPropOverlays(this.scene);
    } else {
      console.warn('[MK] park background unusable; drawing the fallback backdrop');
      drawParkBackdrop(this.scene, this.map);
    }
  }

  private buildTiles(): void {
    const rt = this.rt;
    if (this.map.id === 'park') this.buildParkBackdrop();
    rt?.beginDraw();
    for (let y = 0; y < this.map.height; y++) {
      for (let x = 0; x < this.map.width; x++) {
        const t = this.map.tiles[y * this.map.width + x] ?? Tile.Floor;
        const wx = x * TILE_SIZE;
        const wy = y * TILE_SIZE;
        const px = wx * RENDER_SCALE;
        const py = wy * RENDER_SCALE;
        const variant = (x * 7 + y * 13) % 3;
        if (t === Tile.Wall) {
          rt?.batchDraw(`tile_wall_${variant}`, px, py);
        } else if (t === Tile.Chasm) {
          rt?.batchDraw('tile_chasm', px, py);
        } else if (t === Tile.Door) {
          rt?.batchDraw('tile_door', px, py);
        } else {
          rt?.batchDraw(`tile_floor_${variant}`, px, py);
          // The baked Park backdrop already paints its bushes, pads and fire
          // pits. Stamping the shared tile sprites over it made those details
          // look like stickers on top of the art. Spike beds are the exception:
          // they stay live so the game's own trap sprite matches the cycle.
          if (this.map.id === 'park') {
            if (t === Tile.Spike) {
              const s = this.scene.add
                .image(wx + 16, wy + 16, 'tile_spike_1')
                .setScale(ART_INV)
                .setDepth(2);
              this.spikes.push({ sprite: s, offset: spikePhaseOffset(x, y, this.map.width) });
            }
            continue;
          }
          if (t === Tile.Lava) {
            const s = this.scene.add.image(wx + 16, wy + 16, 'tile_lava_0').setScale(ART_INV).setDepth(1);
            this.lava.push(s);
          } else if (t === Tile.Bush) {
            const s = this.scene.add.image(wx + 16, wy + 16, 'tile_bush_0').setScale(ART_INV).setDepth(2);
            this.bushes.push(s);
          } else if (t === Tile.Spike) {
            const s = this.scene.add.image(wx + 16, wy + 16, 'tile_spike_1').setScale(ART_INV).setDepth(2);
            this.spikes.push({ sprite: s, offset: spikePhaseOffset(x, y, this.map.width) });
          } else if (t === Tile.Pad) {
            this.scene.add.image(wx + 16, wy + 16, 'tile_pad').setScale(ART_INV).setDepth(2);
          } else if (t === Tile.Teleport) {
            const s = this.scene.add.image(wx + 16, wy + 16, 'tile_teleport_0').setScale(ART_INV).setDepth(2);
            this.teleports.push(s);
            this.teleportPoints.push({ x: wx + 16, y: wy + 16 });
          }
        }
      }
    }
    if (rt) {
      paintWallShadows(rt, this.map);
      rt.endDraw();
      this.addWallTops();
    }
  }

  /**
   * The baked wall art sits at depth 0, so a knight whose boots overlap the
   * wall's lit top face used to be painted over the stone. Copy each wall tile
   * with walkable ground to its north to that tile's baseline depth.
   */
  private addWallTops(): void {
    const solid = (x: number, y: number): boolean => this.isSolidTile(x, y);
    for (let y = 0; y < this.map.height; y++) {
      for (let x = 0; x < this.map.width; x++) {
        if (!solid(x, y) || solid(x, y - 1)) continue;
        this.scene.add
          .image(x * TILE_SIZE, y * TILE_SIZE, `tile_wall_${(x * 7 + y * 13) % 3}`)
          .setOrigin(0, 0)
          .setScale(ART_INV)
          .setDepth((y + 1) * TILE_SIZE);
      }
    }
  }

  isSolidTile = (tx: number, ty: number): boolean => {
    if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) return true;
    const t = this.map.tiles[ty * this.map.width + tx] ?? Tile.Wall;
    return t === Tile.Wall || t === Tile.Door || t === Tile.Crumble;
  };

  isSolidAt = (x: number, y: number): boolean => {
    return this.isSolidTile(Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE));
  };

  tileAtWorld(x: number, y: number): number {
    const tx = Math.floor(x / TILE_SIZE);
    const ty = Math.floor(y / TILE_SIZE);
    if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) return Tile.Wall;
    return this.map.tiles[ty * this.map.width + tx] ?? Tile.Wall;
  }

  canOccupy = (x: number, y: number): boolean => {
    if (circleHitsGrid(x, y, PLAYER_RADIUS, this.map.width, this.map.height, TILE_SIZE, this.isSolidTile)) {
      return false;
    }
    return this.props.canOccupy(x, y);
  };

  raycast(x0: number, y0: number, x1: number, y1: number): GridRayHit {
    return raycastGrid(x0, y0, x1, y1, TILE_SIZE, this.isSolidTile);
  }

  update(time: number, dt: number, player: Player, firing: boolean): void {
    const lavaFrame = Math.floor(time / 300) % 2;
    for (const s of this.lava) s.setTexture(`tile_lava_${lavaFrame}`);
    const bushFrame = Math.floor(time / 420) % 2;
    for (const s of this.bushes) s.setTexture(`tile_bush_${bushFrame}`);
    const tpFrame = Math.floor(time / 260) % 2;
    for (const s of this.teleports) s.setTexture(`tile_teleport_${tpFrame}`);

    const cycle = SPIKE_UP_TIME + SPIKE_DOWN_TIME;
    for (const s of this.spikes) {
      const phase = ((time / 1000 + s.offset) % cycle + cycle) % cycle;
      s.sprite.setTexture(phase < SPIKE_UP_TIME ? 'tile_spike_0' : 'tile_spike_1');
    }

    this.props.update(time, player.body.x, player.body.y);
    this.updateFauna(time, dt, player);
    if (player.dead) return;

    this.spikeCd = Math.max(0, this.spikeCd - dt);
    this.pondCd = Math.max(0, this.pondCd - dt);
    this.padCd = Math.max(0, this.padCd - dt);
    this.lavaDamageTimer -= dt;
    player.envSlow = 1;

    const tile = this.tileAtWorld(player.body.x, player.body.y);
    if (tile === Tile.Lava) {
      player.envSlow = LAVA_SLOW;
      if (this.lavaDamageTimer <= 0) {
        this.lavaDamageTimer = 0.5;
        player.takeDamage(LAVA_DPS * 0.5, player.body.x, player.body.y - 20, true);
      }
      if (Math.random() < 0.15) {
        this.juice.burst(player.body.x, player.body.y, 1, C.ember, 60, 0.5, 'fx_spark', 2);
      }
    } else if (tile === Tile.Chasm) {
      if (this.map.id === 'park') {
        const tx = Math.floor(player.body.x / TILE_SIZE);
        const ty = Math.floor(player.body.y / TILE_SIZE);
        if (isChasmEdge(this.map, tx, ty)) {
          // The pond rim is shallow: it slows you and stings, but you can wade
          // back out. One tile further in is open water and drowns the knight.
          player.envSlow = POND_EDGE_SLOW;
          if (this.pondCd <= 0) {
            this.pondCd = POND_EDGE_COOLDOWN;
            player.takeDamage(POND_EDGE_DAMAGE, player.body.x, player.body.y, true);
            this.juice.burst(player.body.x, player.body.y, 4, C.ice, 70, 0.4, 'fx_pixel', 1.4);
            Sfx.play('hit', { pitch: 1.25, volume: 0.5 });
          }
        } else {
          player.takeDamage(999, player.body.x, player.body.y, true);
          return;
        }
      } else {
        player.takeDamage(999, player.body.x, player.body.y, true);
        return;
      }
    } else if (tile === Tile.Spike) {
      const tx = Math.floor(player.body.x / TILE_SIZE);
      const ty = Math.floor(player.body.y / TILE_SIZE);
      const offset = spikePhaseOffset(tx, ty, this.map.width);
      const phase = ((time / 1000 + offset) % cycle + cycle) % cycle;
      if (phase < SPIKE_UP_TIME && this.spikeCd <= 0) {
        this.spikeCd = 0.6;
        player.takeDamage(SPIKE_DAMAGE, player.body.x, player.body.y, false);
        Sfx.play('trap', { pan: 0 });
      }
    } else if (tile === Tile.Pad && this.padCd <= 0) {
      this.padCd = PAD_COOLDOWN;
      const speed = Math.hypot(player.body.vx, player.body.vy);
      const angle = speed > 20 ? Math.atan2(player.body.vy, player.body.vx) : player.aimAngle;
      player.launch(angle);
      Sfx.play('dash', { pitch: 1.35 });
      this.lighting.pulse(player.body.x, player.body.y, 120, C.ice, 220);
    } else if (tile === Tile.Teleport) {
      this.teleportChannel += dt;
      if (this.teleportChannel >= TELEPORT_CHANNEL) {
        this.teleportChannel = 0;
        const here = { x: player.body.x, y: player.body.y };
        const target = this.teleportPoints
          .slice()
          .sort((a, b) => Math.hypot(b.x - here.x, b.y - here.y) - Math.hypot(a.x - here.x, a.y - here.y))[0];
        if (target) {
          player.teleportTo(target.x, target.y + 26);
          Sfx.play('arcane', { pitch: 1.2 });
          this.lighting.pulse(target.x, target.y, 160, C.arcane, 260);
        }
      }
    } else {
      this.teleportChannel = 0;
    }

    player.hidden = tile === Tile.Bush && !firing;
  }

  destroy(): void {
    this.rt?.destroy();
    for (const img of this.faunaSprites) img.destroy();
    for (const wake of this.faunaWakes) wake?.destroy();
    this.faunaSprites.length = 0;
    this.faunaWakes.length = 0;
  }
}
