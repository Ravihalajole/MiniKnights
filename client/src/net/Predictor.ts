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
  private spawnX: number;
  private spawnY: number;
  private dashing = false;
  private alive = true;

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
      this.speed,
      this.collision.canOccupy,
    );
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
      return;
    }
    for (const cmd of this.pending) {
      stepBody(
        this.body,
        { mx: cmd.mx, my: cmd.my, dash: (cmd.btn & BTN.DASH) !== 0 },
        DT,
        this.speed,
        this.collision.canOccupy,
      );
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
