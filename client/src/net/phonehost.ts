/** Address helpers for hosting a match on the phone itself. */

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
