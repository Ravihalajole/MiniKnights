import { beforeEach, describe, expect, it, vi } from 'vitest';
import { recentHosts } from '../src/net/NetClient';

const store = new Map<string, string>();

beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  });
});

describe('recent rooms', () => {
  it('reads old code-only entries and keeps remembered addresses', () => {
    store.set(
      'mk.recent.v1',
      JSON.stringify([
        { code: 'abcd', at: 10 },
        { code: 'WXYZ', host: '192.168.1.20', at: 20 },
        { code: 'BAD', host: '10.0.0.5', at: 30 },
        { code: 'ABCD', host: '10.0.0.5:9000', at: 40 },
        { code: 'EFGH', host: '192.168.1.21:8080', at: 50 },
        null,
      ]),
    );
    expect(recentHosts()).toEqual([
      { code: 'ABCD', host: '', at: 10 },
      { code: 'WXYZ', host: '192.168.1.20:8080', at: 20 },
      { code: 'ABCD', host: '10.0.0.5:9000', at: 40 },
      { code: 'EFGH', host: '192.168.1.21:8080', at: 50 },
    ]);
  });

  it('survives malformed storage', () => {
    store.set('mk.recent.v1', 'not json');
    expect(recentHosts()).toEqual([]);
  });
});
