import { BOSS, BTN, ENT, TILE_SIZE, type Ent, type RunState, type Vec2 } from '../shared/src/index.ts';
import { Nav } from './coopnav.ts';
import type { SnapMsg } from './coopbot.ts';

/** What the brain needs from the network bot it drives. */
export interface BrainHost {
  readonly index: number;
  readonly id: number;
  readonly floor: import('../shared/src/index.ts').DungeonFloor | null;
  readonly lastSnap: SnapMsg | null;
  send(msg: unknown): void;
}

/**
 * Bot decision making: revive > fight > loot > walk to the next room.
 * Movement uses tile pathfinding so props and wall corners never trap it.
 */
export class Brain {
  private seq = 0;
  private nav: Nav | null = null;
  private path: Vec2[] = [];
  private pathGoal: Vec2 | null = null;
  private pathAt = 0;
  private stuckX = 0;
  private stuckY = 0;
  private stuckSince = 0;
  private strafeUntil = 0;
  private strafeSign = 1;

  constructor(private readonly host: BrainHost) {}

  /** Rebuilds navigation for a new run (the bot already has the floor). */
  reset(): void {
    this.nav = this.host.floor ? new Nav(this.host.floor) : null;
    this.path = [];
    this.pathGoal = null;
    this.stuckSince = 0;
    this.strafeUntil = 0;
  }

  tick(): void {
    const snap = this.host.lastSnap;
    const run = snap?.run;
    if (!snap || !run || !this.host.floor || !this.nav) return;
    const me = snap.ents.find((e) => e[0] === this.host.id && e[1] === ENT.Player);
    if (!me || me[9]! >= 3) {
      this.drive(0, 0, 0, 0, 0);
      return;
    }
    const you = snap.you;
    // Snapshots include everything within 1700 px, so only fight what shares
    // this room; otherwise bots shoot through walls and never regroup.
    const here = (e: Ent): boolean => this.nav!.roomAt(e[2]!, e[3]!) === run.roomId;
    const foes = snap.ents.filter((e) => (e[1] === ENT.Enemy || e[1] === ENT.Boss) && e[7]! > 0 && here(e));
    // Downed mates are worth crossing a room for, so they ignore the room filter.
    const mates = snap.ents.filter((e) => e[1] === ENT.Player && e[0] !== this.host.id && e[9] === 4);
    const reload = you.weapons[you.active]?.ammo === 0 ? BTN.RELOAD : 0;
    const nearest = this.nearest(me, foes);
    const hpPct = me[7]! / (me[8]! || 1);

    // Boss slam telegraph: the boss entity carries the slam point while winding up.
    const slam = this.slamEscape(me, snap);
    if (slam) {
      const aim = nearest ? this.lead(me, nearest.e) : slam;
      const move = this.steer(slam.x, slam.y, me);
      this.drive(move.x, move.y, aim.x, aim.y, BTN.AIM_ACTIVE | reload | (nearest && nearest.d < 500 ? BTN.FIRE : 0));
      return;
    }

    // A shielded boss only takes damage after both exposed pillars are broken.
    const boss = snap.ents.find((e) => e[1] === ENT.Boss);
    if (boss && (boss[10]! & 1) !== 0) {
      const pillar = snap.ents.find(
        (e) => e[1] === ENT.Prop && e[0]! >= 100000 && e[7]! > 0 && e[8] === 60,
      );
      if (pillar) {
        const d = Math.hypot(pillar[2]! - me[2]!, pillar[3]! - me[3]!);
        const aim = d > 1 ? { x: (pillar[2]! - me[2]!) / d, y: (pillar[3]! - me[3]!) / d } : { x: 1, y: 0 };
        const move = d > 360 ? this.steer(aim.x, aim.y, me) : { x: 0, y: 0 };
        this.drive(move.x, move.y, aim.x, aim.y, BTN.AIM_ACTIVE | reload | BTN.FIRE);
        return;
      }
    }

    // Grab a health drop before the next fight when the bar is low.
    if (hpPct < 0.55) {
      const drop = this.healthDrop(me, snap);
      if (drop) {
        const aim = nearest && nearest.d < 420 ? this.lead(me, nearest.e) : this.dir(me, drop);
        const move = this.steer(aim.x, aim.y, me);
        this.drive(move.x, move.y, aim.x, aim.y, BTN.AIM_ACTIVE | reload | (nearest && nearest.d < 420 ? BTN.FIRE : 0));
        return;
      }
    }

    if (mates.length > 0 && (!nearest || nearest.d > 120)) {
      const mate = this.nearest(me, mates);
      const sameRoom = mate ? this.nav!.roomAt(mate.e[2]!, mate.e[3]!) === run.roomId : false;
      // Never abandon the boss fight to walk to another room; finish it first.
      const bossFight = Boolean(run.boss && run.boss.hp > 0);
      if (mate && (mate.d < 460 || (!sameRoom && !bossFight))) {
        const aim = nearest ? this.lead(me, nearest.e) : this.dir(me, mate.e);
        const move = mate.d <= 28 ? { x: 0, y: 0 } : sameRoom ? this.dir(me, mate.e) : this.follow({ x: mate.e[2]!, y: mate.e[3]! }, me);
        const fire = nearest && nearest.d < 340 ? BTN.FIRE : 0;
        this.drive(move.x, move.y, aim.x, aim.y, BTN.AIM_ACTIVE | reload | fire | (mate.d <= 40 ? BTN.INTERACT : 0));
        return;
      }
    }

    if (nearest) {
      const aim = this.lead(me, nearest.e);
      let mx = 0;
      let my = 0;
      if (hpPct < 0.3 && nearest.d < 320) {
        // Low HP: kite away while still shooting.
        mx = -aim.x;
        my = -aim.y;
      } else if (nearest.d > 190) {
        // Path around props instead of pressing into them.
        const walk = this.follow({ x: nearest.e[2]!, y: nearest.e[3]! }, me);
        mx = walk.x;
        my = walk.y;
      } else if (nearest.d < 90) {
        mx = -aim.x;
        my = -aim.y;
      } else {
        const sign = Math.floor(Date.now() / 1400) % 2 === 0 ? 1 : -1;
        mx = -aim.y * sign;
        my = aim.x * sign;
      }
      const move = this.steer(mx, my, me);
      this.drive(move.x, move.y, aim.x, aim.y, BTN.AIM_ACTIVE | reload | (nearest.d < 560 ? BTN.FIRE : 0));
      return;
    }

    // Followers stick to the lowest-id living player so the party clears rooms
    // together instead of splitting into solo fights.
    const alive = run.party.filter((p) => !p.downed && !p.out && p.connected);
    const leader = alive.reduce<(typeof alive)[number] | null>((a, b) => (!a || b.id < a.id ? b : a), null);
    const anchor = leader && leader.id !== this.host.id ? leader : undefined;
    const anchorEnt = anchor ? snap.ents.find((e) => e[0] === anchor.id && e[1] === ENT.Player) : undefined;
    if (anchorEnt && anchorEnt[9]! < 3) {
      const d = Math.hypot(anchorEnt[2]! - me[2]!, anchorEnt[3]! - me[3]!);
      const otherRoom = this.nav!.roomAt(anchorEnt[2]!, anchorEnt[3]!) !== run.roomId;
      if (otherRoom || d > 700) {
        const walk = this.follow({ x: anchorEnt[2]!, y: anchorEnt[3]! }, me);
        const move = this.steer(walk.x, walk.y, me);
        this.drive(move.x, move.y, walk.x, walk.y, BTN.AIM_ACTIVE | reload);
        return;
      }
    }

    const prop = this.nav!.propGoal(run.roomId, me[2]!, me[3]!, snap.ents);
    if (prop) {
      const cx = prop.x + 16;
      const cy = prop.y + 16;
      const d = Math.hypot(cx - me[2]!, cy - me[3]!);
      const aim = d > 1 ? { x: (cx - me[2]!) / d, y: (cy - me[3]!) / d } : { x: 1, y: 0 };
      const move = d > 30 ? this.steer(aim.x, aim.y, me) : { x: 0, y: 0 };
      this.drive(move.x, move.y, aim.x, aim.y, BTN.AIM_ACTIVE | reload | (d <= 44 ? BTN.INTERACT : 0));
      return;
    }

    const goal = this.nav!.routeGoal(run);
    if (!goal) {
      this.drive(0, 0, 0, 0, 0);
      return;
    }
    const walk = this.follow(goal, me);
    const move = this.steer(walk.x, walk.y, me);
    this.drive(move.x, move.y, walk.x, walk.y, BTN.AIM_ACTIVE | reload);
  }

  private drive(mx: number, my: number, ax: number, ay: number, btn: number): void {
    const ml = Math.hypot(mx, my);
    const al = Math.hypot(ax, ay);
    this.seq++;
    this.host.send({
      t: 'input',
      seq: this.seq,
      mx: ml > 1 ? mx / ml : mx,
      my: ml > 1 ? my / ml : my,
      ax: al > 0 ? ax / al : 0,
      ay: al > 0 ? ay / al : 0,
      btn,
      dt: 1,
    });
  }

  private nearest(me: Ent, list: Ent[]): { e: Ent; d: number } | null {
    let best: { e: Ent; d: number } | null = null;
    for (const e of list) {
      const d = Math.hypot(e[2]! - me[2]!, e[3]! - me[3]!);
      if (!best || d < best.d) best = { e, d };
    }
    return best;
  }

  /** Direction to run when a boss slam is about to land on the bot. */
  private slamEscape(me: Ent, snap: SnapMsg): Vec2 | null {
    const boss = snap.ents.find((e) => e[1] === ENT.Boss && e[11] === 1);
    if (!boss) return null;
    const dx = me[2]! - boss[4]!;
    const dy = me[3]! - boss[5]!;
    const d = Math.hypot(dx, dy);
    if (d > BOSS.slamRadius + 30) return null;
    if (d < 1) return { x: 1, y: 0 };
    return { x: dx / d, y: dy / d };
  }

  /** Nearest health pickup the bot can reach, if any. */
  private healthDrop(me: Ent, snap: SnapMsg): Ent | null {
    let best: Ent | null = null;
    let bestD = 800;
    for (const e of snap.ents) {
      if (e[1] !== ENT.Pickup || e[9] !== 1) continue;
      const d = Math.hypot(e[2]! - me[2]!, e[3]! - me[3]!);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  /** Aims ahead of a moving target so pistol shots connect. */
  private lead(me: Ent, target: Ent, speed = 620): Vec2 {
    const dx = target[2]! - me[2]!;
    const dy = target[3]! - me[3]!;
    const t = Math.hypot(dx, dy) / speed;
    const px = dx + target[4]! * t;
    const py = dy + target[5]! * t;
    const len = Math.hypot(px, py) || 1;
    return { x: px / len, y: py / len };
  }

  private dir(from: Ent, to: Ent): Vec2 {
    const dx = to[2]! - from[2]!;
    const dy = to[3]! - from[3]!;
    const len = Math.hypot(dx, dy) || 1;
    return { x: dx / len, y: dy / len };
  }

  /** Strafes sideways when the desired direction stops producing movement. */
  private steer(mx: number, my: number, me: Ent): Vec2 {
    if (this.nav && (mx !== 0 || my !== 0)) {
      const len = Math.hypot(mx, my) || 1;
      const ux = mx / len;
      const uy = my / len;
      if (this.nav.solidAt(me[2]! + ux * 28, me[3]! + uy * 28)) {
        const sign = this.host.index % 2 === 0 ? 1 : -1;
        const px = -uy * sign;
        const py = ux * sign;
        if (!this.nav.solidAt(me[2]! + px * 28, me[3]! + py * 28)) return { x: px, y: py };
        return { x: -px, y: -py };
      }
    }
    const now = Date.now();
    const moved = Math.hypot(me[2]! - this.stuckX, me[3]! - this.stuckY);
    if (moved > 2 || (mx === 0 && my === 0)) {
      this.stuckX = me[2]!;
      this.stuckY = me[3]!;
      this.stuckSince = now;
    }
    if (now - this.stuckSince > 650) {
      this.stuckSince = now;
      this.stuckX = me[2]!;
      this.stuckY = me[3]!;
      this.strafeUntil = now + 450;
      this.strafeSign *= -1;
      this.path = [];
    }
    if (now < this.strafeUntil) {
      return { x: -my * this.strafeSign - mx * 0.3, y: mx * this.strafeSign - my * 0.3 };
    }
    return { x: mx, y: my };
  }

  private follow(goal: Vec2, me: Ent): Vec2 {
    const now = Date.now();
    const stale = now - this.pathAt > 800;
    const moved = !this.pathGoal || Math.hypot(goal.x - this.pathGoal.x, goal.y - this.pathGoal.y) > 48;
    if (this.path.length === 0 || stale || moved) {
      this.path = this.nav!.path(me[2]!, me[3]!, goal.x, goal.y);
      this.pathGoal = goal;
      this.pathAt = now;
    }
    while (this.path.length > 1 && Math.hypot(this.path[0]!.x - me[2]!, this.path[0]!.y - me[3]!) < 22) {
      this.path.shift();
    }
    const wp = this.path[0];
    if (!wp) return { x: 0, y: 0 };
    const dx = wp.x - me[2]!;
    const dy = wp.y - me[3]!;
    const len = Math.hypot(dx, dy) || 1;
    return { x: dx / len, y: dy / len };
  }
}
