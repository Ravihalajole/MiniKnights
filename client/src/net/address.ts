/**
 * Normalise what a player typed into a host address: accept `ip`, `ip:port` or
 * a full URL, and default the port to 8080. Empty input stays empty so callers
 * can tell "not set" from "set to something".
 */
export function normalizeHost(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '');
  if (!cleaned) return '';
  return /:\d+$/.test(cleaned) ? cleaned : `${cleaned}:8080`;
}
