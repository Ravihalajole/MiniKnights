import Phaser from 'phaser';
import { CLASSES, ENT, ENT_FLAG, EV, RENDER_SCALE, type ClassId, type Ent, type Ev, type MatchStart } from '@shared';
import { C } from '../art/palette';
import { ART_INV } from '../art/pixel';
import { FRAMES, PLAYER_DISPLAY_SCALE, PLAYER_SHADOW_Y, ensurePlayerLook, playerKey, weaponKey } from '../art/sprites';
import { knightWalkTime } from '../art/player/bitmap';
import { IDLE_FRAME_TIME, frameTime } from '../art/player/pose';
import { Sfx } from '../audio/sfx';
import { buzz } from '../haptics';
import type { Juice } from '../game/Juice';

interface Remote {
  classId: ClassId;
  look: number;
  sprite: Phaser.GameObjects.Sprite;
  weapon: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  bar: Phaser.GameObjects.Graphics;
  tag: Phaser.GameObjects.Text;
  anim: number;
  aim: number;
}

/** Draws remote players, bullets and event bursts from authoritative snapshots. */
export class NetView {
  private scene: Phaser.Scene;
  private remotes = new Map<number, Remote>();
  private bullets = new Map<number, Phaser.GameObjects.Image>();
  private classById = new Map<number, ClassId>();
  private lookById = new Map<number, number>();
  private names = new Map<number, string>();
  private showShadows: boolean;

  constructor(scene: Phaser.Scene, match: MatchStart, showShadows = true) {
    this.scene = scene;
    this.showShadows = showShadows;
    for (const p of match.players) {
      this.classById.set(p.id, p.classId);
      this.lookById.set(p.id, p.look ?? 0);
      this.names.set(p.id, p.name);
    }
  }

  classOf(id: number): ClassId {
    return this.classById.get(id) ?? 'knight';
  }

  lookOf(id: number): number {
    return this.lookById.get(id) ?? 0;
  }

  nameOf(id: number): string {
    return this.names.get(id) ?? `P${id}`;
  }

  /** `ents` should already contain the predicted local entity. */
  sync(ents: Map<number, Ent>, localId: number, dt: number, revivePct: Map<number, number> = new Map()): void {
    const seen = new Set<number>();
    for (const [id, e] of ents) {
      if (e[1] === ENT.Player) {
        seen.add(id);
        this.syncPlayer(id, e, id === localId, dt, revivePct.get(id) ?? 0);
      } else if (e[1] === ENT.Bullet) {
        seen.add(id);
        this.syncBullet(id, e);
      }
    }
    for (const [id, r] of this.remotes) {
      if (seen.has(id)) continue;
      r.sprite.destroy();
      r.weapon.destroy();
      r.shadow.destroy();
      r.bar.destroy();
      r.tag.destroy();
      this.remotes.delete(id);
    }
    for (const [id, img] of this.bullets) {
      if (seen.has(id)) continue;
      img.destroy();
      this.bullets.delete(id);
    }
  }

  private syncPlayer(id: number, e: Ent, local: boolean, dt: number, reviveProgress: number): void {
    let r = this.remotes.get(id);
    if (!r) {
      const classId = this.classOf(id);
      const look = this.lookOf(id);
      ensurePlayerLook(this.scene, classId, look);
      const shadow = this.scene.add
        .image(e[2], e[3] + PLAYER_SHADOW_Y, 'shadow')
        .setDepth(14)
        .setScale(1.3 * ART_INV)
        .setAlpha(0.75)
        .setVisible(this.showShadows);
      const sprite = this.scene.add
        .sprite(e[2], e[3], playerKey(classId, 'down', 'idle', 0, look))
        .setScale(PLAYER_DISPLAY_SCALE)
        .setDepth(15);
      const weapon = this.scene.add
        .image(e[2], e[3], weaponKey('pistol'))
        .setScale(1.15 * ART_INV)
        .setDepth(16)
        .setOrigin(0.18, 0.5);
      const bar = this.scene.add.graphics().setDepth(700);
      const tag = this.scene.add
        .text(e[2], e[3] - 40, this.nameOf(id), {
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
          fontSize: '8px',
          color: `#${CLASSES[classId].color.toString(16).padStart(6, '0')}`,
          stroke: '#0b0e14',
          strokeThickness: 3,
          resolution: RENDER_SCALE,
        })
        .setOrigin(0.5, 0)
        .setDepth(701);
      r = { classId, look, sprite, weapon, shadow, bar, tag, anim: 0, aim: 0 };
      this.remotes.set(id, r);
    }

    const state = e[9];
    const downed = state === 4;
    const out = state === 5;
    const hidden = (e[10] & ENT_FLAG.Hidden) !== 0;
    const alive = state !== 3 && !out;
    const speed = Math.hypot(e[4], e[5]);
    r.anim += dt;
    const aim = e[6];
    r.aim = aim;
    const sin = Math.sin(aim);
    const dir = Math.abs(sin) > 0.62 ? (sin < 0 ? 'up' : 'down') : 'side';
    const flipX = dir === 'side' && Math.cos(aim) < 0;
    const animState = !alive || downed ? 'idle' : state === 2 ? 'dash' : speed > 12 ? 'walk' : 'idle';
    const baseStep = frameTime('walk', speed);
    const step = r.classId === 'knight' ? knightWalkTime(dir, baseStep) : baseStep;
    const frame =
      animState === 'walk'
        ? Math.floor(r.anim / step) % FRAMES.walk
        : animState === 'idle'
          ? Math.floor(r.anim / IDLE_FRAME_TIME) % FRAMES.idle
          : 0;

    r.sprite
      .setTexture(playerKey(r.classId, dir, animState, frame, r.look))
      .setPosition(e[2], e[3])
      .setFlipX(flipX)
      .setAngle(downed ? 90 : 0)
      .setDepth(e[3])
      .setAlpha(out ? 0.12 : hidden ? 0.45 : downed ? 0.72 : (e[10] & ENT_FLAG.Iframe) ? 0.6 : 1)
      .setTint(downed ? 0xff6b7a : 0xffffff);
    r.shadow.setPosition(e[2], e[3] + PLAYER_SHADOW_Y).setVisible(!out && !hidden && this.showShadows);
    r.tag.setPosition(e[2], e[3] - 46).setAlpha(local ? 0 : out ? 0.2 : downed ? 0.6 : 0.85);

    const hand = 14;
    r.weapon
      .setTexture(weaponKey('pistol'))
      .setPosition(e[2] + Math.cos(aim) * hand, e[3] + Math.sin(aim) * hand - 2)
      .setRotation(aim)
      .setFlipY(Math.cos(aim) < 0)
      .setDepth(e[3] + 1)
      .setVisible(alive && !downed && !hidden);

    r.bar.clear();
    if (downed) {
      // Revive ring: every client sees the same 0..1 hold progress.
      r.bar.lineStyle(4, C.void, 0.75);
      r.bar.strokeCircle(e[2], e[3] - 2, 17);
      const pct = Math.max(0, Math.min(1, reviveProgress));
      if (pct > 0) {
        r.bar.lineStyle(3, C.leaf, 1);
        r.bar.beginPath();
        r.bar.arc(e[2], e[3] - 2, 17, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct, false);
        r.bar.strokePath();
      }
      r.bar.lineStyle(1, C.blood, 0.8);
      r.bar.strokeCircle(e[2], e[3] - 2, 21);
    } else if (!local && alive && e[8] > 0) {
      const pct = Math.max(0, Math.min(1, e[7] / e[8]));
      const w = 26;
      r.bar.fillStyle(C.void, 0.8);
      r.bar.fillRect(e[2] - w / 2 - 1, e[3] - 30, w + 2, 4);
      r.bar.fillStyle(pct > 0.5 ? C.leaf : pct > 0.25 ? C.gold : C.blood, 1);
      r.bar.fillRect(e[2] - w / 2, e[3] - 29, w * pct, 2);
    }
  }

  private syncBullet(id: number, e: Ent): void {
    let img = this.bullets.get(id);
    if (!img) {
      img = this.scene.add
        .image(e[2], e[3], 'fx_bullet')
        .setScale(ART_INV)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(17);
      this.bullets.set(id, img);
    }
    img.setPosition(e[2], e[3]).setRotation(e[6]).setDepth(e[3] + 2);
  }

  /**
   * Local-owner events get extra feedback; all events are safe to replay once.
   * Firing deliberately never moves the camera.
   */
  events(evs: Ev[], localId: number, juice: Juice): void {
    for (const e of evs) {
      const kind = e[0];
      if (kind === EV.Shot) {
        juice.muzzle(e[1], e[2], e[3], C.gold, 0.9);
        Sfx.play('pistol', { pitch: 1.05, pan: this.pan(e[1], e[2]) });
        juice.casing(e[1], e[2], e[3] + Math.PI / 2);
        if (e[4] === localId) buzz(7);
      } else if (kind === EV.Hit) {
        const victim = e[4];
        const amount = e[3];
        juice.burst(e[1], e[2], 5, C.ember, 90, 0.25);
        Sfx.play('hit', { pitch: 1.1 });
        if (amount > 0) juice.damageNumber(e[1], e[2] - 8, Math.round(amount), victim === localId ? C.blood : C.bone);
        if (victim === localId) {
          juice.shake(4);
          juice.flash(C.blood, 0.2, 80);
          buzz(16, 90);
        }
      } else if (kind === EV.Kill) {
        juice.ring(e[1], e[2], C.blood, 1.3);
        juice.burst(e[1], e[2], 14, C.blood, 150, 0.5);
        Sfx.play('crit_kill', { pitch: 0.9 });
        if (e[4] === localId) {
          juice.shake(12);
          juice.flash(C.blood, 0.38, 140);
        }
      } else if (kind === EV.Respawn) {
        juice.ring(e[1], e[2], C.ice, 1.2);
      } else if (kind === EV.Dash) {
        juice.dust(e[1], e[2], 5);
      }
    }
  }

  private pan(x: number, y: number): number {
    const cam = this.scene.cameras.main;
    const rel = (x - (cam.worldView.x + cam.worldView.width / 2)) / Math.max(1, cam.worldView.width / 2);
    return Math.max(-0.7, Math.min(0.7, rel));
  }

  destroy(): void {
    for (const r of this.remotes.values()) {
      r.sprite.destroy();
      r.weapon.destroy();
      r.shadow.destroy();
      r.bar.destroy();
      r.tag.destroy();
    }
    for (const b of this.bullets.values()) b.destroy();
    this.remotes.clear();
    this.bullets.clear();
  }
}
