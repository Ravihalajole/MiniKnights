import Phaser from 'phaser';
import { C } from '../art/palette';
import { ART_INV } from '../art/pixel';
import { Sfx } from '../audio/sfx';
import type { Juice } from './Juice';
import type { Player } from './Player';

export type PickupKind = 'health' | 'ammo' | 'gold';

interface Drop {
  kind: PickupKind;
  sprite: Phaser.GameObjects.Image;
  baseY: number;
  active: boolean;
  bob: number;
}

const TEXTURE: Record<PickupKind, string> = {
  health: 'pickup_health',
  ammo: 'pickup_ammo',
  gold: 'pickup_gold',
};

export class Pickups {
  private scene: Phaser.Scene;
  private drops: Drop[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  spawn(kind: PickupKind, x: number, y: number): void {
    if (this.drops.filter((d) => d.active).length > 24) return;
    const sprite = this.scene.add.image(x, y, TEXTURE[kind]).setDepth(30).setScale(1.2 * ART_INV);
    this.drops.push({ kind, sprite, baseY: y, active: true, bob: Math.random() * 6 });
    this.scene.tweens.add({
      targets: sprite,
      scale: 1.35 * ART_INV,
      duration: 520,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    });
  }

  update(dt: number, player: Player, juice: Juice): void {
    for (const d of this.drops) {
      if (!d.active) continue;
      d.bob += dt * 4;
      const dx = player.body.x - d.sprite.x;
      const dy = player.body.y - d.sprite.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 80) {
        const pull = Math.min(1, (80 - dist) / 80) * 420 * dt;
        d.sprite.x += (dx / Math.max(1, dist)) * pull;
        d.baseY += (dy / Math.max(1, dist)) * pull;
      }
      d.sprite.y = d.baseY + Math.sin(d.bob) * 3;
      if (dist < 22) this.collect(d, player, juice);
    }
  }

  /** INTERACT / USE: grab the closest drop within range. */
  collectNearest(x: number, y: number, player: Player, juice: Juice, range = 84): boolean {
    let best: Drop | null = null;
    let bestD = range;
    for (const d of this.drops) {
      if (!d.active) continue;
      const dist = Math.hypot(d.sprite.x - x, d.sprite.y - y);
      if (dist < bestD) {
        bestD = dist;
        best = d;
      }
    }
    if (!best) return false;
    this.collect(best, player, juice);
    return true;
  }

  private collect(d: Drop, player: Player, juice: Juice): void {
    d.active = false;
    const x = d.sprite.x;
    const y = d.sprite.y;
    d.sprite.destroy();
    if (d.kind === 'health') player.heal(25);
    else if (d.kind === 'ammo') {
      player.refillAmmo();
      juice.damageNumber(player.body.x, player.body.y - 18, 30, C.gold);
    } else {
      player.heal(5);
    }
    Sfx.play('pickup', { pan: 0, pitch: 0.96 + Math.random() * 0.1 });
    juice.burst(x, y, 5, C.gold, 100, 0.3, 'fx_spark', 2);
    juice.ring(x, y, C.gold, 0.5);
  }

  clear(): void {
    for (const d of this.drops) d.sprite.destroy();
    this.drops = [];
  }
}
