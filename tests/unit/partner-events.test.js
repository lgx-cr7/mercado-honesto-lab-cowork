import { describe, expect, it } from 'vitest';
import { createPartnerEvent, EVENT_TYPES } from '../../src/partner-events.js';

describe('createPartnerEvent', () => {
  it('builds an event with a stable id from session and sequence', () => {
    const e = createPartnerEvent({
      sessionId: 'S-7',
      type: 'row_out',
      seq: 2,
      data: { row: 'freezer_bebida' },
    });
    expect(e).toEqual({
      id: 'S-7:row_out:2',
      type: 'row_out',
      sessionId: 'S-7',
      data: { row: 'freezer_bebida' },
    });
  });

  it('knows the four event types', () => {
    expect(EVENT_TYPES).toEqual(['authorize', 'row_out', 'row_in', 'purchase']);
  });

  it('rejects unknown types and missing session ids', () => {
    expect(() => createPartnerEvent({ sessionId: 'S-1', type: 'x', seq: 1 })).toThrow(TypeError);
    expect(() => createPartnerEvent({ sessionId: '', type: 'purchase', seq: 1 })).toThrow(
      TypeError,
    );
    expect(() => createPartnerEvent({ sessionId: 'S-1', type: 'purchase', seq: 0 })).toThrow(
      TypeError,
    );
  });
});
