import {
  DISCOVERY_VERSION,
  broadcastAddress,
  parseDiscoveryBeacon,
  roomName,
} from '../src/discovery';

describe('room display names', () => {
  it('derives the host name and falls back for an empty one', () => {
    expect(roomName('Ace')).toBe("Ace's Room");
    expect(roomName('  Sir Knight  ')).toBe("Sir Knight's Room");
    expect(roomName('')).toBe('Room');
    expect(roomName('   ')).toBe('Room');
  });
});

describe('LAN discovery beacons', () => {
  it('reads a valid room list', () => {
    expect(
      parseDiscoveryBeacon({
        t: 'mk-rooms',
        v: DISCOVERY_VERSION,
        port: 8080,
        rooms: [
          { code: 'abcd', players: 2, hostName: '  Sir Knight  ' },
          { code: 'WXYZ', players: 9, hostName: '' },
        ],
      }),
    ).toEqual({
      t: 'mk-rooms',
      v: DISCOVERY_VERSION,
      port: 8080,
      rooms: [
        { code: 'ABCD', players: 2, hostName: 'Sir Knight' },
        { code: 'WXYZ', players: 9, hostName: '' },
      ],
    });
  });

  it('drops malformed and unjoinable rooms', () => {
    expect(parseDiscoveryBeacon(null)).toBeNull();
    expect(parseDiscoveryBeacon({ t: 'mk-rooms', v: 99, port: 8080, rooms: [] })).toBeNull();
    expect(parseDiscoveryBeacon({ t: 'mk-rooms', v: 1, port: 0, rooms: [{}] })).toBeNull();
    expect(
      parseDiscoveryBeacon({
        t: 'mk-rooms',
        v: 1,
        port: 8080,
        rooms: [{ code: 'BAD', players: 1 }, { code: '???', players: 1 }],
      }),
    ).toBeNull();
  });

  it('accepts only the current version and a real port', () => {
    expect(parseDiscoveryBeacon({ t: 'mk-rooms', v: DISCOVERY_VERSION, port: 70000, rooms: [] })).toBeNull();
    expect(parseDiscoveryBeacon({ t: 'mk-discover', v: 1, port: 8080, rooms: [] })).toBeNull();
  });
});

describe('LAN broadcast addresses', () => {
  it('derives the directed broadcast from the netmask', () => {
    expect(broadcastAddress('192.168.1.20', '255.255.255.0')).toBe('192.168.1.255');
    expect(broadcastAddress('10.0.4.7', '255.255.0.0')).toBe('10.0.255.255');
    expect(broadcastAddress('172.16.5.9', '255.255.255.192')).toBe('172.16.5.63');
  });

  it('rejects malformed interfaces', () => {
    expect(broadcastAddress('192.168.1.20', '0.0.0.0')).toBeNull();
    expect(broadcastAddress('nope', '255.255.255.0')).toBeNull();
    expect(broadcastAddress('192.168.1.20', '255.255.255')).toBeNull();
  });
});
