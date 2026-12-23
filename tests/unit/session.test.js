import { describe, expect, it, vi } from 'vitest';
import { createCheckoutSessions } from '../../src/session.js';

describe('createCheckoutSessions', () => {
  it('charges once and returns the result', async () => {
    const gateway = vi.fn(async () => ({ status: 'paid' }));
    const sessions = createCheckoutSessions(gateway);
    const r = await sessions.finalize('S-1', { totalCents: 650 });
    expect(r).toEqual({ status: 'paid', duplicate: false });
    expect(gateway).toHaveBeenCalledTimes(1);
  });

  it('does not charge twice for the same session id', async () => {
    const gateway = vi.fn(async () => ({ status: 'paid' }));
    const sessions = createCheckoutSessions(gateway);
    await sessions.finalize('S-1', { totalCents: 650 });
    const again = await sessions.finalize('S-1', { totalCents: 650 });
    expect(again).toEqual({ status: 'paid', duplicate: true });
    expect(gateway).toHaveBeenCalledTimes(1);
  });

  it('shares one charge between two calls that arrive at the same time', async () => {
    const gateway = vi.fn(
      () => new Promise((resolve) => setTimeout(() => resolve({ status: 'paid' }), 5)),
    );
    const sessions = createCheckoutSessions(gateway);
    const [a, b] = await Promise.all([
      sessions.finalize('S-2', { totalCents: 100 }),
      sessions.finalize('S-2', { totalCents: 100 }),
    ]);
    expect(gateway).toHaveBeenCalledTimes(1);
    expect(a.duplicate).toBe(false);
    expect(b.duplicate).toBe(true);
  });

  it('lets the session be retried after a failure', async () => {
    const gateway = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ status: 'paid' });
    const sessions = createCheckoutSessions(gateway);
    await expect(sessions.finalize('S-3', { totalCents: 1 })).rejects.toThrow('offline');
    await expect(sessions.finalize('S-3', { totalCents: 1 })).resolves.toEqual({
      status: 'paid',
      duplicate: false,
    });
    expect(gateway).toHaveBeenCalledTimes(2);
  });

  it('rejects an empty session id', async () => {
    const sessions = createCheckoutSessions(async () => ({}));
    await expect(sessions.finalize('', {})).rejects.toThrow(TypeError);
  });
});
