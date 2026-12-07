import { TILE_SIZE, Tile } from '@shared';
import type { InputFrame } from '../input/InputRouter';
import { findPath, type NavGrid, type NavPoint } from './botnav';
import type { Player } from './Player';
import type { World } from './World';

export interface BotTarget {
  id: number;
  player: Player;
}

interface BrainOptions {
  /** Owner id used to ignore the bot's own bullets when dodging. */
  id: number;
  rng?: () => number;
  threatNear?: (x: number, y: number, ignoreOwner: number) => boolean;
}

function idleFrame(): InputFrame {
  return {
    moveX: 0,
    moveY: 0,
    aimAngle: 0,
    aimActive: false,
    firing: false,
    dashPressed: false,
    swapPressed: false,
    reloadPressed: false,
    interactPressed: false,
    interact: false,
  };
}

function tileHazard(tile: number): boolean {
  return tile === Tile.Lava || tile === Tile.Chasm;
}

/**
 * One AI knight: picks the nearest rival, closes or holds range, strafes,
 * leads its shots and occasionally dashes away from incoming fire.
 *
 * It produces the same `InputFrame` a thumbstick does and feeds the real
 * `Player`, so a bot is bound by the same movement, cooldown and weapon rules
 * as the human. No bot-only damage or speed exists.
 */
export class BotBrain {
  private readonly world: World;
  private readonly bot: Player;
  private readonly id: number;
  private readonly rng: () => number;
  private readonly threatNear?: (x: number, y: number, ignoreOwner: number) => boolean;
  private readonly grid: NavGrid;
  private readonly frame = idleFrame();

  private targetId = -1;
  private retargetIn = 0;
  private reaction = 0;
  private path: NavPoint[] = [];
  private pathIndex = 0;
  private repathIn = 0;
  private strafeDir = 1;
  private strafeIn = 0;
  private aimError = 0;
  private aimIn = 0;
  private firing = false;
  private burstIn = 0;
  private stuckIn = 0;
  private lastX = 0;
  private lastY = 0;
  private dodgeIn = 0;
  private wander: NavPoint | null = null;
  private wanderIn = 0;

  constructor(world: World, bot: Player, opts: BrainOptions) {
    this.world = world;
    this.bot = bot;
    this.id = opts.id;
    this.rng = opts.rng ?? Math.random;
    this.threatNear = opts.threatNear;
    this.lastX = bot.body.x;
    this.lastY = bot.body.y;
    const hazard = (tx: number, ty: number): boolean => {
      if (this.world.isSolidTile(tx, ty)) return true;
      return tileHazard(this.world.tileAtWorld(tx * TILE_SIZE + TILE_SIZE / 2, ty * TILE_SIZE + TILE_SIZE / 2));
    };
    this.grid = {
      width: world.map.width,
      height: world.map.height,
      tileSize: TILE_SIZE,
      blocked: hazard,
    };
    this.retargetIn = this.rng() * 0.25;
    this.repathIn = this.rng() * 0.4;
    this.strafeDir = this.rng() < 0.5 ? -1 : 1;
    this.strafeIn = 0.8 + this.rng() * 1.4;
    this.burstIn = this.rng() * 0.3;
  }

  update(dt: number, timeMs: number, targets: readonly BotTarget[]): InputFrame {
    void timeMs;
    const f = this.frame;
    f.moveX = 0;
    f.moveY = 0;
    f.firing = false;
    f.dashPressed = false;
    f.aimActive = true;
    f.interact = false;
    f.interactPressed = false;
    f.reloadPressed = false;
    f.swapPressed = false;

    this.retargetIn -= dt;
    this.repathIn -= dt;
    this.strafeIn -= dt;
    this.aimIn -= dt;
    this.burstIn -= dt;
    this.dodgeIn -= dt;
    this.wanderIn -= dt;
    this.reaction = Math.max(0, this.reaction - dt);

    const target = this.pickTarget(targets);
    if (!target) {
      this.moveWander(dt);
      return f;
    }

    const bot = this.bot;
    const tx = target.player.body.x;
    const ty = target.player.body.y;
    const dx = tx - bot.body.x;
    const dy = ty - bot.body.y;
    const dist = Math.hypot(dx, dy);
    const seen = this.canSee(tx, ty, dist);
    const def = bot.def;

    if (this.targetId !== target.id) {
      this.targetId = target.id;
      this.reaction += 0.22 + this.rng() * 0.38;
      this.path = [];
      this.pathIndex = 0;
      this.repathIn = 0;
    }

    if (this.strafeIn <= 0) {
      this.strafeIn = 0.9 + this.rng() * 1.6;
      this.strafeDir *= -1;
    }
    if (this.aimIn <= 0) {
      this.aimIn = 0.35 + this.rng() * 0.7;
      const spread = 0.025 + Math.min(0.065, dist / 5200);
      this.aimError = (this.rng() * 2 - 1) * spread;
    }

    // Aim with a light velocity lead so strafing targets are hittable, but
    // not so perfectly that a bot feels like a turret.
    const shotSpeed = Math.max(300, def.projectileSpeed);
    const lead = (dist / shotSpeed) * 0.9;
    const aimX = tx + target.player.body.vx * lead;
    const aimY = ty + target.player.body.vy * lead;
    f.aimAngle = Math.atan2(aimY - bot.body.y, aimX - bot.body.x) + this.aimError;

    const preferred =
      def.kind === 'pellet'
        ? 150
        : Math.max(170, Math.min(330, def.range * 0.5));

    if (seen && dist < def.range * 0.92 && this.reaction <= 0) {
      if (this.burstIn <= 0) {
        this.firing = !this.firing;
        this.burstIn = this.firing ? 0.28 + this.rng() * 0.5 : 0.16 + this.rng() * 0.38;
      }
      f.firing = this.firing;
    } else {
      this.firing = false;
      if (this.burstIn < 0) this.burstIn = 0.15;
    }

    if (seen) {
      // In the open, hold the weapon's sweet spot and strafe around it.
      const toward = dist > preferred + 55 ? 1 : dist < preferred - 65 ? -1 : 0;
      const nx = dx / Math.max(1, dist);
      const ny = dy / Math.max(1, dist);
      const sx = -ny * this.strafeDir;
      const sy = nx * this.strafeDir;
      let mx = nx * toward + sx * 0.85;
      let my = ny * toward + sy * 0.85;
      const len = Math.hypot(mx, my);
      if (len > 0.001) {
        mx /= len;
        my /= len;
      }
      this.steer(mx, my, targets);
    } else {
      // No line of sight: walk a real path around walls.
      this.followPath(dt, tx, ty, targets);
    }

    // Dash out of a bullet lane. Dashing uses the move direction, so override
    // it with the current strafe for the one frame the dash starts.
    if (
      this.dodgeIn <= 0 &&
      bot.body.dashCd <= 0 &&
      this.rng() < 0.42 &&
      this.threatNear?.(bot.body.x, bot.body.y, this.id)
    ) {
      this.dodgeIn = 0.9 + this.rng();
      const len = Math.hypot(f.moveX, f.moveY);
      if (len > 0.2) {
        // A random perpendicular keeps the dodge from always reading the same.
        const mx = f.moveX;
        const my = f.moveY;
        const dodgeX = -my / len;
        const dodgeY = mx / len;
        const px = bot.body.x + dodgeX * 46;
        const py = bot.body.y + dodgeY * 46;
        if (
          this.world.canOccupy(px, py) &&
          !tileHazard(this.world.tileAtWorld(px, py))
        ) {
          f.dashPressed = true;
          f.moveX = dodgeX;
          f.moveY = dodgeY;
        }
      }
    }

    this.checkStuck(dt);
    return f;
  }

  private pickTarget(targets: readonly BotTarget[]): BotTarget | null {
    const current = targets.find((t) => t.id === this.targetId && !t.player.dead);
    if (current && this.retargetIn > 0) return current;
    this.retargetIn = 0.45 + this.rng() * 0.35;

    let best: BotTarget | null = null;
    let bestDist = Infinity;
    for (const t of targets) {
      if (t.id === this.id || t.player.dead) continue;
      const d = Math.hypot(
        t.player.body.x - this.bot.body.x,
        t.player.body.y - this.bot.body.y,
      );
      if (d < bestDist) {
        bestDist = d;
        best = t;
      }
    }
    return best;
  }

  private canSee(x: number, y: number, dist: number): boolean {
    if (dist < 22) return true;
    const hit = this.world.raycast(this.bot.body.x, this.bot.body.y, x, y);
    return !hit.hit || hit.t >= 0.94;
  }

  private followPath(dt: number, targetX: number, targetY: number, targets: readonly BotTarget[]): void {
    if (this.repathIn <= 0 || this.pathIndex >= this.path.length) {
      this.path = findPath(
        this.grid,
        this.bot.body.x,
        this.bot.body.y,
        targetX,
        targetY,
      );
      this.pathIndex = 0;
      this.repathIn = 0.55 + this.rng() * 0.45;
    }
    const point = this.path[this.pathIndex];
    if (!point) {
      this.steer(Math.sign(targetX - this.bot.body.x), Math.sign(targetY - this.bot.body.y), targets);
      return;
    }
    const dx = point.x - this.bot.body.x;
    const dy = point.y - this.bot.body.y;
    const d = Math.hypot(dx, dy);
    if (d < 20) {
      this.pathIndex++;
      if (this.pathIndex < this.path.length) {
        const next = this.path[this.pathIndex]!;
        this.steer(next.x - this.bot.body.x, next.y - this.bot.body.y, targets);
      }
      return;
    }
    this.steer(dx, dy, targets);
  }

  private moveWander(dt: number): void {
    if (!this.wander || this.wanderIn <= 0) {
      for (let attempt = 0; attempt < 16; attempt++) {
        const tx = 2 + Math.floor(this.rng() * Math.max(1, this.grid.width - 4));
        const ty = 2 + Math.floor(this.rng() * Math.max(1, this.grid.height - 4));
        if (this.grid.blocked(tx, ty)) continue;
        this.wander = {
          x: tx * TILE_SIZE + TILE_SIZE / 2,
          y: ty * TILE_SIZE + TILE_SIZE / 2,
        };
        break;
      }
      this.wanderIn = 2.5 + this.rng() * 2;
    }
    if (!this.wander) return;
    const dx = this.wander.x - this.bot.body.x;
    const dy = this.wander.y - this.bot.body.y;
    if (Math.hypot(dx, dy) < 24) {
      this.wander = null;
      this.wanderIn = 0;
      return;
    }
    this.steer(dx, dy, []);
    void dt;
  }

  /**
   * Probe before committing a direction, then keep the bot out of lava and
   * off chasm edges. If every probe is blocked, fall back to the raw direction
   * so the movement integrator can still slide along the wall.
   */
  private steer(dirX: number, dirY: number, targets: readonly BotTarget[]): void {
    const bot = this.bot;
    let dx = dirX;
    let dy = dirY;

    // Light separation so bots do not stack into one blob.
    for (const t of targets) {
      if (t.id === this.id || t.player.dead) continue;
      const ox = bot.body.x - t.player.body.x;
      const oy = bot.body.y - t.player.body.y;
      const d = Math.hypot(ox, oy);
      if (d > 0.01 && d < 52) {
        const push = (52 - d) / 52;
        dx += (ox / d) * push * 0.9;
        dy += (oy / d) * push * 0.9;
      }
    }

    const len = Math.hypot(dx, dy);
    if (len < 0.001) {
      this.frame.moveX = 0;
      this.frame.moveY = 0;
      return;
    }
    dx /= len;
    dy /= len;

    const probe = 26;
    const offsets = [0, 0.5, -0.5, 1.0, -1.0, 1.5, -1.5, 2.1, -2.1];
    for (const offset of offsets) {
      const c = Math.cos(offset);
      const s = Math.sin(offset);
      const mx = dx * c - dy * s;
      const my = dx * s + dy * c;
      const px = bot.body.x + mx * probe;
      const py = bot.body.y + my * probe;
      if (!this.world.canOccupy(px, py)) continue;
      if (tileHazard(this.world.tileAtWorld(px, py))) continue;
      this.frame.moveX = mx;
      this.frame.moveY = my;
      return;
    }
    this.frame.moveX = dx;
    this.frame.moveY = dy;
  }

  /** Nudge a bot that has been pushing a wall for half a second. */
  private checkStuck(dt: number): void {
    const moved = Math.hypot(this.bot.body.x - this.lastX, this.bot.body.y - this.lastY);
    this.lastX = this.bot.body.x;
    this.lastY = this.bot.body.y;
    const moving = Math.hypot(this.frame.moveX, this.frame.moveY) > 0.1;
    if (moving && moved < 0.8) {
      this.stuckIn += dt;
      if (this.stuckIn > 0.5) {
        this.stuckIn = 0;
        this.repathIn = 0;
        this.strafeDir *= -1;
        this.wanderIn = 0;
      }
    } else {
      this.stuckIn = 0;
    }
  }
}
