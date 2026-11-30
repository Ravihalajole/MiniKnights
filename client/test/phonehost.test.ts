import {
  guestHint,
  isLoopbackAddress,
  parseServerEvent,
  phoneHostAddress,
} from '../src/net/phonehost';

describe('phone host addressing', () => {
  it('points the hosting phone at itself', () => {
    expect(phoneHostAddress()).toBe('127.0.0.1:8080');
    expect(phoneHostAddress(9000)).toBe('127.0.0.1:9000');
  });

  it('recognises addresses that mean "this device"', () => {
    expect(isLoopbackAddress('127.0.0.1:8080')).toBe(true);
    expect(isLoopbackAddress(' 127.0.0.1 ')).toBe(true);
    expect(isLoopbackAddress('localhost:8080')).toBe(true);
    expect(isLoopbackAddress('http://127.0.0.1:8080/ws')).toBe(true);
  });

  it('never mistakes a real host for the phone', () => {
    expect(isLoopbackAddress('192.168.1.20:8080')).toBe(false);
    expect(isLoopbackAddress('10.0.0.5')).toBe(false);
    expect(isLoopbackAddress('192.168.43.1:8080')).toBe(false);
    expect(isLoopbackAddress('')).toBe(false);
  });

  it('tells the host what to read out to the other players', () => {
    expect(guestHint('192.168.43.1', 8080)).toBe('Guests: 192.168.43.1:8080');
    expect(guestHint(null, 8080)).toContain('port 8080');
  });
});

describe('phone host bridge messages', () => {
  it('reads the ready message the Node side posts', () => {
    const event = parseServerEvent({
      eventName: 'mk-server',
      args: [{ port: 8080, lan: ['192.168.43.1'], primary: '192.168.43.1' }],
    });
    expect(event).toEqual({
      kind: 'ready',
      host: { port: 8080, lan: ['192.168.43.1'], primary: '192.168.43.1' },
    });
  });

  it('reads the failure message the Node side posts', () => {
    const event = parseServerEvent({
      eventName: 'mk-server-error',
      args: [{ message: 'EADDRINUSE' }],
    });
    expect(event).toEqual({ kind: 'error', message: 'EADDRINUSE' });
  });

  it('ignores the plugin send() channel and malformed payloads', () => {
    // send() always arrives as eventName "message"; the app cannot use it.
    expect(parseServerEvent({ eventName: 'message', args: [{ port: 8080 }] })).toBeNull();
    expect(parseServerEvent({ eventName: 'mk-server', args: [] })).toBeNull();
    expect(parseServerEvent({ eventName: 'mk-server', args: [{ lan: [] }] })).toBeNull();
  });

  it('tolerates a ready message without LAN details', () => {
    const event = parseServerEvent({ eventName: 'mk-server', args: [{ port: 9000 }] });
    expect(event).toEqual({
      kind: 'ready',
      host: { port: 9000, lan: [], primary: null },
    });
  });
});
