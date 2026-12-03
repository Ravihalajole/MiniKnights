import { registerPlugin } from '@capacitor/core';
import { isNative } from '../native';

interface NetPerfPlugin {
  setHighPerf(options: { on: boolean }): Promise<void>;
}

const NetPerf = registerPlugin<NetPerfPlugin>('NetPerf');

/**
 * Ask Android to keep the Wi-Fi radio out of power save while a match runs.
 * No-op in a browser; a failure must never block the match.
 */
export function setHighPerf(on: boolean): void {
  if (!isNative()) return;
  void NetPerf.setHighPerf({ on }).catch(() => {});
}
