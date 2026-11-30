import { Capacitor } from '@capacitor/core';

/**
 * Thin, failure-tolerant bridge to the Android shell. On the web every call is
 * a no-op, so scenes can use it unconditionally.
 */

export function isNative(): boolean {
  return Capacitor.isNativePlatform();
}

/** Keep the screen on during a match; Android may otherwise dim mid-fight. */
export async function keepAwake(on: boolean): Promise<void> {
  if (!isNative()) return;
  try {
    const { KeepAwake } = await import('@capacitor-community/keep-awake');
    if (on) await KeepAwake.keepAwake();
    else await KeepAwake.allowSleep();
  } catch (err) {
    console.warn('[MK] keep-awake unavailable', err);
  }
}

export interface NativeHooks {
  onBackground(): void;
  onForeground(): void;
  /** Android back button/gesture. Omit to let the shell handle it. */
  onBack?(): void;
}

/**
 * Subscribes to Android lifecycle events. Resolves to an unsubscribe function;
 * if the platform plugins are missing the returned function is still safe.
 */
export async function watchNative(hooks: NativeHooks): Promise<() => void> {
  if (!isNative()) return () => {};
  const removers: (() => void)[] = [];
  try {
    const { App } = await import('@capacitor/app');
    const state = await App.addListener('appStateChange', ({ isActive }) => {
      if (isActive) hooks.onForeground();
      else hooks.onBackground();
    });
    removers.push(() => void state.remove());
    if (hooks.onBack) {
      const back = await App.addListener('backButton', () => hooks.onBack?.());
      removers.push(() => void back.remove());
    }
  } catch (err) {
    console.warn('[MK] app lifecycle unavailable', err);
  }
  return () => {
    for (const off of removers) off();
  };
}

/** Close the app: the expected result of back on the root menu. */
export async function exitApp(): Promise<void> {
  if (!isNative()) return;
  try {
    const { App } = await import('@capacitor/app');
    await App.exitApp();
  } catch (err) {
    console.warn('[MK] exit unavailable', err);
  }
}
