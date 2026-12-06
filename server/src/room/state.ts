import type { BodyState } from '@shared';
import type { Connection } from '../net/connection';
import type { InputCmd } from './input';

/** One player, shared by the lobby and the running PvP match. */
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
  kills: number;
  deaths: number;
  lastSeq: number;
  ackSeq: number;
  lastInputAt: number;
  input: InputCmd | null;
  /** Inputs received but not stepped yet; one is consumed per tick. */
  inputQueue?: InputCmd[];
  /** Set while the fighter's trigger is down; the arena snapshot reads it. */
  firing: boolean;
}
