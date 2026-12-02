import { BTN, EV, WEAPONS, skillStats, stepBody } from '@shared';
import { takeInput } from '../input';
import type { PlayerEnt } from '../state';
import { moveMultiplier, reloadMultiplier } from './loot';
import type { CoopWorld } from './types';

export interface PlayerHost extends CoopWorld {
  tryFire(p: PlayerEnt): void;
  startReload(p: PlayerEnt): void;
  handleInteract(p: PlayerEnt): void;
  autoAim(p: PlayerEnt): number;
}

/** One authoritative player tick: input, movement, weapons, downed bleed-out. */
export function stepPlayer(w: PlayerHost, p: PlayerEnt, dt: number): void {
  // Consume even while downed/out so the queue cannot accumulate stale
  // commands and the client keeps getting acks.
  takeInput(p);
  p.fireCd = Math.max(0, p.fireCd - dt);
  for (let i = 0; i < 2; i++) {
    if (p.reloadSlots[i]! <= 0) continue;
    p.reloadSlots[i] = Math.max(0, p.reloadSlots[i]! - dt);
    if (p.reloadSlots[i] === 0) p.ammoSlots[i] = (WEAPONS[p.weaponSlots[i]!] ?? WEAPONS['pistol']!).mag;
  }

  if (p.out) return;
  if (p.downed) {
    if (w.time >= p.bleedAt) {
      p.downed = false;
      p.out = true;
      p.reviveProgress = 0;
      w.events.push([EV.Down, p.body.x, p.body.y, p.id, 1, 0]);
    }
    return;
  }
  if (!p.alive) return;

  const cmd = p.input;
  p.input = null;
  const fresh = cmd !== null && w.time - p.lastInputAt < 0.5;
  p.firing = false;
  p.interactHeld = false;
  if (cmd && fresh) {
    p.interactHeld = (cmd.btn & BTN.INTERACT) !== 0;
    p.aim = (cmd.btn & BTN.AIM_ACTIVE) !== 0 && (cmd.ax !== 0 || cmd.ay !== 0)
      ? Math.atan2(cmd.ay, cmd.ax)
      : w.autoAim(p);
    p.firing = (cmd.btn & BTN.FIRE) !== 0;
  } else {
    p.aim = w.autoAim(p);
  }

  const mv = fresh && cmd
    ? { mx: cmd.mx, my: cmd.my, dash: (cmd.btn & BTN.DASH) !== 0 }
    : { mx: 0, my: 0, dash: false };
  const speed = skillStats(p.skill).speed * moveMultiplier(p);
  const res = stepBody(p.body, mv, dt, speed, w.collision.canOccupy);
  if (res.dashStarted) w.events.push([EV.Dash, p.body.x, p.body.y, p.aim, p.id, 0]);

  if (cmd && fresh) {
    if ((cmd.btn & BTN.FIRE) !== 0) w.tryFire(p);
    if ((cmd.btn & BTN.RELOAD) !== 0) w.startReload(p);
    if ((cmd.btn & BTN.INTERACT) !== 0) w.handleInteract(p);
  }
}

export function weaponReloadMs(p: PlayerEnt): number {
  return Math.round(p.reloadSlots[p.activeSlot]! * 1000);
}

export function reloadTimeFor(p: PlayerEnt, base: number): number {
  return base * reloadMultiplier(p);
}
