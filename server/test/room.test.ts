import { encodeLook, type S2C } from '@shared';
import type { Connection } from '../src/net/connection';
import { Room } from '../src/room/room';
import type { GameMatch } from '../src/room/gamematch';

function fakeConn(sent: S2C[]): Connection {
  return {
    send: (msg: S2C) => sent.push(msg),
    sendError: (code: string, message: string) => sent.push({ t: 'err', code, message }),
  } as unknown as Connection;
}

function makeRoom(): { room: Room; host: number; sent: S2C[] } {
  const sent: S2C[] = [];
  const room = new Room(
    'TEST',
    'pvp',
    { conn: fakeConn(sent), name: 'Host', look: encodeLook({ skin: 1 }), skill: 0, token: 't1' },
    { onEmpty: () => {}, onPlayerRemoved: () => {} },
  );
  room.addPlayer(fakeConn(sent), 'Guest', 't2', encodeLook({ skin: 2, outfit: 1 }), 1);
  return { room, host: 1, sent };
}

describe('Room — PvP vote and rematch wiring', () => {
  it('advertises only joinable lobby rooms to LAN discovery', () => {
    const { room, host } = makeRoom();
    expect(room.discoveryView()).toEqual({
      code: 'TEST',
      mode: 'pvp',
      players: 2,
      hostName: 'Host',
    });
    for (const p of room.players.values()) room.handle(p, { t: 'ready', ready: true });
    room.handle(room.players.get(host)!, { t: 'start' });
    expect(room.discoveryView()).toBeNull();
    room.dispose();
  });

  it('starts the voted arena and exposes the votes in the lobby view', () => {
    const { room, host, sent } = makeRoom();
    const guest = [...room.players.values()].find((p) => p.id !== host)!;
    room.handle(room.players.get(host)!, { t: 'vote', arenaId: 'ruins' });
    room.handle(guest, { t: 'vote', arenaId: 'ruins' });
    expect(room.roomView().votes).toHaveLength(2);

    for (const p of room.players.values()) room.handle(p, { t: 'ready', ready: true });
    room.handle(room.players.get(host)!, { t: 'start' });
    expect(room.state).toBe('playing');
    expect(room.matchStart?.arenaId).toBe('ruins');
    expect(room.matchStart?.mode).toBe('pvp');
    expect(room.matchStart?.players.find((p) => p.id === guest.id)?.look).toBe(
      encodeLook({ skin: 2, outfit: 1 }),
    );
    expect(sent.some((m) => m.t === 'start' && m.match.arenaId === 'ruins')).toBe(true);
    room.dispose();
  });

  it('uses the host pick even when the guest votes for a different arena', () => {
    const { room, host } = makeRoom();
    const guest = [...room.players.values()].find((p) => p.id !== host)!;
    room.handle(room.players.get(host)!, { t: 'vote', arenaId: 'park' });
    room.handle(guest, { t: 'vote', arenaId: 'ruins' });
    expect(room.roomView().hostArenaId).toBe('park');
    for (const p of room.players.values()) room.handle(p, { t: 'ready', ready: true });
    room.handle(room.players.get(host)!, { t: 'start' });
    expect(room.matchStart?.arenaId).toBe('park');
    room.dispose();
  });

  it('syncs avatar looks and profile edits through the lobby view', () => {
    const { room, host, sent } = makeRoom();
    const guest = [...room.players.values()].find((p) => p.id !== host)!;
    const before = room.roomView().players.find((p) => p.id === guest.id)!;
    expect(before.look).toBe(encodeLook({ skin: 2, outfit: 1 }));

    const look = encodeLook({ skin: 3, outfit: 2, headwear: 4 });
    room.handle(guest, { t: 'profile', name: 'Renamed', skill: 2, look });
    const after = room.roomView().players.find((p) => p.id === guest.id)!;
    expect(after.name).toBe('Renamed');
    expect(after.skill).toBe(2);
    expect(after.look).toBe(look);
    expect(sent.some((m) => m.t === 'room')).toBe(true);
    room.dispose();
  });

  it('only the host can rematch, and a rematch returns the room to the lobby', () => {
    const { room, host, sent } = makeRoom();
    const guest = [...room.players.values()].find((p) => p.id !== host)!;
    for (const p of room.players.values()) room.handle(p, { t: 'ready', ready: true });
    room.handle(room.players.get(host)!, { t: 'start' });
    room.match = { finished: true } as GameMatch;

    room.handle(guest, { t: 'rematch' });
    expect(room.state).toBe('playing');
    expect(sent.some((m) => m.t === 'err' && m.code === 'NOT_HOST')).toBe(true);

    room.handle(room.players.get(host)!, { t: 'rematch' });
    expect(room.state).toBe('lobby');
    expect(room.match).toBeNull();
    expect(sent.some((m) => m.t === 'matchEnd' && m.winnerId === null)).toBe(true);
    room.dispose();
  });

  it('starts every match from a fresh input ack baseline', () => {
    const { room, host } = makeRoom();
    const guest = [...room.players.values()].find((p) => p.id !== host)!;
    const tick = (room as unknown as { tick: () => void }).tick.bind(room);
    const ready = (): void => {
      for (const p of room.players.values()) room.handle(p, { t: 'ready', ready: true });
    };
    const input = (seq: number) =>
      room.handle(guest, { t: 'input', seq, mx: 0, my: 0, ax: 1, ay: 0, btn: 0, dt: 1 });

    ready();
    room.handle(room.players.get(host)!, { t: 'start' });
    for (let i = 1; i <= 30; i++) {
      input(i);
      tick();
    }
    expect(guest.ackSeq).toBe(30);

    room.match = { finished: true } as GameMatch;
    room.handle(room.players.get(host)!, { t: 'rematch' });
    ready();
    room.handle(room.players.get(host)!, { t: 'start' });
    // A new scene counts from 1 again. If the old high-water mark survived,
    // the client would treat every command as already acked, drop its pending
    // list on each snapshot and lose prediction for the whole match.
    expect(guest.ackSeq).toBe(0);
    input(1);
    tick();
    expect(guest.ackSeq).toBe(1);
    room.dispose();
  });

  it('sends a PvP snapshot every simulation tick', () => {
    const { room, host, sent } = makeRoom();
    for (const p of room.players.values()) room.handle(p, { t: 'ready', ready: true });
    room.handle(room.players.get(host)!, { t: 'start' });
    sent.length = 0;
    const tick = (room as unknown as { tick: () => void }).tick.bind(room);
    for (let i = 0; i < 6; i++) tick();
    expect(sent.filter((m) => m.t === 'snap').length).toBe(6 * room.players.size);
    room.dispose();
  });

  it('rejects arena votes while a match is running', () => {
    const { room, host, sent } = makeRoom();
    for (const p of room.players.values()) room.handle(p, { t: 'ready', ready: true });
    room.handle(room.players.get(host)!, { t: 'start' });
    room.handle(room.players.get(host)!, { t: 'vote', arenaId: 'ruins' });
    expect(sent.some((m) => m.t === 'err' && m.code === 'IN_PROGRESS')).toBe(true);
    room.dispose();
  });
});

describe('Room — host migration and reconnect', () => {
  it('promotes the next connected player when the host leaves the lobby', () => {
    const { room, host } = makeRoom();
    const guest = [...room.players.values()].find((p) => p.id !== host)!;
    room.removePlayer(host, 'left');
    expect(room.hostId).toBe(guest.id);
    const view = room.roomView();
    expect(view.hostId).toBe(guest.id);
    expect(view.players.find((p) => p.id === guest.id)?.host).toBe(true);
    expect(view.players.some((p) => p.id === host)).toBe(false);
    room.dispose();
  });

  it('restores a disconnected slot by token instead of creating a new player', () => {
    const { room, host, sent } = makeRoom();
    const guest = [...room.players.values()].find((p) => p.id !== host)!;
    const conn = guest.conn!;
    room.onDisconnect(guest, conn);
    expect(guest.connected).toBe(false);
    expect(room.players.has(guest.id)).toBe(true);

    const back = room.rebind('t2', fakeConn(sent));
    expect(back?.id).toBe(guest.id);
    expect(back?.connected).toBe(true);
    expect(room.players.size).toBe(2);
    room.dispose();
  });

  it('keeps the host slot when the host reconnects after a drop', () => {
    const { room, host, sent } = makeRoom();
    const hostEnt = room.players.get(host)!;
    const conn = hostEnt.conn!;
    room.onDisconnect(hostEnt, conn);
    const back = room.rebind('t1', fakeConn(sent));
    expect(back?.id).toBe(host);
    expect(room.hostId).toBe(host);
    room.dispose();
  });
});

describe('Room — dynamic player capacity', () => {
  it('keeps allocating unique ids past the old six-player cap', () => {
    const sent: S2C[] = [];
    const room = new Room(
      'GROW',
      'coop',
      { conn: fakeConn(sent), name: 'Host', look: 0, skill: 0, token: 'h' },
      { onEmpty: () => {}, onPlayerRemoved: () => {} },
    );
    for (let i = 0; i < 10; i++) {
      const result = room.addPlayer(fakeConn(sent), `P${i}`, `t${i}`, 0, 0);
      expect(result.player).toBeDefined();
    }
    expect(room.players.size).toBe(11);
    expect(new Set(room.players.keys()).size).toBe(11);
    expect(room.discoveryView()?.players).toBe(11);
    room.dispose();
  });
});
