// Regra de cobrança: a configuração escolhida decide o que acontece com cada leitura.
export const MODES = Object.freeze({
  SUGGEST: 'sugerir_e_confirmar',
  AUTO: 'cobrar_sozinho',
});

export function decideCharge({ mode, reading }) {
  if (mode !== MODES.SUGGEST && mode !== MODES.AUTO) {
    throw new RangeError(`modo desconhecido: ${mode}`);
  }
  if (reading.status === 'doubt') return 'ask_confirmation';
  if (reading.units === 0) return 'nothing';
  if (reading.units < 0) return 'return';
  return mode === MODES.AUTO ? 'charge' : 'ask_confirmation';
}
