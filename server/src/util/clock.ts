/**
 * The clock behind every server timestamp the client builds a timeline from
 * (`snap.time`, `welcome.serverTime`, `pong.serverTime`).
 *
 * It reads like epoch milliseconds but is derived from `performance.now()`, so
 * it can never step backwards or jump forward when the host's wall clock is
 * corrected by NTP or by the phone's network time. A wall-clock step would
 * otherwise move every snapshot's timestamp at once: the client's render clock
 * eases toward it and remote bodies would freeze (forward step) or replay
 * (backward step) for seconds.
 *
 * Only differences between these values are ever used, so the origin matching
 * the wall clock is a convenience, not a requirement.
 */
const EPOCH_ORIGIN = Date.now() - performance.now();

export function serverMs(): number {
  return Math.round(EPOCH_ORIGIN + performance.now());
}
