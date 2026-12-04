/**
 * The Park's resident ducks.
 *
 * Ducks are pure scenery-plus-hazard entities: their position is a function of
 * time, so the server and the offline sandbox can move the same birds without
 * a separate animation clock or any randomness. Paddlers stay inside the ponds;
 * waddlers patrol the two boardwalk piers and the bandstand ring, where bumping
 * into one gives the player a small shove (and a quack).
 */
import type { MapDef, Vec2 } from '../types';

export type FaunaKind = 'paddle' | 'waddle';
export type FaunaMode = 'loop' | 'pingpong';

export interface FaunaPath {
  id: number;
  kind: FaunaKind;
  mode: FaunaMode;
  points: readonly Vec2[];
  /** World pixels per second. */
  speed: number;
  /** 0..1 start offset along the path. */
  phase: number;
  /** Contact radius, in world pixels. */
  radius: number;
  damage: number;
  knockback: number;
  /** Cached segment lengths, so a per-tick pose costs no allocation. */
  lengths: readonly number[];
  /** Sum of `lengths` (or of all but the closing segment for ping-pong). */
  total: number;
}

export interface FaunaPose {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
}

/** A duck can bump the same player at most this often. */
export const FAUNA_BUMP_COOLDOWN = 0.9;
export const FAUNA_DAMAGE = 4;
export const FAUNA_KNOCKBACK = 340;
export const FAUNA_RADIUS = 13;

/** Ducks are scenery hazards, but gunfire can knock one out of the sky. */
export const DUCK_HP = 26;
/** Seconds before a downed duck rejoins its path. */
export const DUCK_RESPAWN_TIME = 7;

export interface DuckState {
  hp: number;
  maxHp: number;
  /** Server/sandbox clock (seconds) at which it comes back; 0 while alive. */
  deadUntil: number;
}

export function makeDuckStates(fauna: readonly FaunaPath[]): DuckState[] {
  return fauna.map(() => ({ hp: DUCK_HP, maxHp: DUCK_HP, deadUntil: 0 }));
}

export function resetDuckStates(states: DuckState[]): void {
  for (const s of states) {
    s.hp = DUCK_HP;
    s.maxHp = DUCK_HP;
    s.deadUntil = 0;
  }
}

export function duckAlive(state: DuckState, time: number): boolean {
  if (state.deadUntil === 0) return true;
  if (time < state.deadUntil) return false;
  // Recovered: back on the deterministic path at full health.
  state.deadUntil = 0;
  state.hp = state.maxHp;
  return true;
}

/** Applies damage and returns true when this hit downs the duck. */
export function damageDuck(state: DuckState, amount: number, time: number): boolean {
  if (!duckAlive(state, time)) return false;
  state.hp -= amount;
  if (state.hp > 0) return false;
  state.hp = 0;
  state.deadUntil = time + DUCK_RESPAWN_TIME;
  return true;
}

function ellipse(cx: number, cy: number, rx: number, ry: number, n = 16): Vec2[] {
  const points: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    points.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
  }
  return points;
}

function path(
  id: number,
  kind: FaunaKind,
  mode: FaunaMode,
  points: Vec2[],
  speed: number,
  phase: number,
): FaunaPath {
  const segments = mode === 'loop' ? points.length : Math.max(0, points.length - 1);
  const lengths: number[] = [];
  let total = 0;
  for (let i = 0; i < segments; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % points.length]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    lengths.push(len);
    total += len;
  }
  return {
    id,
    kind,
    mode,
    points,
    speed,
    phase,
    radius: FAUNA_RADIUS,
    damage: FAUNA_DAMAGE,
    knockback: FAUNA_KNOCKBACK,
    lengths,
    total,
  };
}

/**
 * Nine ducks for the updated Park: three per pond (two lobes and the wide
 * pool), one on each boardwalk pier, and one that circles the bandstand.
 */
export function buildParkFauna(map: MapDef): FaunaPath[] {
  if (map.id !== 'park') return [];
  return [
    // NE pond: west lobe, east lobe and the pool north of the pier.
    path(0, 'paddle', 'loop', ellipse(1168, 400, 28, 44), 24, 0.05),
    path(1, 'paddle', 'loop', ellipse(1312, 400, 24, 40), 28, 0.55),
    path(2, 'paddle', 'loop', ellipse(1232, 336, 64, 32, 18), 30, 0.2),
    // SW pond: west lobe, east lobe and the wide south pool.
    path(3, 'paddle', 'loop', ellipse(224, 768, 24, 44), 24, 0.3),
    path(4, 'paddle', 'loop', ellipse(368, 760, 32, 40), 28, 0.8),
    path(5, 'paddle', 'loop', ellipse(288, 824, 56, 20, 18), 26, 0.6),
    // Boardwalk patrols: a duck waddling each pier, turning at the platform.
    path(6, 'waddle', 'pingpong', [{ x: 1248, y: 400 }, { x: 1248, y: 512 }], 34, 0.15),
    path(7, 'waddle', 'pingpong', [{ x: 288, y: 648 }, { x: 288, y: 744 }], 34, 0.65),
    // The bandstand ring.
    path(8, 'waddle', 'loop', ellipse(768, 576, 96, 96, 20), 42, 0.4),
  ];
}

/** Position of one duck at `time` seconds, looping or ping-ponging forever. */
export function faunaPoseAt(fauna: FaunaPath, time: number): FaunaPose {
  const n = fauna.points.length;
  if (n === 0) return { x: 0, y: 0, vx: 0, vy: 0, angle: 0 };
  if (n === 1) {
    const p = fauna.points[0]!;
    return { x: p.x, y: p.y, vx: 0, vy: 0, angle: 0 };
  }

  const lengths = fauna.lengths;
  const total = fauna.total;
  if (total <= 0.001) {
    const p = fauna.points[0]!;
    return { x: p.x, y: p.y, vx: 0, vy: 0, angle: 0 };
  }

  const t = Math.max(0, time);
  let dist: number;
  let dir = 1;
  if (fauna.mode === 'pingpong') {
    const cycle = total * 2;
    let d = (fauna.phase * cycle + fauna.speed * t) % cycle;
    if (d < 0) d += cycle;
    if (d > total) {
      d = cycle - d;
      dir = -1;
    }
    dist = d;
  } else {
    dist = ((fauna.phase * total + fauna.speed * t) % total + total) % total;
  }

  let i = 0;
  while (i < lengths.length - 1 && dist > lengths[i]!) {
    dist -= lengths[i]!;
    i++;
  }
  const a = fauna.points[i]!;
  const b = fauna.points[(i + 1) % n]!;
  const len = lengths[i] || 1;
  const k = Math.max(0, Math.min(1, dist / len));
  const vx = ((b.x - a.x) / len) * fauna.speed * dir;
  const vy = ((b.y - a.y) / len) * fauna.speed * dir;
  return {
    x: a.x + (b.x - a.x) * k,
    y: a.y + (b.y - a.y) * k,
    vx,
    vy,
    angle: Math.atan2(vy, vx),
  };
}
