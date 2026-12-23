import { describe, expect, it } from 'vitest';
import { readFreezer, readEnvironment } from '../../src/sensors.js';

describe('readFreezer', () => {
  it('is ok and unlocked at or below -18 °C', () => {
    expect(readFreezer(-20)).toEqual({ state: 'ok', doorLocked: false, alertTeam: false });
    expect(readFreezer(-18)).toEqual({ state: 'ok', doorLocked: false, alertTeam: false });
  });

  it('is a warning but still unlocked between -18 and -12 °C', () => {
    expect(readFreezer(-15)).toEqual({ state: 'warning', doorLocked: false, alertTeam: false });
    expect(readFreezer(-12)).toEqual({ state: 'warning', doorLocked: false, alertTeam: false });
  });

  it('locks the door and alerts the team when hot (above -12 °C)', () => {
    expect(readFreezer(-11.5)).toEqual({ state: 'hot', doorLocked: true, alertTeam: true });
  });

  it('rejects a non-number reading', () => {
    expect(() => readFreezer('frio')).toThrow(TypeError);
    expect(() => readFreezer(NaN)).toThrow(TypeError);
  });
});

describe('readEnvironment', () => {
  it('has no alerts in a normal room', () => {
    expect(readEnvironment({ tempC: 24, humidityPct: 55 })).toEqual({ alerts: [] });
  });

  it('alerts for a hot room and for high humidity', () => {
    expect(readEnvironment({ tempC: 31, humidityPct: 80 }).alerts).toEqual([
      'temperatura_alta',
      'umidade_alta',
    ]);
  });

  it('rejects invalid readings', () => {
    expect(() => readEnvironment({ tempC: 'x', humidityPct: 10 })).toThrow(TypeError);
    expect(() => readEnvironment({ tempC: 20, humidityPct: 101 })).toThrow(RangeError);
  });
});
