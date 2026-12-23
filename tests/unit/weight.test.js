import { describe, expect, it } from 'vitest';
import { readWeightChange, DEFAULT_TOLERANCE_G } from '../../src/weight.js';

describe('readWeightChange', () => {
  it('reads one item leaving the row (370 g) as one item removed', () => {
    expect(readWeightChange({ beforeG: 1480, afterG: 1110, unitG: 370 })).toEqual({
      units: 1,
      status: 'ok',
      residualG: 0,
    });
  });

  it('reads an item returned to the row as a negative count', () => {
    expect(readWeightChange({ beforeG: 1110, afterG: 1480, unitG: 370 })).toMatchObject({
      units: -1,
      status: 'ok',
    });
  });

  it('accepts a small reading error inside the tolerance', () => {
    const r = readWeightChange({ beforeG: 1480, afterG: 1120, unitG: 370 });
    expect(r.units).toBe(1);
    expect(r.status).toBe('ok');
  });

  it('marks a weight that does not match a whole item as doubt', () => {
    const r = readWeightChange({ beforeG: 1480, afterG: 980, unitG: 370 });
    expect(r.status).toBe('doubt');
  });

  it('returns zero units when nothing changed', () => {
    expect(readWeightChange({ beforeG: 500, afterG: 500, unitG: 370 })).toEqual({
      units: 0,
      status: 'ok',
      residualG: 0,
    });
  });

  it('uses the default tolerance of 25 g', () => {
    expect(DEFAULT_TOLERANCE_G).toBe(25);
    const edge = readWeightChange({ beforeG: 1480, afterG: 1085, unitG: 370 });
    expect(edge.status).toBe('ok');
  });

  it('accepts a custom tolerance', () => {
    const r = readWeightChange({ beforeG: 1480, afterG: 1100, unitG: 370, toleranceG: 5 });
    expect(r.status).toBe('doubt');
  });

  it('refuses items too light for the tolerance (unit must be more than 2x tolerance)', () => {
    expect(() => readWeightChange({ beforeG: 100, afterG: 50, unitG: 50 })).toThrow(RangeError);
    expect(() => readWeightChange({ beforeG: 100, afterG: 50, unitG: 51 })).not.toThrow();
  });

  it('rejects invalid input', () => {
    expect(() => readWeightChange({ beforeG: 1, afterG: 1, unitG: 0 })).toThrow(TypeError);
    expect(() => readWeightChange({ beforeG: -1, afterG: 1, unitG: 10 })).toThrow(TypeError);
    expect(() => readWeightChange({ beforeG: 'x', afterG: 1, unitG: 10 })).toThrow(TypeError);
    expect(() => readWeightChange({ beforeG: 1, afterG: 1, unitG: 10, toleranceG: -1 })).toThrow(
      TypeError,
    );
  });
});
