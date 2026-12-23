import { describe, expect, it } from 'vitest';
import { MODES, decideCharge } from '../../src/policy.js';
import { canUnlock, SAMPLE_PEOPLE } from '../../src/people.js';

const ok = (units) => ({ units, status: 'ok', residualG: 0 });
const doubt = (units) => ({ units, status: 'doubt', residualG: 130 });

describe('decideCharge', () => {
  it('asks for confirmation in the recommended mode', () => {
    expect(decideCharge({ mode: MODES.SUGGEST, reading: ok(1) })).toBe('ask_confirmation');
  });

  it('charges by itself in automatic mode', () => {
    expect(decideCharge({ mode: MODES.AUTO, reading: ok(1) })).toBe('charge');
  });

  it('always asks when the weight does not match', () => {
    expect(decideCharge({ mode: MODES.AUTO, reading: doubt(1) })).toBe('ask_confirmation');
  });

  it('does nothing when no item moved', () => {
    expect(decideCharge({ mode: MODES.AUTO, reading: ok(0) })).toBe('nothing');
  });

  it('marks a returned item', () => {
    expect(decideCharge({ mode: MODES.AUTO, reading: ok(-1) })).toBe('return');
  });

  it('rejects an unknown mode', () => {
    expect(() => decideCharge({ mode: 'outro', reading: ok(1) })).toThrow(RangeError);
  });
});

describe('canUnlock', () => {
  it('allows a person with a payment method', () => {
    const ana = SAMPLE_PEOPLE.find((p) => p.id === 'ana');
    expect(canUnlock(ana)).toEqual({ allowed: true, reason: null });
  });

  it('does not unlock for a person without a payment method', () => {
    const bruno = SAMPLE_PEOPLE.find((p) => p.id === 'bruno');
    expect(canUnlock(bruno)).toEqual({ allowed: false, reason: 'sem_forma_de_pagamento' });
  });

  it('has a visitor who identifies by QR code', () => {
    const v = SAMPLE_PEOPLE.find((p) => p.id === 'visitante');
    expect(v.method).toBe('qr');
    expect(canUnlock(v).allowed).toBe(true);
  });
});
