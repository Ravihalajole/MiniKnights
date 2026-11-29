import { ARENA, EV, type PerkDef } from '@shared';
import { applyPerk, draftOptions } from './perks';
import type { ArenaHost } from './types';

export interface Draft {
  order: number[];
  current: number;
  timer: number;
  options: PerkDef[];
  pending: { playerId: number; items: PerkDef[] } | null;
  picked: number;
}

/** Reverse placement: last eliminated picks first, the round winner picks last. */
export function draftOrder(elimination: number[], alive: number[]): number[] {
  return [...elimination].reverse().concat(alive);
}

export function startDraft(host: ArenaHost, order: number[]): Draft {
  const d: Draft = { order, current: 0, timer: 0, options: [], pending: null, picked: 0 };
  beginTurn(host, d);
  return d;
}

function beginTurn(host: ArenaHost, d: Draft): void {
  if (d.current >= d.order.length) return;
  const f = host.fighterById(d.order[d.current]!);
  if (!f || f.out) {
    d.current++;
    beginTurn(host, d);
    return;
  }
  d.options = draftOptions(f, host.rng, 3);
  d.timer = ARENA.draftSeconds;
  d.pending = { playerId: f.p.id, items: d.options };
  host.emit(EV.Perk, 0, 0, f.p.id, 0, 0);
}

export function takeDraftChoice(d: Draft): { playerId: number; items: PerkDef[] } | null {
  const p = d.pending;
  d.pending = null;
  return p;
}

export function choosePerk(host: ArenaHost, d: Draft, playerId: number, index: number): boolean {
  if (d.current >= d.order.length || d.order[d.current] !== playerId) return false;
  const perk = d.options[index];
  if (!perk) return false;
  const f = host.fighterById(playerId);
  if (!f) return false;
  applyPerk(f, perk.id);
  d.picked++;
  host.emit(EV.Perk, 0, 0, playerId, 1, 0);
  d.current++;
  d.options = [];
  if (d.current < d.order.length) beginTurn(host, d);
  return true;
}

/** Returns true when every picker has chosen (or timed out). */
export function stepDraft(host: ArenaHost, d: Draft, dt: number): boolean {
  if (d.current >= d.order.length) return true;
  d.timer -= dt;
  if (d.timer > 0) return false;
  // Auto-pick the first card so a sleeping phone never stalls the lobby.
  const id = d.order[d.current]!;
  const f = host.fighterById(id);
  if (f && !f.out && d.options[0]) {
    applyPerk(f, d.options[0].id);
    d.picked++;
    host.emit(EV.Perk, 0, 0, id, 2, 0);
  }
  d.current++;
  d.options = [];
  if (d.current < d.order.length) beginTurn(host, d);
  return d.current >= d.order.length;
}
