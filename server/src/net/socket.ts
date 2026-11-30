import type { Server } from 'node:http';
import { WebSocketServer } from 'ws';
import { config } from '../config';
import { Connection } from './connection';
import { Manager } from './manager';
import { logger } from '../util/logger';

/**
 * The `/ws` endpoint and its heartbeat. Shared by the desktop server and the
 * phone-hosted server so both speak exactly the same protocol.
 */
export interface GameSocket {
  wss: WebSocketServer;
  live: Set<Connection>;
  close(): void;
}

export function attachGameSocket(httpServer: Server, manager: Manager): GameSocket {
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

  return {
    wss,
    live,
    close(): void {
      clearInterval(heartbeat);
      wss.close();
    },
  };
}
