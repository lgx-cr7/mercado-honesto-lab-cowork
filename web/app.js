// Prévia: liga a tela à lógica de src/. Todos os dados são fictícios.
import { ROWS, getRow } from '../src/catalog.js';
import { readWeightChange } from '../src/weight.js';
import { decideCharge, MODES } from '../src/policy.js';
import { SAMPLE_PEOPLE, canUnlock } from '../src/people.js';
import { readFreezer, readEnvironment } from '../src/sensors.js';
import { createCheckoutSessions } from '../src/session.js';
import { createEventQueue } from '../src/queue.js';
import { createPartnerEvent } from '../src/partner-events.js';
import { formatBRL, totalCents } from '../src/billing.js';

const $ = (sel) => document.querySelector(sel);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const LABEL_STATE = {
  ok: 'dentro do limite',
  warning: 'subindo (atenção)',
  hot: 'quente (porta travada)',
};
const ALERT_LABEL = { temperatura_alta: 'temperatura alta', umidade_alta: 'umidade alta' };

const state = {
  personId: null,
  mode: MODES.SUGGEST,
  temps: { freezer_bebida: -20, freezer_comida: -20 },
  rows: Object.fromEntries(
    ROWS.map((r) => [
      r.id,
      {
        grams: r.product.startUnits * r.product.unitG,
        cart: 0,
        pending: 0,
        doubt: false,
        doorOpen: false,
      },
    ]),
  ),
  partnerDown: false,
  sessionSeq: 1,
  eventSeq: 0,
  paid: {},
  lastPurchase: null,
};

// Simulação da loja parceira: quando está fora do ar, recusa tudo.
const checkout = createCheckoutSessions(async (payload) => {
  if (state.partnerDown) throw new Error('loja fora do ar');
  return { status: 'paid', totalCents: payload.totalCents };
});
const queue = createEventQueue();

const currentSession = () => `S-${state.sessionSeq}`;
const currentRow = () => getRow($('#row-select').value);

function say(text) {
  $('#status').textContent = text;
}

function log(text) {
  const list = $('#log');
  const li = document.createElement('li');
  li.textContent = `${new Date().toLocaleTimeString('pt-BR')} — ${text}`;
  list.prepend(li);
  while (list.children.length > 30) list.lastElementChild.remove();
}

async function sendEvent(event) {
  if (event.type === 'purchase') {
    state.paid[event.sessionId] = await checkout.finalize(event.sessionId, event.data);
  }
}

async function flushQueue() {
  if (state.partnerDown) {
    renderQueue();
    return null;
  }
  const result = await queue.flush(sendEvent);
  renderQueue();
  return result;
}

function emit(type, data = {}) {
  state.eventSeq += 1;
  const event = createPartnerEvent({
    sessionId: currentSession(),
    type,
    seq: state.eventSeq,
    data,
  });
  queue.enqueue(event);
  log(`Evento para a loja: ${type} (${event.sessionId})`);
  return event;
}

function selectedPerson() {
  const value = document.querySelector('input[name="pessoa"]:checked').value;
  return SAMPLE_PEOPLE.find((p) => p.id === value);
}

function identify() {
  const person = selectedPerson();
  const check = canUnlock(person);
  if (!check.allowed) {
    state.personId = null;
    $('#person-info').textContent = `${person.name}: não identificada para compra.`;
    say(`Não libera: ${person.name} está sem forma de pagamento. Não abre porta e não compra.`);
    renderAll();
    return;
  }
  state.personId = person.id;
  $('#person-info').textContent =
    `${person.name}: identificada por ${person.method === 'qr' ? 'QR Code' : 'digital'}.`;
  emit('authorize', { method: person.method });
  void flushQueue();
  say('Identificada: pode pegar itens e comprar.');
  renderAll();
}

function openDoor() {
  const row = currentRow();
  if (!row.hasDoor) {
    say('Prateleira não tem porta: basta identificar e pegar o item.');
    return;
  }
  if (!state.personId) {
    say('Identifique-se antes de abrir a porta.');
    return;
  }
  const sensor = readFreezer(state.temps[row.id]);
  if (sensor.doorLocked) {
    say('Freezer quente: porta travada e equipe avisada.');
    log(`Equipe avisada: ${row.label.toLowerCase()} quente.`);
    return;
  }
  state.rows[row.id].doorOpen = true;
  say('Porta destravada. Pegue o item e a balança vai contar.');
  renderAll();
}

function moveItem(kind) {
  const row = currentRow();
  const r = state.rows[row.id];
  if (!state.personId) {
    say('Identifique-se antes de pegar um item.');
    return;
  }
  if (row.hasDoor && !r.doorOpen) {
    say('Abra a porta antes de pegar o item.');
    return;
  }
  const unitG = row.product.unitG;
  const delta = { take: -unitG, return: unitG, mismatch: -Math.round(unitG * 1.5) }[kind];
  const afterG = r.grams + delta;
  if (afterG < 0) {
    say('Fileira vazia.');
    return;
  }
  const reading = readWeightChange({ beforeG: r.grams, afterG, unitG });
  r.grams = afterG;
  r.doorOpen = false;

  const n = Math.abs(reading.units);
  const verb = reading.units > 0 ? 'saiu' : 'voltou';
  const decision = decideCharge({ mode: state.mode, reading });
  if (decision === 'ask_confirmation') {
    r.pending += reading.units;
    if (reading.status === 'doubt') {
      r.doubt = true;
      say('Peso não bate com um número inteiro de itens. Confirme ou corrija abaixo.');
    } else {
      say(`A balança viu ${n} item(ns) que ${verb}. Confirme abaixo ou corrija.`);
    }
  } else if (decision === 'charge') {
    r.cart += reading.units;
    say(`Adicionado ao carrinho: ${n} ${row.product.name}.`);
  } else if (decision === 'return') {
    r.cart = Math.max(0, r.cart + reading.units);
    say('Devolução registrada.');
  } else {
    say('A balança não viu mudança.');
  }

  if (reading.units !== 0) {
    emit(reading.units > 0 ? 'row_out' : 'row_in', { rowId: row.id, units: n });
    void flushQueue();
  }
  renderAll();
}

function confirmPending(rowId) {
  const r = state.rows[rowId];
  r.cart = Math.max(0, r.cart + r.pending);
  r.pending = 0;
  r.doubt = false;
  say('Confirmado. Os itens entraram no carrinho.');
  renderAll();
}

function cancelPending(rowId) {
  const r = state.rows[rowId];
  const unitG = getRow(rowId).product.unitG;
  r.grams += r.pending * unitG; // a pessoa não pegou: o peso volta como estava
  r.pending = 0;
  r.doubt = false;
  say('Sugestão cancelada. A balança voltou ao peso anterior.');
  renderAll();
}

function adjustCart(rowId, delta) {
  const r = state.rows[rowId];
  r.cart = Math.max(0, r.cart + delta);
  say('Carrinho corrigido.');
  renderAll();
}

async function finalize() {
  if (!state.personId) {
    say('Identifique-se antes de finalizar a compra.');
    return;
  }
  if (ROWS.some((r) => state.rows[r.id].pending !== 0)) {
    say('Confirme ou cancele as sugestões da balança antes de finalizar.');
    return;
  }
  const lines = ROWS.filter((r) => state.rows[r.id].cart > 0).map((r) => ({
    rowId: r.id,
    qty: state.rows[r.id].cart,
    priceCents: r.product.priceCents,
  }));
  if (lines.length === 0) {
    say('Carrinho vazio.');
    return;
  }
  const sessionId = currentSession();
  const total = totalCents(lines);
  const data = { items: lines.map(({ rowId, qty }) => ({ rowId, qty })), totalCents: total };
  emit('purchase', data);
  state.lastPurchase = { sessionId, data };
  for (const r of ROWS) state.rows[r.id].cart = 0;
  state.sessionSeq += 1;
  await flushQueue();
  if (state.paid[sessionId]) {
    say(`Compra registrada (${sessionId}): ${formatBRL(total)}. Cobrada uma vez.`);
  } else {
    say(`Loja fora do ar: compra ${sessionId} guardada na fila. Nada foi cobrado ainda.`);
  }
  renderAll();
}

async function resendLast() {
  const last = state.lastPurchase;
  if (!last) {
    say('Nenhuma compra para reenviar.');
    return;
  }
  try {
    const result = await checkout.finalize(last.sessionId, last.data);
    say(
      result.duplicate
        ? `Compra ${last.sessionId}: já foi cobrada antes e não foi cobrada de novo.`
        : `Compra ${last.sessionId} cobrada agora.`,
    );
  } catch {
    say('A loja está fora do ar. Tente de novo depois.');
  }
}

function renderPending() {
  $('#pending').innerHTML = ROWS.filter((r) => state.rows[r.id].pending !== 0)
    .map((r) => {
      const { pending, doubt } = state.rows[r.id];
      const n = Math.abs(pending);
      const name = esc(r.product.name);
      const verb = pending > 0 ? 'saiu' : 'voltou';
      return `<li><span>${name}: balança viu ${n} ${n === 1 ? 'item que' : 'itens que'} ${verb}${doubt ? ' (peso não bate)' : ''}.</span>
<span class="actions"><button type="button" data-action="confirm" data-row="${r.id}" aria-label="Confirmar ${n} de ${name}">Confirmar</button>
<button type="button" class="secondary" data-action="cancel" data-row="${r.id}" aria-label="Cancelar sugestão de ${name}">Cancelar</button></span></li>`;
    })
    .join('');
}

function renderCart() {
  const lines = ROWS.filter((r) => state.rows[r.id].cart > 0);
  $('#cart').innerHTML = lines
    .map((r) => {
      const qty = state.rows[r.id].cart;
      const name = esc(r.product.name);
      return `<li><span>${name} × ${qty} = ${formatBRL(qty * r.product.priceCents)}</span>
<span class="actions"><button type="button" class="secondary" data-action="take" data-row="${r.id}" aria-label="Tirar 1 de ${name}">−</button>
<button type="button" class="secondary" data-action="add" data-row="${r.id}" aria-label="Colocar 1 de ${name}">+</button></span></li>`;
    })
    .join('');
  const total = totalCents(
    lines.map((r) => ({ priceCents: r.product.priceCents, qty: state.rows[r.id].cart })),
  );
  $('#total').textContent = `Total: ${formatBRL(total)}`;
}

function renderQueue() {
  $('#queue-info').textContent = `Fila: ${queue.size} evento(s) esperando a loja.`;
}

function renderAll() {
  renderPending();
  renderCart();
  renderQueue();
}

function bindSensor(rowId, inputId, sensorId) {
  const input = $(`#${inputId}`);
  input.addEventListener('input', () => {
    if (input.value.trim() === '' || !Number.isFinite(Number(input.value))) return;
    const celsius = Number(input.value);
    state.temps[rowId] = celsius;
    const sensor = readFreezer(celsius);
    const row = getRow(rowId);
    $(`#${sensorId}`).textContent = `${row.label}: ${LABEL_STATE[sensor.state]}.`;
    if (sensor.alertTeam) log(`Equipe avisada: ${row.label.toLowerCase()} quente.`);
  });
}

function updateEnvironment() {
  try {
    const { alerts } = readEnvironment({
      tempC: Number($('#temp-ambiente').value),
      humidityPct: Number($('#umidade').value),
    });
    $('#env-info').textContent = alerts.length
      ? `Atenção: ${alerts.map((a) => ALERT_LABEL[a]).join(', ')}.`
      : 'Ambiente normal.';
  } catch {
    $('#env-info').textContent = 'Leitura inválida: confira os valores.';
  }
}

const THEMES = ['auto', 'light', 'dark'];
const THEME_LABEL = { auto: 'automático', light: 'claro', dark: 'escuro' };
let themeIndex = 0;

function cycleTheme() {
  themeIndex = (themeIndex + 1) % THEMES.length;
  const theme = THEMES[themeIndex];
  if (theme === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', theme);
  $('#theme-toggle').textContent = `Tema: ${THEME_LABEL[theme]}`;
}

function bind() {
  $('#btn-identify').addEventListener('click', identify);
  $('#btn-open').addEventListener('click', openDoor);
  $('#btn-take').addEventListener('click', () => moveItem('take'));
  $('#btn-return').addEventListener('click', () => moveItem('return'));
  $('#btn-mismatch').addEventListener('click', () => moveItem('mismatch'));
  $('#btn-finalize').addEventListener('click', () => void finalize());
  $('#btn-resend').addEventListener('click', () => void resendLast());
  $('#btn-flush').addEventListener('click', () => {
    if (state.partnerDown) say('Loja fora do ar: a fila espera a volta da loja.');
    else void flushQueue();
  });
  $('#partner-down').addEventListener('change', (e) => {
    state.partnerDown = e.target.checked;
    if (!state.partnerDown) void flushQueue();
    renderQueue();
  });
  for (const radio of document.querySelectorAll('input[name="modo"]')) {
    radio.addEventListener('change', (e) => {
      state.mode = e.target.value === 'cobrar' ? MODES.AUTO : MODES.SUGGEST;
    });
  }
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const { action, row } = btn.dataset;
    if (action === 'confirm') confirmPending(row);
    if (action === 'cancel') cancelPending(row);
    if (action === 'take') adjustCart(row, -1);
    if (action === 'add') adjustCart(row, 1);
  });
  $('#theme-toggle').addEventListener('click', cycleTheme);
  bindSensor('freezer_bebida', 'temp-bebida', 'sensor-bebida');
  bindSensor('freezer_comida', 'temp-comida', 'sensor-comida');
  $('#temp-ambiente').addEventListener('input', updateEnvironment);
  $('#umidade').addEventListener('input', updateEnvironment);
}

bind();
renderAll();
updateEnvironment();
for (const id of ['freezer_bebida', 'freezer_comida']) {
  const celsius = state.temps[id];
  const sensor = readFreezer(celsius);
  $(`#sensor-${id === 'freezer_bebida' ? 'bebida' : 'comida'}`).textContent =
    `${getRow(id).label}: ${LABEL_STATE[sensor.state]}.`;
}
