import WebSocket from 'ws';
import {
  ENT,
  TILE_SIZE,
  buildDungeon,
  type ClassId,
  type DungeonFloor,
  type Ent,
  type Ev,
  type MatchStart,
  type RunState,
  type YouState,
} from '../shared/src/index.ts';
import { Brain } from './botbrain.ts';

type Msg = { t: string; [key: string]: any };
export interface SnapMsg extends Msg {
  tick: number;
  you: YouState;
  ents: Ent[];
  ev: Ev[];
  run?: RunState;
}

/** One client's view of a tick, used by the soak desync checker. */
export interface TickView {
  roomId: number;
  wave: number;
  waves: number;
  cleared: boolean;
  doorMask: number;
  bossPhase: number;
  bossHp: number;
  shield: boolean;
  result: string | null;
  visited: string;
  party: string;
  gold: number;
  weapons: string;
  /** Enemies, the boss and bullets inside the viewer's current room. */
  foes: string;
  ev: Ev[];
  evKey: string;
}

export const weaponsOf = (you: YouState): string => you.weapons.map((w) => w.id).join(',');

/** Delivers queued text in order; a slow head blocks the rest like TCP does. */
class DelayQueue {
  private items: { at: number; text: string }[] = [];
  private timer: NodeJS.Timeout | null = null;
  constructor(private readonly deliver: (text: string) => void) {}

  push(text: string, delayMs: number): void {
    this.items.push({ at: Date.now() + Math.max(0, delayMs), text });
    this.pump();
  }

  private pump(): void {
    if (this.timer || this.items.length === 0) return;
    const wait = Math.max(0, this.items[0]!.at - Date.now());
    this.timer = setTimeout(() => {
      this.timer = null;
      const now = Date.now();
      while (this.items.length > 0 && this.items[0]!.at <= now) this.deliver(this.items.shift()!.text);
      this.pump();
    }, wait);
  }

  clear(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.items = [];
  }
}

const CLASSES: ClassId[] = ['knight', 'wizard', 'rogue', 'engineer'];

/**
 * A headless co-op player: connects to the real server, records every snapshot
 * for the desync checker, and hands decision making to {@link Brain}.
 * Network delay and loss are simulated on the socket.
 */
export class Bot {
  readonly index: number;
  readonly name: string;
  readonly classId: ClassId;
  id = 0;
  code = '';
  roomState = '';
  snaps = 0;
  errors = 0;
  gaps: number[] = [];
  lastSnap: SnapMsg | null = null;
  history = new Map<number, TickView>();
  floor: DungeonFloor | null = null;
  private ws: WebSocket;
  private inbox: Msg[] = [];
  private waiters: { pred: (m: Msg) => boolean; resolve: (m: Msg) => void }[] = [];
  private inbound: DelayQueue;
  private outbound: DelayQueue;
  private lastSnapAt = 0;
  private readonly rttHalf: number;
  private readonly brain: Brain;

  constructor(
    index: number,
    url: string,
    rtt: number,
    loss: number,
    private readonly verbose: boolean,
  ) {
    this.index = index;
    this.name = `Soak${index + 1}`;
    this.classId = CLASSES[index % CLASSES.length]!;
    this.rttHalf = rtt / 2;
    this.inbound = new DelayQueue((text) => this.handle(text));
    this.outbound = new DelayQueue((text) => this.rawSend(text));
    this.brain = new Brain(this);
    this.ws = new WebSocket(url);
    this.ws.on('message', (data) => {
      const extra = Math.random() * 100 < loss ? 90 : 0;
      this.inbound.push(String(data), rtt / 2 + extra + Math.random() * 15);
    });
    this.ws.on('error', () => {
      this.errors++;
    });
  }

  open(): Promise<void> {
    if (this.ws.readyState === WebSocket.OPEN) return Promise.resolve();
    if (this.ws.readyState === WebSocket.CLOSING || this.ws.readyState === WebSocket.CLOSED) {
      return Promise.reject(new Error(`${this.name}: socket closed before it opened`));
    }
    return new Promise((resolve, reject) => {
      this.ws.on('open', resolve);
      this.ws.on('error', reject);
    });
  }

  private rawSend(text: string): void {
    if (this.ws.readyState === WebSocket.OPEN) this.ws.send(text);
  }

  send(msg: unknown): void {
    this.outbound.push(JSON.stringify(msg), this.rttHalf);
  }

  private handle(text: string): void {
    let msg: Msg;
    try {
      msg = JSON.parse(text) as Msg;
    } catch {
      this.errors++;
      return;
    }
    if (msg.t === 'err') {
      this.errors++;
      if (this.verbose) console.warn(`[${this.name}] err`, msg['code'], msg['message']);
    }
    if (msg.t === 'room') {
      const room = msg['room'] as { code: string; state: string };
      this.code = room.code;
      this.roomState = room.state;
      if (msg['youId']) this.id = Number(msg['youId']);
    }
    if (msg.t === 'start') {
      const match = msg['match'] as MatchStart;
      this.floor = buildDungeon(match.seed >>> 0, match.floor ?? 1);
      this.lastSnap = null;
      this.history.clear();
      this.brain.reset();
    }
    if (msg.t === 'snap') this.onSnap(msg as SnapMsg);
    if (msg.t === 'choices') {
      const items = msg['items'] as { id: string }[];
      const pick = items[0]?.id ?? '';
      if (this.verbose) console.log(`[${this.name}] choice ${msg['kind']} -> ${pick}`);
      setTimeout(() => this.send({ t: 'choose', index: 0 }), 120);
    }
    this.inbox.push(msg);
    for (const w of [...this.waiters]) {
      if (!w.pred(msg)) continue;
      this.waiters.splice(this.waiters.indexOf(w), 1);
      w.resolve(msg);
    }
  }

  private onSnap(msg: SnapMsg): void {
    const now = Date.now();
    if (this.lastSnapAt > 0) {
      this.gaps.push(now - this.lastSnapAt);
      if (this.gaps.length > 2000) this.gaps.shift();
    }
    this.lastSnapAt = now;
    this.snaps++;
    this.lastSnap = msg;
    const run = msg.run;
    const boss = run?.boss ?? null;
    const room = this.floor?.rooms[run?.roomId ?? -1];
    const inRoom = (x: number, y: number): boolean =>
      !room ||
      (x >= room.x * TILE_SIZE &&
        x < (room.x + room.w) * TILE_SIZE &&
        y >= room.y * TILE_SIZE &&
        y < (room.y + room.h) * TILE_SIZE);
    const foes = msg.ents
      .filter((e) => (e[1] === ENT.Enemy || e[1] === ENT.Boss || e[1] === ENT.Bullet) && inRoom(e[2]!, e[3]!))
      .map((e) => `${e[0]}:${e[1]}:${e[2]}:${e[3]}:${e[7]}:${e[9]}`)
      .join('|');
    this.history.set(msg.tick, {
      roomId: run?.roomId ?? -1,
      wave: run?.wave ?? 0,
      waves: run?.waves ?? 0,
      cleared: run?.cleared ?? false,
      doorMask: run?.doorMask ?? 0,
      bossPhase: boss?.phase ?? 0,
      bossHp: boss?.hp ?? 0,
      shield: boss?.shield ?? false,
      result: run?.result ?? null,
      visited: (run?.visited ?? []).join(','),
      gold: run?.gold ?? 0,
      party: (run?.party ?? [])
        .map((p) => `${p.id}:${p.hp}:${p.downed ? 1 : 0}:${p.out ? 1 : 0}`)
        .join('|'),
      weapons: weaponsOf(msg.you),
      foes,
      ev: msg.ev,
      evKey: JSON.stringify(msg.ev),
    });
    if (this.history.size > 1200) {
      const first = this.history.keys().next().value;
      if (first !== undefined) this.history.delete(first);
    }
  }

  wait(pred: (m: Msg) => boolean, ms = 8000): Promise<Msg> {
    const found = this.inbox.find(pred);
    if (found) return Promise.resolve(found);
    return new Promise((resolve, reject) => {
      const w = { pred, resolve };
      this.waiters.push(w);
      setTimeout(() => {
        const i = this.waiters.indexOf(w);
        if (i >= 0) this.waiters.splice(i, 1);
        reject(new Error(`${this.name} timed out waiting for ${ms} ms`));
      }, ms);
    });
  }

  /** Drops stale lobby/start messages before a new run. */
  clearInbox(): void {
    this.inbox.length = 0;
  }

  close(): void {
    this.inbound.clear();
    this.outbound.clear();
    try {
      this.ws.close(1000, 'done');
    } catch {
      /* already closed */
    }
  }

  /** One AI frame, delegated to the brain. */
  tick(): void {
    this.brain.tick();
  }
}
