/** Address and message helpers for hosting a match on the phone itself. */

export const PHONE_HOST_PORT = 8080;

/** What the phone's own client connects to once its embedded server is up. */
export function phoneHostAddress(port: number = PHONE_HOST_PORT): string {
  return `127.0.0.1:${port}`;
}

/** True when a typed address points back at this device. */
export function isLoopbackAddress(raw: string): boolean {
  const host = raw
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '')
    .toLowerCase();
  return host === '127.0.0.1' || host === 'localhost' || host === '::1';
}

/**
 * One line the host can read out to the other players. Falls back to a generic
 * instruction when the phone did not expose a usable Wi-Fi address.
 */
export function guestHint(primary: string | null, port: number = PHONE_HOST_PORT): string {
  if (!primary) return `Guests: this phone's Wi-Fi address, port ${port}`;
  return `Guests: ${primary}:${port}`;
}

export interface PhoneHostInfo {
  port: number;
  lan: string[];
  primary: string | null;
}

export interface BridgeEvent {
  eventName: string;
  args: unknown[];
}

export type ServerEvent =
  | { kind: 'ready'; host: PhoneHostInfo }
  | { kind: 'error'; message: string };

/**
 * Decode one message from the embedded Node runtime. The Node side uses
 * `channel.post(name, payload)`, so the plugin delivers `{ eventName: name,
 * args: [payload] }`; anything else (including the plugin's own `send()`, which
 * always arrives as `eventName: 'message'`) is ignored.
 */
export function parseServerEvent(event: BridgeEvent): ServerEvent | null {
  if (event.eventName === 'mk-server-error') {
    const detail = (event.args[0] as { message?: string } | undefined)?.message;
    return { kind: 'error', message: detail ?? 'unknown error' };
  }
  if (event.eventName !== 'mk-server') return null;
  const info = event.args[0] as { port?: unknown; lan?: unknown; primary?: unknown } | undefined;
  if (!info || typeof info.port !== 'number') return null;
  return {
    kind: 'ready',
    host: {
      port: info.port,
      lan: Array.isArray(info.lan) ? info.lan.filter((ip): ip is string => typeof ip === 'string') : [],
      primary: typeof info.primary === 'string' ? info.primary : null,
    },
  };
}
