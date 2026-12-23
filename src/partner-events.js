// Eventos enviados à loja parceira. A digital nunca sai daqui: só o id da sessão e dados mínimos.
export const EVENT_TYPES = Object.freeze(['authorize', 'row_out', 'row_in', 'purchase']);

export function createPartnerEvent({ sessionId, type, seq, data = {} }) {
  if (typeof sessionId !== 'string' || sessionId === '') {
    throw new TypeError('sessionId é obrigatório');
  }
  if (!EVENT_TYPES.includes(type)) {
    throw new TypeError(`tipo de evento desconhecido: ${type}`);
  }
  if (!Number.isInteger(seq) || seq < 1) {
    throw new TypeError('seq precisa ser inteiro a partir de 1');
  }
  return { id: `${sessionId}:${type}:${seq}`, type, sessionId, data };
}
