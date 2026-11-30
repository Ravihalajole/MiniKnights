import {
  AUTO_AIM_CONE,
  AUTO_AIM_RANGE,
  BTN,
  CLASSES,
  CLASS_LIST,
  DT,
  ENT,
  EV,
  PLAYER_RADIUS,
  TILE_SIZE,
  WEAPONS,
  makeEnt,
  makeMapCollision,
  makeBody,
  raycastGrid,
  stepBody,
  type ClassId,
  type Ent,
  type Ev,
  type MatchStart,
  type MapDef,
  type Vec2,
  type YouState,
} from '@shared';
import { Rng } from '@shared';
import type { GameMatch } from './gamematch';
import type { InputCmd } from './input';
import type { PlayerEnt } from './state';

const PISTOL = WEAPONS['pistol']!;
const RESPAWN_SECONDS = 2;
const RESPAWN_IFRAMES = 1;
const MAX_BULLETS = 120;

interface Bullet {
  id: number;
  owner: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  damage: number;
}

export function segmentCircle(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  r: number,
): number | null {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const fx = x0 - cx;
  const fy = y0 - cy;
  const a = dx * dx + dy * dy;
  if (a < 1e-6) return fx * fx + fy * fy <= r * r ? 0 : null;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  const sq = Math.sqrt(disc);
  const t1 = (-b - sq) / (2 * a);
  if (t1 >= 0 && t1 <= 1) return t1;
  const t2 = (-b + sq) / (2 * a);
  if (t2 >= 0 && t2 <= 1) return t2;
  return null;
}

export function segmentRect(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
): number | null {
  const dx = x1 - x0;
  const dy = y1 - y0;
  let tmin = 0;
  let tmax = 1;
  const axes: [number, number, number, number][] = [
    [dx, x0, rx, rx + rw],
    [dy, y0, ry, ry + rh],
  ];
  for (const [d, o, lo, hi] of axes) {
    if (Math.abs(d) < 1e-6) {
      if (o < lo || o > hi) return null;
      continue;
    }
    const t1 = (lo - o) / d;
    const t2 = (hi - o) / d;
    tmin = Math.max(tmin, Math.min(t1, t2));
    tmax = Math.min(tmax, Math.max(t1, t2));
    if (tmin > tmax) return null;
  }
  return tmin;
}

/** Authoritative Phase 3 arena: pistol PvP, 2 s respawn, no enemies or props damage. */
export class Match implements GameMatch {
  readonly map: MapDef;
  readonly collision: ReturnType<typeof makeMapCollision>;
  readonly seed: number;
  readonly startTick: number;
  time = 0;
  tick = 0;
  readonly events: Ev[] = [];
  private readonly players: PlayerEnt[];
  private readonly rng: Rng;
  private readonly bullets: Bullet[] = [];
  private nextBulletId = 1000;
  private classIndex = new Map<ClassId, number>();

  constructor(map: MapDef, players: PlayerEnt[], seed: number, startTick: number) {
    this.map = map;
    this.collision = makeMapCollision(map);
    this.players = players;
    this.seed = seed;
    this.startTick = startTick;
    this.rng = new Rng(seed);
    CLASS_LIST.forEach((def, i) => this.classIndex.set(def.id, i));
    players.forEach((p, i) => {
      const def = CLASSES[p.classId];
      p.maxHp = def.maxHp;
      p.hp = def.maxHp;
      p.alive = true;
      p.respawnAt = 0;
      p.respawns = 0;
      p.kills = 0;
      p.deaths = 0;
      p.ammo = PISTOL.mag;
      p.reloadTimer = 0;
      p.fireCd = 0;
      p.body = makeBody(0, 0);
      p.slot = i;
      const spawn = this.pickSpawn(p, 0);
      p.body.x = spawn.x;
      p.body.y = spawn.y;
      p.aim = 0;
    });
  }

  start(): MatchStart {
    return {
      mode: 'pvp',
      mapId: this.map.id,
      seed: this.seed,
      startTick: this.startTick,
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        classId: p.classId,
        look: p.look,
        spawn: { x: p.body.x, y: p.body.y },
      })),
      round: 1,
      durationMs: 0,
    };
  }

  queueInput(p: PlayerEnt, cmd: InputCmd): void {
    p.input = cmd;
    p.lastInputAt = this.time;
    p.ackSeq = cmd.seq;
  }

  private pickSpawn(p: PlayerEnt, offset: number): Vec2 {
    const spawns = this.map.spawns;
    if (spawns.length === 0) return { x: 112, y: 112 };
    for (let i = 0; i < spawns.length; i++) {
      const s = spawns[(p.slot + offset + i) % spawns.length]!;
      if (this.collision.canOccupy(s.x, s.y)) return { x: s.x, y: s.y };
    }
    return { x: spawns[0]!.x, y: spawns[0]!.y };
  }

  private autoAim(p: PlayerEnt): void {
    let best: PlayerEnt | null = null;
    let bestD = AUTO_AIM_RANGE;
    for (const other of this.players) {
      if (other === p || !other.alive) continue;
      const d = Math.hypot(other.body.x - p.body.x, other.body.y - p.body.y);
      if (d > bestD) continue;
      const angle = Math.atan2(other.body.y - p.body.y, other.body.x - p.body.x);
      let diff = Math.abs(angle - p.aim);
      while (diff > Math.PI) diff = Math.abs(diff - Math.PI * 2);
      if (diff > AUTO_AIM_CONE / 2) continue;
      best = other;
      bestD = d;
    }
    if (best) p.aim = Math.atan2(best.body.y - p.body.y, best.body.x - p.body.x);
  }

  step(dt: number): void {
    this.time += dt;
    this.tick++;

    for (const p of this.players) {
      p.fireCd = Math.max(0, p.fireCd - dt);
      if (p.reloadTimer > 0) {
        p.reloadTimer = Math.max(0, p.reloadTimer - dt);
        if (p.reloadTimer === 0) p.ammo = PISTOL.mag;
      } else if (p.ammo <= 0 && p.alive) {
        this.startReload(p);
      }

      if (!p.alive) {
        if (p.respawnAt > 0 && this.time >= p.respawnAt) this.respawn(p);
        continue;
      }

      const cmd = p.input;
      p.input = null;
      const fresh = cmd !== null && this.time - p.lastInputAt < 0.5;
      p.firing = false;
      if (cmd && fresh) {
        p.aim = this.resolveAim(p, cmd);
        p.firing = (cmd.btn & BTN.FIRE) !== 0;
      } else {
        this.autoAim(p);
      }

      const mv = fresh && cmd
        ? { mx: cmd.mx, my: cmd.my, dash: (cmd.btn & BTN.DASH) !== 0 }
        : { mx: 0, my: 0, dash: false };
      const res = stepBody(p.body, mv, dt, CLASSES[p.classId].speed, this.collision.canOccupy);
      if (res.dashStarted) {
        this.events.push([EV.Dash, p.body.x, p.body.y, p.aim, p.id, 0]);
      }
      if (cmd && fresh) {
        if ((cmd.btn & BTN.FIRE) !== 0) this.tryFire(p);
        if ((cmd.btn & BTN.RELOAD) !== 0) this.startReload(p);
      }
    }

    this.stepBullets(dt);
  }

  private resolveAim(p: PlayerEnt, cmd: InputCmd): number {
    if ((cmd.btn & BTN.AIM_ACTIVE) !== 0 && (cmd.ax !== 0 || cmd.ay !== 0)) {
      return Math.atan2(cmd.ay, cmd.ax);
    }
    this.autoAim(p);
    return p.aim;
  }

  private startReload(p: PlayerEnt): void {
    if (p.reloadTimer > 0 || p.ammo >= PISTOL.mag) return;
    p.reloadTimer = PISTOL.reloadTime;
    this.events.push([EV.Reload, p.body.x, p.body.y, 0, p.id, 0]);
  }

  private tryFire(p: PlayerEnt): void {
    if (p.fireCd > 0 || p.reloadTimer > 0 || p.ammo <= 0 || !p.alive) return;
    p.fireCd = 1 / PISTOL.fireRate;
    p.ammo--;
    const spread = ((PISTOL.spread * Math.PI) / 180) * (this.rng.float() - 0.5);
    const angle = p.aim + spread;
    const x = p.body.x + Math.cos(angle) * 15;
    const y = p.body.y + Math.sin(angle) * 15;
    if (this.bullets.length >= MAX_BULLETS) this.bullets.shift();
    this.bullets.push({
      id: this.nextBulletId++,
      owner: p.id,
      x,
      y,
      vx: Math.cos(angle) * PISTOL.projectileSpeed,
      vy: Math.sin(angle) * PISTOL.projectileSpeed,
      life: PISTOL.range / PISTOL.projectileSpeed,
      damage: PISTOL.damage,
    });
    this.events.push([EV.Shot, x, y, angle, p.id, 0]);
  }

  private stepBullets(dt: number): void {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i]!;
      const x0 = b.x;
      const y0 = b.y;
      const x1 = x0 + b.vx * dt;
      const y1 = y0 + b.vy * dt;
      b.life -= dt;

      let bestT = 1;
      let target: PlayerEnt | null = null;
      const wall = raycastGrid(x0, y0, x1, y1, TILE_SIZE, this.collision.isSolidTile);
      if (wall.hit) bestT = wall.t;
      for (const r of this.collision.solidRects) {
        const t = segmentRect(x0, y0, x1, y1, r.x, r.y, r.w, r.h);
        if (t !== null && t < bestT) bestT = t;
      }
      for (const p of this.players) {
        if (p.id === b.owner || !p.alive) continue;
        const t = segmentCircle(x0, y0, x1, y1, p.body.x, p.body.y, PLAYER_RADIUS + 2);
        if (t !== null && t < bestT) {
          bestT = t;
          target = p;
        }
      }

      if (target) {
        const hx = x0 + (x1 - x0) * bestT;
        const hy = y0 + (y1 - y0) * bestT;
        this.damage(target, b.damage, b.owner, hx, hy);
        this.bullets.splice(i, 1);
        continue;
      }
      if (bestT < 1 || b.life <= 0) {
        const hx = x0 + (x1 - x0) * bestT;
        const hy = y0 + (y1 - y0) * bestT;
        this.events.push([EV.Hit, hx, hy, 0, 0, 0]);
        this.bullets.splice(i, 1);
        continue;
      }
      b.x = x1;
      b.y = y1;
    }
  }

  private damage(victim: PlayerEnt, amount: number, sourceId: number, x: number, y: number): void {
    if (victim.body.iframe > 0 || !victim.alive) return;
    victim.hp = Math.max(0, victim.hp - amount);
    victim.body.iframe = 0.12;
    this.events.push([EV.Hit, x, y, amount, victim.id, sourceId]);
    if (victim.hp > 0) return;

    victim.alive = false;
    victim.hp = 0;
    victim.deaths++;
    victim.respawnAt = this.time + RESPAWN_SECONDS;
    victim.input = null;
    victim.reloadTimer = 0;
    const killer = this.players.find((p) => p.id === sourceId);
    if (killer && killer.id !== victim.id) killer.kills++;
    this.events.push([EV.Kill, victim.body.x, victim.body.y, sourceId, victim.id, 0]);
  }

  private respawn(p: PlayerEnt): void {
    const spawn = this.pickSpawn(p, p.respawns + 1);
    p.body = makeBody(spawn.x, spawn.y);
    p.hp = p.maxHp;
    p.alive = true;
    p.respawnAt = 0;
    p.respawns++;
    p.body.iframe = RESPAWN_IFRAMES;
    p.ammo = PISTOL.mag;
    p.reloadTimer = 0;
    p.fireCd = 0;
    this.events.push([EV.Respawn, spawn.x, spawn.y, 0, p.id, 0]);
  }

  entsFor(viewer: PlayerEnt): Ent[] {
    const out: Ent[] = [];
    for (const p of this.players) {
      const speed = Math.hypot(p.body.vx, p.body.vy);
      const state = !p.alive ? 3 : p.body.dashTime > 0 ? 2 : speed > 12 ? 1 : 0;
      let flags = 0;
      if (p.firing) flags |= 1;
      if (p.body.iframe > 0) flags |= 2;
      if (p.reloadTimer > 0) flags |= 16;
      out.push(
        makeEnt(
          p.id,
          ENT.Player,
          p.body.x,
          p.body.y,
          p.body.vx,
          p.body.vy,
          p.aim,
          p.hp,
          p.maxHp,
          state,
          flags,
          this.classIndex.get(p.classId) ?? 0,
        ),
      );
    }
    for (const b of this.bullets) {
      if (Math.hypot(b.x - viewer.body.x, b.y - viewer.body.y) > 1400) continue;
      out.push(
        makeEnt(
          b.id,
          ENT.Bullet,
          b.x,
          b.y,
          b.vx,
          b.vy,
          Math.atan2(b.vy, b.vx),
          0,
          0,
          0,
          0,
          b.owner,
        ),
      );
    }
    return out;
  }

  youFor(p: PlayerEnt): YouState {
    return {
      id: p.id,
      hp: Math.round(p.hp),
      maxHp: p.maxHp,
      weapons: [
        {
          id: 'pistol',
          ammo: p.ammo,
          reserve: -1,
          reloading: p.reloadTimer > 0,
          reloadMs: Math.round(p.reloadTimer * 1000),
        },
        { id: 'pistol', ammo: p.ammo, reserve: -1, reloading: p.reloadTimer > 0, reloadMs: Math.round(p.reloadTimer * 1000) },
      ],
      active: 0,
      dashCd: Math.round(p.body.dashCd * 100) / 100,
      dashMax: 1.4,
      alive: p.alive,
      respawnInMs: p.alive ? 0 : Math.max(0, Math.round((p.respawnAt - this.time) * 1000)),
      kills: p.kills,
      deaths: p.deaths,
    };
  }

  clearEvents(): void {
    this.events.length = 0;
  }

  runFor(_p: PlayerEnt): null {
    return null;
  }

  get finished(): boolean {
    return false;
  }

  get bulletCount(): number {
    return this.bullets.length;
  }
}

export type { InputCmd } from './input';
