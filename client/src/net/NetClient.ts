import { isNative } from '../native';
import { loadProfile, saveProfile } from '../profile';
import { normalizeHost } from './address';
import {
  isCode,
  normalizeCode,
  PROTOCOL_VERSION,
  type C2S,
  type ClassId,
  type MatchStart,
  type RoomView,
  type S2C,
} from '@shared';

export type Snapshot = Extract<S2C, { t: 'snap' }>;
export type NetStatus = 'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed' | 'failed';

const RECENT_KEY = 'mk.recent.v1';
const HOST_KEY = 'mk.host.v1';
const RECONNECT_MS = 20_000;

export interface RecentHost {
  code: string;
  /** Remembered `host:port`; empty for browser-hosted rooms and old entries. */
  host: string;
  at: number;
}

export function loadPlayerName(): string {
  return loadProfile().name;
}

export function savePlayerName(name: string): void {
  saveProfile({ name });
}

export function loadHostAddress(): string {
  try {
    return localStorage.getItem(HOST_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveHostAddress(address: string): void {
  try {
    if (address) localStorage.setItem(HOST_KEY, address);
    else localStorage.removeItem(HOST_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * The APK (and any file:// build) has no game server of its own, so it must be
 * told which machine to talk to. A browser served by the server, or by the Vite
 * dev proxy, already has the right origin.
 */
export function needsServerAddress(): boolean {
  return isNative() || !window.location.protocol.startsWith('http');
}

/**
 * Point the socket at another machine, or clear the override so the page origin
 * is used. Persisted so the next launch does not ask again.
 */
export function applyHostAddress(raw: string): string {
  const address = normalizeHost(raw);
  if (address) window.__MK_HOST__ = address;
  else delete window.__MK_HOST__;
  saveHostAddress(address);
  return address;
}

export function recentHosts(): RecentHost[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as unknown;
    if (!Array.isArray(list)) return [];
    const out: RecentHost[] = [];
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const row = item as { code?: unknown; host?: unknown; at?: unknown };
      const code = normalizeCode(typeof row.code === 'string' ? row.code : '');
      if (!isCode(code)) continue;
      out.push({
        code,
        host: normalizeHost(typeof row.host === 'string' ? row.host : ''),
        at: Number(row.at) || 0,
      });
    }
    return out.slice(0, 4);
  } catch {
    return [];
  }
}

/** Where this client is currently connected, for the rejoin list. */
function currentHost(): string {
  const override = window.__MK_HOST__;
  if (override) return normalizeHost(override);
  const saved = loadHostAddress();
  if (saved) return saved;
  return window.location.protocol.startsWith('http') ? window.location.host : '';
}

function rememberHost(code: string, host: string): void {
  try {
    const all = recentHosts();
    const previous = all.find((h) => h.code === code);
    const list = all.filter((h) => h.code !== code);
    list.unshift({ code, host: normalizeHost(host) || previous?.host || '', at: Date.now() });
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 4)));
  } catch {
    /* ignore */
  }
}

export function defaultName(classId: ClassId): string {
  const saved = loadPlayerName();
  if (saved) return saved;
  const suffix = Math.floor(Math.random() * 90) + 10;
  return `${classId[0]!.toUpperCase()}${classId.slice(1)}-${suffix}`;
}

export function wsUrl(): string {
  const override = window.__MK_HOST__;
  if (override) {
    const base = override.includes('://') ? override : `http://${override}`;
    try {
      const u = new URL(base);
      return `${u.protocol === 'https:' ? 'wss:' : 'ws:'}//${u.host}/ws`;
    } catch {
      /* fall through */
    }
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
}

/**
 * WebSocket lifecycle: hello, ping, snapshot buffer and 20 s reconnect with the
 * token issued at welcome. Scenes read `room`, `match` and `lastSnap` directly.
 */
export class NetClient {
  status: NetStatus = 'idle';
  token = '';
  playerId = 0;
  name = '';
  classId: ClassId = 'knight';
  look = 0;
  room: RoomView | null = null;
  match: MatchStart | null = null;
  lastSnap: Snapshot | null = null;
  snaps: Snapshot[] = [];
  rtt = 0;
  offset = 0;
  lastError = '';

  private ws: WebSocket | null = null;
  private listeners = new Set<(msg: S2C) => void>();
  private statusListeners = new Set<(status: NetStatus) => void>();
  private manualClose = false;
  private reconnectDeadline = 0;
  private reconnectTimer: number | null = null;
  private pingTimer: number | null = null;
  private pingSentAt = 0;
  private rttSamples: number[] = [];
  private pending: { resolve: () => void; reject: (err: Error) => void } | null = null;
  private serverOffsetSamples: number[] = [];

  onMessage(fn: (msg: S2C) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  onStatus(fn: (status: NetStatus) => void): () => void {
    this.statusListeners.add(fn);
    fn(this.status);
    return () => this.statusListeners.delete(fn);
  }

  private setStatus(status: NetStatus): void {
    this.status = status;
    for (const fn of this.statusListeners) fn(status);
  }

  connect(name: string, classId: ClassId, look = 0): Promise<void> {
    this.name = name;
    this.classId = classId;
    this.look = look;
    this.manualClose = false;
    this.token = '';
    this.playerId = 0;
    this.room = null;
    this.match = null;
    this.lastSnap = null;
    this.snaps = [];
    this.setStatus('connecting');
    return this.open(false);
  }

  private open(reconnect: boolean): Promise<void> {
    return new Promise((resolve, reject) => {
      let settled = false;
      let handshake = 0;
      const settle = (): void => {
        if (settled) return;
        settled = true;
        window.clearTimeout(handshake);
        resolve();
      };
      const fail = (err: Error): void => {
        if (settled) return;
        settled = true;
        window.clearTimeout(handshake);
        reject(err);
      };
      this.pending = { resolve: settle, reject: fail };
      let ws: WebSocket;
      try {
        ws = new WebSocket(wsUrl());
      } catch (err) {
        fail(err instanceof Error ? err : new Error(String(err)));
        return;
      }
      this.ws = ws;
      // A server that accepts the socket but never answers must not leave the
      // menu spinning forever.
      handshake = window.setTimeout(() => {
        if (settled) return;
        fail(new Error('The host did not answer. Check the address and Wi-Fi.'));
        try {
          ws.close();
        } catch {
          /* already closed */
        }
      }, 8000);
      ws.onopen = () => {
        const hello: C2S = { t: 'hello', v: PROTOCOL_VERSION, name: this.name, classId: this.classId, look: this.look };
        if (reconnect && this.token) hello.token = this.token;
        ws.send(JSON.stringify(hello));
      };
      ws.onmessage = (event) => {
        let msg: S2C;
        try {
          msg = JSON.parse(String(event.data)) as S2C;
        } catch {
          console.warn('[MK] unreadable server frame');
          return;
        }
        this.handle(msg, settle);
      };
      ws.onerror = () => {
        if (this.status === 'connecting') {
          fail(new Error('Could not reach the host. Check the address and Wi-Fi.'));
        }
      };
      ws.onclose = () => {
        this.ws = null;
        this.stopPing();
        if (this.manualClose) {
          this.setStatus('closed');
          return;
        }
        if (this.token && this.room) this.beginReconnect();
        else {
          this.setStatus('closed');
          fail(new Error('The host closed the connection.'));
        }
      };
    });
  }

  private handle(msg: S2C, settle: () => void): void {
    if (msg.t === 'welcome') {
      this.token = msg.token;
      if (msg.playerId > 0) this.playerId = msg.playerId;
      else if (this.status === 'reconnecting') {
        this.lastError = 'The reconnect window closed. Join again with the room code.';
        this.setStatus('failed');
        this.close();
        return;
      }
      this.setStatus('open');
      this.startPing();
      settle();
    } else if (msg.t === 'room') {
      this.room = msg.room;
      if (msg.youId > 0) this.playerId = msg.youId;
      rememberHost(msg.room.code, currentHost());
    } else if (msg.t === 'start') {
      this.match = msg.match;
      this.snaps = [];
      this.lastSnap = null;
    } else if (msg.t === 'snap') {
      this.lastSnap = msg;
      this.snaps.push(msg);
      if (this.snaps.length > 40) this.snaps.shift();
    } else if (msg.t === 'pong') {
      const now = performance.now();
      const sample = Math.max(0, now - this.pingSentAt);
      this.rttSamples.push(sample);
      if (this.rttSamples.length > 8) this.rttSamples.shift();
      const sorted = [...this.rttSamples].sort((a, b) => a - b);
      this.rtt = Math.round(sorted[Math.floor(sorted.length / 2)] ?? sample);
      this.serverOffsetSamples.push(msg.serverTime - Date.now() + sample / 2);
      if (this.serverOffsetSamples.length > 8) this.serverOffsetSamples.shift();
      const off = [...this.serverOffsetSamples].sort((a, b) => a - b);
      this.offset = Math.round(off[Math.floor(off.length / 2)] ?? 0);
    } else if (msg.t === 'err') {
      this.lastError = msg.message;
    }
    for (const fn of this.listeners) fn(msg);
  }

  send(msg: C2S): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    try {
      this.ws.send(JSON.stringify(msg));
      return true;
    } catch {
      return false;
    }
  }

  private startPing(): void {
    this.stopPing();
    const tick = (): void => {
      if (this.ws?.readyState !== WebSocket.OPEN) return;
      this.pingSentAt = performance.now();
      this.send({ t: 'ping', ts: Date.now() });
      this.pingTimer = window.setTimeout(tick, 1000);
    };
    this.pingTimer = window.setTimeout(tick, 400);
  }

  private stopPing(): void {
    if (this.pingTimer !== null) window.clearTimeout(this.pingTimer);
    this.pingTimer = null;
  }

  private beginReconnect(): void {
    this.setStatus('reconnecting');
    this.reconnectDeadline = Date.now() + RECONNECT_MS;
    const attempt = (): void => {
      if (this.manualClose) return;
      if (Date.now() > this.reconnectDeadline) {
        this.lastError = 'Lost the host and could not reconnect in 20 s.';
        this.setStatus('failed');
        return;
      }
      this.open(true).catch(() => {
        this.reconnectTimer = window.setTimeout(attempt, 1000);
      });
    };
    this.reconnectTimer = window.setTimeout(attempt, 500);
  }

  leave(): void {
    this.send({ t: 'leave' });
    this.close();
  }

  close(): void {
    this.manualClose = true;
    if (this.reconnectTimer !== null) window.clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    this.stopPing();
    try {
      this.ws?.close(1000, 'client leave');
    } catch {
      /* ignore */
    }
    this.ws = null;
    this.setStatus('closed');
  }
}
