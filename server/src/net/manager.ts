import { randomBytes } from 'node:crypto';
import {
  CODE_ALPHABET,
  CODE_LENGTH,
  DEFAULT_LOOK_ID,
  PROTOCOL_VERSION,
  errorText,
  isCode,
  parseClientMessage,
  type C2S,
  type DiscoveryRoom,
} from '@shared';
import { config } from '../config';
import { logger } from '../util/logger';
import { serverMs } from '../util/clock';
import { Connection } from './connection';
import { Room } from '../room/room';
import type { PlayerEnt } from '../room/state';

interface Session {
  hello: { name: string; look: number; skill: number } | null;
  room: Room | null;
  player: PlayerEnt | null;
  token: string | null;
}

interface TokenRecord {
  code: string;
  playerId: number;
  expires: number;
}

function newToken(): string {
  return randomBytes(16).toString('hex');
}

export class Manager {
  readonly rooms = new Map<string, Room>();
  private readonly sessions = new Map<Connection, Session>();
  private readonly tokens = new Map<string, TokenRecord>();
  private readonly connections = new Set<Connection>();
  private sweeper: NodeJS.Timeout | null = null;

  constructor() {
    this.sweeper = setInterval(() => this.sweep(), 5000);
  }

  attach(conn: Connection): void {
    this.connections.add(conn);
    this.sessions.set(conn, { hello: null, room: null, player: null, token: null });
    conn.onMessage = (c, text) => this.onText(c, text);
    conn.onClose = (c) => this.onClose(c);
  }

  private onText(conn: Connection, text: string): void {
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      conn.sendError('BAD_JSON', errorText('BAD_JSON'));
      conn.strike('bad-json');
      return;
    }
    const parsed = parseClientMessage(raw);
    if (!parsed.ok) {
      conn.sendError(parsed.code, parsed.message);
      if (parsed.strike) conn.strike(parsed.code);
      return;
    }
    const session = this.sessions.get(conn);
    if (!session) return;
    this.route(conn, session, parsed.msg);
  }

  private route(conn: Connection, session: Session, msg: C2S): void {
    if (msg.t === 'hello') {
      this.onHello(conn, session, msg);
      return;
    }
    if (msg.t === 'ping') {
      conn.send({ t: 'pong', ts: msg.ts, serverTime: serverMs() });
      return;
    }
    if (!session.hello) {
      conn.sendError('BAD_FIELD', 'Send hello before any other message.');
      return;
    }
    if (msg.t === 'create') {
      this.onCreate(conn, session, msg);
      return;
    }
    if (msg.t === 'join') {
      this.onJoin(conn, session, msg.code);
      return;
    }
    if (!session.room || !session.player) {
      conn.sendError('NOT_IN_ROOM', errorText('NOT_IN_ROOM'));
      return;
    }
    if (session.player.conn !== conn) return;
    session.room.handle(session.player, msg);
  }

  private onHello(conn: Connection, session: Session, msg: Extract<C2S, { t: 'hello' }>): void {
    if (session.room) return;
    if (msg.token) {
      const record = this.tokens.get(msg.token);
      if (record && record.expires > Date.now()) {
        const room = this.rooms.get(record.code);
        const player = room?.rebind(msg.token, conn);
        if (room && player) {
          session.hello = { name: player.name, look: player.look, skill: player.skill };
          session.room = room;
          session.player = player;
          session.token = msg.token;
          record.expires = Date.now() + config.reconnectWindowMs;
          conn.send({
            t: 'welcome',
            v: PROTOCOL_VERSION,
            playerId: player.id,
            token: msg.token,
            tickRate: config.tickRate,
            snapRate: config.snapRate,
            serverTime: serverMs(),
            name: player.name,
          });
          room.syncTo(player);
          return;
        }
      }
      conn.sendError('RECONNECT_EXPIRED', errorText('RECONNECT_EXPIRED'));
    }

    const token = newToken();
    session.hello = { name: msg.name, look: msg.look ?? DEFAULT_LOOK_ID, skill: msg.skill ?? 0 };
    session.token = token;
    conn.send({
      t: 'welcome',
      v: PROTOCOL_VERSION,
      playerId: 0,
      token,
      tickRate: config.tickRate,
      snapRate: config.snapRate,
      serverTime: serverMs(),
      name: msg.name,
    });
    logger.info('hello', { conn: conn.id, name: msg.name, skill: msg.skill ?? 0 });
  }

  private onCreate(conn: Connection, session: Session, msg: Extract<C2S, { t: 'create' }>): void {
    if (session.room) {
      conn.sendError('IN_PROGRESS', 'You are already in a room.');
      return;
    }
    if (this.rooms.size >= config.maxRooms) {
      conn.sendError('ROOM_FULL', 'The server is hosting too many rooms.');
      return;
    }
    const hello = session.hello;
    if (!hello || !session.token) {
      conn.sendError('BAD_FIELD', 'Send hello first.');
      return;
    }
    const code = this.makeCode();
    const token = session.token;
    const room = new Room(code, msg.mode, {
      conn,
      name: hello.name,
      look: hello.look,
      skill: hello.skill,
      token,
    }, {
      onEmpty: (r) => {
        this.rooms.delete(r.code);
        logger.info('room-removed', { room: r.code, rooms: this.rooms.size });
      },
      onPlayerRemoved: (r, p) => {
        this.tokens.delete(p.token);
      },
    });
    this.rooms.set(code, room);
    const player = room.players.get(1) ?? null;
    if (!player) {
      conn.sendError('INTERNAL', errorText('INTERNAL'));
      room.dispose();
      return;
    }
    session.room = room;
    session.player = player;
    this.tokens.set(token, { code, playerId: player.id, expires: Date.now() + config.reconnectWindowMs });
    logger.info('room-create', { room: code, mode: msg.mode, rooms: this.rooms.size });
    room.syncTo(player);
    room.broadcastRoom();
  }

  private onJoin(conn: Connection, session: Session, code: string): void {
    if (session.room) {
      conn.sendError('IN_PROGRESS', 'You are already in a room.');
      return;
    }
    const hello = session.hello;
    const token = session.token;
    if (!hello || !token) {
      conn.sendError('BAD_FIELD', 'Send hello first.');
      return;
    }
    if (!isCode(code)) {
      conn.sendError('NO_ROOM', errorText('NO_ROOM'));
      return;
    }
    const room = this.rooms.get(code);
    if (!room) {
      conn.sendError('NO_ROOM', errorText('NO_ROOM'));
      return;
    }
    const result = room.addPlayer(conn, hello.name, token, hello.look, hello.skill);
    if (!result.player) {
      conn.sendError(result.error ?? 'ROOM_FULL', errorText(result.error ?? 'ROOM_FULL'));
      return;
    }
    session.room = room;
    session.player = result.player;
    this.tokens.set(token, {
      code,
      playerId: result.player.id,
      expires: Date.now() + config.reconnectWindowMs,
    });
    room.syncTo(result.player);
    room.broadcastRoom();
  }

  private makeCode(): string {
    for (let attempt = 0; attempt < 200; attempt++) {
      let code = '';
      for (let i = 0; i < CODE_LENGTH; i++) {
        code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    return Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  private onClose(conn: Connection): void {
    const session = this.sessions.get(conn);
    this.sessions.delete(conn);
    this.connections.delete(conn);
    if (!session) return;
    if (session.room && session.player) {
      session.room.onDisconnect(session.player, conn);
      if (session.token) {
        this.tokens.set(session.token, {
          code: session.room.code,
          playerId: session.player.id,
          expires: Date.now() + config.reconnectWindowMs,
        });
      }
    }
  }

  private sweep(): void {
    const now = Date.now();
    for (const [token, record] of this.tokens) {
      if (record.expires < now) this.tokens.delete(token);
    }
    for (const [code, room] of this.rooms) {
      if (room.state === 'disposing' || room.playerCount === 0) this.rooms.delete(code);
    }
  }

  telemetry(): { tickMs: number; tickMax: number; snapBytes: number; drops: number } {
    let tickMs = 0;
    let tickMax = 0;
    let snapBytes = 0;
    let drops = 0;
    for (const room of this.rooms.values()) {
      const t = room.lastTelemetry;
      if (t.tickMs <= 0) continue;
      tickMs = Math.max(tickMs, t.tickMs);
      tickMax = Math.max(tickMax, t.tickMax);
      snapBytes = Math.max(snapBytes, t.snapBytes);
      drops += t.drops;
    }
    return { tickMs, tickMax, snapBytes, drops };
  }

  /** Joinable lobby rooms for the UDP discovery beacon. */
  discoveryRooms(): DiscoveryRoom[] {
    const out: DiscoveryRoom[] = [];
    for (const room of this.rooms.values()) {
      const view = room.discoveryView();
      if (view) out.push(view);
    }
    return out;
  }

  stats(): { rooms: number; players: number } {
    let players = 0;
    for (const room of this.rooms.values()) players += room.playerCount;
    return { rooms: this.rooms.size, players };
  }

  shutdown(): void {
    if (this.sweeper) clearInterval(this.sweeper);
    for (const room of [...this.rooms.values()]) room.dispose();
    for (const conn of [...this.connections]) conn.close(1001, 'Server shutting down.');
    this.rooms.clear();
    this.sessions.clear();
    this.tokens.clear();
    this.connections.clear();
  }

  get connectionCount(): number {
    return this.connections.size;
  }
}

