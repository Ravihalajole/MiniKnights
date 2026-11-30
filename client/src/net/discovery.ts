import { registerPlugin } from '@capacitor/core';
import { isNative } from '../native';
import type { DiscoveryRoom } from '@shared';

/** Rooms returned by the native UDP listener, with the sender's address. */
export interface DiscoveredRoom extends DiscoveryRoom {
  /** IPv4 address of the host. */
  host: string;
  /** Game server port. */
  port: number;
}

interface LanDiscoveryPlugin {
  start(): Promise<void>;
  stop(): Promise<void>;
  rooms(): Promise<{ rooms: DiscoveredRoom[] }>;
}

const LanDiscovery = registerPlugin<LanDiscoveryPlugin>('LanDiscovery');

/** Browsers cannot receive UDP broadcasts; the APK can. */
export function discoverySupported(): boolean {
  return isNative();
}

export async function startDiscovery(): Promise<boolean> {
  if (!discoverySupported()) return false;
  try {
    await LanDiscovery.start();
    return true;
  } catch (err) {
    console.warn('[MK] LAN discovery unavailable', err);
    return false;
  }
}

export async function stopDiscovery(): Promise<void> {
  if (!discoverySupported()) return;
  try {
    await LanDiscovery.stop();
  } catch (err) {
    console.warn('[MK] LAN discovery stop failed', err);
  }
}

export async function discoveredRooms(): Promise<DiscoveredRoom[]> {
  if (!discoverySupported()) return [];
  try {
    const result = await LanDiscovery.rooms();
    return Array.isArray(result.rooms) ? result.rooms : [];
  } catch (err) {
    console.warn('[MK] LAN discovery read failed', err);
    return [];
  }
}
