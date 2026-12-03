import type { BodyState } from '@shared';
import type { Connection } from '../net/connection';
import type { InputCmd } from './input';

/** One player, shared by the lobby and the running match. */
export interface PlayerEnt {
  id: number;
  token: string;
  name: string;
  /** Packed base-character look from character.ts. */
  look: number;
  /** Index into SKILLS. */
  skill: number;
  ready: boolean;
  connected: boolean;
  ping: number;
  /** Latest reported view lag (half RTT + interpolation buffer), in ms. */
  lagMs: number;
  slot: number;
  conn: Connection | null;

  body: BodyState;
  aim: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnAt: number;
  respawns: number;
  kills: number;
  deaths: number;
  ammo: number;
  reloadTimer: number;
  fireCd: number;
  firing: boolean;
  lastSeq: number;
  ackSeq: number;
  lastInputAt: number;
  input: InputCmd | null;
  /** Inputs received but not stepped yet; one is consumed per tick. */
  inputQueue?: InputCmd[];

  // Co-op only.
  downed: boolean;
  out: boolean;
  bleedAt: number;
  reviveProgress: number;
  interactHeld: boolean;
  weaponSlots: [string, string];
  activeSlot: 0 | 1;
  ammoSlots: [number, number];
  reloadSlots: [number, number];
  blessings: string[];
  damageDealt: number;
  shotsFired: number;
  shotsHit: number;
  revives: number;
  goldGained: number;
}
