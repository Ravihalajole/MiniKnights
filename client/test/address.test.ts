import { normalizeHost } from '../src/net/address';

describe('host address parsing', () => {
  it('adds the default port when only an IP is typed', () => {
    expect(normalizeHost('192.168.1.20')).toBe('192.168.1.20:8080');
    expect(normalizeHost(' 192.168.1.20 ')).toBe('192.168.1.20:8080');
  });

  it('keeps an explicit port', () => {
    expect(normalizeHost('192.168.1.20:9000')).toBe('192.168.1.20:9000');
    expect(normalizeHost('host.lan:8080')).toBe('host.lan:8080');
  });

  it('strips the scheme and any path', () => {
    expect(normalizeHost('http://192.168.1.20:8080/')).toBe('192.168.1.20:8080');
    expect(normalizeHost('https://gamebox.lan')).toBe('gamebox.lan:8080');
    expect(normalizeHost('192.168.1.20/play')).toBe('192.168.1.20:8080');
  });

  it('treats blank input as "no server set"', () => {
    expect(normalizeHost('')).toBe('');
    expect(normalizeHost('   ')).toBe('');
  });
});
