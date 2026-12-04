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
  /** Body position before the last fixed step, used to smooth the 30 Hz staircase. */
  private prevX: number;
  private prevY: number;
  /** Fraction of a tick elapsed since that step. */
  private alpha = 1;

  constructor(map: MapDef, x: number, y: number, speed: number) {
    this.collision = isDungeon(map) ? makeDungeonCollision(map) : makeMapCollision(map);
    this.body = makeBody(x, y);
    this.spawnX = x;
    this.spawnY = y;
    this.prevX = x;
    this.prevY = y;
    this.speed = speed;
  }

  reset(x: number, y: number): void {
    this.body = makeBody(x, y);
    this.pending = [];
    this.spawnX = x;
    this.spawnY = y;
    this.visualX = 0;
    this.visualY = 0;
    this.prevX = x;
    this.prevY = y;
    this.alpha = 1;
  }

  /**
   * Render between the previous and current fixed step. At 60 fps the body only
   * moves on every other frame, which reads as a staircase; blending the two
   * steps hides it without the full tick of delay a fixed interpolation adds.
   */
  setRenderAlpha(alpha: number): void {
    this.alpha = Math.max(0, Math.min(1, alpha));
  }

  /** Collapse the smoothing window after a frame ran more than one tick. */
  afterSteps(steps: number): void {
    if (steps > 1) {
      this.prevX = this.body.x;
      this.prevY = this.body.y;
    }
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
    this.prevX = this.body.x;
    this.prevY = this.body.y;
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

  /** Where the local sprite should be drawn: smoothed body plus the decaying error. */
  get renderX(): number {
    return this.prevX + (this.body.x - this.prevX) * this.alpha + this.visualX;
  }

  get renderY(): number {
    return this.prevY + (this.body.y - this.prevY) * this.alpha + this.visualY;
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
    // Where the sprite was actually drawn this frame, including the step blend.
    const drawnX = this.prevX + (beforeX - this.prevX) * this.alpha;
    const drawnY = this.prevY + (beforeY - this.prevY) * this.alpha;
    const teleport = Math.hypot(x - beforeX, y - beforeY) > 80;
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
      this.prevX = this.body.x;
      this.prevY = this.body.y;
      return;
    }
    if (teleport) {
      // A respawn or round reset should read as a hard cut, not a long slide.
      this.visualX = 0;
      this.visualY = 0;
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

    if (!teleport) {
      // Keep the drawn position where the player already saw it, then let
      // decayVisual() ease it onto the corrected body.
      this.visualX += drawnX - this.body.x;
      this.visualY += drawnY - this.body.y;
    }
    this.prevX = this.body.x;
    this.prevY = this.body.y;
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

  /** Mirror a destroyed prop so prediction stops colliding with its ghost. */
  breakProp(id: number): void {
    if ('breakProp' in this.collision) this.collision.breakProp(id);
  }

  /** Put every solid prop back (round reset / rematch). */
  restoreProps(): void {
    if ('restoreProps' in this.collision) this.collision.restoreProps();
  }

  get lockedMask(): number {
    return 'lockedMask' in this.collision ? this.collision.lockedMask : 0;
  }

  get isDashing(): boolean {
    return this.body.dashTime > 0 || this.dashing;
  }
}
