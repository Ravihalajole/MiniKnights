import { ENT, type Ent } from '@shared';

/** Hard cap on the projection, so a stalled render clock cannot fling bullets. */
const MAX_LEAD_MS = 250;

/**
 * Project your own bullets forward to the moment your knight is drawn.
 *
 * Bullet snapshots ride the interpolated timeline, which trails "now" by the
 * render delay (50 ms in PvP, 100 ms in co-op). The local knight is predicted
 * at now, so a bullet is drawn from where the shooter *was*: while strafing
 * that reads as shots leaving from behind the player. Shifting each own bullet
 * along its velocity by the same delay puts the stream back on the muzzle
 * without changing its speed, heading or lifetime.
 *
 * Remote bullets are left alone: their shooter is drawn on the same delayed
 * timeline, so remote shots already leave the right muzzle.
 *
 * `ents` holds per-frame copies (see `Interpolator.sampleAt`), so mutating it
 * here cannot leak into the snapshot history.
 */
export function leadOwnBullets(ents: Map<number, Ent>, owner: number, leadMs: number): void {
  if (!(leadMs > 0)) return;
  const seconds = Math.min(leadMs, MAX_LEAD_MS) / 1000;
  for (const e of ents.values()) {
    if (e[1] !== ENT.Bullet || e[11] !== owner) continue;
    e[2] += e[4] * seconds;
    e[3] += e[5] * seconds;
  }
}
