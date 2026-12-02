import type { IncomingMessage } from 'node:http';
import { WebSocket } from 'ws';
import { config } from '../config';
import { logger } from '../util/logger';

let nextId = 1;

/**
 * One socket: token-bucket rate limit, strike counter, backpressure-aware send,
 * heartbeat and a single close path. The manager only ever sees this wrapper.
 */
export class Connection {
  readonly id = nextId++;
  readonly socket: WebSocket;
  readonly remote: string;
  alive = true;
  closed = false;
  strikes = 0;
  dropped = 0;
  onMessage: (conn: Connection, text: string) => void = () => {};
  onClose: (conn: Connection) => void = () => {};

  private tokens: number = config.msgBurst;
  private lastRefill = Date.now();
  private finished = false;

  constructor(socket: WebSocket, req: IncomingMessage) {
    this.socket = socket;
    this.remote = req.socket.remoteAddress ?? 'unknown';
    socket.on('message', (data, isBinary) => {
      if (isBinary) {
        this.sendError('BAD_FIELD', 'Binary frames are not supported.');
        this.strike('binary');
        return;
      }
      const text = data.toString();
      if (text.length > config.maxMessageBytes) {
        this.sendError('TOO_LARGE', 'Message exceeded 16 KiB.');
        this.strike('too-large');
        return;
      }
      if (!this.takeToken()) {
        this.sendError('RATE_LIMIT', 'Too many messages per second.');
        this.strike('rate-limit');
        return;
      }
      try {
        this.onMessage(this, text);
      } catch (err) {
        logger.error('message-handler-crash', { conn: this.id, err: String(err) });
        this.sendError('INTERNAL', 'The server could not process that message.');
      }
    });
    socket.on('pong', () => {
      this.alive = true;
    });
    socket.on('close', (code, reason) => this.finish(code, reason.toString()));
    socket.on('error', (err) => {
      logger.warn('socket-error', { conn: this.id, err: err.message });
    });
  }

  private takeToken(): boolean {
    const now = Date.now();
    const elapsed = (now - this.lastRefill) / 1000;
    if (elapsed > 0) {
      this.tokens = Math.min(config.msgBurst, this.tokens + elapsed * config.msgPerSecond);
      this.lastRefill = now;
    }
    if (this.tokens < 1) return false;
    this.tokens -= 1;
    return true;
  }

  /** Count a protocol violation. Returns true when the socket was closed. */
  strike(reason: string): boolean {
    this.strikes++;
    if (this.strikes < config.maxStrikes) return false;
    logger.warn('connection-strikes', { conn: this.id, reason, strikes: this.strikes });
    this.close(1008, 'Too many invalid messages.');
    return true;
  }

  send(payload: unknown): boolean {
    return this.sendText(JSON.stringify(payload));
  }

  /**
   * Send a frame that is already JSON. Snapshot fan-out serialises once per
   * player anyway, so this avoids stringifying the same object twice.
   */
  sendText(text: string): boolean {
    if (this.closed || this.socket.readyState !== WebSocket.OPEN) return false;
    if (this.socket.bufferedAmount > 256 * 1024) {
      this.dropped++;
      return false;
    }
    try {
      this.socket.send(text);
      return true;
    } catch (err) {
      logger.warn('send-failed', { conn: this.id, err: String(err) });
      return false;
    }
  }

  sendError(code: string, message: string): void {
    this.send({ t: 'err', code, message });
  }

  close(code = 1000, reason = 'bye'): void {
    if (this.closed) return;
    this.closed = true;
    try {
      this.socket.close(code, reason);
    } catch {
      this.socket.terminate();
    }
    this.finish(code, reason);
  }

  private finish(code: number, reason: string): void {
    if (this.finished) return;
    this.finished = true;
    this.closed = true;
    this.onClose(this);
    logger.debug('connection-closed', { conn: this.id, code, reason });
  }

  /** Called by the heartbeat sweep; returns false when the socket was dropped. */
  heartbeat(): boolean {
    if (this.closed) return false;
    if (!this.alive) {
      logger.warn('heartbeat-timeout', { conn: this.id, remote: this.remote });
      this.close(1001, 'Heartbeat timeout.');
      return false;
    }
    this.alive = false;
    try {
      this.socket.ping();
    } catch {
      this.close(1001, 'Ping failed.');
      return false;
    }
    return true;
  }
}
