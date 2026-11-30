import { loadSettings } from './settings';

let lastPulse = 0;

/**
 * Fire-and-forget vibration for touch feedback. Silently no-ops on desktop,
 * when the VIBRATE permission is missing, or when the player turned it off.
 * The cooldown keeps high-rate weapons from turning into a continuous buzz.
 */
export function buzz(ms: number, cooldownMs = 55): void {
  if (!Number.isFinite(ms) || ms <= 0) return;
  if (!loadSettings().haptics) return;
  const nav = typeof navigator === 'undefined' ? undefined : navigator;
  if (!nav || typeof nav.vibrate !== 'function') return;
  const now = Date.now();
  if (now - lastPulse < cooldownMs) return;
  lastPulse = now;
  try {
    nav.vibrate(Math.round(ms));
  } catch {
    // Vibration can be rejected by the WebView; feedback is optional.
  }
}

/** Test-only reset for the throttle. */
export function resetBuzzClock(): void {
  lastPulse = 0;
}
