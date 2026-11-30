import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buzz, resetBuzzClock } from '../src/haptics';
import { saveSettings } from '../src/settings';

const vibrate = vi.fn();
const store = new Map<string, string>();

beforeEach(() => {
  vi.stubGlobal('navigator', { vibrate });
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  });
  vibrate.mockClear();
  resetBuzzClock();
  saveSettings({ haptics: true });
});

describe('touch haptics', () => {
  it('vibrates for a valid pulse and throttles repeats', () => {
    buzz(8);
    expect(vibrate).toHaveBeenCalledWith(8);
    buzz(8);
    expect(vibrate).toHaveBeenCalledTimes(1);
  });

  it('stays silent when the player turns vibration off', () => {
    saveSettings({ haptics: false });
    buzz(8);
    expect(vibrate).not.toHaveBeenCalled();
  });

  it('ignores invalid durations and missing vibration support', () => {
    buzz(0);
    buzz(Number.NaN);
    expect(vibrate).not.toHaveBeenCalled();
    vi.stubGlobal('navigator', {});
    resetBuzzClock();
    buzz(9);
    expect(vibrate).not.toHaveBeenCalled();
  });
});
