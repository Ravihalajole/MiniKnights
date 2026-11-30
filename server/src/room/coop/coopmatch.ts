import { config } from '../../config';
import {
  BLESSINGS,
  BOSS,
  CLASSES,
  ENT,
  EV,
  PICKUP,
  PLAYER_RADIUS,
  TILE_SIZE,
  WEAPONS,
  hpScale,
  lockRoom,
  makeBody,
  makeDungeonCollision,
  makeEnt,
  reviveHold,
  roomAt as floorRoomAt,
  weaponChoices,
  type ChoiceItem,
  type ClassId,
  type DungeonFloor,
  type Ent,
  type EnemyType,
  type Ev,
  type MatchStart,
  type RunState,
  type YouState,
} from '@shared';
import { Rng } from '@shared';
import type { GameMatch } from '../gamematch';
import type { InputCmd } from '../input';
import type { PlayerEnt } from '../state';
import { spawnBoss, stepBoss } from './boss';
import { spawnBullet, stepBullets } from './bullets';
import { damageEnemy as hurtEnemy, makeEnemy, stepEnemies } from './enemy';
import { addPickup, applyBlessing, damageMultiplier, dropLoot, stepPickups } from './loot';
import { stepPlayer, type PlayerHost } from './player';
import type { Boss, Bullet, ChestState, ChoiceState, CoopWorld, Enemy, Pickup, RoomRun } from './types';
import { activateRoom, pendingInRoom, stepWaves, type WaveHost } from './waves';

type PendingChoice = { playerId: number; kind: 'weapon' | 'shrine'; items: ChoiceItem[] };

/** Authoritative co-op dungeon run: rooms, waves, loot, revives and the boss. */
export class CoopMatch implements GameMatch, PlayerHost, WaveHost {
  readonly floor: DungeonFloor;
  readonly collision: ReturnType<typeof makeDungeonCollision>;
  readonly seed: number;
  readonly startTick: number;
  readonly players: PlayerEnt[];
  readonly enemies: Enemy[] = [];
  readonly bullets: Bullet[] = [];
  readonly pickups: Pickup[] = [];
  readonly events: Ev[] = [];
  readonly rng: Rng;
  readonly runs: RoomRun[];
  readonly cleared: boolean[];
  readonly visited: boolean[];
  readonly bossRoom: number;
  readonly bossPillars = new Map<number, { hp: number; maxHp: number }>();
  boss: Boss | null = null;
  time = 0;
  tick = 0;
  gold = 0;
  result: 'victory' | 'defeat' | null = null;

  private nextIdValue = 20000;
  private readonly chests = new Map<number, ChestState>();
  /** propId -> player ids that already took their one blessing there. */
  private readonly shrineUsed = new Map<number, Set<number>>();
  private readonly choices = new Map<number, ChoiceState>();
  private readonly pendingChoices: PendingChoice[] = [];
  private readonly lockedRooms = new Set<number>();
  private readonly wantLocked = new Set<number>();
  private readonly classIndex = new Map<ClassId, number>();

  constructor(floor: DungeonFloor, players: PlayerEnt[], seed: number, startTick: number) {
    this.floor = floor;
    this.collision = makeDungeonCollision(floor);
    this.seed = seed;
    this.startTick = startTick;
    this.players = players;
    this.rng = new Rng(seed);
    this.bossRoom = floor.bossRoom;
    this.runs = floor.rooms.map((room) => ({
      cleared: room.type === 'start',
      active: false,
      wave: 0,
      waves:
        room.type === 'combat' || room.type === 'gauntlet'
          ? 2 + (new Rng(seed ^ (room.id * 7919)).int(0, 1) === 1 ? 1 : 0)
          : room.type === 'treasure'
            ? 1
            : 0,
      nextWaveAt: 0,
      spawns: [],
    }));
    this.cleared = floor.rooms.map((r) => r.type === 'start');
    this.visited = floor.rooms.map(() => false);
      for (const [i, id] of ['knight', 'wizard', 'rogue', 'engineer'].entries()) this.classIndex.set(id as ClassId, i);

    for (const room of floor.rooms) {
      if (room.type === 'treasure') {
        const chest = floor.props.find((p) => p.kind === 'chest' && p.x >= room.x * 32 && p.x < (room.x + room.w) * 32);
        if (chest) this.chests.set(chest.id, { propId: chest.id, roomId: room.id, opened: false, pending: null, choices: [] });
      }
      if (room.id === this.bossRoom) {
        for (const prop of floor.props) {
          if (prop.kind !== 'pillar') continue;
          if (prop.x < room.x * 32 || prop.x >= (room.x + room.w) * 32) continue;
          if (prop.y < room.y * 32 || prop.y >= (room.y + room.h) * 32) continue;
          this.bossPillars.set(prop.id, { hp: prop.hp ?? 80, maxHp: prop.hp ?? 80 });
        }
      }
    }

    players.forEach((p, i) => {
      const def = CLASSES[p.classId];
      p.maxHp = def.maxHp;
      p.hp = def.maxHp;
      p.alive = true;
      p.downed = false;
      p.out = false;
      p.bleedAt = 0;
      p.reviveProgress = 0;
      p.interactHeld = false;
      p.weaponSlots = ['pistol', 'pistol'];
      p.activeSlot = 0;
      p.ammoSlots = [WEAPONS['pistol']!.mag, WEAPONS['pistol']!.mag];
      p.reloadSlots = [0, 0];
      p.blessings = [];
      p.damageDealt = 0;
      p.shotsFired = 0;
      p.shotsHit = 0;
      p.revives = 0;
      p.goldGained = 0;
      p.kills = 0;
      p.deaths = 0;
      p.fireCd = 0;
      p.slot = i;
      let spawn = floor.spawns[i % Math.max(1, floor.spawns.length)] ?? { x: 112, y: 112 };
      const startRoom = config.startRoom ?? (config.startAtBoss ? this.bossRoom : null);
      const room = startRoom === null ? null : floor.rooms[startRoom];
      if (room) {
        // Drop the party on the lower part of the room so they never spawn
        // inside the boss, a chest or a pillar.
        spawn = {
          x: (room.x + room.w / 2) * TILE_SIZE + (i - 1) * 70,
          y: (room.y + room.h / 2) * TILE_SIZE + Math.round(room.h * TILE_SIZE * 0.25),
        };
      }
      p.body = makeBody(spawn.x, spawn.y);
      p.aim = 0;
      p.input = null;
    });
  }

  start(): MatchStart {
    return {
      mode: 'coop',
      mapId: this.floor.id,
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
      floor: this.floor.floor,
    };
  }

  queueInput(p: PlayerEnt, cmd: InputCmd): void {
    p.input = cmd;
    p.lastInputAt = this.time;
    p.ackSeq = cmd.seq;
  }

  choose(p: PlayerEnt, index: number): void {
    const choice = this.choices.get(p.id);
    const item = choice?.items[index];
    if (!choice || !item) return;
    if (choice.kind === 'weapon') {
      const def = WEAPONS[item.id];
      if (def) {
        p.weaponSlots[p.activeSlot] = def.id;
        p.ammoSlots[p.activeSlot] = def.mag;
        p.reloadSlots[p.activeSlot] = 0;
      }
      const chest = this.chests.get(choice.propId);
      if (chest) {
        chest.opened = true;
        chest.pending = null;
      }
      this.events.push([EV.Chest, p.body.x, p.body.y, 1, p.id, choice.propId]);
    } else {
      applyBlessing(p, item.id);
      let used = this.shrineUsed.get(choice.propId);
      if (!used) {
        used = new Set<number>();
        this.shrineUsed.set(choice.propId, used);
      }
      used.add(p.id);
      const room = this.roomOfProp(choice.propId);
      // The shrine stays open until every connected knight has taken their
      // blessing; only then is the room considered cleared.
      if (room !== null && !this.cleared[room]) {
        const party = this.players.filter((q) => q.connected && !q.out);
        if (party.length > 0 && party.every((q) => used!.has(q.id))) this.clearRoom(room);
      }
      this.events.push([EV.Chest, p.body.x, p.body.y, 2, p.id, choice.propId]);
    }
    this.choices.delete(p.id);
  }

  takeChoices(): PendingChoice[] {
    return this.pendingChoices.splice(0, this.pendingChoices.length);
  }

  get finished(): boolean {
    return this.result !== null;
  }

  get bulletCount(): number {
    return this.bullets.length;
  }

  clearEvents(): void {
    this.events.length = 0;
  }

  nextId(): number {
    return this.nextIdValue++;
  }

  roomAt(x: number, y: number): number | null {
    return floorRoomAt(this.floor, x, y)?.id ?? null;
  }

  nearestPlayer(x: number, y: number, maxDist = 1e9): PlayerEnt | null {
    let best: PlayerEnt | null = null;
    let bd = maxDist;
    for (const p of this.players) {
      if (!p.alive || p.out) continue;
      const d = Math.hypot(p.body.x - x, p.body.y - y);
      if (d <= bd) {
        bd = d;
        best = p;
      }
    }
    return best;
  }

  addEnemy(type: EnemyType, x: number, y: number, opts?: { minion?: boolean; hpMul?: number }): Enemy {
    // Splits and summons can be offset into a wall or a prop; nudge them back
    // onto the floor so a room can never be left unclearable.
    const spot = this.safeSpot(x, y, 14);
    const e = makeEnemy(this, this.nextId(), type, spot.x, spot.y, {
      minion: opts?.minion,
      hpMul: hpScale(this.players.length) * (opts?.hpMul ?? 1),
    });
    this.enemies.push(e);
    return e;
  }

  private safeSpot(x: number, y: number, radius: number): { x: number; y: number } {
    if (this.collision.canOccupyRadius(x, y, radius)) return { x, y };
    for (let r = 16; r <= 144; r += 16) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (this.collision.canOccupyRadius(px, py, radius)) return { x: px, y: py };
      }
    }
    return { x, y };
  }

  spawnEnemy(_roomId: number, type: EnemyType, x: number, y: number): void {
    this.addEnemy(type, x, y);
  }

  addBossAdd(type: EnemyType, x: number, y: number): void {
    this.addEnemy(type, x, y);
  }

  startBoss(): void {
    if (this.boss) return;
    spawnBoss(this);
  }

  setRoomLocked(roomId: number, locked: boolean): void {
    if (locked) this.wantLocked.add(roomId);
    else this.wantLocked.delete(roomId);
    this.applyLocks();
  }

  /** True when a living body still overlaps one of the room's door slabs. */
  private playerOnDoor(roomId: number): boolean {
    for (const door of this.floor.doors) {
      if (door.roomA !== roomId && door.roomB !== roomId) continue;
      for (const p of this.players) {
        if (p.out) continue;
        const nx = Math.max(door.x, Math.min(p.body.x, door.x + door.w));
        const ny = Math.max(door.y, Math.min(p.body.y, door.y + door.h));
        if (Math.hypot(p.body.x - nx, p.body.y - ny) < PLAYER_RADIUS + 1) return true;
      }
    }
    return false;
  }

  /**
   * Seal a room only once nobody stands in its doorway: sealing a slab on top
   * of a body shoves that player back out of the room and traps the run.
   */
  private applyLocks(): void {
    for (const id of [...this.wantLocked]) {
      if (this.lockedRooms.has(id) || this.playerOnDoor(id)) continue;
      this.lockedRooms.add(id);
    }
    for (const id of [...this.lockedRooms]) {
      if (!this.wantLocked.has(id)) this.lockedRooms.delete(id);
    }
    let mask = 0;
    for (const id of this.lockedRooms) mask = lockRoom(this.floor, mask, id);
    this.collision.setLockedMask(mask);
  }

  clearRoom(roomId: number): void {
    const run = this.runs[roomId];
    if (!run || !run.active) return;
    run.active = false;
    run.wave = run.waves;
    run.spawns = [];
    this.cleared[roomId] = true;
    this.setRoomLocked(roomId, false);
    const room = this.floor.rooms[roomId]!;
    const cx = (room.x + room.w / 2) * TILE_SIZE;
    const cy = (room.y + room.h / 2) * TILE_SIZE;
    this.events.push([EV.RoomClear, cx, cy, roomId, 0, 0]);
    this.gold += 8 + this.floor.floor * 4;
    addPickup(this, PICKUP.Health, cx, cy, 25);
  }

  dropLoot(e: Enemy): void {
    dropLoot(this, e);
  }

  damageEnemy(e: Enemy, amount: number, sx: number, sy: number, sourceId: number): void {
    hurtEnemy(this, e, amount, sx, sy, sourceId);
  }

  collectPickup(p: PlayerEnt, pickup: Pickup): void {
    if (pickup.kind === PICKUP.Gold) {
      this.gold += pickup.amount;
      p.goldGained += pickup.amount;
    } else if (pickup.kind === PICKUP.Health) {
      p.hp = Math.min(p.maxHp, p.hp + pickup.amount);
    } else if (pickup.kind === PICKUP.Ammo) {
      const weapon = WEAPONS[p.weaponSlots[p.activeSlot]] ?? WEAPONS['pistol']!;
      p.ammoSlots[p.activeSlot] = weapon.mag;
      p.reloadSlots[p.activeSlot] = 0;
    }
    this.events.push([EV.Loot, pickup.x, pickup.y, pickup.kind, p.id, pickup.amount]);
  }

  addGold(amount: number): void {
    this.gold += amount;
  }

  enemyShoot(e: Enemy, angle: number, speed: number, damage: number, radius = 4): void {
    spawnBullet(this, e.id, true, e.x, e.y, angle, speed, damage, radius, 0, 'enemy');
  }

  bossShoot(x: number, y: number, angle: number, speed: number, damage: number, radius: number): void {
    spawnBullet(this, BOSS.id, true, x, y, angle, speed, damage, radius, 0, 'boss');
  }

  autoAim(p: PlayerEnt): number {
    let best: { x: number; y: number } | null = null;
    let bestD = 420;
    for (const e of this.enemies) {
      if (e.dead || this.time < e.spawnAt) continue;
      const d = Math.hypot(e.x - p.body.x, e.y - p.body.y);
      if (d > bestD) continue;
      const a = Math.atan2(e.y - p.body.y, e.x - p.body.x);
      let diff = Math.abs(a - p.aim);
      while (diff > Math.PI) diff = Math.abs(diff - Math.PI * 2);
      if (diff > (55 * Math.PI) / 180 / 2) continue;
      best = { x: e.x, y: e.y };
      bestD = d;
    }
    if (this.boss && this.boss.hp > 0) {
      const d = Math.hypot(this.boss.x - p.body.x, this.boss.y - p.body.y);
      if (d < bestD) best = { x: this.boss.x, y: this.boss.y };
    }
    return best ? Math.atan2(best.y - p.body.y, best.x - p.body.x) : p.aim;
  }

  tryFire(p: PlayerEnt): void {
    const weapon = WEAPONS[p.weaponSlots[p.activeSlot]] ?? WEAPONS['pistol']!;
    if (p.fireCd > 0 || p.reloadSlots[p.activeSlot]! > 0 || p.ammoSlots[p.activeSlot]! <= 0 || !p.alive) return;
    p.fireCd = 1 / weapon.fireRate;
    p.ammoSlots[p.activeSlot] = p.ammoSlots[p.activeSlot]! - 1;
    p.shotsFired++;
    const spread = (weapon.spread * Math.PI) / 180;
    for (let i = 0; i < weapon.pellets; i++) {
      const angle = p.aim + (this.rng.float() - 0.5) * spread;
      const x = p.body.x + Math.cos(angle) * 15;
      const y = p.body.y + Math.sin(angle) * 15;
      spawnBullet(
        this, p.id, false, x, y, angle, weapon.projectileSpeed,
        weapon.damage * damageMultiplier(p), 3, weapon.pierce ?? 0, weapon.id,
      );
    }
    this.events.push([EV.Shot, p.body.x, p.body.y, p.aim, p.id, 0]);
    if (p.ammoSlots[p.activeSlot]! <= 0) this.startReload(p);
  }

  startReload(p: PlayerEnt): void {
    const weapon = WEAPONS[p.weaponSlots[p.activeSlot]] ?? WEAPONS['pistol']!;
    if (p.reloadSlots[p.activeSlot]! > 0 || p.ammoSlots[p.activeSlot]! >= weapon.mag) return;
    p.reloadSlots[p.activeSlot] = weapon.reloadTime * (p.blessings.includes('swift') ? 0.85 : 1);
    this.events.push([EV.Reload, p.body.x, p.body.y, 0, p.id, 0]);
  }

  handleInteract(p: PlayerEnt): void {
    for (const chest of this.chests.values()) {
      if (chest.opened || chest.pending !== null) continue;
      const prop = this.floor.props.find((x) => x.id === chest.propId);
      if (!prop) continue;
      if (Math.hypot(p.body.x - (prop.x + 16), p.body.y - (prop.y + 12)) > 56) continue;
      this.openChoice(p, 'weapon', chest.propId);
      return;
    }
    for (const prop of this.floor.props) {
      if (prop.kind !== 'shrine') continue;
      if (this.shrineUsed.get(prop.id)?.has(p.id)) continue;
      if (Math.hypot(p.body.x - (prop.x + 16), p.body.y - (prop.y + 16)) > 56) continue;
      this.openChoice(p, 'shrine', prop.id);
      return;
    }
  }

  private openChoice(p: PlayerEnt, kind: 'weapon' | 'shrine', propId: number): void {
    if (this.choices.has(p.id)) return;
    const items: ChoiceItem[] =
      kind === 'weapon'
        ? weaponChoices((this.seed ^ (p.id * 7919) ^ propId) >>> 0).map((w) => ({
            id: w.id, name: w.name, desc: `${w.rarity} · ${Math.round(w.damage * w.pellets)} dmg · ${w.mag} mag`,
            rarity: w.rarity, color: w.color,
          }))
        : BLESSINGS.map((b) => ({ id: b.id, name: b.name, desc: b.desc, rarity: 'blessing', color: b.color }));
    const state: ChoiceState = { kind, items, propId };
    this.choices.set(p.id, state);
    this.pendingChoices.push({ playerId: p.id, kind, items });
    const chest = this.chests.get(propId);
    if (chest) chest.pending = p.id;
  }

  private roomOfProp(propId: number): number | null {
    const prop = this.floor.props.find((p) => p.id === propId);
    if (!prop) return null;
    return this.roomAt(prop.x + prop.w / 2, prop.y + prop.h / 2);
  }

  damagePlayer(p: PlayerEnt, amount: number, x: number, y: number, sourceId: number): void {
    if (!p.alive || p.body.iframe > 0 || this.result) return;
    p.hp = Math.max(0, p.hp - amount);
    p.body.iframe = 0.12;
    this.events.push([EV.Hit, x, y, Math.round(amount), p.id, sourceId]);
    if (p.hp > 0) return;
    p.hp = 0;
    p.alive = false;
    p.downed = true;
    p.bleedAt = this.time + 20;
    p.reviveProgress = 0;
    p.input = null;
    p.reloadSlots = [0, 0];
    p.firing = false;
    p.deaths++;
    this.events.push([EV.Down, p.body.x, p.body.y, p.id, 0, 0]);
    const drop = Math.floor(this.gold * 0.25);
    if (drop > 0) {
      this.gold -= drop;
      for (let i = 0; i < 3; i++) {
        addPickup(this, PICKUP.Gold, p.body.x + (i - 1) * 14, p.body.y + 10, Math.ceil(drop / 3));
      }
    }
    this.checkDefeat();
  }

  private stepRevives(dt: number): void {
    for (const p of this.players) {
      if (!p.downed) continue;
      let rescuer: PlayerEnt | null = null;
      for (const q of this.players) {
        if (!q.alive || !q.interactHeld) continue;
        if (Math.hypot(q.body.x - p.body.x, q.body.y - p.body.y) > 46) continue;
        rescuer = q;
        break;
      }
      if (!rescuer) {
        p.reviveProgress = Math.max(0, p.reviveProgress - dt * 2);
        continue;
      }
      p.reviveProgress += dt;
      if (p.reviveProgress < reviveHold(this.players.length)) continue;
      p.downed = false;
      p.alive = true;
      p.hp = Math.round(p.maxHp * 0.5);
      p.bleedAt = 0;
      p.reviveProgress = 0;
      p.body.iframe = 1.5;
      rescuer.revives++;
      this.events.push([EV.Revive, p.body.x, p.body.y, p.id, rescuer.id, 0]);
    }
  }

  private checkDefeat(): void {
    if (this.result) return;
    if (this.players.every((p) => p.out || p.downed)) this.finish('defeat');
  }

  /**
   * A player whose reconnect window expired leaves the run for good. Without
   * this the party would keep an invulnerable ghost and defeat could never fire.
   */
  playerLeft(p: PlayerEnt): void {
    if (this.result || p.out) return;
    p.out = true;
    p.downed = false;
    p.alive = false;
    p.hp = 0;
    p.reviveProgress = 0;
    p.input = null;
    p.firing = false;
    this.events.push([EV.Down, p.body.x, p.body.y, p.id, 2, 0]);
    this.checkDefeat();
  }

  private finish(result: 'victory' | 'defeat'): void {
    if (this.result) return;
    this.result = result;
    this.lockedRooms.clear();
    this.wantLocked.clear();
    this.collision.setLockedMask(0);
    this.events.push([result === 'victory' ? EV.Victory : EV.Defeat, 0, 0, 0, 0, 0]);
  }

  step(dt: number): void {
    this.time += dt;
    this.tick++;
    if (this.result) return;
    this.applyLocks();

    for (const p of this.players) stepPlayer(this, p, dt);
    this.stepRevives(dt);

    for (const p of this.players) {
      const id = this.roomAt(p.body.x, p.body.y);
      if (id === null) continue;
      this.visited[id] = true;
      if (!this.cleared[id]) activateRoom(this, id);
    }

    this.releaseAbandonedRooms();
    stepWaves(this);
    stepEnemies(this, dt);
    stepBoss(this, dt);
    stepBullets(this, dt);
    stepPickups(this, dt);

    if (this.boss && this.boss.hp <= 0 && this.boss.deadAt > 0 && this.time >= this.boss.deadAt + 2.5) {
      this.finish('victory');
    }
    this.checkDefeat();
  }

  /**
   * A door can seal while a body still overlaps its slab, which shoves the
   * player back out of the room. Nobody left inside means the encounter would
   * be sealed forever, so reopen it and reset the waves.
   */
  private releaseAbandonedRooms(): void {
    for (const room of this.floor.rooms) {
      const run = this.runs[room.id];
      if (!run?.active || this.cleared[room.id] || room.type === 'boss') continue;
      const inside = this.players.some(
        (p) => !p.out && this.roomAt(p.body.x, p.body.y) === room.id,
      );
      if (inside) continue;
      run.active = false;
      run.wave = 0;
      run.spawns.length = 0;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i]!;
        if (this.roomAt(e.x, e.y) === room.id) this.enemies.splice(i, 1);
      }
      this.setRoomLocked(room.id, false);
      this.events.push([EV.Door, room.x * 32, room.y * 32, 0, room.id, 0]);
    }
  }

  entsFor(viewer: PlayerEnt): Ent[] {
    const out: Ent[] = [];
    const near = (x: number, y: number): boolean => Math.hypot(x - viewer.body.x, y - viewer.body.y) < 1700;
    for (const p of this.players) {
      const speed = Math.hypot(p.body.vx, p.body.vy);
      const state = p.out ? 5 : p.downed ? 4 : !p.alive ? 3 : p.body.dashTime > 0 ? 2 : speed > 12 ? 1 : 0;
      let flags = 0;
      if (p.firing) flags |= 1;
      if (p.body.iframe > 0) flags |= 2;
      if (p.reloadSlots[p.activeSlot]! > 0) flags |= 16;
      out.push(makeEnt(p.id, ENT.Player, p.body.x, p.body.y, p.body.vx, p.body.vy, p.aim, p.hp, p.maxHp, state, flags, this.classIndex.get(p.classId) ?? 0));
    }
    for (const b of this.bullets) {
      if (!near(b.x, b.y)) continue;
      out.push(makeEnt(b.id, ENT.Bullet, b.x, b.y, b.vx, b.vy, Math.atan2(b.vy, b.vx), 0, 0, 0, b.hostile ? 1 : 0, b.owner));
    }
    for (const e of this.enemies) {
      if (e.dead || !near(e.x, e.y)) continue;
      let flags = 0;
      if (this.time < e.spawnAt) flags |= 4;
      if (e.burnUntil > this.time) flags |= 8;
      if (e.slowUntil > this.time) flags |= 16;
      out.push(makeEnt(e.id, ENT.Enemy, e.x, e.y, e.vx, e.vy, e.aim, e.hp, e.maxHp, e.state, flags, ['slime', 'turret', 'charger', 'archer', 'bomber', 'shielder', 'summoner'].indexOf(e.type)));
    }
    for (const pickup of this.pickups) {
      if (!near(pickup.x, pickup.y)) continue;
      out.push(makeEnt(pickup.id, ENT.Pickup, pickup.x, pickup.y, 0, 0, 0, pickup.amount, pickup.amount, pickup.kind, 0, 0));
    }
    if (this.boss) {
      const b = this.boss;
      out.push(
        makeEnt(
          b.id, ENT.Boss, b.x, b.y,
          b.state === 1 ? b.slamX : b.vx,
          b.state === 1 ? b.slamY : b.vy,
          b.aim, b.hp, b.maxHp, b.phase,
          b.shieldUntil > this.time ? 1 : 0, b.state,
        ),
      );
    }
    for (const [id, state] of this.bossPillars) {
      const prop = this.floor.props.find((p) => p.id === id);
      if (!prop) continue;
      out.push(makeEnt(100000 + id, ENT.Prop, prop.x, prop.y, 0, 0, 0, state.hp, state.maxHp, state.hp <= 0 ? 1 : 0, 0, id));
    }
    for (const chest of this.chests.values()) {
      const prop = this.floor.props.find((p) => p.id === chest.propId);
      if (!prop) continue;
      out.push(makeEnt(200000 + prop.id, ENT.Prop, prop.x, prop.y, 0, 0, 0, 0, 0, chest.opened ? 1 : 0, 0, prop.id));
    }
    for (const prop of this.floor.props) {
      if (prop.kind !== 'shrine') continue;
      const used = this.shrineUsed.get(prop.id)?.has(viewer.id) ?? false;
      out.push(makeEnt(300000 + prop.id, ENT.Prop, prop.x, prop.y, 0, 0, 0, 0, 0, used ? 1 : 0, 0, prop.id));
    }
    return out;
  }

  youFor(p: PlayerEnt): YouState {
    const slots = p.weaponSlots.map((id, i) => {
      const def = WEAPONS[id] ?? WEAPONS['pistol']!;
      return {
        id,
        ammo: p.ammoSlots[i]!,
        reserve: -1,
        reloading: p.reloadSlots[i]! > 0,
        reloadMs: Math.round(p.reloadSlots[i]! * 1000),
        mag: def.mag,
      };
    });
    return {
      id: p.id,
      hp: Math.round(p.hp),
      maxHp: p.maxHp,
      weapons: [slots[0]!, slots[1]!],
      active: p.activeSlot,
      dashCd: Math.round(p.body.dashCd * 100) / 100,
      dashMax: 1.4,
      alive: p.alive,
      respawnInMs: p.downed ? Math.max(0, Math.round((p.bleedAt - this.time) * 1000)) : 0,
      kills: p.kills,
      deaths: p.deaths,
      downed: p.downed,
      reviveMs: p.downed ? Math.max(0, Math.round((p.bleedAt - this.time) * 1000)) : 0,
      gold: this.gold,
    };
  }

  runFor(p: PlayerEnt): RunState {
    const current = this.roomAt(p.body.x, p.body.y) ?? this.floor.startRoom;
    const room = this.floor.rooms[current] ?? this.floor.rooms[0]!;
    const run = this.runs[current];
    const boss = this.boss;
    return {
      floor: this.floor.floor,
      roomId: room.id,
      roomName: room.name,
      roomType: room.type,
      wave: run?.wave ?? 0,
      waves: run?.waves ?? 0,
      enemiesLeft: pendingInRoom(this, current),
      gold: this.gold,
      doorMask: this.collision.lockedMask,
      cleared: this.cleared[current] ?? false,
      party: this.players.map((q) => ({
        id: q.id,
        hp: Math.round(q.hp),
        maxHp: q.maxHp,
        downed: q.downed,
        out: q.out,
        reviveMs: q.downed ? Math.max(0, Math.round((q.bleedAt - this.time) * 1000)) : 0,
        reviveProgress: q.downed ? Math.min(1, q.reviveProgress / reviveHold(this.players.length)) : 0,
        connected: q.connected,
      })),
      boss: boss && boss.hp > 0 ? { hp: Math.round(boss.hp), maxHp: boss.maxHp, phase: boss.phase, shield: boss.shieldUntil > this.time } : null,
      objective: this.objective(room.id, run),
      result: this.result,
      stats: this.result
        ? this.players.map((q) => ({
            id: q.id,
            name: q.name,
            damage: Math.round(q.damageDealt),
            revives: q.revives,
            kills: q.kills,
            accuracy: q.shotsFired > 0 ? Math.round((q.shotsHit / q.shotsFired) * 100) : 0,
          }))
        : null,
      elapsedMs: Math.round(this.time * 1000),
      visited: this.visited.map((v, i) => (v || this.cleared[i] ? i : -1)).filter((i) => i >= 0),
    };
  }

  private objective(roomId: number, run: RunRun): string {
    if (this.result === 'victory') return 'THE WARDEN FALLS';
    if (this.result === 'defeat') return 'THE DEPTHS CLAIM YOU';
    if (this.boss && this.boss.hp > 0) return 'DEFEAT THE HOLLOW WARDEN';
    if (run?.active) return `CLEAR THE ROOM · WAVE ${Math.max(1, run.wave)}/${Math.max(1, run.waves)}`;
    if (roomId === this.bossRoom) return 'THE WARDEN WAITS';
    return 'FIND THE NEXT DOOR';
  }
}

type RunRun = RoomRun | undefined;
