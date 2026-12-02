import {
  BTN,
  DT,
  makeBody,
  makeDungeonCollision,
  makeMapCollision,
  stepBody,
  type BodyState,
  type DungeonCollision,
  type DungeonFloor,
  type MapCollision,
  type MapDef,
} from '@shared';

function isDungeon(map: MapDef): map is DungeonFloor {
  return 'rooms' in map && 'doors' in map;
}

export interface LocalInput {
  seq: number;
  mx: number;
  my: number;
  btn: number;
}

const MAX_PENDING = 120;

/**
 * Client-side prediction for the local body. Uses the exact same `stepBody`
 * and collision map as the server, then replays unacknowledged inputs after
 * every snapshot so the sprite never waits for the round trip.
 */
export class Predictor {
  body: BodyState;
  readonly collision: MapCollision | DungeonCollision;
  private pending: LocalInput[] = [];
  private speed: number;
  private speedMul = 1;
  private spawnX: number;
  private spawnY: number;
  private dashing = false;
  private alive = true;
  /** Visual-only correction so a small reconciliation error glides instead of snapping. */
  private visualX = 0;
  private visualY = 0;

  constructor(map: MapDef, x: number, y: number, speed: number) {
    this.collision = isDungeon(map) ? makeDungeonCollision(map) : makeMapCollision(map);
    this.body = makeBody(x, y);
    this.spawnX = x;
    this.spawnY = y;
    this.speed = speed;
  }

  reset(x: number, y: number): void {
    this.body = makeBody(x, y);
    this.pending = [];
    this.spawnX = x;
    this.spawnY = y;
    this.visualX = 0;
    this.visualY = 0;
  }

  /** Match the server's effective speed (perks, blessings, hazard slow). */
  setSpeedMul(mul: number | undefined): void {
    this.speedMul = Number.isFinite(mul) && (mul as number) > 0
      ? Math.max(0.25, Math.min(4, mul as number))
      : 1;
  }

  private moveSpeed(): number {
    return this.speed * this.speedMul;
  }

  /** Step once at the fixed network tick and remember the command. */
  apply(cmd: LocalInput): void {
    if (!this.alive) return;
    this.pending.push(cmd);
    if (this.pending.length > MAX_PENDING) this.pending.shift();
    stepBody(
      this.body,
      { mx: cmd.mx, my: cmd.my, dash: (cmd.btn & BTN.DASH) !== 0 },
      DT,
      this.moveSpeed(),
      this.collision.canOccupy,
    );
  }

  /** Drop unacked commands without touching the body (phase locked). */
  clearPending(): void {
    this.pending = [];
  }

  /** Where the local sprite should be drawn: predicted body plus the decaying error. */
  get renderX(): number {
    return this.body.x + this.visualX;
  }

  get renderY(): number {
    return this.body.y + this.visualY;
  }

  /** Ease the visual correction out over roughly 50 ms. */
  decayVisual(dt: number): void {
    const k = 1 - Math.exp(-dt * 18);
    this.visualX -= this.visualX * k;
    this.visualY -= this.visualY * k;
    if (Math.abs(this.visualX) < 0.01) this.visualX = 0;
    if (Math.abs(this.visualY) < 0.01) this.visualY = 0;
  }

  /** Snap to the authoritative position and replay anything the server has not acked. */
  reconcile(
    x: number,
    y: number,
    vx: number,
    vy: number,
    ack: number,
    dashCd: number,
    serverDashing: boolean,
    alive: boolean,
  ): void {
    const beforeX = this.body.x;
    const beforeY = this.body.y;
    this.pending = this.pending.filter((cmd) => cmd.seq > ack);
    this.body.x = x;
    this.body.y = y;
    this.body.vx = vx;
    this.body.vy = vy;
    this.body.dashCd = dashCd;
    this.alive = alive;
    if (!serverDashing) {
      this.body.dashTime = 0;
      this.dashing = false;
    } else {
      this.dashing = true;
    }
    if (!alive) {
      this.pending = [];
      this.body.vx = 0;
      this.body.vy = 0;
      this.visualX = 0;
      this.visualY = 0;
      return;
    }
    for (const cmd of this.pending) {
      stepBody(
        this.body,
        { mx: cmd.mx, my: cmd.my, dash: (cmd.btn & BTN.DASH) !== 0 },
        DT,
        this.moveSpeed(),
        this.collision.canOccupy,
      );
    }

    // Keep the drawn position where the player already saw it, then let
    // decayVisual() ease it onto the corrected body. Large corrections (a
    // respawn or round reset) still read as a snap rather than a long slide.
    this.visualX += beforeX - this.body.x;
    this.visualY += beforeY - this.body.y;
    const err = Math.hypot(this.visualX, this.visualY);
    const MAX_VISUAL_ERROR = 40;
    if (err > MAX_VISUAL_ERROR) {
      const scale = MAX_VISUAL_ERROR / err;
      this.visualX *= scale;
      this.visualY *= scale;
    }
  }

  /** Server-authoritative dungeon doors: closing them blocks prediction too. */
  setLockedMask(mask: number): void {
    if ('setLockedMask' in this.collision) this.collision.setLockedMask(mask);
  }

  /** Fallback if a snapshot is missing for too long (host paused, packet loss). */
  respawnAtServer(): void {
    this.reset(this.spawnX, this.spawnY);
  }

  get lockedMask(): number {
    return 'lockedMask' in this.collision ? this.collision.lockedMask : 0;
  }

  get isDashing(): boolean {
    return this.body.dashTime > 0 || this.dashing;
  }
}
