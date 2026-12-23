import { describe, it } from 'vitest';
import * as fc from 'fast-check';
import { readWeightChange } from '../../src/weight.js';

const unitArb = fc.integer({ min: 60, max: 1000 });
const countArb = fc.integer({ min: -6, max: 6 });

describe('readWeightChange properties', () => {
  it('recovers the exact item count when the reading is exact', () => {
    fc.assert(
      fc.property(unitArb, countArb, fc.integer({ min: 0, max: 5000 }), (unitG, count, base) => {
        const beforeG = base + 10000;
        const afterG = beforeG - count * unitG;
        const r = readWeightChange({ beforeG, afterG, unitG });
        return r.units === count && r.status === 'ok';
      }),
    );
  });

  it('keeps the count when noise stays inside the tolerance', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 60, max: 1000 }),
        countArb,
        fc.integer({ min: -25, max: 25 }),
        (unitG, count, noise) => {
          const beforeG = 20000;
          const afterG = beforeG - count * unitG - noise;
          const r = readWeightChange({ beforeG, afterG, unitG });
          return r.units === count && r.status === 'ok';
        },
      ),
    );
  });

  it('never says ok when the residual is larger than the tolerance', () => {
    fc.assert(
      fc.property(
        unitArb,
        fc.integer({ min: 0, max: 20000 }),
        fc.integer({ min: 0, max: 20000 }),
        (unitG, beforeG, afterG) => {
          const r = readWeightChange({ beforeG, afterG, unitG });
          return r.status === 'ok' || Math.abs(r.residualG) > 25;
        },
      ),
    );
  });
});
