import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { encodeQr } from '@shared';
import { config, lanAddresses, primaryLan } from './config';
import { createHttpHandler } from './http';
import { Connection } from './net/connection';
import { Manager } from './net/manager';
import { logger } from './util/logger';

const manager = new Manager();
const httpServer = createServer(createHttpHandler(manager));
const wss = new WebSocketServer({ noServer: true, maxPayload: config.maxMessageBytes });
const live = new Set<Connection>();

httpServer.on('upgrade', (req, socket, head) => {
  const path = new URL(req.url ?? '/', 'http://localhost').pathname;
  if (path !== '/ws') {
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => {
    const conn = new Connection(ws, req);
    live.add(conn);
    manager.attach(conn);
    const onClose = conn.onClose;
    conn.onClose = (c) => {
      live.delete(c);
      onClose(c);
    };
    logger.debug('connection-open', { conn: conn.id, remote: conn.remote });
  });
});

wss.on('error', (err) => logger.error('ws-server-error', { err: err.message }));

const heartbeat = setInterval(() => {
  for (const conn of [...live]) conn.heartbeat();
}, config.heartbeatMs);

function qrAscii(text: string): string[] {
  try {
    const qr = encodeQr(text);
    const rows: string[] = [];
    const quiet = 2;
    for (let y = -quiet; y < qr.size + quiet; y++) {
      let line = '';
      for (let x = -quiet; x < qr.size + quiet; x++) {
        const dark = y >= 0 && x >= 0 && y < qr.size && x < qr.size && qr.modules[y]?.[x];
        line += dark ? '██' : '  ';
      }
      rows.push(line);
    }
    return rows;
  } catch {
    return [];
  }
}

httpServer.listen(config.port, config.host, () => {
  const lan = lanAddresses();
  const primary = primaryLan();
  console.log('');
  console.log('  ╔══════════════════════════════════════════════╗');
  console.log('  ║   MINIKNIGHTS · authoritative LAN server      ║');
  console.log('  ╚══════════════════════════════════════════════╝');
  console.log(`  local   http://127.0.0.1:${config.port}`);
  for (const { ip } of lan) console.log(`  LAN     http://${ip}:${config.port}`);
  if (lan.length === 0) console.log('  LAN     no external IPv4 found — connect via USB/hotspot');
  console.log(`  health  http://127.0.0.1:${config.port}/health`);
  console.log(`  websocket ws://<host>:${config.port}/ws  ·  ${config.tickRate} Hz sim`);
  console.log('');
  if (primary) {
    const url = `http://${primary}:${config.port}`;
    console.log(`  Scan to open the lobby on a phone (${url}):`);
    for (const row of qrAscii(url)) console.log('   ' + row);
    console.log('');
  }
});

httpServer.on('error', (err) => {
  logger.error('http-server-error', { err: err.message });
  process.exitCode = 1;
});

let shuttingDown = false;
function shutdown(signal: string): void {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info('shutdown', { signal });
  clearInterval(heartbeat);
  manager.shutdown();
  wss.close();
  httpServer.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
