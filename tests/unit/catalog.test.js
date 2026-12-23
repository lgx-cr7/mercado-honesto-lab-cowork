import { describe, expect, it } from 'vitest';
import { ROWS, getRow } from '../../src/catalog.js';

describe('catalog', () => {
  it('has one product per row, all with fictional names', () => {
    expect(ROWS.map((r) => r.id)).toEqual([
      'freezer_bebida',
      'freezer_comida',
      'prateleira_snacks',
    ]);
    for (const row of ROWS) {
      expect(row.product.unitG).toBeGreaterThan(0);
      expect(row.product.priceCents).toBeGreaterThan(0);
    }
  });

  it('marks freezers as having doors and the shelf as not', () => {
    expect(getRow('freezer_bebida').hasDoor).toBe(true);
    expect(getRow('prateleira_snacks').hasDoor).toBe(false);
  });

  it('throws for an unknown row', () => {
    expect(() => getRow('nao_existe')).toThrow(RangeError);
  });
});
