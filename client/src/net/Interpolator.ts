import { INTERP_DELAY_MS, type Ent } from '@shared';

export interface SnapshotLike {
  tick: number;
  time: number;
  ents: Ent[];
}

interface Sample {
  time: number;
  byId: Map<number, Ent>;
}

const MAX_EXTRAPOLATE_MS = 90;
const HISTORY_MS = 1500;

function angleLerp(a: number, b: number, t: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

/**
 * Buffers snapshots and renders remote entities `delayMs` in the past,
 * lerping between the two frames that surround the render time. PvP uses a
 * 66 ms delay at 30 Hz; co-op uses 100 ms at 15 Hz.
 */
export class Interpolator {
  private samples: Sample[] = [];

  push(snap: SnapshotLike): void {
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
  }

  get buffered(): number {
    return this.samples.length;
  }

  /** Entities at `serverNow - delayMs`. The newest frame is used when ahead. */
  sample(serverNow: number, delayMs = INTERP_DELAY_MS): Map<number, Ent> {
    const out = new Map<number, Ent>();
    const n = this.samples.length;
    if (n === 0) return out;
    const target = serverNow - delayMs;
    const first = this.samples[0]!;
    const last = this.samples[n - 1]!;

    if (n === 1 || target <= first.time) {
      for (const [id, e] of first.byId) out.set(id, e.slice() as Ent);
      return out;
    }

    if (target >= last.time) {
      const ahead = Math.min(MAX_EXTRAPOLATE_MS, target - last.time);
      for (const [id, e] of last.byId) {
        if (e[1] === 1) {
          const copy = e.slice() as Ent;
          copy[2] = e[2] + (e[4] * ahead) / 1000;
          copy[3] = e[3] + (e[5] * ahead) / 1000;
          out.set(id, copy);
        } else {
          out.set(id, e.slice() as Ent);
        }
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
