import { enqueueInput, takeInput, type InputCmd } from '../src/room/input';
import type { PlayerEnt } from '../src/room/state';

function cmd(seq: number): InputCmd {
  return { seq, mx: 1, my: 0, ax: 1, ay: 0, btn: 0, dt: 1 };
}

function player(): PlayerEnt {
  return { input: null, inputQueue: [], ackSeq: 0, lastInputAt: 0 } as unknown as PlayerEnt;
}

describe('server input queue', () => {
  it('consumes exactly one input per tick and acks only that input', () => {
    const p = player();
    enqueueInput(p, cmd(1));
    enqueueInput(p, cmd(2));
    enqueueInput(p, cmd(3));

    takeInput(p);
    expect(p.input?.seq).toBe(1);
    expect(p.ackSeq).toBe(1);
    expect(p.inputQueue).toHaveLength(2);

    takeInput(p);
    expect(p.input?.seq).toBe(2);
    expect(p.ackSeq).toBe(2);

    takeInput(p);
    expect(p.input?.seq).toBe(3);
    expect(p.ackSeq).toBe(3);
  });

  it('clears the tick input when the queue runs dry without moving the ack', () => {
    const p = player();
    enqueueInput(p, cmd(7));
    takeInput(p);
    expect(p.ackSeq).toBe(7);

    takeInput(p);
    expect(p.input).toBeNull();
    expect(p.ackSeq).toBe(7);
  });

  it('caps a burst and keeps the newest commands', () => {
    const p = player();
    for (let seq = 1; seq <= 12; seq++) enqueueInput(p, cmd(seq));
    expect(p.inputQueue).toHaveLength(8);
    expect(p.inputQueue?.[0]?.seq).toBe(5);
    expect(p.inputQueue?.[7]?.seq).toBe(12);
  });

  it('clamps the reported view lag before it reaches hit resolution', () => {
    const p = player();
    enqueueInput(p, { ...cmd(1), lag: 999 });
    takeInput(p);
    expect(p.lagMs).toBe(180);

    enqueueInput(p, { ...cmd(2), lag: -50 });
    takeInput(p);
    expect(p.lagMs).toBe(0);
  });
});
