import Phaser from 'phaser';
import { ENT, EV, TILE_SIZE, powerWeaponAt, type Ent, type Ev } from '@shared';
import { C } from '../art/palette';
import { ART_INV } from '../art/pixel';
import { weaponKey } from '../art/sprites';
import { Sfx } from '../audio/sfx';
import type { Juice } from '../game/Juice';

/**
 * Dynamic PvP objects the arena map cannot pre-draw: the centre crate,
 * dropped power weapons, sudden-death invaders and fire patches.
 */
export class ArenaEntities {
  private scene: Phaser.Scene;
  private crate: Phaser.GameObjects.Image | null = null;
  private crateRing: Phaser.GameObjects.Image | null = null;
  private weapons = new Map<number, Phaser.GameObjects.Image>();
  private invaders = new Map<number, Phaser.GameObjects.Image>();
  private fires = new Map<number, Phaser.GameObjects.Image>();
  private pulse = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  sync(ents: Map<number, Ent>, dt: number): void {
    this.pulse += dt;
    const seenW = new Set<number>();
    const seenI = new Set<number>();
    const seenF = new Set<number>();
    for (const [id, e] of ents) {
      if (e[1] === ENT.Crate) this.syncCrate(e);
      else if (e[1] === ENT.Weapon) {
        seenW.add(id);
        this.syncWeapon(id, e);
      } else if (e[1] === ENT.Invader) {
        seenI.add(id);
        this.syncInvader(id, e);
      } else if (e[1] === ENT.Fire) {
        seenF.add(id);
        this.syncFire(id, e);
      }
    }
    this.sweep(this.weapons, seenW);
    this.sweep(this.invaders, seenI);
    this.sweep(this.fires, seenF);
    if (!ents.size) {
      this.crate?.setVisible(false);
      this.crateRing?.setVisible(false);
    }
  }

  private syncCrate(e: Ent): void {
    if (!this.crate) {
      this.crate = this.scene.add.image(e[2], e[3], 'chest').setScale(ART_INV).setDepth(e[3] + 2);
      this.crateRing = this.scene.add
        .image(e[2], e[3], 'fx_ring')
        .setTint(C.gold)
        .setAlpha(0)
        .setDepth(e[3] + 1);
    }
    const state = e[9];
    const bob = state === 1 ? Math.sin(this.pulse * 4) * 2 : 0;
    this.crate
      .setPosition(e[2], e[3] + bob)
      .setDepth(e[3] + 2)
      .setVisible(state !== 2)
      .setAlpha(state === 0 ? 0.55 : 1)
      .setTint(state === 1 ? C.gold : 0xffffff);
    this.crateRing
      ?.setPosition(e[2], e[3])
      .setDepth(e[3] + 1)
      .setVisible(state !== 2)
      .setAlpha(state === 0 ? 0.18 + 0.12 * Math.sin(this.pulse * 8) : 0.35 + 0.2 * Math.sin(this.pulse * 3))
      .setScale((state === 1 ? 1.1 + 0.1 * Math.sin(this.pulse * 3) : 0.8) * ART_INV);
  }

  private syncWeapon(id: number, e: Ent): void {
    let img = this.weapons.get(id);
    if (!img) {
      img = this.scene.add.image(e[2], e[3], weaponKey(powerWeaponAt(e[11]))).setDepth(e[3] + 1).setScale(1.15 * ART_INV);
      this.scene.tweens.add({ targets: img, y: e[3] - 4, yoyo: true, repeat: -1, duration: 700 });
      this.weapons.set(id, img);
    }
    img.setDepth(e[3] + 1);
  }

  private syncInvader(id: number, e: Ent): void {
    let img = this.invaders.get(id);
    if (!img) {
      img = this.scene.add.image(e[2], e[3], 'enemy_slime').setDepth(e[3] + 1).setTint(0xff9b5a);
      this.invaders.set(id, img);
    }
    const pct = e[8] > 0 ? Math.max(0, e[7] / e[8]) : 0;
    img.setPosition(e[2], e[3]).setDepth(e[3] + 1).setAlpha(0.55 + 0.45 * pct).setScale(0.8 * ART_INV);
  }

  private syncFire(id: number, e: Ent): void {
    let img = this.fires.get(id);
    if (!img) {
      img = this.scene.add
        .image(e[2], e[3], 'fx_glow')
        .setTint(C.ember)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(0.3 * ART_INV)
        .setDepth(e[3] + 1);
      this.fires.set(id, img);
    }
    img
      .setPosition(e[2], e[3])
      .setDepth(e[3] + 1)
      .setAlpha(0.35 + 0.2 * Math.sin(this.pulse * 9 + id))
      .setScale((0.26 + 0.05 * Math.sin(this.pulse * 7 + id)) * ART_INV);
  }

  private sweep(map: Map<number, Phaser.GameObjects.Image>, seen: Set<number>): void {
    for (const [id, img] of map) {
      if (seen.has(id)) continue;
      img.destroy();
      map.delete(id);
    }
  }

  events(evs: Ev[], localId: number, juice: Juice): void {
    for (const e of evs) {
      const kind = e[0];
      if (kind === EV.Crate) {
        juice.ring(e[1], e[2], e[3] === 1 ? C.gold : C.steel, e[3] === 1 ? 1.4 : 0.7);
        if (e[3] === 1) Sfx.play('ui_confirm', { pitch: 1.2 });
      } else if (kind === EV.Mimic) {
        juice.burst(e[1], e[2], 18, C.blood, 160, 0.5);
        juice.shake(7);
        Sfx.play('crit_kill', { pitch: 1.15 });
      } else if (kind === EV.CrateBreak && e[3] === 1) {
        juice.burst(e[1], e[2], 10, C.gold, 120, 0.4);
      } else if (kind === EV.Spawn) {
        juice.ring(e[1], e[2], C.blood, 2);
        juice.flash(C.blood, 0.18, 120);
      } else if (kind === EV.Crumble) {
        const x = e[1] * TILE_SIZE + TILE_SIZE / 2;
        const y = e[2] * TILE_SIZE + TILE_SIZE / 2;
        if (e[3] === 0) {
          // 1 s telegraph: a stone chip shivers before the floor drops.
          const chip = this.scene.add
            .image(x, y, 'fx_pixel')
            .setTint(C.stoneLit)
            .setAlpha(0.65)
            .setScale(6 * ART_INV)
            .setDepth(y + 1);
          this.scene.tweens.add({
            targets: chip,
            x: x + 2,
            duration: 45,
            yoyo: true,
            repeat: 18,
            onComplete: () => chip.destroy(),
          });
          this.scene.tweens.add({ targets: chip, alpha: 0, duration: 350, delay: 650 });
        } else {
          juice.dust(x, y, 6);
          juice.shake(2);
        }
      } else if (kind === EV.Pulse) {
        juice.flash(C.ember, 0.16, 90);
        juice.shake(4);
      } else if (kind === EV.Shove) {
        juice.dust(e[1], e[2], 5);
      } else if (kind === EV.Perk && e[4] === 1) {
        juice.burst(e[1], e[2], 8, C.ice, 90, 0.35);
      } else if (kind === EV.Explosion && e[3] > 40) {
        juice.burst(e[1], e[2], 16, C.ember, 200, 0.5);
        juice.ring(e[1], e[2], C.ember, 1.6);
        if (e[3] > 60) juice.shake(8);
      }
    }
    void localId;
  }

  destroy(): void {
    this.crate?.destroy();
    this.crateRing?.destroy();
    for (const img of this.weapons.values()) img.destroy();
    for (const img of this.invaders.values()) img.destroy();
    for (const img of this.fires.values()) img.destroy();
    this.weapons.clear();
    this.invaders.clear();
    this.fires.clear();
  }
}
