import { Capacitor } from '@capacitor/core';
import { PHONE_HOST_PORT } from './net/phonehost';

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

export interface PhoneHost {
  port: number;
  lan: string[];
  primary: string | null;
}

/** True only inside the APK, where the Node runtime is bundled. */
export function phoneHostSupported(): boolean {
  return isNative();
}

let phoneHost: Promise<PhoneHost> | null = null;

/**
 * Start the authoritative server inside the app (one phone hosts, the others
 * join). Safe to call repeatedly: the runtime can only boot once per launch, so
 * the result is cached and an already-listening server is detected first.
 */
export function startPhoneHost(): Promise<PhoneHost> {
  if (!phoneHostSupported()) {
    return Promise.reject(new Error('Hosting on the phone is only available in the Android app.'));
  }
  if (!phoneHost) {
    phoneHost = launchPhoneHost().catch((err: unknown) => {
      phoneHost = null;
      throw err;
    });
  }
  return phoneHost;
}

async function launchPhoneHost(): Promise<PhoneHost> {
  const running = await probePhoneHost();
  if (running) return running;

  const { Nodejs } = await import('@capawesome/capacitor-nodejs');
  const ready = waitForPhoneHost(Nodejs);
  try {
    await Nodejs.start({ script: 'index.js' });
  } catch (err) {
    // A previous launch already booted the runtime; the probe above covers the
    // normal case, this only turns the raw error into something readable.
    const message = err instanceof Error ? err.message : String(err);
    if (!/ALREADY_RUNNING/i.test(message)) {
      ready.cancel();
      throw new Error(`The phone server could not start: ${message}`);
    }
  }
  return ready.promise;
}

/** `/api/net` answers only while the embedded server is listening. */
async function probePhoneHost(): Promise<PhoneHost | null> {
  try {
    const res = await fetch(`http://127.0.0.1:${PHONE_HOST_PORT}/api/net`, { cache: 'no-store' });
    if (!res.ok) return null;
    const info = (await res.json()) as { port?: number; lan?: string[] };
    return {
      port: info.port ?? PHONE_HOST_PORT,
      lan: info.lan ?? [],
      primary: info.lan?.[0] ?? null,
    };
  } catch {
    return null;
  }
}

interface ServerMessage {
  port: number;
  lan: string[];
  primary: string | null;
}

interface NodejsLike {
  addListener(
    event: 'message',
    cb: (event: { eventName: string; args: unknown[] }) => void,
  ): Promise<{ remove(): Promise<void> }>;
}

/** Resolves when the Node runtime reports its listening port, or times out. */
function waitForPhoneHost(nodejs: NodejsLike): { promise: Promise<PhoneHost>; cancel(): void } {
  let handle: { remove(): Promise<void> } | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let done = false;

  let settle!: (host: PhoneHost) => void;
  let fail!: (err: Error) => void;
  const promise = new Promise<PhoneHost>((resolve, reject) => {
    settle = resolve;
    fail = reject;
  });

  const cleanup = (): void => {
    done = true;
    if (timer) clearTimeout(timer);
    timer = null;
    void handle?.remove().catch(() => {});
    handle = null;
  };

  const cancel = (): void => {
    if (done) return;
    cleanup();
    fail(new Error('The phone server stopped before it was ready.'));
  };

  void nodejs
    .addListener('message', (event) => {
      if (done) return;
      if (event.eventName === 'mk-server-error') {
        const detail = (event.args[0] as { message?: string } | undefined)?.message ?? 'unknown error';
        cleanup();
        fail(new Error(`The phone server could not start: ${detail}`));
        return;
      }
      if (event.eventName !== 'mk-server') return;
      const info = event.args[0] as ServerMessage | undefined;
      if (!info || typeof info.port !== 'number') return;
      cleanup();
      settle({ port: info.port, lan: info.lan ?? [], primary: info.primary ?? null });
    })
    .then((h) => {
      handle = h;
      if (done) void h.remove().catch(() => {});
    })
    .catch((err: unknown) => {
      cleanup();
      fail(new Error(`The phone server bridge is unavailable: ${String(err)}`));
    });

  timer = setTimeout(() => {
    if (done) return;
    // The bridge message may have raced the listener; the listening server is
    // the real source of truth, so check it once before giving up.
    void probePhoneHost().then((host) => {
      if (done) return;
      cleanup();
      if (host) settle(host);
      else fail(new Error('The phone server did not start in time. Try again, or restart the app.'));
    });
  }, 20_000);

  return { promise, cancel };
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
