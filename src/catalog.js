// Fileiras e produtos fictícios. Preços em centavos.
export const ROWS = Object.freeze([
  {
    id: 'freezer_bebida',
    label: 'Freezer de bebida',
    hasDoor: true,
    product: { name: 'Refrigerante de cola', unitG: 370, priceCents: 650, startUnits: 4 },
  },
  {
    id: 'freezer_comida',
    label: 'Freezer de comida',
    hasDoor: true,
    product: { name: 'Lanche congelado', unitG: 260, priceCents: 1290, startUnits: 3 },
  },
  {
    id: 'prateleira_snacks',
    label: 'Prateleira de snacks',
    hasDoor: false,
    product: { name: 'Biscoito salgado', unitG: 120, priceCents: 450, startUnits: 5 },
  },
]);

export function getRow(id) {
  const row = ROWS.find((r) => r.id === id);
  if (!row) throw new RangeError(`fileira desconhecida: ${id}`);
  return row;
}
