import { isCode, isMode, normalizeCode } from '@shared';
import {
  discoveredRooms,
  discoverySupported,
  startDiscovery,
  stopDiscovery,
  type DiscoveredRoom,
} from './discovery';

/** A joinable room, whether it came from UDP discovery or the page's server. */
export type RoomListing = DiscoveredRoom;

export { discoverySupported, startDiscovery, stopDiscovery };

function fromPayload(raw: unknown): RoomListing[] {
  if (!Array.isArray(raw)) return [];
  const out: RoomListing[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    const code = normalizeCode(typeof row['code'] === 'string' ? row['code'] : '');
    if (!isCode(code) || !isMode(row['mode'])) continue;
    const players = Math.max(0, Math.min(99, Math.trunc(Number(row['players']) || 0)));
    const hostName = typeof row['hostName'] === 'string' ? [...row['hostName']].slice(0, 24).join('') : '';
    out.push({
      code,
      mode: row['mode'],
      players,
      hostName,
      // Same-origin rooms are reached through the page itself.
      host: '',
      port: 0,
    });
  }
  return out;
}

/**
 * Rooms this device can join right now. Android listens for the host phone's
 * UDP beacon; a browser asks the server that served the page.
 */
export async function listRooms(): Promise<RoomListing[]> {
  if (discoverySupported()) return discoveredRooms();
  try {
    const res = await fetch('/api/rooms', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = (await res.json()) as { rooms?: unknown };
    return fromPayload(data.rooms);
  } catch (err) {
    console.warn('[MK] room list unavailable', err);
    return [];
  }
}
