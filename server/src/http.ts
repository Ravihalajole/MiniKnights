import { existsSync, readFileSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { config, lanAddresses } from './config';
import type { Manager } from './net/manager';
import { logger } from './util/logger';

const CLIENT_DIST = resolve(process.env['CLIENT_DIST'] ?? join(process.cwd(), 'client/dist'));
const START = Date.now();

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.map': 'application/json',
  '.woff2': 'font/woff2',
};

function send(res: ServerResponse, status: number, body: string, type = 'text/plain; charset=utf-8'): void {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(body);
}

export function createHttpHandler(manager: Manager): (req: IncomingMessage, res: ServerResponse) => void {
  return (req, res) => {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

    if (url.pathname === '/health') {
      const stats = manager.stats();
      const telemetry = manager.telemetry();
      send(
        res,
        200,
        JSON.stringify({
          ok: true,
          version: config.version,
          phase: config.phase,
          rooms: stats.rooms,
          players: stats.players,
          connections: manager.connectionCount,
          uptime: Math.round((Date.now() - START) / 1000),
          tickRate: config.tickRate,
          rssMb: Math.round((process.memoryUsage().rss / 1024 / 1024) * 10) / 10,
          tickMs: Number(telemetry.tickMs.toFixed(2)),
          tickMax: Number(telemetry.tickMax.toFixed(2)),
          snapBytes: Math.round(telemetry.snapBytes),
          drops: telemetry.drops,
        }),
        MIME['.json']!,
      );
      return;
    }

    if (url.pathname === '/api/rooms') {
      send(res, 200, JSON.stringify({ rooms: manager.discoveryRooms() }), MIME['.json']!);
      return;
    }

    if (url.pathname === '/api/net') {
      send(
        res,
        200,
        JSON.stringify({
          port: config.port,
          lan: lanAddresses().map((a) => a.ip),
        }),
        MIME['.json']!,
      );
      return;
    }

    if (!existsSync(CLIENT_DIST)) {
      send(res, 503, 'Client build missing. Run: npm run build');
      return;
    }

    const safe = normalize(url.pathname).replace(/^(\.\.[/\\])+/, '');
    let file = join(CLIENT_DIST, safe === '/' ? 'index.html' : safe);
    if (!file.startsWith(CLIENT_DIST)) {
      send(res, 403, 'Forbidden');
      return;
    }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) {
      if (extname(url.pathname) !== '') {
        send(res, 404, 'Not found');
        return;
      }
      file = join(CLIENT_DIST, 'index.html');
    }
    try {
      const body = readFileSync(file);
      // Only Vite's content-hashed assets under /assets/ can be cached forever.
      // Stable-named files (index.html, art/park.png, menu-hall.jpg) must
      // revalidate, or a rebuilt backdrop keeps showing the old map.
      const immutable = url.pathname.startsWith('/assets/');
      res.writeHead(200, {
        'content-type': MIME[extname(file)] ?? 'application/octet-stream',
        'cache-control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
      });
      res.end(body);
    } catch (err) {
      logger.error('static-file-error', { err: String(err) });
      send(res, 500, 'Internal error');
    }
  };
}

export { CLIENT_DIST };
