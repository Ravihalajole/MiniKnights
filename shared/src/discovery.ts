import { isCode, isMode, normalizeCode, type Mode } from './protocol';

/**
 * LAN room discovery. The authoritative server broadcasts a small UDP beacon;
 * Android guests listen for it and list the rooms. This module is shared so the
 * server and client validate the same payload.
 */

export const DISCOVERY_PORT = 41234;
export const DISCOVERY_VERSION = 1;
/** Do not advertise more rooms than a phone list can show comfortably. */
export const DISCOVERY_MAX_ROOMS = 12;

export interface DiscoveryRoom {
  code: string;
  mode: Mode;
  players: number;
  maxPlayers: number;
  hostName: string;
}

export interface DiscoveryBeacon {
  t: 'mk-rooms';
  v: number;
  /** Game server TCP/WebSocket port on the sender. */
  port: number;
  rooms: DiscoveryRoom[];
}

function intIn(raw: unknown, min: number, max: number, fallback: number): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

/** Validate one UDP beacon. Unknown fields are ignored. */
export function parseDiscoveryBeacon(raw: unknown): DiscoveryBeacon | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj['t'] !== 'mk-rooms' || obj['v'] !== DISCOVERY_VERSION) return null;

  const port = intIn(obj['port'], 0, 65535, 0);
  if (port < 1) return null;
  if (!Array.isArray(obj['rooms'])) return null;

  const rooms: DiscoveryRoom[] = [];
  for (const item of obj['rooms'].slice(0, DISCOVERY_MAX_ROOMS)) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    const code = normalizeCode(typeof row['code'] === 'string' ? row['code'] : '');
    if (!isCode(code) || !isMode(row['mode'])) continue;
    const maxRaw = typeof row['maxPlayers'] === 'number' ? row['maxPlayers'] : Number(row['maxPlayers']);
    if (!Number.isInteger(maxRaw) || maxRaw < 2 || maxRaw > 8) continue;
    const maxPlayers = maxRaw;
    const players = intIn(row['players'], 0, maxPlayers, 0);
    const hostName =
      typeof row['hostName'] === 'string' ? row['hostName'].trim().slice(0, 12) : '';
    rooms.push({ code, mode: row['mode'], players, maxPlayers, hostName });
  }
  return rooms.length > 0 ? { t: 'mk-rooms', v: DISCOVERY_VERSION, port, rooms } : null;
}

function ipv4ToInt(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    value = ((value << 8) | n) >>> 0;
  }
  return value;
}

function intToIpv4(value: number): string {
  return [24, 16, 8, 0].map((shift) => (value >>> shift) & 255).join('.');
}

/** Directed broadcast for an interface, e.g. 192.168.1.20/24 → 192.168.1.255. */
export function broadcastAddress(ip: string, netmask: string): string | null {
  const address = ipv4ToInt(ip);
  const mask = ipv4ToInt(netmask);
  if (address === null || mask === null) return null;
  if (mask === 0) return null;
  return intToIpv4(((address & mask) | (~mask >>> 0)) >>> 0);
}
