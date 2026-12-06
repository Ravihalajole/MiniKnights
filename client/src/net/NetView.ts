import Phaser from 'phaser';
import {
  DEFAULT_LOOK_ID,
  ENT,
  ENT_FLAG,
  EV,
  RENDER_SCALE,
  getSkin,
  decodeLook,
  type Ent,
  type Ev,
  type MatchStart,
} from '@shared';
import { C } from '../art/palette';
import { ART_INV } from '../art/pixel';
import { FRAMES, PLAYER_DISPLAY_SCALE, PLAYER_ORIGIN_Y, PLAYER_SHADOW_Y, ensurePlayerLook, playerKey, weaponKey } from '../art/sprites';
import { IDLE_FRAME_TIME, frameTime } from '../art/anim';
import { Sfx } from '../audio/sfx';
import { buzz } from '../haptics';
import type { Juice } from '../game/Juice';

interface Remote {
  look: number;
  sprite: Phaser.GameObjects.Sprite;
  weapon: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  bar: Phaser.GameObjects.Graphics;
  tag: Phaser.GameObjects.Text;
  anim: number;
  aim: number;
  /** Last authoritative walk state; the server decides walk vs idle. */
  moving: boolean;
  /** Hysteresis so an aim near the direction cut cannot strobe sprite rows. */
  dir: 'up' | 'down' | 'side';
}

/** Draws remote players, bullets and event bursts from authoritative snapshots. */
export class NetView {
  private scene: Phaser.Scene;
  private remotes = new Map<number, Remote>();
  private bullets = new Map<number, Phaser.GameObjects.Image>();
  private lookById = new Map<number, number>();
  private skillById = new Map<number, number>();
  private names = new Map<number, string>();
  private seen = new Set<number>();
  private showShadows: boolean;

  constructor(scene: Phaser.Scene, match: MatchStart, showShadows = true) {
    this.scene = scene;
    this.showShadows = showShadows;
    for (const p of match.players) {
      this.lookById.set(p.id, p.look ?? DEFAULT_LOOK_ID);
      this.skillById.set(p.id, p.skill ?? 0);
      this.names.set(p.id, p.name);
    }
  }

  lookOf(id: number): number {
    return this.lookById.get(id) ?? DEFAULT_LOOK_ID;
  }

  skillOf(id: number): number {
    return this.skillById.get(id) ?? 0;
  }

  nameOf(id: number): string {
    return this.names.get(id) ?? `P${id}`;
  }

  /** `ents` should already contain the predicted local entity. */
  sync(ents: Map<number, Ent>, localId: number, dt: number, revivePct: Map<number, number> = new Map()): void {
    const seen = this.seen;
    seen.clear();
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
      const look = this.lookOf(id);
      ensurePlayerLook(this.scene, look);
      const shadow = this.scene.add
        .image(e[2], e[3] + PLAYER_SHADOW_Y, 'shadow')
        .setDepth(14)
        .setScale(1.3 * ART_INV)
        .setAlpha(0.75)
        .setVisible(this.showShadows);
      const sprite = this.scene.add
        .sprite(e[2], e[3], playerKey('down', 'idle', 0, look))
        .setScale(PLAYER_DISPLAY_SCALE)
        .setOrigin(0.5, PLAYER_ORIGIN_Y)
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
          color: getSkin(decodeLook(look).skin).outline,
          stroke: '#0b0e14',
          strokeThickness: 3,
          resolution: RENDER_SCALE,
        })
        .setOrigin(0.5, 0)
        .setDepth(701);
      const sin0 = Math.sin(e[6]);
      const dir0 = Math.abs(sin0) > 0.62 ? (sin0 < 0 ? 'up' : 'down') : 'side';
      r = {
        look,
        sprite,
        weapon,
        shadow,
        bar,
        tag,
        anim: 0,
        aim: 0,
        moving: e[9] === 1,
        dir: dir0,
      };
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

    // e[9] is authoritative (0 idle, 1 walk, 2 dash). Follow it instead of
    // re-deriving walk from interpolated velocity: that velocity jitters
    // around the threshold and swapped texture rows every few frames, which
    // is what made remote knights look like they were flickering.
    if (state === 0) r.moving = false;
    else if (state === 1) r.moving = true;
    const sin = Math.sin(aim);
    if (r.dir === 'up') {
      if (sin > -0.5) r.dir = sin > 0.5 ? 'down' : 'side';
    } else if (r.dir === 'down') {
      if (sin < 0.5) r.dir = sin < -0.5 ? 'up' : 'side';
    } else if (sin < -0.62) {
      r.dir = 'up';
    } else if (sin > 0.62) {
      r.dir = 'down';
    }
    const dir = r.dir;
    const flipX = dir === 'side' && Math.cos(aim) < 0;
    const animState = !alive || downed ? 'idle' : state === 2 ? 'dash' : r.moving ? 'walk' : 'idle';
    const step = frameTime('walk', speed);
    const frame =
      animState === 'walk'
        ? Math.floor(r.anim / step) % FRAMES.walk
        : animState === 'idle'
          ? Math.floor(r.anim / IDLE_FRAME_TIME) % FRAMES.idle
          : 0;

    r.sprite
      .setTexture(playerKey(dir, animState, frame, r.look))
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
  events(
    evs: Ev[],
    localId: number,
    juice: Juice,
    /**
     * Where your knight is drawn right now. Your own shots are resolved on the
     * server a buffer ahead of the render clock, so the event carries a stale
     * muzzle position; the origin comes from the live body instead.
     *
     * The *direction* always comes from the event, because that is the exact
     * angle the server built the bullet with. Using the live aim instead would
     * point the tracer at wherever you look when the snapshot lands, which is
     * not necessarily where the bullet went.
     */
    localPose?: { x: number; y: number },
  ): void {
    for (const e of evs) {
      const kind = e[0];
      if (kind === EV.Shot) {
        const mine = e[4] === localId;
        const x = mine && localPose ? localPose.x : e[1];
        const y = mine && localPose ? localPose.y : e[2];
        const angle = e[3];
        juice.muzzle(x, y, angle, C.gold, 0.9);
        // Only your own streak: remote shots already arrive on the same delayed
        // frame as the bullet they produced, so a tracer would be a duplicate.
        if (mine) juice.tracer(x, y, angle, C.gold);
        Sfx.play('pistol', { pitch: 1.05, pan: this.pan(x, y) });
        juice.casing(x, y, angle + Math.PI / 2);
        if (mine) buzz(7);
      } else if (kind === EV.Hit) {
        const victim = e[4];
        const amount = e[3];
        juice.burst(e[1], e[2], 5, C.ember, 90, 0.25);
        Sfx.play('hit', { pitch: 1.1 });
        if (amount > 0) juice.damageNumber(e[1], e[2] - 8, Math.round(amount), victim === localId ? C.blood : C.bone);
        if (victim === localId) {
          juice.flash(C.blood, 0.2, 80);
          buzz(16, 90);
        }
      } else if (kind === EV.Kill) {
        juice.ring(e[1], e[2], C.blood, 1.3);
        juice.burst(e[1], e[2], 14, C.blood, 150, 0.5);
        Sfx.play('crit_kill', { pitch: 0.9 });
        if (e[4] === localId) {
          juice.flash(C.blood, 0.38, 140);
        }
      } else if (kind === EV.Respawn) {
        juice.ring(e[1], e[2], C.ice, 1.2);
      } else if (kind === EV.Dash) {
        juice.dust(e[1], e[2], 5);
      }
    }
  }

  private pan(x: number, _y: number): number {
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
