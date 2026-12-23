import { describe, expect, it } from 'vitest';
import { parseBRLToCents, totalCents, formatBRL } from '../../src/billing.js';

describe('billing in cents', () => {
  it('parses Brazilian money text into cents', () => {
    expect(parseBRLToCents('12,50')).toBe(1250);
    expect(parseBRLToCents('0,90')).toBe(90);
    expect(parseBRLToCents('1.234,00')).toBe(123400);
    expect(parseBRLToCents('R$ 6,50')).toBe(650);
  });

  it('rejects text that is not money', () => {
    expect(() => parseBRLToCents('abc')).toThrow(TypeError);
    expect(() => parseBRLToCents('12.5')).toThrow(TypeError);
  });

  it('sums lines with quantities without float errors', () => {
    expect(
      totalCents([
        { priceCents: 650, qty: 3 },
        { priceCents: 410, qty: 1 },
      ]),
    ).toBe(2360);
    expect(totalCents([])).toBe(0);
  });

  it('rejects invalid lines', () => {
    expect(() => totalCents([{ priceCents: 1.5, qty: 1 }])).toThrow(TypeError);
    expect(() => totalCents([{ priceCents: 1, qty: -1 }])).toThrow(TypeError);
  });

  it('formats cents as R$ with a comma', () => {
    expect(formatBRL(2360)).toBe('R$ 23,60');
    expect(formatBRL(5)).toBe('R$ 0,05');
    expect(formatBRL(0)).toBe('R$ 0,00');
  });
});
