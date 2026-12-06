import {
  PROTOCOL_VERSION,
  type C2S,
  type MatchStart,
  type RoomView,
  type S2C,
} from '@shared';

export type Snapshot = Extract<S2C, { t: 'snap' }>;
export type NetStatus = 'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed' | 'failed';

const RECONNECT_MS = 20_000;

/**
 * WebSocket URL for this page or for a discovered phone host (`host:port`).
 * Empty means "the server that served this page".
 */
export function wsUrl(server = ''): string {
  if (server) {
    const base = server.includes('://') ? server : `http://${server}`;
    try {
      const u = new URL(base);
      return `${u.protocol === 'https:' ? 'wss:' : 'ws:'}//${u.host}/ws`;
    } catch {
      /* fall through to the page origin */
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
  look = 0;
  skill = 0;
  room: RoomView | null = null;
  match: MatchStart | null = null;
  lastSnap: Snapshot | null = null;
  snaps: Snapshot[] = [];
  rtt = 0;
  offset = 0;
  lastError = '';

  private ws: WebSocket | null = null;
  private server = '';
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

  connect(name: string, look = 0, skill = 0, server = ''): Promise<void> {
    this.name = name;
    this.look = look;
    this.skill = skill;
    this.server = server;
    this.manualClose = false;
    this.token = '';
    this.playerId = 0;
    this.room = null;
    this.match = null;
    this.lastSnap = null;
    this.snaps = [];
    // A new connection may be a different host with its own monotonic origin,
    // so the offset samples from the previous one are worthless.
    this.rtt = 0;
    this.rttSamples = [];
    this.offset = 0;
    this.serverOffsetSamples = [];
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
        ws = new WebSocket(wsUrl(this.server));
      } catch (err) {
        fail(err instanceof Error ? err : new Error(String(err)));
        return;
      }
      this.ws = ws;
      // A server that accepts the socket but never answers must not leave the
      // menu spinning forever.
      handshake = window.setTimeout(() => {
        if (settled) return;
        fail(new Error('The host did not answer. Make sure both phones are on the same Wi-Fi.'));
        try {
          ws.close();
        } catch {
          /* already closed */
        }
      }, 8000);
      ws.onopen = () => {
        const hello: C2S = { t: 'hello', v: PROTOCOL_VERSION, name: this.name, look: this.look, skill: this.skill };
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
          fail(new Error('Could not reach the host. Make sure both phones are on the same Wi-Fi.'));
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
        this.lastError = 'The reconnect window closed. Join the room again.';
        this.setStatus('failed');
        this.close();
        return;
      }
      // The render clock is derived from this offset, and the first ping is
      // 400 ms away: seed it from the welcome frame so the first snapshots are
      // placed correctly instead of being rendered at a bogus time.
      if (this.serverOffsetSamples.length === 0) {
        this.offset = msg.serverTime - performance.now();
      }
      this.setStatus('open');
      this.startPing();
      settle();
    } else if (msg.t === 'room') {
      this.room = msg.room;
      if (msg.youId > 0) this.playerId = msg.youId;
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
      // `performance.now()` is monotonic: a wall-clock step on either phone
      // cannot move the render clock and freeze every remote body.
      this.serverOffsetSamples.push(msg.serverTime - performance.now() + sample / 2);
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
