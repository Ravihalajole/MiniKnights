import { Capacitor } from '@capacitor/core';
import { PHONE_HOST_PORT, parseServerEvent, type BridgeEvent, type PhoneHostInfo } from './net/phonehost';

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

export type PhoneHost = PhoneHostInfo;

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
  const wait = waitForPhoneHost(Nodejs);
  try {
    await Nodejs.start({ script: 'index.js' });
  } catch (err) {
    // A previous launch already booted the runtime; the probe above covers the
    // normal case, this only turns the raw error into something readable.
    const message = err instanceof Error ? err.message : String(err);
    if (!/ALREADY_RUNNING/i.test(message)) {
      wait.cancel();
      throw new Error(`The phone server could not start: ${message}`);
    }
  }
  return wait.promise;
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

interface NodejsLike {
  isReady(): Promise<{ ready: boolean }>;
  addListener(
    event: 'message',
    cb: (event: BridgeEvent) => void,
  ): Promise<{ remove(): Promise<void> }>;
}

const BOOT_TIMEOUT_MS = 20_000;
const POLL_MS = 400;

/**
 * Resolves when the embedded server is listening. Two independent signals are
 * used: the Node bridge message, and polling `/api/net`. Either alone is enough,
 * because a lost bridge message must not leave the player staring at an error.
 */
function waitForPhoneHost(nodejs: NodejsLike): { promise: Promise<PhoneHost>; cancel(): void } {
  let handle: { remove(): Promise<void> } | null = null;
  let poll: ReturnType<typeof setTimeout> | null = null;
  let done = false;
  const startedAt = Date.now();

  let settle!: (host: PhoneHost) => void;
  let fail!: (err: Error) => void;
  const promise = new Promise<PhoneHost>((resolve, reject) => {
    settle = resolve;
    fail = reject;
  });

  const cleanup = (): void => {
    done = true;
    if (poll) clearTimeout(poll);
    poll = null;
    void handle?.remove().catch(() => {});
    handle = null;
  };

  const win = (host: PhoneHost): void => {
    if (done) return;
    cleanup();
    settle(host);
  };

  const lose = (err: Error): void => {
    if (done) return;
    cleanup();
    fail(err);
  };

  const cancel = (): void => {
    lose(new Error('The phone server stopped before it was ready.'));
    // The caller reports its own error; this keeps the rejection handled.
    void promise.catch(() => {});
  };

  void nodejs
    .addListener('message', (event) => {
      if (done) return;
      const parsed = parseServerEvent(event);
      if (!parsed) return;
      if (parsed.kind === 'error') lose(new Error(`The phone server could not start: ${parsed.message}`));
      else win(parsed.host);
    })
    .then((h) => {
      handle = h;
      if (done) void h.remove().catch(() => {});
    })
    .catch((err: unknown) => {
      // Not fatal on its own: the probe below can still find the server.
      console.warn('[MK] node bridge listener unavailable', err);
    });

  const tick = async (): Promise<void> => {
    if (done) return;
    const host = await probePhoneHost();
    if (host) {
      win(host);
      return;
    }
    if (Date.now() - startedAt >= BOOT_TIMEOUT_MS) {
      const ready = await nodejs
        .isReady()
        .then((r) => r.ready)
        .catch(() => false);
      lose(
        new Error(
          ready
            ? 'The server started but never answered on 127.0.0.1:8080. Close other apps and try again.'
            : 'The Node runtime did not finish booting. Restart the app and try again.',
        ),
      );
      return;
    }
    poll = setTimeout(() => void tick(), POLL_MS);
  };

  poll = setTimeout(() => void tick(), 250);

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
