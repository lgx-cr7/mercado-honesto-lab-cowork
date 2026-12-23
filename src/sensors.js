// Sensores: freezer quente trava a porta e avisa a equipe.
const OK_MAX_C = -18;
const LOCK_ABOVE_C = -12;

function assertNumber(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${name} precisa ser um número`);
  }
}

export function readFreezer(temperatureC) {
  assertNumber(temperatureC, 'temperatureC');
  if (temperatureC <= OK_MAX_C) {
    return { state: 'ok', doorLocked: false, alertTeam: false };
  }
  if (temperatureC <= LOCK_ABOVE_C) {
    return { state: 'warning', doorLocked: false, alertTeam: false };
  }
  return { state: 'hot', doorLocked: true, alertTeam: true };
}

export function readEnvironment({ tempC, humidityPct }) {
  assertNumber(tempC, 'tempC');
  assertNumber(humidityPct, 'humidityPct');
  if (humidityPct < 0 || humidityPct > 100) {
    throw new RangeError('umidade precisa estar entre 0 e 100');
  }
  const alerts = [];
  if (tempC > 30) alerts.push('temperatura_alta');
  if (humidityPct > 70) alerts.push('umidade_alta');
  return { alerts };
}
