export interface TimedEventBatch<T> {
  /** Server timestamp the snapshot (and its events) belongs to. */
  at: number;
  evs: T[];
}

/**
 * Snapshot events describe things that happened at the snapshot's server time,
 * but the client draws remote bodies `interpDelay` in the past. Playing effects
 * on arrival put muzzle flashes and damage numbers ahead of the bullet that
 * caused them; holding them until the render clock reaches that time keeps the
 * picture and the effects on the same frame.
 */
export function enqueueEventBatch<T>(
  queue: TimedEventBatch<T>[],
  at: number,
  evs: T[],
  maxBatches = 240,
): void {
  if (evs.length === 0) return;
  queue.push({ at, evs });
  if (queue.length > maxBatches) queue.splice(0, queue.length - maxBatches);
}

/** Removes and flattens every batch the render clock has caught up to. */
export function takeDueEventBatches<T>(
  queue: TimedEventBatch<T>[],
  clock: number,
): T[] {
  let split = 0;
  while (split < queue.length && queue[split]!.at <= clock) split++;
  if (split === 0) return [];
  const out: T[] = [];
  for (const batch of queue.splice(0, split)) out.push(...batch.evs);
  return out;
}
