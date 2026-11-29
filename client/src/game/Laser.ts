import Phaser from 'phaser';
import type { WeaponDef } from '@shared';
import { C } from '../art/palette';
import { Sfx } from '../audio/sfx';
import type { Juice } from './Juice';
import type { PropSystem } from './Props';
import type { World } from './World';

/** Instant hitscan beam with a short additive visual. */
export function fireLaser(
  scene: Phaser.Scene,
  juice: Juice,
  def: WeaponDef,
  x: number,
  y: number,
  angle: number,
  world: World,
  props: PropSystem,
): void {
  const ex = x + Math.cos(angle) * def.range;
  const ey = y + Math.sin(angle) * def.range;
  const hit = world.raycast(x, y, ex, ey);
  const hx = hit.hit ? hit.x : ex;
  const hy = hit.hit ? hit.y : ey;

  for (const id of props.hitTestLine(x, y, hx, hy, 6)) props.damage(id, def.damage, hx, hy);

  const g = scene.add.graphics().setDepth(820).setBlendMode(Phaser.BlendModes.ADD);
  g.lineStyle(7, def.color, 0.35);
  g.lineBetween(x, y, hx, hy);
  g.lineStyle(3, C.white, 0.95);
  g.lineBetween(x, y, hx, hy);
  g.fillStyle(def.glow, 0.9);
  g.fillCircle(hx, hy, 5);
  scene.tweens.add({ targets: g, alpha: 0, duration: 90, onComplete: () => g.destroy() });

  juice.muzzle(x, y, angle, def.color, 0.9);
  juice.burst(hx, hy, 4, def.color, 120, 0.2, 'fx_spark', 2);
  Sfx.play('laser', { pan: 0, pitch: 0.96 + Math.random() * 0.08 });
}
