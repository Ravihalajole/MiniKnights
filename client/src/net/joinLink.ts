import { isCode, normalizeCode } from '@shared';
import { normalizeHost } from './address';

/** Custom scheme registered by the Android app. */
export const JOIN_SCHEME = 'miniknights';

export interface JoinTarget {
  code: string;
  /** `host:port`, or empty when the current origin should be used. */
  host: string;
}

/**
 * Read a join target from a deep link, a shared web link, or the plain text a
 * player pasted out of a chat. Returns null when the text carries no room code.
 */
export function parseJoinLink(raw: string): JoinTarget | null {
  const text = raw.trim();
  if (!text) return null;

  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  const scheme = url.protocol.replace(/:$/, '').toLowerCase();
  if (scheme !== JOIN_SCHEME && scheme !== 'http' && scheme !== 'https') return null;

  // miniknights://join?code=ABCD
  // miniknights://ABCD?host=192.168.1.20:8080
  // miniknights://join/ABCD
  let rawCode = url.searchParams.get('code') ?? url.searchParams.get('room') ?? '';
  if (!rawCode) {
    const path = url.pathname.replace(/^\/+|\/+$/g, '');
    if (path && path.toLowerCase() !== 'join') rawCode = path;
  }
  if (!rawCode && scheme === JOIN_SCHEME) rawCode = url.hostname;
  const code = normalizeCode(rawCode);
  if (!isCode(code)) return null;

  const explicit = url.searchParams.get('host') ?? url.searchParams.get('addr') ?? '';
  const host = normalizeHost(explicit || (scheme === 'http' || scheme === 'https' ? url.host : ''));
  return { code, host };
}

/** Build the link the host shows as a QR code or copies to a friend. */
export function joinLink(code: string, host: string): string {
  const params = new URLSearchParams({ code });
  const address = normalizeHost(host);
  if (address) params.set('host', address);
  return `${JOIN_SCHEME}://join?${params.toString()}`;
}
