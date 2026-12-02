import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { PROTOCOL_VERSION } from '@shared';
import { config, lanAddresses, primaryLan } from '../config';
import { Manager } from './manager';
import { attachGameSocket } from './socket';
import { startRoomDiscovery, type RoomDiscovery } from './discovery';
import { logger } from '../util/logger';

/**
 * The game server without the static file hosting. This is what runs inside the
 * APK: the WebView already carries the client, so the phone only needs `/ws`
 * plus a tiny `/api/net` for the app to display its own LAN address.
 */

export interface MobileServer {
  /** Actual bound port (useful when 0 was requested). */
  port: number;
  /** Non-internal IPv4 addresses, best candidate first. */
  lan: string[];
  primary: string | null;
  close(): Promise<void>;
}

export interface MobileServerOptions {
  port?: number;
  host?: string;
}

/**
 * The WebView runs on `http://localhost`, so `/api/net` is a cross-origin
 * request even though both ends are the same phone. Without these headers the
 * app cannot read its own address back from the server.
 */
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, OPTIONS',
  'access-control-allow-headers': 'content-type',
} as const;

function json(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...CORS,
  });
  res.end(JSON.stringify(body));
}

export async function startMobileServer(options: MobileServerOptions = {}): Promise<MobileServer> {
  const manager = new Manager();
  let boundPort = options.port ?? config.port;

  const httpServer = createServer((req: IncomingMessage, res: ServerResponse) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS);
      res.end();
      return;
    }
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname === '/api/net') {
      json(res, 200, {
        ok: true,
        host: 'phone',
        port: boundPort,
        lan: lanAddresses().map((a) => a.ip),
        version: config.version,
        phase: config.phase,
        protocol: PROTOCOL_VERSION,
      });
      return;
    }
    if (url.pathname === '/api/rooms') {
      json(res, 200, { rooms: manager.discoveryRooms() });
      return;
    }
    if (url.pathname === '/health') {
      const stats = manager.stats();
      json(res, 200, {
        ok: true,
        version: config.version,
        phase: config.phase,
        host: 'phone',
        rooms: stats.rooms,
        players: stats.players,
        connections: manager.connectionCount,
        tickRate: config.tickRate,
        rssMb: Math.round((process.memoryUsage().rss / 1024 / 1024) * 10) / 10,
      });
      return;
    }
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8', ...CORS });
    res.end('MiniKnights phone host. Game traffic goes to /ws.');
  });

  const socket = attachGameSocket(httpServer, manager);

  await new Promise<void>((resolve, reject) => {
    const onError = (err: Error): void => {
      httpServer.off('listening', onListening);
      reject(err);
    };
    const onListening = (): void => {
      httpServer.off('error', onError);
      resolve();
    };
    httpServer.once('error', onError);
    httpServer.once('listening', onListening);
    httpServer.listen(options.port ?? config.port, options.host ?? config.host);
  });

  boundPort = (httpServer.address() as AddressInfo).port;
  const lan = lanAddresses().map((a) => a.ip);
  logger.info('phone-host-listening', { port: boundPort, lan: lan.join(',') || 'none' });

  const bindHost = options.host ?? config.host;
  const discovery: RoomDiscovery | null =
    bindHost === '127.0.0.1' || bindHost === 'localhost'
      ? null
      : startRoomDiscovery(() => ({ port: boundPort, rooms: manager.discoveryRooms() }));

  return {
    port: boundPort,
    lan,
    primary: primaryLan(),
    async close(): Promise<void> {
      discovery?.close();
      socket.close();
      manager.shutdown();
      httpServer.closeAllConnections();
      await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    },
  };
}
