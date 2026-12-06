import { ENT, INTERP_DELAY_MAX_MS, PVP_INTERP_DELAY_MS, type Ent } from '@shared';

export interface SnapshotLike {
  tick: number;
  time: number;
  ents: Ent[];
}

interface Sample {
  time: number;
  byId: Map<number, Ent>;
}

/** Only bullets and other non-player bodies extrapolate; players hold still. */
const MAX_EXTRAPOLATE_MS = 90;
const HISTORY_MS = 1500;
/** Keep the newest frame this far ahead of the render target. */
const AGE_MARGIN_MS = 24;
/** How quickly the measured snapshot age follows changes. */
const AGE_SMOOTH = 0.12;
/** Arrival jitter fades over roughly a second once delivery is even again. */
const JITTER_HALF_LIFE_MS = 1200;

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function angleLerp(a: number, b: number, t: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

/**
 * Buffers snapshots and renders remote entities `delayMs` in the past,
 * lerping between the two frames that surround the render time.
 *
 * The delay is adaptive: the buffer grows to cover the measured snapshot age
 * and any late arrivals, so the render target stays behind the newest frame.
 * Without that headroom a jittery snapshot would push the target past the
 * buffer, extrapolate for a few frames and then snap back on the next packet.
 */
export class Interpolator {
  private samples: Sample[] = [];
  private ageMs = 0;
  private jitterMs = 0;
  private lastArrival = 0;
  private lastServerTime = 0;

  push(snap: SnapshotLike, serverNowMs?: number, arrivalMs = nowMs()): void {
    const now = arrivalMs;
    if (this.samples.length > 0 && this.lastArrival > 0) {
      const elapsed = Math.max(0, now - this.lastArrival);
      this.jitterMs *= Math.pow(0.5, elapsed / JITTER_HALF_LIFE_MS);
      // Positive when the frame took longer to arrive than the server time it
      // advanced: a burst, a TCP retransmit or a busy main thread.
      const skew = elapsed - (snap.time - this.lastServerTime);
      if (skew > this.jitterMs) this.jitterMs = Math.min(INTERP_DELAY_MAX_MS, skew);
    }
    this.lastArrival = now;
    this.lastServerTime = snap.time;
    if (serverNowMs !== undefined && Number.isFinite(serverNowMs)) {
      const age = Math.max(0, serverNowMs - snap.time);
      this.ageMs = this.ageMs === 0 ? age : this.ageMs + (age - this.ageMs) * AGE_SMOOTH;
    }

    const byId = new Map<number, Ent>();
    for (const e of snap.ents) byId.set(e[0], e);
    const sample: Sample = { time: snap.time, byId };
    let at = this.samples.length;
    while (at > 0 && this.samples[at - 1]!.time > snap.time) at--;
    this.samples.splice(at, 0, sample);
    const cutoff = snap.time - HISTORY_MS;
    while (this.samples.length > 2 && this.samples[0]!.time < cutoff) this.samples.shift();
  }

  clear(): void {
    this.samples = [];
    this.ageMs = 0;
    this.jitterMs = 0;
    this.lastArrival = 0;
    this.lastServerTime = 0;
  }

  get buffered(): number {
    return this.samples.length;
  }

  /**
   * Delay needed to keep `serverNow - delay` behind the newest snapshot. The
   * caller uses it both for the render clock and for the lag-compensation
   * value it reports to the server.
   */
  delayFor(baseMs = PVP_INTERP_DELAY_MS): number {
    const need = Math.max(baseMs, this.ageMs + AGE_MARGIN_MS, baseMs + this.jitterMs);
    return Math.max(baseMs, Math.min(INTERP_DELAY_MAX_MS, need));
  }

  /** Entities at `serverNow - delayMs`. */
  sample(serverNow: number, delayMs = PVP_INTERP_DELAY_MS): Map<number, Ent> {
    return this.sampleAt(serverNow - this.delayFor(delayMs));
  }

  /** Entities at an explicit buffer time. */
  sampleAt(time: number): Map<number, Ent> {
    const out = new Map<number, Ent>();
    const n = this.samples.length;
    if (n === 0) return out;
    const target = time;
    const first = this.samples[0]!;
    const last = this.samples[n - 1]!;

    if (n === 1 || target <= first.time) {
      for (const [id, e] of first.byId) out.set(id, e.slice() as Ent);
      return out;
    }

    if (target >= last.time) {
      const ahead = Math.min(MAX_EXTRAPOLATE_MS, target - last.time);
      for (const [id, e] of last.byId) {
        // A player that outruns the buffer should hold its last known spot.
        // Extrapolating it for a few frames and then snapping back is exactly
        // the vibration this buffer exists to remove.
        if (e[1] === ENT.Player) {
          out.set(id, e.slice() as Ent);
          continue;
        }
        const copy = e.slice() as Ent;
        copy[2] = e[2] + (e[4] * ahead) / 1000;
        copy[3] = e[3] + (e[5] * ahead) / 1000;
        out.set(id, copy);
      }
      return out;
    }

    let ai = 0;
    for (let i = 0; i < n - 1; i++) {
      if (this.samples[i]!.time <= target && this.samples[i + 1]!.time >= target) {
        ai = i;
        break;
      }
    }
    const a = this.samples[ai]!;
    const b = this.samples[ai + 1]!;
    const span = Math.max(1, b.time - a.time);
    const t = Math.max(0, Math.min(1, (target - a.time) / span));

    for (const [id, eb] of b.byId) {
      const ea = a.byId.get(id);
      if (!ea) {
        out.set(id, eb.slice() as Ent);
        continue;
      }
      const copy = eb.slice() as Ent;
      copy[2] = ea[2] + (eb[2] - ea[2]) * t;
      copy[3] = ea[3] + (eb[3] - ea[3]) * t;
      copy[4] = ea[4] + (eb[4] - ea[4]) * t;
      copy[5] = ea[5] + (eb[5] - ea[5]) * t;
      copy[6] = angleLerp(ea[6], eb[6], t);
      copy[7] = eb[7];
      copy[8] = eb[8];
      copy[9] = eb[9];
      copy[10] = eb[10];
      copy[11] = eb[11];
      out.set(id, copy);
    }
    return out;
  }
}
