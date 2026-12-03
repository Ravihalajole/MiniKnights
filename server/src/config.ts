import { networkInterfaces } from 'node:os';
import { GAME_PHASE, GAME_VERSION } from '@shared';

export const config = {
  port: Number(process.env['PORT'] ?? 8080),
  host: process.env['HOST'] ?? '0.0.0.0',
  maxRooms: Number(process.env['MAX_ROOMS'] ?? 20),
  tickRate: 30,
  /** Co-op snapshot rate; PvP sends every tick (30 Hz). */
  snapRate: 15,
  maxMessageBytes: 16 * 1024,
  msgPerSecond: 120,
  msgBurst: 60,
  maxStrikes: 5,
  reconnectWindowMs: 20_000,
  roomIdleTimeoutMs: 60_000,
  heartbeatMs: 15_000,
  version: GAME_VERSION,
  phase: GAME_PHASE,
  /** Test-only: MK_FAST=1 shortens enemy HP and damage for headless runs. */
  fast: process.env['MK_FAST'] === '1',
  /** Test-only: MK_START_ROOM=<id> drops the party into that dungeon room. */
  startRoom: process.env['MK_START_ROOM'] ? Number(process.env['MK_START_ROOM']) : null,
  /** Test-only: MK_DUNGEON_SEED=<n> pins the generated dungeon layout. */
  seed: process.env['MK_DUNGEON_SEED'] ? Number(process.env['MK_DUNGEON_SEED']) >>> 0 : null,
  /** Test-only: MK_BOSS=1 is shorthand for MK_START_ROOM=<boss room>. */
  startAtBoss: process.env['MK_BOSS'] === '1',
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
