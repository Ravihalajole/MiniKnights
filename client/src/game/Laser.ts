import Phaser from 'phaser';
import { PLAYER_RADIUS, type WeaponDef } from '@shared';
import { C } from '../art/palette';
import { Sfx } from '../audio/sfx';
import type { Juice } from './Juice';
import type { PropSystem } from './Props';
import type { World } from './World';
import type { Player } from './Player';

export interface LaserTarget {
  id: number;
  player: Player;
}

/** Closest knight whose body overlaps the beam segment, if any. */
function firstTargetAlong(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  targets: readonly LaserTarget[],
  owner: number,
): { t: LaserTarget; x: number; y: number } | null {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1) return null;
  let bestT = Infinity;
  let best: LaserTarget | null = null;
  for (const target of targets) {
    if (target.player.dead || target.id === owner) continue;
    const px = target.player.body.x - x0;
    const py = target.player.body.y - y0;
    const t = Math.min(1, Math.max(0, (px * dx + py * dy) / len2));
    const qx = x0 + dx * t;
    const qy = y0 + dy * t;
    if (Math.hypot(target.player.body.x - qx, target.player.body.y - qy) > PLAYER_RADIUS + 3) {
      continue;
    }
    if (t < bestT) {
      bestT = t;
      best = target;
    }
  }
  if (!best) return null;
  return { t: best, x: x0 + dx * bestT, y: y0 + dy * bestT };
}

/** First prop the beam touches, so crates give real cover from hitscan. */
function firstPropAlong(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  props: PropSystem,
  radius: number,
): { x: number; y: number } | null {
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    if (props.hitTest(x, y, radius) !== null) return { x, y };
  }
  return null;
}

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
  targets: readonly LaserTarget[] = [],
  owner = 0,
  onHit?: (targetId: number, killed: boolean) => void,
): void {
  const ex = x + Math.cos(angle) * def.range;
  const ey = y + Math.sin(angle) * def.range;
  const hit = world.raycast(x, y, ex, ey);
  let hx = hit.hit ? hit.x : ex;
  let hy = hit.hit ? hit.y : ey;

  const cover = firstPropAlong(x, y, hx, hy, props, 6);
  if (cover) {
    hx = cover.x;
    hy = cover.y;
  }

  const struck = firstTargetAlong(x, y, hx, hy, targets, owner);
  if (struck) {
    hx = struck.x;
    hy = struck.y;
    const killed = struck.t.player.takeDamage(def.damage, hx, hy);
    onHit?.(struck.t.id, killed);
    juice.hitStop(18);
    juice.burst(hx, hy, 5, def.color, 140, 0.25, 'fx_spark', 2);
  }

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
