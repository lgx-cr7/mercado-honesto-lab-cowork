// Sessão de compra: o mesmo número de sessão nunca cobra duas vezes.
export function createCheckoutSessions(gateway) {
  const results = new Map(); // sessionId -> Promise de resultado

  return {
    async finalize(sessionId, payload) {
      if (typeof sessionId !== 'string' || sessionId.trim() === '') {
        throw new TypeError('sessionId é obrigatório');
      }
      if (results.has(sessionId)) {
        const result = await results.get(sessionId);
        return { ...result, duplicate: true };
      }
      const attempt = Promise.resolve().then(() => gateway(payload));
      results.set(sessionId, attempt);
      try {
        const result = await attempt;
        return { ...result, duplicate: false };
      } catch (error) {
        // Falha: libera para nova tentativa. A loja também confere o sessionId.
        results.delete(sessionId);
        throw error;
      }
    },
  };
}
