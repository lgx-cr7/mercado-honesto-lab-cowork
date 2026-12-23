// Leitura de balança por fileira: converte a variação de peso em quantidade de itens.
export const DEFAULT_TOLERANCE_G = 25;

function assertNonNegativeNumber(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new TypeError(`${name} precisa ser um número maior ou igual a zero`);
  }
}

/**
 * @param {{beforeG: number, afterG: number, unitG: number, toleranceG?: number}} input
 * @returns {{units: number, status: 'ok'|'doubt', residualG: number}}
 *   units > 0 = saiu; units < 0 = voltou.
 */
export function readWeightChange({ beforeG, afterG, unitG, toleranceG = DEFAULT_TOLERANCE_G }) {
  assertNonNegativeNumber(beforeG, 'beforeG');
  assertNonNegativeNumber(afterG, 'afterG');
  assertNonNegativeNumber(toleranceG, 'toleranceG');
  if (typeof unitG !== 'number' || !Number.isFinite(unitG) || unitG <= 0) {
    throw new TypeError('unitG precisa ser maior que zero');
  }
  if (unitG <= 2 * toleranceG) {
    throw new RangeError('item leve demais para a tolerância: a leitura ficaria ambígua');
  }
  const diffG = beforeG - afterG;
  const units = Math.round(diffG / unitG) + 0; // +0 evita -0
  const residualG = Math.round(diffG - units * unitG);
  const status = Math.abs(residualG) <= toleranceG ? 'ok' : 'doubt';
  return { units, status, residualG: residualG + 0 };
}
