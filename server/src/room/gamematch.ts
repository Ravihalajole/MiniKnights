import type { Ent, Ev, MatchStart, PvpState, YouState } from '@shared';
import type { InputCmd } from './input';
import type { PlayerEnt } from './state';

/** Common surface the room needs from the authoritative PvP simulation. */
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
  pvpFor(p: PlayerEnt): PvpState;
  /** A player's reconnect window expired or they left; retire their body. */
  playerLeft?(p: PlayerEnt): void;
  /** A disconnected player reconnected inside the window. */
  playerBack?(p: PlayerEnt): void;
}
