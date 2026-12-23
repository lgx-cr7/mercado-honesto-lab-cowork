import { describe, expect, it, vi } from 'vitest';
import { createEventQueue } from '../../src/queue.js';

const ev = (id) => ({ id, type: 'purchase' });

describe('createEventQueue', () => {
  it('keeps events and sends them in order', async () => {
    const q = createEventQueue();
    q.enqueue(ev('a'));
    q.enqueue(ev('b'));
    const sent = [];
    const r = await q.flush(async (e) => sent.push(e.id));
    expect(sent).toEqual(['a', 'b']);
    expect(r).toEqual({ sent: 2, remaining: 0, busy: false });
    expect(q.size).toBe(0);
  });

  it('does not queue the same event id twice', async () => {
    const q = createEventQueue();
    expect(q.enqueue(ev('a'))).toBe(true);
    expect(q.enqueue(ev('a'))).toBe(false);
    expect(q.size).toBe(1);
  });

  it('does not queue again an event that was already sent', async () => {
    const q = createEventQueue();
    q.enqueue(ev('a'));
    await q.flush(async () => {});
    expect(q.enqueue(ev('a'))).toBe(false);
    expect(q.size).toBe(0);
  });

  it('stops at the first failure and keeps the rest', async () => {
    const q = createEventQueue();
    q.enqueue(ev('a'));
    q.enqueue(ev('b'));
    q.enqueue(ev('c'));
    const send = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('down'));
    const r = await q.flush(send);
    expect(r).toEqual({ sent: 1, remaining: 2, busy: false });
    expect(send).toHaveBeenCalledTimes(2);
    expect(q.size).toBe(2);
  });

  it('does not send twice when flush is called while another flush runs', async () => {
    const q = createEventQueue();
    q.enqueue(ev('a'));
    const send = vi.fn(() => new Promise((resolve) => setTimeout(resolve, 5)));
    const first = q.flush(send);
    const second = await q.flush(send);
    await first;
    expect(second.busy).toBe(true);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('refuses new events when full', () => {
    const q = createEventQueue({ maxSize: 1 });
    q.enqueue(ev('a'));
    expect(() => q.enqueue(ev('b'))).toThrow(RangeError);
  });

  it('rejects events without an id', () => {
    const q = createEventQueue();
    expect(() => q.enqueue({ type: 'purchase' })).toThrow(TypeError);
  });
});
