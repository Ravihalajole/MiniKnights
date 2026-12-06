import {
  ARENA_IDS,
  DT,
  RECONNECT_WINDOW_MS,
  buildArena,
  buildDungeon,
  errorText,
  isArenaId,
  makeBody,
  skillStats,
  validateDungeon,
  validateMap,
  type C2S,
  type DiscoveryRoom,
  type LobbyPlayer,
  type MatchStart,
  type MapDef,
  type Mode,
  type RoomView,
  type S2C,
} from '@shared';
import { config } from '../config';
import type { Connection } from '../net/connection';
import { logger } from '../util/logger';
import { serverMs } from '../util/clock';
import { ArenaMatch } from './arena/arenaMatch';
import { CoopMatch } from './coop/coopmatch';
import type { GameMatch } from './gamematch';
import type { PlayerEnt } from './state';

export type RoomState = 'lobby' | 'playing' | 'disposing';

export interface RoomHooks {
  onEmpty: (room: Room) => void;
  onPlayerRemoved: (room: Room, player: PlayerEnt) => void;
}

export class Room {
  readonly code: string;
  readonly mode: Mode;
  readonly createdAt = Date.now();
  readonly players = new Map<number, PlayerEnt>();
  hostId = 0;
  state: RoomState = 'lobby';
  match: GameMatch | null = null;
  matchStart: MatchStart | null = null;
  tickCount = 0;

  private map: MapDef = buildArena('foundry');
  private mapId = 'foundry';
  private readonly hooks: RoomHooks;
  private readonly votes = new Map<number, string>();
  private endSent = false;
  private running = false;
  private loopHandle: NodeJS.Timeout | null = null;
  private acc = 0;
  private last = 0;
  private readonly snapEvery: number;
  private snapBytes = 0;
  private tickTotal = 0;
  private tickMax = 0;
  private tickN = 0;
  private snapTotal = 0;
  private snapN = 0;
  private drops = 0;
  lastTelemetry = { tickMs: 0, tickMax: 0, snapBytes: 0, drops: 0 };
  private removalTimers = new Map<number, NodeJS.Timeout>();

  constructor(
    code: string,
    mode: Mode,
    host: { conn: Connection; name: string; look: number; skill: number; token: string },
    hooks: RoomHooks,
  ) {
    this.code = code;
    this.mode = mode;
    this.hooks = hooks;
    // PvP is a fast shooter: send every tick (30 Hz) so remote bodies and hit
    // events are half as old. Co-op keeps 15 Hz for the larger entity count.
    this.snapEvery = mode === 'pvp' ? 1 : 2;
    if (mode === 'coop') this.mapId = 'dungeon';
    else {
      const check = validateMap(this.map);
      if (!check.ok) logger.error('map-invalid', { room: code, errors: check.errors.join(' | ') });
    }
    const player = this.createPlayer(host.conn, host.name, host.look, host.skill);
    player.token = host.token;
    this.players.set(player.id, player);
    this.hostId = player.id;
    // The host always owns the arena pick; start with a sensible default.
    if (mode === 'pvp') this.votes.set(player.id, 'foundry');
  }

  private createPlayer(conn: Connection, name: string, look: number, skill: number): PlayerEnt {
    let id = 1;
    while (this.players.has(id)) id++;
    const stats = skillStats(skill);
    return {
      id,
      token: '',
      name,
      look,
      skill,
      ready: false,
      connected: true,
      ping: 0,
      lagMs: 0,
      slot: id - 1,
      conn,
      body: makeBody(0, 0),
      aim: 0,
      hp: stats.maxHp,
      maxHp: stats.maxHp,
      alive: true,
      respawnAt: 0,
      respawns: 0,
      kills: 0,
      deaths: 0,
      ammo: 12,
      reloadTimer: 0,
      fireCd: 0,
      firing: false,
      lastSeq: 0,
      ackSeq: 0,
      lastInputAt: 0,
      input: null,
      inputQueue: [],
      downed: false,
      out: false,
      bleedAt: 0,
      reviveProgress: 0,
      interactHeld: false,
      weaponSlots: ['pistol', 'pistol'],
      activeSlot: 0,
      ammoSlots: [12, 12],
      reloadSlots: [0, 0],
      blessings: [],
      damageDealt: 0,
      shotsFired: 0,
      shotsHit: 0,
      revives: 0,
      goldGained: 0,
    };
  }

  addPlayer(conn: Connection, name: string, token: string, look: number, skill: number): { player?: PlayerEnt; error?: string } {
    if (this.state !== 'lobby') return { error: 'IN_PROGRESS' };
    const player = this.createPlayer(conn, name, look, skill);
    player.token = token;
    this.players.set(player.id, player);
    logger.info('room-join', { room: this.code, player: player.id, name });
    this.broadcastRoom();
    return { player };
  }

  /** Re-bind a socket to an existing disconnected slot. */
  rebind(token: string, conn: Connection): PlayerEnt | null {
    for (const p of this.players.values()) {
      if (p.token !== token) continue;
      const timer = this.removalTimers.get(p.id);
      if (timer) clearTimeout(timer);
      this.removalTimers.delete(p.id);
      p.conn = conn;
      p.connected = true;
      if (this.state === 'playing') this.match?.playerBack?.(p);
      logger.info('room-reconnect', { room: this.code, player: p.id });
      this.broadcastRoom();
      return p;
    }
    return null;
  }

  syncTo(p: PlayerEnt): void {
    this.send(p, { t: 'room', room: this.roomView(), youId: p.id });
    if (this.state === 'playing' && this.match && this.matchStart) {
      this.send(p, { t: 'start', match: this.matchStart });
      this.sendSnapshot(p);
    }
  }

  handle(p: PlayerEnt, msg: C2S): void {
    switch (msg.t) {
      case 'profile': {
        if (this.state !== 'lobby') return this.err(p, 'IN_PROGRESS');
        if (msg.name !== undefined) p.name = msg.name;
        if (msg.look !== undefined) p.look = msg.look;
        if (msg.skill !== undefined) {
          p.skill = msg.skill;
          const stats = skillStats(p.skill);
          p.maxHp = stats.maxHp;
          p.hp = Math.min(p.hp, p.maxHp);
        }
        this.broadcastRoom();
        return;
      }
      case 'ready': {
        if (this.state !== 'lobby') return this.err(p, 'IN_PROGRESS');
        p.ready = msg.ready;
        this.broadcastRoom();
        return;
      }
      case 'start':
        return this.startMatch(p);
      case 'kick': {
        if (p.id !== this.hostId) return this.err(p, 'NOT_HOST');
        if (this.state !== 'lobby') return this.err(p, 'IN_PROGRESS');
        if (msg.playerId === p.id) return;
        const target = this.players.get(msg.playerId);
        if (!target) return;
        target.conn?.send({ t: 'kick', reason: 'The host removed you from the room.' });
        this.removePlayer(target.id, 'kicked');
        return;
      }
      case 'input': {
        if (this.state !== 'playing' || !this.match) return;
        this.match.queueInput(p, msg);
        return;
      }
      case 'swap':
        if (this.match && 'choose' in this.match) this.swapPlayer(p, msg.slot);
        return;
      case 'choose':
        this.match?.choose?.(p, msg.index);
        return;
      case 'vote': {
        if (this.state !== 'lobby' || this.mode !== 'pvp') return this.err(p, 'IN_PROGRESS');
        if (!isArenaId(msg.arenaId)) return;
        this.votes.set(p.id, msg.arenaId);
        this.broadcastRoom();
        return;
      }
      case 'rematch':
        this.rematch(p);
        return;
      case 'ping':
        this.send(p, { t: 'pong', ts: msg.ts, serverTime: serverMs() });
        return;
      case 'leave':
        this.removePlayer(p.id, 'left');
        return;
      default:
        return;
    }
  }

  private startMatch(p: PlayerEnt): void {
    if (p.id !== this.hostId) return this.err(p, 'NOT_HOST');
    if (this.state !== 'lobby') return this.err(p, 'IN_PROGRESS');
    const list = [...this.players.values()];
    if (this.mode !== 'coop' && list.length < 2) return this.err(p, 'NOT_ENOUGH');
    if (list.some((x) => x.connected && !x.ready)) return this.err(p, 'NOT_READY');

    list.sort((a, b) => a.id - b.id);
    list.forEach((x, i) => {
      x.slot = i;
      x.ready = false;
      // Every match starts from a fresh command sequence: the client builds a
      // new scene and counts from 1 again. Keeping the previous match's
      // high-water mark would make the client treat every new command as
      // already acknowledged, which silently turns prediction off (the body
      // then snaps to the server position every snapshot) for the whole match.
      x.ackSeq = 0;
      x.lastSeq = 0;
      x.input = null;
      x.inputQueue = [];
    });
    const seed = config.seed ?? ((Date.now() ^ (this.code.charCodeAt(0) * 7919)) >>> 0);
    if (this.mode === 'coop') {
      const floor = buildDungeon(seed, 1);
      const check = validateDungeon(floor);
      if (!check.ok) {
        logger.error('dungeon-invalid', { room: this.code, errors: check.errors.slice(0, 4).join(' | ') });
        return this.err(p, 'INTERNAL');
      }
      this.map = floor;
      this.mapId = floor.id;
      this.match = new CoopMatch(floor, list, seed, this.tickCount);
    } else {
      const arenaId = this.chosenArena();
      this.map = buildArena(arenaId);
      const check = validateMap(this.map);
      if (!check.ok) {
        logger.error('arena-invalid', { room: this.code, arena: arenaId, errors: check.errors.join(' | ') });
        return this.err(p, 'INTERNAL');
      }
      this.mapId = arenaId;
      this.match = new ArenaMatch(this.map, list, seed, this.tickCount, arenaId);
    }
    this.endSent = false;
    this.matchStart = this.match.start();
    this.state = 'playing';
    this.tickCount = 0;
    this.broadcast({ t: 'start', match: this.matchStart });
    this.broadcastRoom();
    logger.info('match-start', { room: this.code, players: list.length });
    this.startLoop();
  }

  private chosenArena(): string {
    // The host's pick is authoritative; guest votes are only suggestions.
    const hostPick = this.votes.get(this.hostId);
    if (hostPick && isArenaId(hostPick)) return hostPick;
    const counts = new Map<string, number>();
    for (const id of this.votes.values()) counts.set(id, (counts.get(id) ?? 0) + 1);
    let best = '';
    let bestN = 0;
    let tie = false;
    for (const id of ARENA_IDS) {
      const n = counts.get(id) ?? 0;
      if (n > bestN) {
        best = id;
        bestN = n;
        tie = false;
      } else if (n === bestN && n > 0) {
        tie = true;
      }
    }
    if (best && !tie) return best;
    // No votes or a tie: random fallback.
    return ARENA_IDS[Math.floor(Math.random() * ARENA_IDS.length)]!;
  }

  private startLoop(): void {
    if (this.running) return;
    this.running = true;
    this.acc = 0;
    this.last = performance.now();
    const frame = (): void => {
      if (!this.running || this.state !== 'playing') return;
      const now = performance.now();
      this.acc += Math.min(now - this.last, 250);
      this.last = now;
      let steps = 0;
      while (this.acc >= DT * 1000 && steps < 5) {
        this.tick();
        this.acc -= DT * 1000;
        steps++;
      }
      if (steps === 5) this.acc = 0;
      // Sleep until the next fixed step instead of waking every millisecond.
      // This keeps the phone host at 30 Hz instead of a busy 1 kHz loop.
      const wait = Math.max(1, DT * 1000 - this.acc);
      this.loopHandle = setTimeout(frame, wait);
    };
    this.loopHandle = setTimeout(frame, 1);
  }

  private tick(): void {
    const match = this.match;
    if (!match) return;
    const t0 = performance.now();
    match.step(DT);
    this.tickCount++;

    if (match.finished && !this.endSent) {
      this.endSent = true;
      const first = [...this.players.values()][0];
      const pvp = first ? match.pvpFor?.(first) ?? null : null;
      const winnerId = pvp?.winnerId ?? null;
      this.broadcast({
        t: 'matchEnd',
        winnerId,
        stats: [...this.players.values()].map((q) => ({
          id: q.id,
          name: q.name,
          kills: q.kills,
          deaths: q.deaths,
        })),
      });
      this.broadcastRoom();
    }

    if (match.tick % this.snapEvery === 0) {
      for (const p of this.players.values()) {
        if (p.connected && p.conn) this.sendSnapshot(p);
      }
      match.clearEvents();
      const choices = match.takeChoices?.() ?? [];
      for (const c of choices) {
        const player = this.players.get(c.playerId);
        if (player) this.send(player, { t: 'choices', kind: c.kind, items: c.items });
      }
    }

    const ms = performance.now() - t0;
    this.tickTotal += ms;
    this.tickMax = Math.max(this.tickMax, ms);
    this.tickN++;
    if (ms > 8) this.drops++;

    if (this.tickCount % 30 === 0) {
      const tickMs = this.tickTotal / Math.max(1, this.tickN);
      const snapBytes = this.snapTotal / Math.max(1, this.snapN);
      this.lastTelemetry = { tickMs, tickMax: this.tickMax, snapBytes, drops: this.drops };
      logger.info('room-telemetry', {
        room: this.code,
        tick: match.tick,
        players: this.players.size,
        tickMs: tickMs.toFixed(2),
        tickMax: this.tickMax.toFixed(2),
        snapBytes: Math.round(snapBytes),
        drops: this.drops,
        bullets: match.bulletCount,
      });
      this.tickTotal = 0;
      this.tickMax = 0;
      this.tickN = 0;
      this.snapTotal = 0;
      this.snapN = 0;
      this.drops = 0;
    }
  }

  private sendSnapshot(p: PlayerEnt): void {
    const match = this.match;
    if (!match) return;
    const snap: S2C = {
      t: 'snap',
      tick: match.tick,
      ack: p.ackSeq,
      time: serverMs(),
      you: match.youFor(p),
      ents: match.entsFor(p),
      ev: match.events.slice(0, 40),
      run: match.runFor(p) ?? undefined,
      pvp: match.pvpFor?.(p) ?? undefined,
    };
    const text = JSON.stringify(snap);
    this.snapBytes = text.length;
    this.snapTotal += this.snapBytes;
    this.snapN++;
    // The frame is already serialised; skip Connection.send's second pass.
    if (p.conn) {
      if (p.conn.sendText) p.conn.sendText(text);
      else p.conn.send(snap);
    }
  }

  roomView(): RoomView {
    const players: LobbyPlayer[] = [...this.players.values()]
      .sort((a, b) => a.slot - b.slot || a.id - b.id)
      .map((p) => ({
        id: p.id,
        name: p.name,
        look: p.look,
        skill: p.skill,
        ready: p.ready,
        connected: p.connected,
        ping: p.ping,
        slot: p.slot,
        host: p.id === this.hostId,
      }));
    return {
      code: this.code,
      mode: this.mode,
      hostId: this.hostId,
      state: this.state === 'disposing' ? 'results' : this.state,
      mapId: this.mapId,
      players,
      hostArenaId: this.mode === 'pvp' ? this.votes.get(this.hostId) : undefined,
      arenaId: this.mode === 'pvp' ? this.mapId : undefined,
      votes: this.mode === 'pvp' ? [...this.votes.entries()].map(([playerId, arenaId]) => ({ playerId, arenaId })) : undefined,
    };
  }

  broadcastRoom(): void {
    const room = this.roomView();
    for (const p of this.players.values()) {
      if (p.connected) this.send(p, { t: 'room', room, youId: p.id });
    }
  }

  broadcast(msg: S2C): void {
    for (const p of this.players.values()) {
      if (p.connected) this.send(p, msg);
    }
  }

  private send(p: PlayerEnt, msg: S2C): void {
    p.conn?.send(msg);
  }

  private err(p: PlayerEnt, code: string): void {
    p.conn?.sendError(code, errorText(code));
  }

  private swapPlayer(p: PlayerEnt, slot: 0 | 1): void {
    if (this.state !== 'playing' || !this.match) return;
    p.activeSlot = slot;
  }

  private rematch(p: PlayerEnt): void {
    if (p.id !== this.hostId) return this.err(p, 'NOT_HOST');
    if (!this.match?.finished) return;
    this.match = null;
    this.matchStart = null;
    this.state = 'lobby';
    this.endSent = false;
    this.running = false;
    if (this.loopHandle) clearTimeout(this.loopHandle);
    this.loopHandle = null;
    for (const q of this.players.values()) {
      q.ready = false;
      q.hp = skillStats(q.skill).maxHp;
      q.maxHp = q.hp;
      q.alive = true;
      q.downed = false;
      q.out = false;
      q.bleedAt = 0;
      q.reviveProgress = 0;
    }
    this.broadcastRoom();
    this.broadcast({ t: 'matchEnd', winnerId: null, stats: [] });
  }

  onDisconnect(p: PlayerEnt, conn: Connection): void {
    if (!this.players.has(p.id)) return;
    if (p.conn && p.conn !== conn) return;
    p.connected = false;
    p.conn = null;
    p.input = null;
    if (this.state === 'playing' && this.mode === 'pvp') this.match?.playerLeft?.(p);
    logger.info('room-disconnect', { room: this.code, player: p.id });
    this.broadcastRoom();
    if (this.players.size <= 1) {
      this.scheduleEmptyCheck();
      return;
    }
    const timer = setTimeout(() => {
      const current = this.players.get(p.id);
      if (current && !current.connected) this.removePlayer(p.id, 'reconnect-timeout');
    }, RECONNECT_WINDOW_MS);
    this.removalTimers.set(p.id, timer);
  }

  private scheduleEmptyCheck(): void {
    setTimeout(() => {
      const anyConnected = [...this.players.values()].some((p) => p.connected);
      if (!anyConnected) this.dispose();
    }, RECONNECT_WINDOW_MS);
  }

  removePlayer(id: number, reason: string): void {
    const p = this.players.get(id);
    if (!p) return;
    const timer = this.removalTimers.get(id);
    if (timer) clearTimeout(timer);
    this.removalTimers.delete(id);
    this.players.delete(id);
    this.votes.delete(id);
    if (this.state === 'playing') this.match?.playerLeft?.(p);
    this.hooks.onPlayerRemoved(this, p);
    logger.info('room-leave', { room: this.code, player: id, reason });

    if (this.players.size === 0) {
      this.dispose();
      return;
    }
    if (this.hostId === id) {
      const next = [...this.players.values()].find((x) => x.connected) ?? [...this.players.values()][0];
      if (next) {
        this.hostId = next.id;
        if (this.mode === 'pvp' && !this.votes.has(this.hostId)) this.votes.set(this.hostId, 'foundry');
      }
    }
    this.broadcastRoom();
  }

  dispose(): void {
    if (this.state === 'disposing') return;
    this.state = 'disposing';
    this.running = false;
    if (this.loopHandle) clearTimeout(this.loopHandle);
    for (const timer of this.removalTimers.values()) clearTimeout(timer);
    this.removalTimers.clear();
    this.hooks.onEmpty(this);
    logger.info('room-disposed', { room: this.code });
  }

  get playerCount(): number {
    return this.players.size;
  }

  /** What LAN discovery advertises while this room can still accept players. */
  discoveryView(): DiscoveryRoom | null {
    if (this.state !== 'lobby') return null;
    return {
      code: this.code,
      mode: this.mode,
      players: this.playerCount,
      hostName: this.players.get(this.hostId)?.name ?? '',
    };
  }
}

