import {
  BTN,
  ENT,
  MAX_PLAYERS_PVP,
  PROTOCOL_VERSION,
  makeEnt,
  parseClientMessage,
  sanitizeName,
  encodeLook,
  isCode,
  normalizeCode,
  type Ent,
} from '@shared';

function validInput(overrides: Record<string, unknown> = {}) {
  return { t: 'input', seq: 10, mx: 0.5, my: -0.5, ax: 1, ay: 0, btn: BTN.FIRE, dt: 1, ...overrides };
}

describe('protocol guards', () => {
  it('accepts a valid hello and rejects a version mismatch', () => {
    const ok = parseClientMessage({ t: 'hello', v: PROTOCOL_VERSION, name: '  Sir   Knight  ', look: 0, skill: 0 });
    expect(ok.ok).toBe(true);
    if (ok.ok && ok.msg.t === 'hello') expect(ok.msg.name).toBe('Sir Knight');

    const bad = parseClientMessage({ t: 'hello', v: 99, name: 'X', look: 0, skill: 0 });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.code).toBe('VERSION');
  });

  it('carries a validated layered look and skill in hello and profile edits', () => {
    const look = encodeLook({ skin: 2, outfit: 1, headwear: 3 });
    const hello = parseClientMessage({ t: 'hello', v: PROTOCOL_VERSION, name: 'Ace', look, skill: 2 });
    expect(hello.ok).toBe(true);
    if (hello.ok && hello.msg.t === 'hello') {
      expect(hello.msg.look).toBe(look);
      expect(hello.msg.skill).toBe(2);
    }

    const badHello = parseClientMessage({ t: 'hello', v: PROTOCOL_VERSION, name: 'Ace', look: 0xfffffff });
    expect(badHello.ok).toBe(false);

    const profile = parseClientMessage({ t: 'profile', name: '  New  Name ', look, skill: 1 });
    expect(profile.ok).toBe(true);
    if (profile.ok && profile.msg.t === 'profile') {
      expect(profile.msg.name).toBe('New Name');
      expect(profile.msg.skill).toBe(1);
      expect(profile.msg.look).toBe(look);
    }

    expect(parseClientMessage({ t: 'profile' }).ok).toBe(false);
    expect(parseClientMessage({ t: 'profile', look: -2 }).ok).toBe(false);
    const badSkill = parseClientMessage({ t: 'profile', skill: 99 });
    expect(badSkill.ok).toBe(true);
    if (badSkill.ok && badSkill.msg.t === 'profile') expect(badSkill.msg.skill).toBe(0);
  });

  it('sanitizes names and validates room codes', () => {
    expect(sanitizeName('   ')).toBeNull();
    expect(sanitizeName('a\u0000b\u0007c')).toBe('abc');
    expect(sanitizeName('x'.repeat(40))?.length).toBe(12);
    expect(isCode('ABCD')).toBe(true);
    expect(isCode('ABCI')).toBe(false);
    expect(isCode('AB0D')).toBe(false);
    expect(normalizeCode(' ab-cd ')).toBe('ABCD');
  });

  it('clamps movement and masks button bits', () => {
    const res = parseClientMessage(validInput({ mx: 9, my: -9, ax: NaN, btn: 9999 }));
    expect(res.ok).toBe(true);
    if (res.ok && res.msg.t === 'input') {
      expect(res.msg.mx).toBe(1);
      expect(res.msg.my).toBe(-1);
      expect(res.msg.ax).toBe(0);
      expect(res.msg.btn).toBe(255);
    }
  });

  it('rejects unknown message types with a strike', () => {
    const res = parseClientMessage({ t: 'dance' });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe('UNKNOWN_MESSAGE');
      expect(res.strike).toBe(true);
    }
  });

  it('never throws on 1,000 fuzzed frames', () => {
    let seed = 1234567;
    const rand = (): number => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const values: unknown[] = [
      null,
      undefined,
      0,
      -1,
      NaN,
      Infinity,
      'x',
      'ABCD',
      [],
      {},
      true,
      () => 0,
      new Array(8).fill(1),
    ];
    for (let i = 0; i < 1000; i++) {
      const shape = Math.floor(rand() * 5);
      let frame: unknown;
      if (shape === 0) frame = values[Math.floor(rand() * values.length)];
      else if (shape === 1) frame = { t: values[Math.floor(rand() * values.length)] };
      else if (shape === 2) frame = { t: 'input', seq: rand() * 1e12, mx: rand() * 10 - 5, my: rand() * 10 - 5, ax: rand() * 10 - 5, ay: rand() * 10 - 5, btn: rand() * 1e6, dt: rand() * 10 };
      else if (shape === 3) frame = { t: 'hello', v: rand() * 4, name: rand().toString(36), look: rand() > 0.5 ? 0 : 0xfffffff, token: rand() > 0.8 ? 12345 : 'abc' };
      else frame = { t: 'create', mode: rand() > 0.5 ? 'pvp' : 'x', maxPlayers: rand() * 10 };
      expect(() => parseClientMessage(frame)).not.toThrow();
    }
  });

  it('encodes a 6-player, 80-entity snapshot under 6 KiB', () => {
    const ents: Ent[] = [];
    for (let i = 1; i <= 6; i++) {
      ents.push(makeEnt(i, ENT.Player, 200 + i * 40, 300, 150, -30, 1.234, 100, 140, 1, 17, i - 1));
    }
    for (let i = 0; i < MAX_PLAYERS_PVP * 12 + 2; i++) {
      ents.push(makeEnt(1000 + i, ENT.Bullet, 500.5 + i * 3, 200.2, 620, 0, 0.5, 0, 0, 0, 0, 1));
    }
    const snap = {
      t: 'snap' as const,
      tick: 12345,
      ack: 9999,
      time: Date.now(),
      you: { id: 1, hp: 100, maxHp: 140, weapons: [{ id: 'pistol', ammo: 12, reserve: -1, reloading: false, reloadMs: 0 }, { id: 'pistol', ammo: 12, reserve: -1, reloading: false, reloadMs: 0 }], active: 0 as const, dashCd: 0, dashMax: 1.4, alive: true, respawnInMs: 0, kills: 3, deaths: 1 },
      ents,
      ev: [[1, 100, 100, 0.5, 1, 0], [3, 200, 200, 1, 2, 0]],
    };
    const bytes = JSON.stringify(snap).length;
    expect(ents.length).toBe(80);
    expect(bytes).toBeLessThan(6 * 1024);
  });
});
