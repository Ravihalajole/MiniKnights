import type { Ent, Ev, MatchStart, PvpState, RunState, YouState } from '@shared';
import type { InputCmd } from './input';
import type { PlayerEnt } from './state';

/** Common surface the room needs from a PvP or co-op simulation. */
export interface GameMatch {
  readonly tick: number;
  readonly events: Ev[];
  readonly bulletCount: number;
  readonly finished: boolean;
  step(dt: number): void;
  queueInput(p: PlayerEnt, cmd: InputCmd): void;
  youFor(p: PlayerEnt): YouState;
  entsFor(p: PlayerEnt): Ent[];
  clearEvents(): void;
  start(): MatchStart;
  /** Co-op run state; null in PvP. */
  runFor(p: PlayerEnt): RunState | null;
  /** PvP round state; null in co-op. */
  pvpFor?(p: PlayerEnt): PvpState | null;
  choose?(p: PlayerEnt, index: number): void;
  takeChoices?(): { playerId: number; kind: 'weapon' | 'shrine' | 'perk'; items: { id: string; name: string; desc: string; rarity: string; color: number }[] }[];
  /** A player's reconnect window expired or they left; retire their body. */
  playerLeft?(p: PlayerEnt): void;
  /** A disconnected player reconnected inside the window. */
  playerBack?(p: PlayerEnt): void;
  rematch?(): void;
}
