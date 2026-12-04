import Phaser from 'phaser';
import {
  BARREL_CHAIN_DELAY,
  BARREL_DAMAGE,
  BARREL_RADIUS,
  PLAYER_RADIUS,
  type MapDef,
  type PropDef,
} from '@shared';
import { C } from '../art/palette';
import { ART_INV } from '../art/pixel';
import { circleRectOverlap } from '@shared';
import type { Juice } from './Juice';
import type { Lighting } from './Lighting';

interface Entry {
  def: PropDef;
  hp: number;
  maxHp: number;
  dead: boolean;
  sprite: Phaser.GameObjects.Image;
  shadow?: Phaser.GameObjects.Image;
  respawnAt: number;
}

export interface PropHooks {
  onCrateBreak: (x: number, y: number) => void;
  onExplosion: (x: number, y: number, radius: number, damage: number) => void;
}

export class PropSystem {
  private scene: Phaser.Scene;
  private entries: Entry[] = [];
  private juice: Juice;
  private lighting: Lighting;
  private hooks: PropHooks;

  constructor(
    scene: Phaser.Scene,
    map: MapDef,
    juice: Juice,
    lighting: Lighting,
    hooks: PropHooks,
  ) {
    this.scene = scene;
    this.juice = juice;
    this.lighting = lighting;
    this.hooks = hooks;
    for (const def of map.props) {
      if (def.kind === 'torch') {
        const img = scene.add
          .image(def.x + 16, def.y + 16, 'torch_0')
          .setScale(ART_INV)
          .setDepth(def.y + 20)
          .setOrigin(0.5);
        this.entries.push({ def, hp: 1, maxHp: 1, dead: false, sprite: img, respawnAt: 0 });
        continue;
      }
      if (def.kind !== 'crate' && def.kind !== 'barrel' && def.kind !== 'pillar' && def.kind !== 'dummy') {
        continue;
      }
      const shadow = scene.add
        .image(def.x + def.w / 2, def.y + def.h - 3, 'fx_shadow')
        .setDepth(def.y - 1)
        .setScale((def.w / 32) * ART_INV, (def.h / 32) * ART_INV)
        .setAlpha(0.6);
      const key =
        def.kind === 'crate' ? 'crate_0' : def.kind === 'barrel' ? 'barrel_0' : def.kind === 'pillar' ? 'pillar_0' : 'dummy';
      const img = scene.add
        .image(def.x + def.w / 2, def.y + def.h / 2, key)
        .setScale(ART_INV)
        .setDepth(def.y + def.h)
        .setOrigin(0.5);
      this.entries.push({
        def,
        hp: def.hp ?? 30,
        maxHp: def.hp ?? 30,
        dead: false,
        sprite: img,
        shadow,
        respawnAt: 0,
      });
    }
  }

  canOccupy(x: number, y: number): boolean {
    for (const e of this.entries) {
      if (e.dead || !e.def.solid) continue;
      if (circleRectOverlap(x, y, PLAYER_RADIUS, e.def.x, e.def.y, e.def.w, e.def.h)) return false;
    }
    return true;
  }

  update(time: number, playerX = -1e9, playerY = -1e9): void {
    const frame = Math.floor(time / 140) % 2;
    for (const e of this.entries) {
      if (e.def.kind === 'torch') {
        e.sprite.setTexture(`torch_${frame}`);
      } else if (e.def.kind === 'dummy' && e.dead && time >= e.respawnAt) {
        // Never pop a solid prop back on top of a knight: wait until they step
        // off the footprint instead of trapping them inside it.
        if (
          circleRectOverlap(playerX, playerY, PLAYER_RADIUS, e.def.x, e.def.y, e.def.w, e.def.h)
        ) {
          e.respawnAt = time + 350;
          continue;
        }
        e.dead = false;
        e.hp = e.maxHp;
        e.sprite.setVisible(true).setAlpha(1).setScale(ART_INV);
        e.shadow?.setVisible(true);
        this.juice.ring(e.sprite.x, e.sprite.y, C.gold, 0.8);
      }
    }
  }

  /** Returns true if the prop was destroyed by this hit. */
  damage(id: number, amount: number, sx: number, sy: number): boolean {
    const e = this.entries.find((x) => x.def.id === id);
    if (!e || e.dead || e.def.kind === 'torch') return false;
    e.hp -= amount;
    const cx = e.def.x + e.def.w / 2;
    const cy = e.def.y + e.def.h / 2;
    this.juice.damageNumber(cx, cy - 10, amount, e.def.kind === 'dummy' ? C.gold : C.bone);
    this.juice.burst(sx, sy, 4, C.gold, 130, 0.2, 'fx_spark', 2);
    e.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(50, () => {
      if (e.sprite.active) e.sprite.clearTint();
    });
    this.updateDamageState(e);

    if (e.hp > 0) return false;
    e.dead = true;
    e.hp = 0;
    this.juice.hitStop(40);

    if (e.def.kind === 'crate') {
      e.sprite.setTexture('crate_2');
      this.scene.tweens.add({
        targets: e.sprite,
        alpha: 0,
        scale: 0.7,
        angle: 12,
        duration: 180,
        onComplete: () => e.sprite.setVisible(false),
      });
      e.shadow?.setVisible(false);
      this.juice.burst(cx, cy, 9, C.woodLit, 170, 0.4, 'fx_pixel', 3);
      this.hooks.onCrateBreak(cx, cy);
    } else if (e.def.kind === 'barrel') {
      e.sprite.setVisible(false);
      e.shadow?.setVisible(false);
      this.explode(cx, cy, BARREL_RADIUS, BARREL_DAMAGE, id);
    } else if (e.def.kind === 'pillar') {
      this.scene.tweens.add({
        targets: e.sprite,
        alpha: 0,
        y: e.sprite.y + 6,
        duration: 260,
        onComplete: () => e.sprite.setVisible(false),
      });
      e.shadow?.setVisible(false);
      this.juice.burst(cx, cy, 14, C.stone, 200, 0.5, 'fx_pixel', 4);
    } else {
      e.respawnAt = this.scene.time.now + 2600;
      this.scene.tweens.add({
        targets: e.sprite,
        alpha: 0,
        scale: 0.6,
        duration: 220,
        onComplete: () => e.sprite.setVisible(false),
      });
      e.shadow?.setVisible(false);
      this.juice.burst(cx, cy, 10, C.sand, 180, 0.4, 'fx_pixel', 3);
    }
    return true;
  }

  private updateDamageState(e: Entry): void {
    const pct = e.hp / e.maxHp;
    if (e.def.kind === 'crate') {
      e.sprite.setTexture(pct > 0.66 ? 'crate_0' : pct > 0.33 ? 'crate_1' : 'crate_2');
    } else if (e.def.kind === 'barrel') {
      e.sprite.setTexture(pct > 0.5 ? 'barrel_0' : 'barrel_1');
    } else if (e.def.kind === 'pillar') {
      e.sprite.setTexture(pct > 0.66 ? 'pillar_0' : pct > 0.33 ? 'pillar_1' : 'pillar_2');
    }
  }

  explode(x: number, y: number, radius: number, damage: number, sourceId: number): void {
    this.juice.burst(x, y, 18, C.ember, 320, 0.5, 'fx_spark', 3);
    this.juice.burst(x, y, 8, C.silver, 80, 0.7, 'fx_smoke', 2);
    this.juice.ring(x, y, C.ember, 1.8);
    this.juice.flash(C.ember, 0.35, 90);
    this.juice.hitStop(80);
    this.lighting.pulse(x, y, 240, C.ember, 320);
    this.hooks.onExplosion(x, y, radius, damage);

    for (const e of this.entries) {
      if (e.dead || e.def.id === sourceId || e.def.kind === 'torch') continue;
      const cx = e.def.x + e.def.w / 2;
      const cy = e.def.y + e.def.h / 2;
      const d = Math.hypot(cx - x, cy - y);
      // Measure to the prop's edge, so a 90 px blast still chains barrels one tile apart.
      if (d > radius + Math.max(e.def.w, e.def.h) * 0.5) continue;
      if (e.def.kind === 'barrel') {
        this.scene.time.delayedCall(BARREL_CHAIN_DELAY * 1000, () => {
          if (!e.dead) this.damage(e.def.id, 999, cx, cy);
        });
      } else {
        const falloff = 1 - (d / radius) * 0.5;
        this.damage(e.def.id, damage * falloff, x, y);
      }
    }
  }

  hitTest(x: number, y: number, radius: number): number | null {
    for (const e of this.entries) {
      if (e.dead || e.def.kind === 'torch') continue;
      if (!e.def.solid) continue;
      if (circleRectOverlap(x, y, radius, e.def.x, e.def.y, e.def.w, e.def.h)) return e.def.id;
    }
    return null;
  }

  hitTestLine(x0: number, y0: number, x1: number, y1: number, radius: number): number[] {
    const found = new Set<number>();
    const len = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(len / 6));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const id = this.hitTest(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, radius);
      if (id !== null) found.add(id);
    }
    return [...found];
  }

  nearest(x: number, y: number, range: number): { x: number; y: number } | null {
    let best: { x: number; y: number } | null = null;
    let bestD = range;
    for (const e of this.entries) {
      if (e.dead || e.def.kind === 'torch') continue;
      if (e.def.kind !== 'dummy' && e.def.kind !== 'barrel' && e.def.kind !== 'pillar') continue;
      const cx = e.def.x + e.def.w / 2;
      const cy = e.def.y + e.def.h / 2;
      const d = Math.hypot(cx - x, cy - y);
      if (d < bestD) {
        bestD = d;
        best = { x: cx, y: cy };
      }
    }
    return best;
  }

  /** Nearest damageable target for auto-aim. */
  findTarget(x: number, y: number, range: number, aimAngle: number, cone: number): { x: number; y: number } | null {
    let best: { x: number; y: number } | null = null;
    let bestD = range;
    for (const e of this.entries) {
      if (e.dead) continue;
      if (e.def.kind !== 'dummy' && e.def.kind !== 'barrel' && e.def.kind !== 'crate') continue;
      const cx = e.def.x + e.def.w / 2;
      const cy = e.def.y + e.def.h / 2;
      const d = Math.hypot(cx - x, cy - y);
      if (d > bestD) continue;
      const angle = Math.atan2(cy - y, cx - x);
      let diff = Math.abs(((angle - aimAngle + Math.PI) % (Math.PI * 2)) - Math.PI);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff > cone) continue;
      bestD = d;
      best = { x: cx, y: cy };
    }
    return best;
  }

  get radarDots(): { x: number; y: number; color: number }[] {
    const dots: { x: number; y: number; color: number }[] = [];
    for (const e of this.entries) {
      if (e.dead || e.def.kind === 'torch') continue;
      const color =
        e.def.kind === 'barrel'
          ? C.ember
          : e.def.kind === 'dummy'
            ? C.gold
            : e.def.kind === 'pillar'
              ? C.silver
              : C.woodLit;
      dots.push({ x: e.def.x + e.def.w / 2, y: e.def.y + e.def.h / 2, color });
    }
    return dots;
  }

  get solidRects(): { x: number; y: number; w: number; h: number }[] {
    return this.entries
      .filter((e) => !e.dead && e.def.solid)
      .map((e) => ({ x: e.def.x, y: e.def.y, w: e.def.w, h: e.def.h }));
  }
}
