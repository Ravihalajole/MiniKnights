import {
  ARENA,
  ARENA_CENTER,
  BTN,
  BUSH_REVEAL_TIME,
  ENT,
  ENT_FLAG,
  EV,
  LAG_COMP_MAX_MS,
  TILE_SIZE,
  Tile,
  WEAPONS,
  buildParkFauna,
  duckAlive,
  faunaPoseAt,
  makeDuckStates,
  resetDuckStates,
  makeEnt,
  makeMapCollision,
  powerWeaponIndex,
  skillStats,
  stepBody,
  type ChoiceItem,
  type DuckState,
  type Ent,
  type Ev,
  type FaunaPath,
  type MapDef,
  type MatchStart,
  type PvpState,
  type YouState,
} from '@shared';
import { Rng } from '@shared';
import type { GameMatch } from '../gamematch';
import { enqueueInput, takeInput, type InputCmd } from '../input';
import type { PlayerEnt } from '../state';
import { explode, resetBulletIds, stepBullets, stepFirePatches, tryFire } from './combat';
import { makeCrate, stepCrate, touchCrate, touchDrops } from './crates';
import { choosePerk, draftOrder, startDraft, stepDraft, takeDraftChoice, type Draft } from './draft';
import {
  pulseAll,
  queueCrumble,
  stepCrumble,
  stepFauna,
  stepFighterHazards,
  stepInvaders,
  type Crumble,
} from './hazards';
import {
  applyPerk,
  dashCdMul,
  hasPerk,
  knockbackDealt,
  knockbackTaken,
  perkCount,
  recomputeMaxHp,
  speedOf,
} from './perks';
import { makeFighter, resetBody, resetProps, spawnPoint } from './setup';
import type { ArenaHost, Bullet, CrateState, Fighter, FirePatch, Invader, PropState, WeaponDrop } from './types';

const PISTOL = WEAPONS['pistol']!;

/**
 * How long a held trigger keeps firing across input gaps. One 30 Hz tick is
 * 33 ms, so 70 ms bridges two dropped commands without ever firing long after
 * the thumb lifts.
 */
const FIRE_HOLD_SECONDS = 0.07;

interface Grenade {
  x: number;
  y: number;
  at: number;
  owner: number;
  damage: number;
}

export class ArenaMatch implements GameMatch, ArenaHost {
  readonly map: MapDef;
  readonly collision: ReturnType<typeof makeMapCollision>;
  readonly seed: number;
  readonly startTick: number;
  readonly arenaId: string;
  readonly center: { x: number; y: number };
  readonly events: Ev[] = [];
  readonly fighters: Fighter[] = [];
  readonly bullets: Bullet[] = [];
  readonly props: PropState[];
  readonly firePatches: FirePatch[] = [];
  readonly invaders: Invader[] = [];
  readonly weaponDrops: WeaponDrop[] = [];
  readonly fauna: readonly FaunaPath[];
  readonly duckStates: DuckState[];
  time = 0;
  tick = 0;
  roundTime = 0;
  sudden = false;
  phase: PvpState['phase'] = 'intro';
  round = 1;
  timer: number = ARENA.introSeconds;
  winnerId: number | null = null;
  slowmo = 0;
  finalKill: PvpState['finalKill'] = null;
  crate: CrateState;
  draft: Draft | null = null;
  elimination: number[] = [];
  readonly rng: Rng;
  private readonly baseTiles: Uint8Array;
  private readonly crumble: Crumble[] = [];
  private readonly grenades: Grenade[] = [];
  private suddenRing = 0;
  private monsterSpawned = false;
  private nextPulse = 0;
  private pendingMatchEnd = false;
  private finishedMatch = false;
  /** Seconds left to wait for every client's scene to come alive this round. */
  private introGate = 0;

  constructor(map: MapDef, players: PlayerEnt[], seed: number, startTick: number, arenaId = 'foundry') {
    this.map = map;
    this.fauna = buildParkFauna(map);
    this.duckStates = makeDuckStates(this.fauna);
    this.collision = makeMapCollision(map);
    this.seed = seed;
    this.startTick = startTick;
    this.arenaId = arenaId;
    this.center = ARENA_CENTER[arenaId as keyof typeof ARENA_CENTER] ?? ARENA_CENTER.foundry;
    this.baseTiles = map.tiles.slice();
    this.rng = new Rng(seed);
    resetBulletIds(seed);
    this.props = resetProps(map);
    this.crate = makeCrate(this.center, this.rng);
    for (const p of players) this.fighters.push(makeFighter(p));
    this.resetRound();
  }

  start(): MatchStart {
    return {
      mode: 'pvp',
      mapId: this.arenaId,
      seed: this.seed,
      startTick: this.startTick,
      players: this.fighters.map((f) => ({
        id: f.p.id,
        name: f.p.name,
        look: f.p.look,
        skill: f.p.skill,
        spawn: { x: f.p.body.x, y: f.p.body.y },
      })),
      round: 1,
      durationMs: 0,
      arenaId: this.arenaId,
    };
  }

  queueInput(p: PlayerEnt, cmd: InputCmd): void {
    enqueueInput(p, cmd);
    p.lastInputAt = this.time;
    const f = this.fighterById(p.id);
    if (!f) return;
    // The first command of a round is proof that this client's scene is
    // rendering, so the intro does not start before it can see the world.
    f.ready = true;
    if (f.awaitInputUntil > 0) {
      // A reconnecting client is only now live; restart its spawn protection
      // from here instead of having it expire while the arena loaded.
      f.awaitInputUntil = 0;
      f.shield = Math.max(f.shield, ARENA.spawnShieldSeconds);
    }
  }

  fighterById(id: number): Fighter | undefined {
    return this.fighters.find((f) => f.p.id === id);
  }

  aliveFighters(): Fighter[] {
    return this.fighters.filter((f) => f.alive && !f.out);
  }

  /**
   * The fighter's position `lagMs` ago, interpolated between the recorded
   * ticks. Clamped to the history window so a forged lag cannot rewind past
   * the start of the round.
   */
  positionAt(f: Fighter, lagMs: number): { x: number; y: number } {
    const cur = { x: f.p.body.x, y: f.p.body.y };
    const h = f.history;
    if (!(lagMs > 0) || h.length === 0) return cur;
    const target = this.time - Math.min(LAG_COMP_MAX_MS, lagMs) / 1000;
    const newest = h[h.length - 1]!;
    if (target >= newest.t) {
      // The body has already moved this tick; blend from the last recorded
      // sample to the live position so short rewinds stay smooth.
      const span = this.time - newest.t;
      if (span <= 1e-6) return cur;
      const k = Math.min(1, Math.max(0, (target - newest.t) / span));
      return { x: newest.x + (cur.x - newest.x) * k, y: newest.y + (cur.y - newest.y) * k };
    }
    const oldest = h[0]!;
    if (target <= oldest.t) return { x: oldest.x, y: oldest.y };
    for (let i = h.length - 1; i > 0; i--) {
      const a = h[i - 1]!;
      const b = h[i]!;
      if (a.t <= target && b.t >= target) {
        const k = (target - a.t) / Math.max(1e-6, b.t - a.t);
        return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
      }
    }
    return cur;
  }

  /** Keep a short, time-stamped trail so shots can be resolved against the past. */
  private recordHistory(): void {
    const cutoff = this.time - (LAG_COMP_MAX_MS / 1000 + 0.25);
    for (const f of this.fighters) {
      const h = f.history;
      h.push({ t: this.time, x: f.p.body.x, y: f.p.body.y });
      while (h.length > 2 && h[0]!.t < cutoff) h.shift();
    }
  }

  activeFighters(): Fighter[] {
    return this.fighters.filter((f) => !f.out);
  }

  weaponOf(f: Fighter) {
    return WEAPONS[f.weaponId] ?? PISTOL;
  }

  emit(kind: number, x: number, y: number, a = 0, b = 0, c = 0): void {
    this.events.push([kind, x, y, a, b, c]);
  }

  slow(f: Fighter, seconds: number): void {
    f.slowUntil = Math.max(f.slowUntil, this.time + seconds);
  }

  propBroken(prop: PropState): void {
    this.collision.breakProp(prop.id);
  }

  step(dt: number): void {
    this.stepInner(dt);
    this.recordHistory();
  }

  private stepInner(dt: number): void {
    this.time += dt;
    this.tick++;
    this.slowmo = Math.max(0, this.slowmo - dt);
    // Drain one input per fighter every tick, including intro/draft/result.
    // The client keeps sending so the ack stays current; movement is simply
    // not applied outside a fight phase.
    for (const f of this.fighters) takeInput(f.p);
    if (this.phase === 'intro') {
      // Hold the countdown while a connected fighter has not sent a single
      // input yet. That happens when a joining phone is still loading the
      // arena: starting the fight then would burn its intro and spawn shield
      // before it can move, which is the "joined and already dead" feeling.
      const waiting =
        this.introGate > 0 &&
        this.fighters.some((f) => !f.out && f.p.connected && !f.ready);
      if (waiting) {
        this.introGate = Math.max(0, this.introGate - dt);
        for (const f of this.fighters) f.shield = Math.max(f.shield, this.timer + 0.5);
        return;
      }
      this.timer -= dt;
      for (const f of this.fighters) f.shield = Math.max(0, f.shield - dt);
      if (this.timer <= 0) {
        this.phase = 'fight';
        this.roundTime = 0;
        this.timer = ARENA.roundSeconds;
      }
      return;
    }
    if (this.phase === 'fight' || this.phase === 'sudden') {
      this.stepFight(dt);
      return;
    }
    if (this.phase === 'result') {
      this.timer -= dt;
      if (this.timer <= 0) {
        if (this.pendingMatchEnd) this.finishMatch();
        else this.beginDraft();
      }
      return;
    }
    if (this.phase === 'draft' && this.draft) {
      if (stepDraft(this, this.draft, dt)) {
        this.round++;
        this.resetRound();
      }
    }
  }

  private stepFight(dt: number): void {
    this.roundTime += dt;
    if (this.phase === 'fight' && this.roundTime >= ARENA.suddenStartSeconds) {
      this.phase = 'sudden';
      this.sudden = true;
      this.emit(EV.Pulse, 0, 0, 0, 0, 1);
    }
    if (this.phase === 'sudden') this.stepSudden();

    stepCrate(this, this.crate, dt);
    for (const f of this.fighters) this.stepFighter(f, dt);
    stepFauna(this, dt);
    this.applyDashShoves();
    stepBullets(this, dt);
    stepFirePatches(this, dt);
    stepInvaders(this, dt);
    stepCrumble(this, this.map, this.crumble);
    this.stepGrenades();
    for (const f of this.fighters) touchCrate(this, this.crate, f);
    touchDrops(this, this.weaponDrops);
    this.checkRoundEnd();
  }

  private stepSudden(): void {
    const ringAt = ARENA.suddenStartSeconds + this.suddenRing * ARENA.crumbleRingSeconds;
    if (this.suddenRing < ARENA.crumbleRings && this.roundTime >= ringAt) {
      queueCrumble(this, this.map, this.suddenRing, this.crumble);
      this.suddenRing++;
    }
    if (!this.monsterSpawned && this.roundTime >= ARENA.monsterSeconds) {
      this.monsterSpawned = true;
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        this.invaders.push({
          id: 8000 + i,
          x: this.center.x + Math.cos(a) * 70,
          y: this.center.y + Math.sin(a) * 70,
          hp: 45,
          maxHp: 45,
          fireCd: 0,
          targetId: 0,
        });
      }
      this.emit(EV.Spawn, this.center.x, this.center.y, 0, 0, 0);
    }
    if (this.roundTime >= ARENA.pulseSeconds && this.time >= this.nextPulse) {
      this.nextPulse = this.time + ARENA.pulseEverySeconds;
      pulseAll(this, ARENA.pulseDamage);
    }
  }

  private stepFighter(f: Fighter, dt: number): void {
    f.fireCd = Math.max(0, f.fireCd - dt);
    f.vampHeal = Math.max(0, f.vampHeal - dt * 6);
    if (f.reload > 0) {
      f.reload = Math.max(0, f.reload - dt);
      if (f.reload === 0) f.ammo = this.weaponOf(f).mag;
    }
    if (!f.alive || f.out) return;
    // A reconnecting client keeps its spawn shield until its scene reports in.
    if (f.awaitInputUntil > 0) {
      if (this.time < f.awaitInputUntil) {
        f.shield = Math.max(f.shield, ARENA.spawnShieldSeconds);
      } else {
        f.awaitInputUntil = 0;
        f.shield = Math.max(0, f.shield - dt);
      }
    } else {
      f.shield = Math.max(0, f.shield - dt);
    }
    const cmd = f.p.input;
    f.p.input = null;
    const fresh = cmd !== null && this.time - f.p.lastInputAt < 0.5;
    const frozen = this.slowmo > 0;
    let firing = false;
    if (cmd && fresh && !frozen) {
      f.p.aim = this.resolveAim(f, cmd);
      firing = (cmd.btn & BTN.FIRE) !== 0;
      f.fireHeldUntil = firing ? this.time + FIRE_HOLD_SECONDS : 0;
    } else {
      // No command this tick (Wi-Fi jitter, or a burst that drained the
      // queue). Keep a held trigger alive briefly instead of dropping the
      // shot, then stop as soon as the grace expires.
      //
      // Do not re-aim here. Auto-aim is a fallback for a command that asks for
      // it, not for a missing one: re-resolving the facing on a drained tick
      // rotates a held burst onto whatever enemy is inside the cone for that
      // tick, so a straight spray fans out by up to half the auto-aim cone
      // (and reads as bullets curving away from the crosshair).
      firing = !frozen && this.time < f.fireHeldUntil;
    }
    f.p.firing = firing;
    const move = cmd && fresh && !frozen
      ? { mx: cmd.mx, my: cmd.my, dash: (cmd.btn & BTN.DASH) !== 0 }
      : { mx: 0, my: 0, dash: false };
    const phase = hasPerk(f, 'phase_shift');
    const occupy = phase ? (x: number, y: number) => this.canPhase(x, y) : this.collision.canOccupy;
    const speed = speedOf(f) * f.slowMul * (this.time < f.slowUntil ? 0.5 : 1);
    const res = stepBody(f.p.body, move, dt, speed, occupy);
    if (res.dashStarted) {
      f.p.body.dashCd *= dashCdMul(f);
      this.emit(EV.Dash, f.p.body.x, f.p.body.y, f.p.aim, f.p.id, 0);
      if (hasPerk(f, 'fire_dash')) this.spawnFire(f);
      if (hasPerk(f, 'bullet_time')) {
        for (const o of this.fighters) if (o !== f && o.alive) this.slow(o, 0.4 * perkCount(f, 'bullet_time'));
      }
      this.dashStarted.push(f);
    }
    if (phase && f.p.body.dashTime === 0 && this.collision.isSolidAt(f.p.body.x, f.p.body.y)) {
      this.nudgeWalkable(f);
    }
    if ((res.blockedX || res.blockedY) && this.time - f.shoveAt < ARENA.wallSlamWindow && f.shoveBy > 0) {
      const by = this.fighterById(f.shoveBy);
      f.shoveBy = 0;
      if (by) this.damage(f, ARENA.wallSlamDamage, by.p.id, f.p.body.x, f.p.body.y, true);
    }
    if (firing) tryFire(this, f);
    if (cmd && fresh && !frozen && ((cmd.btn & BTN.RELOAD) !== 0 || f.ammo <= 0)) {
      this.startReload(f);
    }
    stepFighterHazards(this, f, dt);
  }

  private readonly dashStarted: Fighter[] = [];

  private applyDashShoves(): void {
    if (this.dashStarted.length === 0) return;
    for (const dasher of this.dashStarted) {
      const dx = dasher.p.body.dashDirX;
      const dy = dasher.p.body.dashDirY;
      for (const other of this.fighters) {
        if (other === dasher || !other.alive || other.out) continue;
        const ox = other.p.body.x - dasher.p.body.x;
        const oy = other.p.body.y - dasher.p.body.y;
        const d = Math.hypot(ox, oy);
        if (d > 46) continue;
        if ((ox / (d || 1)) * dx + (oy / (d || 1)) * dy < 0.2) continue;
        const power = ARENA.dashShove * knockbackDealt(dasher) * knockbackTaken(other);
        other.p.body.vx += dx * power;
        other.p.body.vy += dy * power;
        other.shoveBy = dasher.p.id;
        other.shoveAt = this.time;
        // Environmental kills (lava, chasm, spikes) credit the dasher.
        other.lastHitBy = dasher.p.id;
        other.lastHitAt = this.time;
        const nx = other.p.body.x + dx * 18;
        const ny = other.p.body.y + dy * 18;
        if (!this.collision.canOccupy(nx, ny)) {
          this.damage(other, ARENA.wallSlamDamage, dasher.p.id, nx, ny, true);
          other.shoveBy = 0;
        } else {
          other.p.body.x = nx;
          other.p.body.y = ny;
        }
        this.emit(EV.Shove, other.p.body.x, other.p.body.y, Math.atan2(dy, dx), dasher.p.id, other.p.id);
      }
    }
    this.dashStarted.length = 0;
  }

  private spawnFire(f: Fighter): void {
    for (let i = 0; i < 3; i++) {
      const t = i * 0.05;
      this.firePatches.push({
        x: f.p.body.x - f.p.body.dashDirX * i * 18,
        y: f.p.body.y - f.p.body.dashDirY * i * 18,
        until: this.time + 2 + t,
        owner: f.p.id,
      });
    }
  }

  private canPhase(x: number, y: number): boolean {
    if (x < TILE_SIZE || y < TILE_SIZE || x > this.map.width * TILE_SIZE - TILE_SIZE || y > this.map.height * TILE_SIZE - TILE_SIZE) {
      return false;
    }
    for (const r of this.collision.solidRects) {
      if (x > r.x - 8 && x < r.x + r.w + 8 && y > r.y - 8 && y < r.y + r.h + 8) return false;
    }
    return true;
  }

  private nudgeWalkable(f: Fighter): void {
    for (let r = 1; r <= 5; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const x = f.p.body.x + dx * TILE_SIZE * 0.5;
          const y = f.p.body.y + dy * TILE_SIZE * 0.5;
          if (this.collision.canOccupy(x, y)) {
            f.p.body.x = x;
            f.p.body.y = y;
            return;
          }
        }
      }
    }
  }

  /**
   * The facing is whatever the player sent. There is no auto-aim: a command
   * without `AIM_ACTIVE` keeps the last heading instead of picking a target, so
   * the gun only ever points where the thumb put it.
   */
  private resolveAim(f: Fighter, cmd: InputCmd): number {
    if ((cmd.btn & BTN.AIM_ACTIVE) !== 0 && (cmd.ax !== 0 || cmd.ay !== 0)) {
      return Math.atan2(cmd.ay, cmd.ax);
    }
    return f.p.aim;
  }

  private startReload(f: Fighter): void {
    const w = this.weaponOf(f);
    if (f.reload > 0 || f.ammo >= w.mag) return;
    f.reload = w.reloadTime;
    this.emit(EV.Reload, f.p.body.x, f.p.body.y, 0, f.p.id, 0);
  }

  damage(f: Fighter, amount: number, sourceId: number, x: number, y: number, contact = false): void {
    if (!f.alive || f.out || f.shield > 0) return;
    let dmg = amount;
    if (contact && sourceId !== f.p.id && hasPerk(f, 'thorns')) {
      const src = this.fighterById(sourceId);
      if (src && src.alive) {
        this.damage(src, amount * 0.3 * perkCount(f, 'thorns'), f.p.id, src.p.body.x, src.p.body.y, false);
      }
    }
    if (hasPerk(f, 'berserker')) dmg *= 1;
    f.p.hp = Math.max(0, f.p.hp - dmg);
    f.lastHitBy = sourceId;
    f.lastHitAt = this.time;
    // Taking a hit rustles the bush and exposes the target briefly.
    f.revealUntil = this.time + BUSH_REVEAL_TIME;
    this.emit(EV.Hit, x, y, dmg, f.p.id, sourceId);
    if (f.p.hp > 0) return;
    if (hasPerk(f, 'second_wind') && !f.secondWindUsed) {
      f.secondWindUsed = true;
      f.p.hp = 1;
      this.emit(EV.Respawn, f.p.body.x, f.p.body.y, 0, f.p.id, 0);
      return;
    }
    this.eliminate(f, sourceId);
  }

  private eliminate(f: Fighter, sourceId: number): void {
    if (!f.alive) return;
    f.alive = false;
    f.p.alive = false;
    f.p.hp = 0;
    f.deaths++;
    f.elim = this.elimination.length + 1;
    this.elimination.push(f.p.id);
    const killer = sourceId > 0 && sourceId !== f.p.id ? this.fighterById(sourceId) : null;
    if (killer) killer.kills++;
    this.emit(EV.Kill, f.p.body.x, f.p.body.y, sourceId, f.p.id, 0);
    if (hasPerk(f, 'death_grenade')) {
      this.grenades.push({
        x: f.p.body.x,
        y: f.p.body.y,
        at: this.time + 0.6,
        owner: f.p.id,
        damage: 45 * perkCount(f, 'death_grenade'),
      });
    }
    const alive = this.aliveFighters();
    if (alive.length === 1) {
      this.slowmo = ARENA.slowmoSeconds;
      this.finalKill = { killer: sourceId, victim: f.p.id, x: f.p.body.x, y: f.p.body.y };
      this.emit(EV.Slowmo, f.p.body.x, f.p.body.y, sourceId, f.p.id, 0);
    }
    if (alive.length <= 1) this.endRound();
  }

  private stepGrenades(): void {
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i]!;
      if (this.time < g.at) continue;
      this.grenades.splice(i, 1);
      this.emit(EV.Explosion, g.x, g.y, 90, 0, g.owner);
      explode(this, g.x, g.y, 90, g.damage, g.owner);
    }
  }

  private checkRoundEnd(): void {
    if (this.phase !== 'fight' && this.phase !== 'sudden') return;
    if (this.aliveFighters().length <= 1) this.endRound();
  }

  private endRound(): void {
    if (this.phase === 'result' || this.phase === 'matchEnd' || this.phase === 'draft') return;
    const alive = this.aliveFighters();
    const winner = alive.length === 1 ? alive[0]! : null;
    if (winner) {
      winner.score++;
      this.emit(EV.Victory, winner.p.body.x, winner.p.body.y, winner.p.id, winner.score, 0);
    }
    this.winnerId = winner?.p.id ?? null;
    this.phase = 'result';
    this.timer = ARENA.resultSeconds;
    this.pendingMatchEnd = Boolean(winner && winner.score >= ARENA.firstTo);
    if (this.activeFighters().length <= 1) this.pendingMatchEnd = true;
    for (const f of this.fighters) f.p.input = null;
  }

  private finishMatch(): void {
    this.finishedMatch = true;
    this.phase = 'matchEnd';
    this.draft = null;
    const best = [...this.fighters].sort((a, b) => b.score - a.score)[0];
    this.winnerId = best?.p.id ?? null;
    this.emit(EV.Victory, 0, 0, this.winnerId ?? 0, best?.score ?? 0, 0);
  }

  private beginDraft(): void {
    const alive = this.aliveFighters().map((f) => f.p.id);
    const order = draftOrder(this.elimination, alive);
    this.draft = startDraft(this, order);
    this.phase = 'draft';
    this.timer = 0;
  }

  private resetRound(): void {
    this.map.tiles.set(this.baseTiles);
    this.phase = 'intro';
    this.timer = ARENA.introSeconds;
    this.roundTime = 0;
    this.sudden = false;
    this.elimination = [];
    this.crumble.length = 0;
    this.suddenRing = 0;
    this.monsterSpawned = false;
    this.nextPulse = 0;
    this.pendingMatchEnd = false;
    this.winnerId = null;
    this.finalKill = null;
    this.bullets.length = 0;
    this.firePatches.length = 0;
    this.invaders.length = 0;
    this.weaponDrops.length = 0;
    this.grenades.length = 0;
    this.draft = null;
    this.crate = makeCrate(this.center, this.rng);
    resetDuckStates(this.duckStates);
    this.introGate = ARENA.introWaitSeconds;
    const props = resetProps(this.map);
    this.props.length = 0;
    this.props.push(...props);
    this.collision.restoreProps();
    this.fighters.forEach((f, i) => {
      f.ready = false;
      f.awaitInputUntil = 0;
      if (f.out) {
        f.alive = false;
        f.p.alive = false;
        return;
      }
      recomputeMaxHp(f);
      const spawn = spawnPoint(this.map, this.collision, i, this.round);
      resetBody(f, spawn);
      f.revealUntil = 0;
      f.shield = ARENA.introSeconds + 0.5;
      this.emit(EV.Respawn, spawn.x, spawn.y, 0, f.p.id, 0);
    });
  }

  playerLeft(p: PlayerEnt): void {
    const f = this.fighterById(p.id);
    if (!f) return;
    f.out = true;
    f.alive = false;
    f.p.alive = false;
    if (this.phase === 'fight' || this.phase === 'sudden') {
      if (!this.elimination.includes(p.id)) {
        f.elim = this.elimination.length + 1;
        this.elimination.push(p.id);
      }
      if (this.activeFighters().length <= 1) {
        this.pendingMatchEnd = true;
        this.endRound();
      }
    }
  }

  playerBack(p: PlayerEnt): void {
    const f = this.fighterById(p.id);
    if (!f || this.finishedMatch) return;
    f.out = false;
    if (this.phase === 'fight' || this.phase === 'sudden') {
      const spawn = spawnPoint(this.map, this.collision, f.p.slot, this.round);
      resetBody(f, spawn);
      f.shield = ARENA.spawnShieldSeconds;
      // The reconnected phone still has to load the arena. Hold the shield
      // until its first input arrives (or a bounded grace runs out).
      f.awaitInputUntil = this.time + ARENA.introWaitSeconds;
      this.emit(EV.Respawn, spawn.x, spawn.y, 0, f.p.id, 0);
    }
  }

  takeChoices(): { playerId: number; kind: 'perk'; items: ChoiceItem[] }[] {
    if (!this.draft) return [];
    const pending = takeDraftChoice(this.draft);
    if (!pending) return [];
    return [
      {
        playerId: pending.playerId,
        kind: 'perk',
        items: pending.items.map((p) => ({
          id: p.id,
          name: p.name,
          desc: p.effect,
          rarity: p.rarity,
          color: 0xd7dee8,
        })),
      },
    ];
  }

  choose(p: PlayerEnt, index: number): void {
    if (this.phase !== 'draft' || !this.draft) return;
    choosePerk(this, this.draft, p.id, index);
  }

  pvpFor(_p: PlayerEnt): PvpState {
    const alive = this.aliveFighters().length;
    const fightTime = this.phase === 'fight' || this.phase === 'sudden'
      ? Math.max(0, ARENA.suddenStartSeconds - this.roundTime)
      : 0;
    const crateIn = this.crate.state === 'tell' || this.crate.state === 'ready'
      ? Math.max(0, Math.round(this.crate.timer * 1000))
      : 0;
    return {
      arenaId: this.arenaId,
      round: this.round,
      phase: this.phase,
      introMs: this.phase === 'intro' ? Math.max(0, Math.round(this.timer * 1000)) : 0,
      timeLeftMs: Math.round(fightTime * 1000),
      alive,
      sudden: this.sudden,
      crate: { state: this.crate.state, inMs: crateIn, x: this.crate.x, y: this.crate.y },
      players: this.fighters.map((f) => ({
        id: f.p.id,
        name: f.p.name,
        score: f.score,
        alive: f.alive,
        out: f.out,
        shield: f.shield > 0,
        perks: [...f.perks.keys()],
      })),
      elimination: this.elimination,
      draft: this.draft && this.phase === 'draft'
        ? {
            msLeft: Math.max(0, Math.round(this.draft.timer * 1000)),
            order: this.draft.order,
            current: this.draft.current,
            picked: this.draft.picked,
          }
        : null,
      winnerId: this.winnerId,
      slowmoMs: Math.round(this.slowmo * 1000),
      finalKill: this.finalKill,
    };
  }

  /** Alive, standing in a bush, and not revealed by firing or taking a hit. */
  isHidden(f: Fighter): boolean {
    if (!f.alive || f.out) return false;
    if (this.time < f.revealUntil) return false;
    const map = this.map;
    const tx = Math.floor(f.p.body.x / TILE_SIZE);
    const ty = Math.floor(f.p.body.y / TILE_SIZE);
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
    return map.tiles[ty * map.width + tx] === Tile.Bush;
  }

  entsFor(viewer: PlayerEnt): Ent[] {
    const out: Ent[] = [];
    for (const f of this.fighters) {
      const hidden = this.isHidden(f);
      // A concealed enemy is not sent at all, so its position cannot leak to
      // the other players. The owner still gets its own ent, flagged so the
      // client can fade it while inside the bush.
      if (hidden && f.p.id !== viewer.id) continue;
      const speed = Math.hypot(f.p.body.vx, f.p.body.vy);
      const state = !f.alive || f.out ? 3 : f.p.body.dashTime > 0 ? 2 : speed > 12 ? 1 : 0;
      let flags = 0;
      if (f.p.firing) flags |= ENT_FLAG.Firing;
      if (f.p.body.iframe > 0) flags |= ENT_FLAG.Iframe;
      if (f.shield > 0) flags |= ENT_FLAG.Shield;
      if (f.reload > 0) flags |= ENT_FLAG.Reload;
      if (hidden) flags |= ENT_FLAG.Hidden;
      out.push(
        makeEnt(
          f.p.id,
          ENT.Player,
          f.p.body.x,
          f.p.body.y,
          f.p.body.vx,
          f.p.body.vy,
          f.p.aim,
          f.p.hp,
          f.maxHp,
          state,
          flags,
          0,
        ),
      );
    }
    for (const b of this.bullets) {
      if (Math.hypot(b.x - viewer.body.x, b.y - viewer.body.y) > 1400) continue;
      out.push(
        makeEnt(b.id, ENT.Bullet, b.x, b.y, b.vx, b.vy, Math.atan2(b.vy, b.vx), 0, 0, 0, 0, b.owner),
      );
    }
    out.push(
      makeEnt(
        this.crate.id,
        ENT.Crate,
        this.crate.x,
        this.crate.y,
        0,
        0,
        0,
        0,
        0,
        this.crate.state === 'ready' ? 1 : this.crate.state === 'tell' ? 0 : 2,
        0,
        0,
      ),
    );
    for (const d of this.weaponDrops) {
      out.push(makeEnt(d.id, ENT.Weapon, d.x, d.y, 0, 0, 0, 0, 0, 0, 0, powerWeaponIndex(d.weaponId)));
    }
    for (const inv of this.invaders) {
      out.push(makeEnt(inv.id, ENT.Invader, inv.x, inv.y, 0, 0, 0, inv.hp, inv.maxHp, 0, 0, 0));
    }
    for (let i = 0; i < this.fauna.length; i++) {
      const fauna = this.fauna[i]!;
      const state = this.duckStates[i]!;
      if (!duckAlive(state, this.time)) continue;
      const pose = faunaPoseAt(fauna, this.time);
      out.push(
        makeEnt(
          7000 + fauna.id,
          ENT.Duck,
          pose.x,
          pose.y,
          pose.vx,
          pose.vy,
          pose.angle,
          state.hp,
          state.maxHp,
          fauna.kind === 'paddle' ? 0 : 1,
          0,
          fauna.id,
        ),
      );
    }
    for (let i = 0; i < this.firePatches.length; i++) {
      const p = this.firePatches[i]!;
      out.push(makeEnt(6000 + i, ENT.Fire, p.x, p.y, 0, 0, 0, 0, 0, 0, 0, 0));
    }
    return out;
  }

  youFor(p: PlayerEnt): YouState {
    const f = this.fighterById(p.id);
    if (!f) {
      return {
        id: p.id,
        hp: 0,
        maxHp: 1,
        weapons: [
          { id: 'pistol', ammo: 0, reserve: -1, reloading: false, reloadMs: 0 },
          { id: 'pistol', ammo: 0, reserve: -1, reloading: false, reloadMs: 0 },
        ],
        active: 0,
        dashCd: 0,
        dashMax: 1.4,
        speedMul: 1,
        alive: false,
        respawnInMs: 0,
        kills: 0,
        deaths: 0,
      };
    }
    const w = this.weaponOf(f);
    const ws = {
      id: w.id,
      ammo: f.ammo,
      reserve: -1,
      reloading: f.reload > 0,
      reloadMs: Math.round(f.reload * 1000),
    };
    const baseSpeed = skillStats(f.p.skill).speed;
    const effectiveSpeed = speedOf(f) * f.slowMul * (this.time < f.slowUntil ? 0.5 : 1);
    return {
      id: f.p.id,
      hp: Math.round(f.p.hp),
      maxHp: f.maxHp,
      weapons: [ws, { ...ws }],
      active: 0,
      dashCd: Math.round(f.p.body.dashCd * 100) / 100,
      dashMax: 1.4,
      speedMul: baseSpeed > 0 ? effectiveSpeed / baseSpeed : 1,
      alive: f.alive && !f.out,
      respawnInMs: 0,
      kills: f.kills,
      deaths: f.deaths,
    };
  }

  clearEvents(): void {
    this.events.length = 0;
  }

  runFor(_p: PlayerEnt): null {
    return null;
  }

  get finished(): boolean {
    return this.finishedMatch;
  }

  get bulletCount(): number {
    return this.bullets.length;
  }

  /** Test/debug helper: grant a perk outside the draft. */
  grantPerk(id: number, perk: string): boolean {
    const f = this.fighterById(id);
    return f ? applyPerk(f, perk) : false;
  }

  /** Test/debug helper: advance straight to the fight phase. */
  skipIntro(): void {
    this.phase = 'fight';
    this.timer = ARENA.roundSeconds;
    this.roundTime = 0;
    for (const f of this.fighters) f.shield = 0;
  }

  /** Test/debug helper: fast-forward the fight clock. */
  advance(seconds: number): void {
    this.roundTime += seconds;
    if (this.phase === 'fight' && this.roundTime >= ARENA.suddenStartSeconds) {
      this.phase = 'sudden';
      this.sudden = true;
    }
  }

  get activePerks(): Map<number, Map<string, number>> {
    const m = new Map<number, Map<string, number>>();
    for (const f of this.fighters) m.set(f.p.id, new Map(f.perks));
    return m;
  }
}
