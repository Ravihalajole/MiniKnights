import { networkInterfaces } from 'node:os';
import { GAME_PHASE, GAME_VERSION } from '@shared';

export const config = {
  port: Number(process.env['PORT'] ?? 8080),
  host: process.env['HOST'] ?? '0.0.0.0',
  maxRooms: Number(process.env['MAX_ROOMS'] ?? 20),
  tickRate: 30,
  /** Snapshots are sent every tick; this is the advertised rate. */
  snapRate: 30,
  maxMessageBytes: 16 * 1024,
  msgPerSecond: 120,
  msgBurst: 60,
  maxStrikes: 5,
  reconnectWindowMs: 20_000,
  roomIdleTimeoutMs: 60_000,
  heartbeatMs: 15_000,
  version: GAME_VERSION,
  phase: GAME_PHASE,
  /** Test-only: MK_ARENA_SEED=<n> pins the arena crate/mimic dice. */
  seed: process.env['MK_ARENA_SEED'] ? Number(process.env['MK_ARENA_SEED']) >>> 0 : null,
} as const;

export interface LanAddress {
  ip: string;
  rank: number;
}

/** All non-internal IPv4 addresses, best LAN candidate first. */
export function lanAddresses(): LanAddress[] {
  const found: LanAddress[] = [];
  for (const list of Object.values(networkInterfaces())) {
    for (const net of list ?? []) {
      if (net.family !== 'IPv4' || net.internal) continue;
      if (net.address.startsWith('169.254.')) continue;
      const ip = net.address;
      const rank = ip.startsWith('192.168.')
        ? 0
        : ip.startsWith('10.')
          ? 1
          : /^172\.(1[6-9]|2\d|3[01])\./.test(ip)
            ? 2
            : 3;
      found.push({ ip, rank });
    }
  }
  return found.sort((a, b) => a.rank - b.rank || a.ip.localeCompare(b.ip));
}

export function primaryLan(): string | null {
  return lanAddresses()[0]?.ip ?? null;
}
