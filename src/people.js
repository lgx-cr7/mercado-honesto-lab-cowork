// Pessoas de exemplo (fictícias).
export const SAMPLE_PEOPLE = Object.freeze([
  { id: 'ana', name: 'Ana Exemplo', hasPayment: true, method: 'digital' },
  { id: 'bruno', name: 'Bruno Exemplo', hasPayment: false, method: 'digital' },
  { id: 'visitante', name: 'Visitante', hasPayment: true, method: 'qr' },
]);

export function canUnlock(person) {
  if (!person.hasPayment) {
    return { allowed: false, reason: 'sem_forma_de_pagamento' };
  }
  return { allowed: true, reason: null };
}
