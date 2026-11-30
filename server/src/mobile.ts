import { startMobileServer } from './net/mobileServer';

/**
 * Entry point for the Node runtime embedded in the APK. The Capacitor Node.js
 * plugin executes this file; `bridge` exists only there, so it is required
 * lazily and its absence is not an error (the file can be run with plain node).
 */

interface BridgeChannel {
  send(eventName: string, ...args: unknown[]): void;
}

function bridgeChannel(): BridgeChannel | null {
  try {
    const bridge = require('bridge') as { channel?: BridgeChannel };
    return bridge.channel ?? null;
  } catch {
    return null;
  }
}

async function main(): Promise<void> {
  const channel = bridgeChannel();
  try {
    const server = await startMobileServer();
    channel?.send('mk-server', { port: server.port, lan: server.lan, primary: server.primary });
    console.log(`[MK] phone host on 0.0.0.0:${server.port} lan=${server.lan.join(',') || 'unknown'}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    channel?.send('mk-server-error', { message });
    console.error(`[MK] phone host failed: ${message}`);
  }
}

void main();
