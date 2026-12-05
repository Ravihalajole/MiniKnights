import type { DuckState, Ev, FaunaPath, MapCollision, MapDef, Rng, WeaponDef } from '@shared';
import type { PlayerEnt } from '../state';

/** One PvP competitor: the lobby player plus everything that resets per round. */
export interface Fighter {
  p: PlayerEnt;
  score: number;
  perks: Map<string, number>;
  alive: boolean;
  out: boolean;
  /** 0 while alive, otherwise 1-based elimination order. */
  elim: number;
  shield: number;
  /** This client has sent input since the round reset (its scene is running). */
  ready: boolean;
  /** Spawn protection is held until this match time or the first input. */
  awaitInputUntil: number;
  /** Last input held FIRE until this time; bridges a jittered, empty tick. */
  fireHeldUntil: number;
  weaponId: string;
  ammo: number;
  reload: number;
  fireCd: number;
  lastHitBy: number;
  lastHitAt: number;
  shoveBy: number;
  shoveAt: number;
  secondWindUsed: boolean;
  vampHeal: number;
  maxHp: number;
  kills: number;
  deaths: number;
  /** World time until which a bush concealment stays broken (fire/damage). */
  revealUntil: number;
  /** Hazard bookkeeping, reset every round. */
  slowUntil: number;
  slowMul: number;
  lavaTick: number;
  spikeCd: number;
  chasmCd: number;
  padCd: number;
  teleportHold: number;
  /** Cooldown after a duck bumps this fighter. */
  faunaCd: number;
  /** Recent authoritative positions, used to rewind targets for lag compensation. */
  history: { t: number; x: number; y: number }[];
}

export interface Bullet {
  id: number;
  owner: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  damage: number;
  knockback: number;
  bounces: number;
  pierce: number;
  ricochet: boolean;
  color: number;
  /** Shooter's reported view lag at fire time, in ms. */
  lag: number;
}

export interface FirePatch {
  x: number;
  y: number;
  until: number;
  owner: number;
}

export interface Invader {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  fireCd: number;
  targetId: number;
}

export interface CrateState {
  state: 'idle' | 'tell' | 'ready';
  timer: number;
  x: number;
  y: number;
  mimic: boolean;
  id: number;
}

export interface WeaponDrop {
  id: number;
  x: number;
  y: number;
  weaponId: string;
  until: number;
}

export interface PropState {
  id: number;
  kind: string;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  dead: boolean;
}

/** Shared surface used by combat, hazards, crates and the draft. */
export interface ArenaHost {
  readonly map: MapDef;
  readonly collision: MapCollision;
  readonly rng: Rng;
  readonly events: Ev[];
  readonly fighters: Fighter[];
  readonly bullets: Bullet[];
  readonly props: PropState[];
  readonly firePatches: FirePatch[];
  readonly invaders: Invader[];
  readonly weaponDrops: WeaponDrop[];
  readonly fauna: readonly FaunaPath[];
  readonly duckStates: DuckState[];
  time: number;
  roundTime: number;
  sudden: boolean;
  center: { x: number; y: number };
  fighterById(id: number): Fighter | undefined;
  aliveFighters(): Fighter[];
  /** Where this fighter was `lagMs` ago; used to rewind targets for a shot. */
  positionAt(f: Fighter, lagMs: number): { x: number; y: number };
  /** Concealed by a bush: not visible to, or aim-assistable by, other players. */
  isHidden(f: Fighter): boolean;
  weaponOf(f: Fighter): WeaponDef;
  damage(f: Fighter, amount: number, sourceId: number, x: number, y: number, contact?: boolean): void;
  emit(kind: number, x: number, y: number, a?: number, b?: number, c?: number): void;
  slow(f: Fighter, seconds: number): void;
  propBroken(prop: PropState): void;
}

export function weaponLabel(f: Fighter): string {
  return f.weaponId;
}
