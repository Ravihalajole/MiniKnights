import { EV, PICKUP, WEAPONS } from '@shared';
import type { PlayerEnt } from '../state';
import type { CoopWorld, Enemy, Pickup } from './types';

export function addPickup(
  w: CoopWorld,
  kind: number,
  x: number,
  y: number,
  amount: number,
  weaponId?: string,
): Pickup {
  const pickup: Pickup = { id: w.nextId(), kind, x, y, amount, weaponId };
  w.pickups.push(pickup);
  return pickup;
}

export function dropLoot(w: CoopWorld, e: Enemy): void {
  const r = w.rng;
  const bonus = e.type === 'shielder' || e.type === 'summoner' ? 1.5 : 1;
  if (r.chance(0.55)) addPickup(w, PICKUP.Gold, e.x, e.y, Math.round(r.int(4, 10) * bonus));
  if (r.chance(0.18)) addPickup(w, PICKUP.Health, e.x, e.y, 25);
  if (r.chance(0.2)) addPickup(w, PICKUP.Ammo, e.x, e.y, 1);
}

export function stepPickups(w: CoopWorld, dt: number): void {
  for (let i = w.pickups.length - 1; i >= 0; i--) {
    const pickup = w.pickups[i]!;
    const p = w.nearestPlayer(pickup.x, pickup.y, 64);
    if (!p) continue;
    const d = Math.hypot(p.body.x - pickup.x, p.body.y - pickup.y);
    if (d > 20) {
      const a = Math.atan2(p.body.y - pickup.y, p.body.x - pickup.x);
      pickup.x += Math.cos(a) * 260 * dt;
      pickup.y += Math.sin(a) * 260 * dt;
      continue;
    }
    w.collectPickup(p, pickup);
    w.pickups.splice(i, 1);
  }
}

export function collectPickup(w: CoopWorld, p: PlayerEnt, pickup: Pickup): void {
  if (pickup.kind === PICKUP.Gold) {
    w.addGold(pickup.amount);
    p.goldGained += pickup.amount;
  } else if (pickup.kind === PICKUP.Health) {
    p.hp = Math.min(p.maxHp, p.hp + pickup.amount);
  } else if (pickup.kind === PICKUP.Ammo) {
    const weapon = WEAPONS[p.weaponSlots[p.activeSlot]] ?? WEAPONS['pistol']!;
    p.ammoSlots[p.activeSlot] = weapon.mag;
    p.reloadSlots[p.activeSlot] = 0;
  }
  w.events.push([EV.Loot, pickup.x, pickup.y, pickup.kind, p.id, pickup.amount]);
}

export function applyBlessing(p: PlayerEnt, id: string): void {
  if (p.blessings.includes(id)) return;
  p.blessings.push(id);
  if (id === 'vigor') {
    p.maxHp += 25;
    p.hp = Math.min(p.maxHp, p.hp + 25);
  }
}

export function damageMultiplier(p: PlayerEnt): number {
  return p.blessings.includes('power') ? 1.2 : 1;
}

export function moveMultiplier(p: PlayerEnt): number {
  return p.blessings.includes('swift') ? 1.12 : 1;
}

export function reloadMultiplier(p: PlayerEnt): number {
  return p.blessings.includes('swift') ? 0.85 : 1;
}
