import { LAG_COMP_MAX_MS } from '@shared';
import type { PlayerEnt } from './state';

export interface InputCmd {
  seq: number;
  mx: number;
  my: number;
  ax: number;
  ay: number;
  btn: number;
  dt: number;
  /** Shooter's view lag in ms, used to rewind targets for hit resolution. */
  lag?: number;
}

/**
 * How many received inputs can wait for a tick. A phone can deliver two or
 * three inputs in one burst after a frame hitch, so the queue absorbs bursts
 * instead of dropping them. Beyond this the oldest are discarded: keeping the
 * newest commands matters more than replaying stale ones.
 */
const MAX_QUEUED_INPUTS = 8;

/** Buffer an input until the next simulation tick consumes it. */
export function enqueueInput(p: PlayerEnt, cmd: InputCmd): void {
  const queue = (p.inputQueue ??= []);
  queue.push(cmd);
  if (queue.length > MAX_QUEUED_INPUTS) {
    const dropped = queue.splice(0, queue.length - MAX_QUEUED_INPUTS);
    // Acknowledge discarded commands too, otherwise the client would replay
    // them forever. The snapshot correction absorbs the missing step.
    const last = dropped[dropped.length - 1];
    if (last) p.ackSeq = Math.max(p.ackSeq, last.seq);
  }
}

/**
 * Consume exactly one input for this tick and acknowledge it.
 *
 * The ack must only advance when the input is actually stepped: acknowledging
 * on receipt lets the client drop an input the server has not simulated yet,
 * which is what made the predicted body snap back on every burst.
 */
export function takeInput(p: PlayerEnt): void {
  const queue = p.inputQueue;
  if (!queue || queue.length === 0) {
    p.input = null;
    return;
  }
  const cmd = queue.shift()!;
  p.input = cmd;
  if (typeof cmd.lag === 'number') {
    p.lagMs = Math.max(0, Math.min(LAG_COMP_MAX_MS, cmd.lag));
  }
  p.ackSeq = Math.max(p.ackSeq, cmd.seq);
}
