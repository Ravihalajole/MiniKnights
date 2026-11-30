import type { BodyState, ClassId } from '@shared';
import type { Connection } from '../net/connection';
import type { InputCmd } from './input';

/** One player, shared by the lobby and the running match. */
export interface PlayerEnt {
  id: number;
  token: string;
  name: string;
  classId: ClassId;
  /** Packed avatar look from cosmetics.ts. */
  look: number;
  ready: boolean;
  connected: boolean;
  ping: number;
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
