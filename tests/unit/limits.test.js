import { describe, expect, it } from 'vitest';
import { readWeightChange } from '../../src/weight.js';
import { readFreezer, readEnvironment } from '../../src/sensors.js';
import { parseBRLToCents, formatBRL } from '../../src/billing.js';
import { createPartnerEvent } from '../../src/partner-events.js';
import { createEventQueue } from '../../src/queue.js';
import { createCheckoutSessions } from '../../src/session.js';
import { ROWS } from '../../src/catalog.js';
import { SAMPLE_PEOPLE } from '../../src/people.js';

describe('limites de peso', () => {
  it('nenhuma mudança devolve zero de verdade, não -0', () => {
    expect(Object.is(readWeightChange({ beforeG: 10, afterG: 10, unitG: 100 }).units, 0)).toBe(
      true,
    );
  });

  it('reporta o resíduo exato quando há dúvida', () => {
    expect(readWeightChange({ beforeG: 1480, afterG: 980, unitG: 370 }).residualG).toBe(130);
  });

  it('recusa valores que não são números finitos', () => {
    expect(() => readWeightChange({ beforeG: Infinity, afterG: 1, unitG: 100 })).toThrow(TypeError);
    expect(() => readWeightChange({ beforeG: 1, afterG: NaN, unitG: 100 })).toThrow(TypeError);
    expect(() => readWeightChange({ beforeG: 1, afterG: 1, unitG: NaN })).toThrow(TypeError);
    expect(() => readWeightChange({ beforeG: 1, afterG: 1, unitG: 100, toleranceG: 'x' })).toThrow(
      TypeError,
    );
  });

  it('recusa peso final negativo', () => {
    expect(() => readWeightChange({ beforeG: 10, afterG: -1, unitG: 100 })).toThrow(TypeError);
  });
});

describe('limites de sensores', () => {
  it('freezer exatamente em -12 °C ainda não trava', () => {
    expect(readFreezer(-12).doorLocked).toBe(false);
    expect(readFreezer(-11.99).doorLocked).toBe(true);
  });

  it('temperatura ambiente exatamente em 30 °C não alerta; acima de 30 alerta', () => {
    expect(readEnvironment({ tempC: 30, humidityPct: 10 }).alerts).toEqual([]);
    expect(readEnvironment({ tempC: 30.1, humidityPct: 10 }).alerts).toEqual(['temperatura_alta']);
  });

  it('umidade exatamente em 70% não alerta; acima de 70% alerta', () => {
    expect(readEnvironment({ tempC: 20, humidityPct: 70 }).alerts).toEqual([]);
    expect(readEnvironment({ tempC: 20, humidityPct: 70.5 }).alerts).toEqual(['umidade_alta']);
  });

  it('aceita umidade de 0% e de 100%, e recusa fora desses limites', () => {
    expect(() => readEnvironment({ tempC: 20, humidityPct: 0 })).not.toThrow();
    expect(() => readEnvironment({ tempC: 20, humidityPct: 100 })).not.toThrow();
    expect(() => readEnvironment({ tempC: 20, humidityPct: -0.1 })).toThrow(RangeError);
    expect(() => readEnvironment({ tempC: 20, humidityPct: 100.1 })).toThrow(RangeError);
  });

  it('recusa temperatura ambiente que não é número', () => {
    expect(() => readEnvironment({ tempC: NaN, humidityPct: 10 })).toThrow(TypeError);
  });
});

describe('limites de dinheiro', () => {
  it('aceita valor sem separador de milhar e com zero reais', () => {
    expect(parseBRLToCents('1234,00')).toBe(123400);
    expect(parseBRLToCents('0,00')).toBe(0);
    expect(parseBRLToCents('R$1.000,01')).toBe(100001);
  });

  it('recusa centavos com um dígito e separador de milhar errado', () => {
    expect(() => parseBRLToCents('12,5')).toThrow(TypeError);
    expect(() => parseBRLToCents('1,234.00')).toThrow(TypeError);
  });

  it('formata milhares com ponto', () => {
    expect(formatBRL(1000000)).toBe('R$ 10.000,00');
  });
});

describe('limites de evento e sessão', () => {
  it('aceita a sequência 1 (o primeiro evento)', () => {
    expect(createPartnerEvent({ sessionId: 'S-1', type: 'purchase', seq: 1 }).id).toBe(
      'S-1:purchase:1',
    );
  });

  it('recusa sessão só com espaços', async () => {
    const sessions = createCheckoutSessions(async () => ({}));
    await expect(sessions.finalize('   ', {})).rejects.toThrow(TypeError);
  });

  it('a fila aceita nova rodada depois de uma rodada terminar', async () => {
    const q = createEventQueue();
    q.enqueue({ id: 'a', type: 'x' });
    await q.flush(async () => {});
    q.enqueue({ id: 'b', type: 'x' });
    const second = await q.flush(async () => {});
    expect(second).toEqual({ sent: 1, remaining: 0, busy: false });
  });

  it('a fila recusa evento vazio ou nulo', () => {
    const q = createEventQueue();
    expect(() => q.enqueue(null)).toThrow(TypeError);
    expect(() => q.enqueue({ id: '', type: 'x' })).toThrow(TypeError);
  });
});

describe('dados fixos de exemplo', () => {
  it('tem nomes e rótulos fictícios fixos', () => {
    expect(ROWS.map((r) => r.label)).toEqual([
      'Freezer de bebida',
      'Freezer de comida',
      'Prateleira de snacks',
    ]);
    expect(ROWS.map((r) => r.product.name)).toEqual([
      'Refrigerante de cola',
      'Lanche congelado',
      'Biscoito salgado',
    ]);
    expect(SAMPLE_PEOPLE.map((p) => p.name)).toEqual(['Ana Exemplo', 'Bruno Exemplo', 'Visitante']);
  });
});
