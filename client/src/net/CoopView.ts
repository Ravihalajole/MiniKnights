import Phaser from 'phaser';
import { BOSS, ENT, EV, TILE_SIZE, type DungeonFloor, type Ent, type Ev } from '@shared';
import { C } from '../art/palette';
import { ART_INV } from '../art/pixel';
import type { Juice } from '../game/Juice';
import type { DungeonView } from '../game/DungeonView';
import { Sfx } from '../audio/sfx';

const ENEMY_KEYS = [
  'enemy_slime', 'enemy_turret', 'enemy_charger', 'enemy_archer',
  'enemy_bomber', 'enemy_shielder', 'enemy_summoner',
];

interface EnemyView {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  type: number;
  anim: number;
}

interface Vent {
  x: number;
  y: number;
  until: number;
}

/** Server-driven enemies, boss, loot and attack telegraphs. */
export class CoopView {
  private scene: Phaser.Scene;
  private floor: DungeonFloor;
  private dungeon: DungeonView;
  private enemies = new Map<number, EnemyView>();
  private pickups = new Map<number, Phaser.GameObjects.Image>();
  private boss: Phaser.GameObjects.Sprite | null = null;
  private core: Phaser.GameObjects.Image | null = null;
  private shield: Phaser.GameObjects.Graphics | null = null;
  private bars: Phaser.GameObjects.Graphics;
  private tells: Phaser.GameObjects.Graphics;
  private rubble = new Map<number, Phaser.GameObjects.Image>();
  private vents: Vent[] = [];
  private bossPhase = 1;
  private bossDeathAt = 0;

  constructor(scene: Phaser.Scene, floor: DungeonFloor, dungeon: DungeonView) {
    this.scene = scene;
    this.floor = floor;
    this.dungeon = dungeon;
    this.bars = scene.add.graphics().setDepth(710);
    this.tells = scene.add.graphics().setDepth(6);
  }

  sync(ents: Map<number, Ent>, dt: number, time: number): void {
    const seen = new Set<number>();
    const seenPickups = new Set<number>();
    const seenProps = new Set<number>();
    this.tells.clear();
    this.bars.clear();

    for (const [id, e] of ents) {
      if (e[1] === ENT.Enemy) {
        seen.add(id);
        this.syncEnemy(id, e, dt);
      } else if (e[1] === ENT.Pickup) {
        seenPickups.add(id);
        this.syncPickup(id, e, time);
      } else if (e[1] === ENT.Boss) {
        this.syncBoss(e, time);
      } else if (e[1] === ENT.Prop) {
        seenProps.add(e[11]);
        this.syncProp(e);
      }
    }
    for (const [id, v] of this.enemies) {
      if (seen.has(id)) continue;
      v.sprite.destroy();
      v.shadow.destroy();
      this.enemies.delete(id);
    }
    for (const [id, img] of this.pickups) {
      if (seenPickups.has(id)) continue;
      img.destroy();
      this.pickups.delete(id);
    }
    for (const [propId, img] of this.rubble) {
      if (seenProps.has(propId)) continue;
      img.destroy();
      this.rubble.delete(propId);
    }
    this.vents = this.vents.filter((v) => v.until > time);
  }

  private syncEnemy(id: number, e: Ent, dt: number): void {
    let v = this.enemies.get(id);
    if (!v) {
      const shadow = this.scene.add.image(e[2], e[3] + 12, 'fx_shadow').setScale(ART_INV).setDepth(13).setAlpha(0.7);
      const sprite = this.scene.add.sprite(e[2], e[3], ENEMY_KEYS[e[11]] ?? 'enemy_slime').setDepth(15);
      v = { sprite, shadow, type: e[11], anim: 0 };
      this.enemies.set(id, v);
    }
    v.anim += dt;
    const spawning = (e[10] & 4) !== 0;
    const state = e[9];
    const bob = Math.sin(v.anim * 5 + id) * 1.5;
    const squash = v.type === 0 && state === 1 ? 1.25 : v.type === 0 && state === 2 ? 0.8 : 1;
    v.sprite
      .setPosition(e[2], e[3] + bob)
      .setDepth(e[3] + 2)
      .setFlipX(e[6] > Math.PI / 2 || e[6] < -Math.PI / 2)
      .setScale(ART_INV, ART_INV * squash)
      .setAlpha(spawning ? 0.25 : (e[10] & 16) !== 0 ? 0.7 : 1);
    if (state === 1) v.sprite.setTint(0xff9a7a);
    else if (state === 3) v.sprite.setTint(0x9aa8bc);
    else if ((e[10] & 8) !== 0) v.sprite.setTint(0xff7a2f);
    else if ((e[10] & 16) !== 0) v.sprite.setTint(0x7fe3ff);
    else v.sprite.clearTint();
    v.shadow.setPosition(e[2], e[3] + 12).setAlpha(spawning ? 0.2 : 0.7);

    if (spawning) {
      const r = 8 + 14 * Math.min(1, (v.anim % 1) * 1.4);
      this.tells.lineStyle(2, C.blood, 0.7);
      this.tells.strokeCircle(e[2], e[3], r);
      this.tells.lineStyle(1, C.gold, 0.5);
      this.tells.strokeCircle(e[2], e[3], r + 3);
    } else if (state === 1) {
      const a = e[6];
      this.tells.lineStyle(2, C.blood, 0.65);
      if (v.type === 1 || v.type === 3) {
        this.tells.lineBetween(e[2], e[3], e[2] + Math.cos(a) * 240, e[3] + Math.sin(a) * 240);
      } else if (v.type === 2) {
        this.tells.lineBetween(e[2], e[3], e[2] + Math.cos(a) * 300, e[3] + Math.sin(a) * 300);
      } else if (v.type === 4) {
        this.tells.strokeCircle(e[2], e[3], 40);
      }
    }
    if (e[8] > 0 && e[7] < e[8]) {
      const pct = Math.max(0, e[7] / e[8]);
      this.bars.fillStyle(C.void, 0.8);
      this.bars.fillRect(e[2] - 14, e[3] - 24, 28, 4);
      this.bars.fillStyle(pct > 0.5 ? C.leaf : C.blood, 1);
      this.bars.fillRect(e[2] - 13, e[3] - 23, 26 * pct, 2);
    }
  }

  private syncPickup(id: number, e: Ent, time: number): void {
    let img = this.pickups.get(id);
    if (!img) {
      const key = e[9] === 1 ? 'pickup_health' : e[9] === 2 ? 'pickup_ammo' : 'pickup_gold';
      img = this.scene.add.image(e[2], e[3], key).setScale(ART_INV).setDepth(12);
      this.pickups.set(id, img);
    }
    img.setPosition(e[2], e[3] - 4 + Math.sin(time * 0.005 + id) * 3).setDepth(e[3] + 1);
  }

  private syncBoss(e: Ent, time: number): void {
    if (!this.boss) {
      this.boss = this.scene.add.sprite(e[2], e[3], 'boss_warden').setDepth(e[3] + 3).setScale(1.35 * ART_INV);
      this.core = this.scene.add
        .image(e[2], e[3] + 6, 'boss_core')
        .setScale(ART_INV)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(e[3] + 4);
      this.shield = this.scene.add.graphics().setDepth(e[3] + 5);
    }
    const phase = e[9];
    if (phase !== this.bossPhase) {
      this.bossPhase = phase;
      this.boss.setTint(phase === 3 ? 0xff8a6a : phase === 2 ? 0xffc0a8 : 0xffffff);
    }
    const alive = e[7] > 0;
    const sinceDeath = this.bossDeathAt > 0 ? time - this.bossDeathAt : 0;
    const alpha = alive ? 1 : this.bossDeathAt > 0 ? Math.max(0.05, 1 - sinceDeath / 2200) : 0.35;
    const scale = (alive ? 1.35 : 1.35 + Math.min(0.4, sinceDeath / 5000)) * ART_INV;
    this.boss.setPosition(e[2], e[3]).setAlpha(alpha).setScale(scale).setDepth(e[3] + 3);
    this.boss.setFlipX(e[6] > Math.PI / 2 || e[6] < -Math.PI / 2);
    this.core?.setPosition(e[2], e[3] + 6).setScale((1 + Math.sin(time * 0.008) * 0.12) * ART_INV).setAlpha(alive ? 0.9 : 0.15);
    this.shield?.clear();
    if (e[10] & 1) {
      this.shield?.lineStyle(3, C.ice, 0.8);
      this.shield?.strokeCircle(e[2], e[3], 58 + Math.sin(time * 0.01) * 4);
      this.shield?.lineStyle(1, C.white, 0.5);
      this.shield?.strokeCircle(e[2], e[3], 64);
    }
    const state = e[11];
    if (state === 1 && e[4] > 0) {
      this.tells.lineStyle(2, C.blood, 0.55 + 0.25 * Math.sin(time * 0.03));
      this.tells.fillStyle(C.blood, 0.12);
      this.tells.fillCircle(e[4], e[5], BOSS.slamRadius);
      this.tells.strokeCircle(e[4], e[5], BOSS.slamRadius);
    } else if (state === 2 || state === 3) {
      const a = e[6];
      this.tells.lineStyle(state === 2 ? 3 : 5, state === 2 ? C.gold : C.lava, state === 2 ? 0.5 : 0.85);
      this.tells.lineBetween(e[2], e[3], e[2] + Math.cos(a) * 900, e[3] + Math.sin(a) * 900);
    }
  }

  private syncProp(e: Ent): void {
    const propId = e[11];
    if (e[0] >= 100000 && e[0] < 200000) {
      const prop = this.floor.props.find((p) => p.id === propId);
      if (e[9] === 1) {
        this.dungeon.setPropState(propId, 1);
        if (!this.rubble.has(propId) && prop) {
          const img = this.scene.add
            .image(prop.x + prop.w / 2, prop.y + prop.h / 2, 'rubble')
            .setScale(ART_INV)
            .setDepth(prop.y + prop.h);
          this.rubble.set(propId, img);
        }
      }
      return;
    }
    this.dungeon.setPropState(propId, e[9]);
  }

  events(evs: Ev[], localId: number, juice: Juice): void {
    for (const e of evs) {
      const kind = e[0];
      if (kind === EV.Explosion) {
        juice.ring(e[1], e[2], C.ember, 1.8);
        juice.burst(e[1], e[2], 16, C.ember, 190, 0.5);
        juice.shake(9);
        Sfx.play('explosion', { pitch: 1 });
      } else if (kind === EV.Spawn) {
        if (e[4] === BOSS.id) {
          juice.shake(10);
          juice.flash(C.lava, 0.22, 220);
          Sfx.play('explosion', { pitch: 0.5 });
        }
        juice.ring(e[1], e[2], C.blood, 1.6);
      } else if (kind === EV.BossDeath) {
        this.bossDeathAt = this.scene.time.now;
        juice.ring(e[1], e[2], C.lava, 3.2);
        juice.burst(e[1], e[2], 32, C.ember, 260, 0.7);
        juice.shake(20);
        juice.flash(C.white, 0.5, 320);
        Sfx.play('explosion', { pitch: 0.55 });
      } else if (kind === EV.Slam) {
        juice.ring(e[1], e[2], C.ember, e[3] / 60);
        juice.shake(14);
        juice.burst(e[1], e[2], 18, C.rust, 220, 0.5);
      } else if (kind === EV.Laser) {
        if (e[4] === 0) juice.ring(e[1], e[2], C.arcane, 1.2);
      } else if (kind === EV.Lava) {
        if (e[4] === 0) this.vents.push({ x: e[1], y: e[2], until: this.scene.time.now + 1400 });
      } else if (kind === EV.Down) {
        juice.ring(e[1], e[2], C.blood, 1.4);
        juice.burst(e[1], e[2], 10, C.blood, 120, 0.4);
        if (e[3] === localId) juice.shake(10);
      } else if (kind === EV.Revive) {
        juice.ring(e[1], e[2], C.leaf, 1.6);
        juice.burst(e[1], e[2], 14, C.leaf, 130, 0.5);
      } else if (kind === EV.Chest) {
        juice.ring(e[1], e[2], C.gold, 1.2);
        juice.burst(e[1], e[2], 10, C.gold, 100, 0.4);
      } else if (kind === EV.RoomClear) {
        juice.ring(e[1], e[2], C.leaf, 2.2);
      } else if (kind === EV.BossPhase) {
        juice.shake(16);
        juice.flash(C.ember, 0.3, 180);
        Sfx.play('explosion', { pitch: 0.8 });
      } else if (kind === EV.ShieldBreak) {
        juice.ring(e[1], e[2], C.ice, 2);
        juice.shake(12);
      } else if (kind === EV.Victory) {
        juice.flash(C.gold, 0.5, 500);
      } else if (kind === EV.Defeat) {
        juice.flash(C.blood, 0.5, 500);
      }
    }
  }

  update(time: number): void {
    const g = this.tells;
    for (const v of this.vents) {
      const x = v.x - 16;
      const y = v.y - 16;
      g.fillStyle(C.lava, 0.28 + 0.18 * Math.sin(time * 0.02));
      g.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      g.lineStyle(1, C.ember, 0.7);
      g.strokeRect(x, y, TILE_SIZE, TILE_SIZE);
    }
  }

  destroy(): void {
    for (const v of this.enemies.values()) {
      v.sprite.destroy();
      v.shadow.destroy();
    }
    for (const img of this.pickups.values()) img.destroy();
    for (const img of this.rubble.values()) img.destroy();
    this.boss?.destroy();
    this.core?.destroy();
    this.shield?.destroy();
    this.bars.destroy();
    this.tells.destroy();
    this.enemies.clear();
    this.pickups.clear();
    this.rubble.clear();
  }
}
