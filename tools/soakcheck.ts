import { EV } from '../shared/src/index.ts';
import { Bot, weaponsOf, type TickView } from './coopbot.ts';

export interface SoakState {
  /** Increments per started run; loot prop ids are reused between runs. */
  run: number;
  checked: Set<number>;
  desyncs: number;
  lootViolations: number;
  chests: Set<number>;
  shrines: Set<string>;
  phases: Set<number>;
  rooms: Set<number>;
  runs: number;
  victories: number;
  defeats: number;
  pending: { tick: number; opener: number; propId: number; before: string[] }[];
}

export const state: SoakState = {
  run: 0,
  checked: new Set(),
  desyncs: 0,
  lootViolations: 0,
  chests: new Set(),
  shrines: new Set(),
  phases: new Set(),
  rooms: new Set(),
  runs: 0,
  victories: 0,
  defeats: 0,
  pending: [],
};

/** Starts a fresh run: loot keys and tick history must not leak across runs. */
export function beginRun(): void {
  state.run++;
  state.checked.clear();
  state.pending = [];
}

/** Party-wide state must be identical on every client at the same tick. */
export function globalKey(v: TickView): string {
  return [
    v.doorMask,
    v.bossPhase,
    v.bossHp,
    v.shield ? 1 : 0,
    v.result ?? '-',
    v.visited,
    v.party,
    v.gold,
    v.evKey,
  ].join('|');
}

/** Room state is only comparable between clients standing in the same room. */
export function roomKey(v: TickView): string {
  return [v.wave, v.waves, v.cleared ? 1 : 0, v.foes].join('|');
}

/** Compares the last two seconds of snapshots and tracks loot/shrine grants. */
export function checkViews(bots: Bot[]): void {
  let maxTick = 0;
  for (const b of bots) {
    for (const tick of b.history.keys()) if (tick > maxTick) maxTick = tick;
  }
  const from = Math.max(0, maxTick - 120);
  for (let tick = from; tick <= maxTick; tick++) {
    if (state.checked.has(tick)) continue;
    const views = bots.map((b) => b.history.get(tick)).filter((v): v is TickView => Boolean(v));
    if (views.length === 0) continue;
    state.checked.add(tick);
    const key = globalKey(views[0]!);
    let bad = views.some((v) => globalKey(v) !== key);
    const byRoom = new Map<number, TickView[]>();
    for (const v of views) {
      const list = byRoom.get(v.roomId) ?? [];
      list.push(v);
      byRoom.set(v.roomId, list);
    }
    for (const group of byRoom.values()) {
      if (group.length < 2) continue;
      const rk = roomKey(group[0]!);
      if (group.some((v) => roomKey(v) !== rk)) bad = true;
    }
    if (bad) {
      state.desyncs++;
      if (state.desyncs <= 5) {
        console.warn(`[soak] desync at tick ${tick}`);
        for (const b of bots) {
          const v = b.history.get(tick);
          if (v) console.warn(`  ${b.name}`, globalKey(v), 'room', v.roomId, roomKey(v));
        }
      }
    }
    const first = views[0]!;
    for (const e of first.ev) {
      if (e[0] !== EV.Chest) continue;
      const mode = e[3];
      const opener = e[4]!;
      const propId = e[5]!;
      if (mode === 1) {
        const chestKey = `${state.run}:${propId}`;
        if (state.chests.has(chestKey)) {
          state.lootViolations++;
          console.warn(`[soak] chest ${chestKey} granted twice`);
        }
        state.chests.add(chestKey);
        state.pending.push({
          tick,
          opener,
          propId,
          before: bots.map((b) => (b.lastSnap ? weaponsOf(b.lastSnap.you) : '')),
        });
      } else if (mode === 2) {
        const key2 = `${state.run}:${propId}:${opener}`;
        if (state.shrines.has(key2)) {
          state.lootViolations++;
          console.warn(`[soak] shrine ${key2} granted twice`);
        }
        state.shrines.add(key2);
      }
    }
    if (first.bossPhase > 0) state.phases.add(first.bossPhase);
    if (first.roomId >= 0) state.rooms.add(first.roomId);
    for (const id of first.visited.split(',')) if (id !== '') state.rooms.add(Number(id));
  }
  // A chest may only change the opener's weapon list.
  for (const p of [...state.pending]) {
    if (maxTick < p.tick + 20) continue;
    state.pending.splice(state.pending.indexOf(p), 1);
    bots.forEach((b, i) => {
      if (b.id === p.opener) return;
      if (b.lastSnap && weaponsOf(b.lastSnap.you) !== p.before[i]) {
        state.lootViolations++;
        console.warn(`[soak] chest ${p.propId} changed ${b.name}'s weapons (opener ${p.opener})`);
      }
    });
  }
  if (state.checked.size > 4000) {
    const keep = [...state.checked].sort((a, b) => a - b).slice(-2000);
    state.checked = new Set(keep);
  }
}

/** Prints the end-of-soak summary and returns true when every gate passed. */
export function report(bots: Bot[]): boolean {
  const snaps = bots.reduce((n, b) => n + b.snaps, 0);
  const gaps = bots.flatMap((b) => b.gaps).sort((a, b) => a - b);
  const p95 = gaps.length ? gaps[Math.floor(gaps.length * 0.95)]! : 0;
  const errors = bots.reduce((n, b) => n + b.errors, 0);
  console.log(`[soak] runs ${state.runs} · victory ${state.victories} · defeat ${state.defeats}`);
  console.log(`[soak] rooms seen ${[...state.rooms].sort((a, b) => a - b).join(',')}`);
  console.log(`[soak] boss phases ${[...state.phases].sort().join(',') || '-'}`);
  console.log(`[soak] chests ${state.chests.size} · shrine blessings ${state.shrines.size}`);
  console.log(`[soak] snapshots ${snaps} · p95 gap ${p95} ms · errors ${errors}`);
  console.log(`[soak] desyncs ${state.desyncs} · loot violations ${state.lootViolations}`);
  return (
    errors === 0 &&
    state.desyncs === 0 &&
    state.lootViolations === 0 &&
    state.runs > 0 &&
    state.victories > 0 &&
    state.rooms.size === 9 &&
    state.phases.has(1) &&
    state.phases.has(2) &&
    state.phases.has(3)
  );
}
