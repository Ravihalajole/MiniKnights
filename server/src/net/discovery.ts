import { createSocket, type Socket } from 'node:dgram';
import { networkInterfaces } from 'node:os';
import {
  DISCOVERY_PORT,
  DISCOVERY_VERSION,
  broadcastAddress,
  type DiscoveryRoom,
} from '@shared';
import { logger } from '../util/logger';

/**
 * Advertises joinable lobby rooms over UDP. Guests listen on DISCOVERY_PORT and
 * get a fresh list every second, so a room appears within a second of creation
 * and disappears a few seconds after it closes or starts a match.
 *
 * Sending from an ephemeral port means the server never holds the guest listen
 * port, which lets the same phone later open the room browser itself.
 */

export interface DiscoverySnapshot {
  /** Game server port on this machine. */
  port: number;
  rooms: DiscoveryRoom[];
}

export interface RoomDiscovery {
  close(): void;
}

const BEACON_MS = 1000;

export function startRoomDiscovery(source: () => DiscoverySnapshot): RoomDiscovery {
  const socket: Socket = createSocket({ type: 'udp4' });
  let timer: NodeJS.Timeout | null = null;
  let bound = false;
  let closed = false;

  const send = (): void => {
    if (!bound || closed) return;
    const snap = source();
    if (snap.rooms.length === 0) return;
    const payload = Buffer.from(
      JSON.stringify({
        t: 'mk-rooms',
        v: DISCOVERY_VERSION,
        port: snap.port,
        rooms: snap.rooms,
      }),
    );
    for (const address of broadcastTargets()) {
      socket.send(payload, DISCOVERY_PORT, address, (err) => {
        if (err) logger.debug('discovery-send', { address, err: err.message });
      });
    }
  };

  socket.on('error', (err) => logger.warn('discovery-error', { err: err.message }));
  socket.bind(0, () => {
    bound = true;
    try {
      socket.setBroadcast(true);
    } catch (err) {
      logger.warn('discovery-broadcast', {
        err: err instanceof Error ? err.message : String(err),
      });
    }
    logger.info('discovery-start', { port: DISCOVERY_PORT });
    timer = setInterval(send, BEACON_MS);
    send();
  });

  return {
    close(): void {
      closed = true;
      bound = false;
      if (timer) clearInterval(timer);
      timer = null;
      try {
        socket.close();
      } catch {
        /* already closed */
      }
    },
  };
}

/** Global broadcast plus one directed broadcast per usable IPv4 interface. */
function broadcastTargets(): string[] {
  const out = new Set<string>(['255.255.255.255']);
  for (const list of Object.values(networkInterfaces())) {
    for (const net of list ?? []) {
      if (net.family !== 'IPv4' || net.internal) continue;
      if (net.address.startsWith('169.254.')) continue;
      const directed = broadcastAddress(net.address, net.netmask);
      if (directed) out.add(directed);
    }
  }
  return [...out];
}
