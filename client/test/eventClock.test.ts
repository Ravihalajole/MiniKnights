import { enqueueEventBatch, takeDueEventBatches } from '../src/net/eventClock';

describe('event clock', () => {
  it('holds events until the render clock reaches their snapshot time', () => {
    const q: { at: number; evs: number[] }[] = [];
    enqueueEventBatch(q, 1066, [3]);
    enqueueEventBatch(q, 1100, [4, 5]);
    expect(takeDueEventBatches(q, 1000)).toEqual([]);
    expect(takeDueEventBatches(q, 1066)).toEqual([3]);
    expect(q).toHaveLength(1);
    expect(takeDueEventBatches(q, 2000)).toEqual([4, 5]);
    expect(q).toHaveLength(0);
  });

  it('keeps the newest batches when a long stall fills the queue', () => {
    const q: { at: number; evs: number[] }[] = [];
    for (let i = 0; i < 10; i++) enqueueEventBatch(q, 1000 + i, [i], 4);
    expect(q.map((b) => b.at)).toEqual([1006, 1007, 1008, 1009]);
  });

  it('ignores empty event lists', () => {
    const q: { at: number; evs: number[] }[] = [];
    enqueueEventBatch(q, 1000, []);
    expect(q).toHaveLength(0);
  });
});
