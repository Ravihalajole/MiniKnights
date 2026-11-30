import { isNative } from '../native';
import { parseJoinLink, type JoinTarget } from './joinLink';

/** Ignore a link that arrived while the player was busy in a match. */
const MAX_AGE_MS = 120_000;

let pending: { target: JoinTarget; at: number } | null = null;
const listeners = new Set<(target: JoinTarget) => void>();

/**
 * Watch for `miniknights://join?...` links. The scene that handles a link must
 * call `takePendingJoin()` so it is not replayed when the menu opens again.
 */
export function onJoinTarget(fn: (target: JoinTarget) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** The link waiting for a screen to handle it, if any. */
export function takePendingJoin(): JoinTarget | null {
  if (!pending) return null;
  if (Date.now() - pending.at > MAX_AGE_MS) {
    pending = null;
    return null;
  }
  const target = pending.target;
  pending = null;
  return target;
}

/** Parse and dispatch one URL. Exported for tests and the web bridge. */
export function handleJoinUrl(raw: string): JoinTarget | null {
  const target = parseJoinLink(raw);
  if (!target) return null;
  pending = { target, at: Date.now() };
  for (const fn of [...listeners]) fn(target);
  return target;
}

/**
 * Cold launch and warm app links. On the web `Capacitor.isNativePlatform()` is
 * false, so this is a no-op and normal `?room=` URLs keep working.
 */
export async function initJoinLinks(): Promise<void> {
  if (!isNative()) return;
  try {
    const { App } = await import('@capacitor/app');
    const launch = await App.getLaunchUrl();
    if (launch?.url) handleJoinUrl(launch.url);
    await App.addListener('appUrlOpen', (event) => handleJoinUrl(event.url));
  } catch (err) {
    console.warn('[MK] join links unavailable', err);
  }
}
