// Dinheiro sempre em centavos (inteiros) para evitar erro de ponto flutuante.
function assertCents(value, name) {
  if (!Number.isInteger(value) || value < 0) {
    throw new TypeError(`${name} precisa ser um número inteiro de centavos`);
  }
}

export function parseBRLToCents(text) {
  const cleaned = String(text)
    .replace(/^R\$\s*/, '')
    .trim();
  const match = /^(\d{1,3}(?:\.\d{3})*|\d+),(\d{2})$/.exec(cleaned);
  if (!match) {
    throw new TypeError(`valor inválido: ${text}`);
  }
  const reais = Number(match[1].replace(/\./g, ''));
  return reais * 100 + Number(match[2]);
}

export function totalCents(lines) {
  return lines.reduce((sum, { priceCents, qty }) => {
    assertCents(priceCents, 'priceCents');
    assertCents(qty, 'qty');
    return sum + priceCents * qty;
  }, 0);
}

export function formatBRL(cents) {
  assertCents(cents, 'cents');
  const reais = Math.floor(cents / 100).toLocaleString('pt-BR');
  return `R$ ${reais},${String(cents % 100).padStart(2, '0')}`;
}
