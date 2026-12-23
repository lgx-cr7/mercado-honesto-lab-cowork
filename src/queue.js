// Fila de eventos para a loja parceira: sem duplicar e sem perder ordem.
export function createEventQueue({ maxSize = 500 } = {}) {
  const pending = [];
  const seen = new Set();
  let flushing = false;

  return {
    enqueue(event) {
      if (!event || typeof event.id !== 'string' || event.id === '') {
        throw new TypeError('evento precisa de id');
      }
      if (seen.has(event.id)) return false;
      if (pending.length >= maxSize) {
        throw new RangeError('fila cheia');
      }
      seen.add(event.id);
      pending.push(event);
      return true;
    },

    async flush(send) {
      if (flushing) {
        return { sent: 0, remaining: pending.length, busy: true };
      }
      flushing = true;
      let sent = 0;
      try {
        while (pending.length > 0) {
          try {
            await send(pending[0]);
          } catch {
            break;
          }
          pending.shift();
          sent += 1;
        }
      } finally {
        flushing = false;
      }
      return { sent, remaining: pending.length, busy: false };
    },

    get size() {
      return pending.length;
    },
  };
}
