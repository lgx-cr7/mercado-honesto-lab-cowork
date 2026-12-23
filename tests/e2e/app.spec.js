import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async ({ page }) => {
  await page.goto('/web/index.html');
});

test('mostra o título, os três pontos e o aviso de dados fictícios', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1, name: 'Mercado Honesto Lab' })).toBeVisible();
  await expect(page.getByText('Dados fictícios')).toBeVisible();
  await expect(page.getByLabel('Ponto', { exact: true })).toBeVisible();
});

test('pessoa identificada pega um item, confirma e finaliza uma vez', async ({ page }) => {
  await page.getByRole('button', { name: 'Identificar pessoa' }).click();
  await page.getByRole('button', { name: 'Abrir porta' }).click();
  await page.getByRole('button', { name: 'Pegar 1' }).click();
  await expect(page.getByRole('status')).toContainText('Confirme');
  await page.getByRole('button', { name: 'Confirmar 1 de Refrigerante de cola' }).click();
  await expect(page.locator('#total')).toHaveText('Total: R$ 6,50');
  await page.getByRole('button', { name: 'Finalizar compra' }).click();
  await expect(page.getByRole('status')).toContainText('Compra registrada');
  await expect(page.getByRole('status')).toContainText('S-1');
});

test('reenviar a última compra não cobra de novo', async ({ page }) => {
  await page.getByRole('button', { name: 'Identificar pessoa' }).click();
  await page.getByRole('button', { name: 'Abrir porta' }).click();
  await page.getByRole('button', { name: 'Pegar 1' }).click();
  await page.getByRole('button', { name: 'Confirmar 1 de Refrigerante de cola' }).click();
  await page.getByRole('button', { name: 'Finalizar compra' }).click();
  await page.getByRole('button', { name: 'Reenviar última compra' }).click();
  await expect(page.getByRole('status')).toContainText('não foi cobrada de novo');
});

test('sem forma de pagamento a pessoa não é liberada', async ({ page }) => {
  await page.getByRole('radio', { name: 'Bruno Exemplo' }).check();
  await page.getByRole('button', { name: 'Identificar pessoa' }).click();
  await expect(page.getByRole('status')).toContainText('Não libera');
  await page.getByRole('button', { name: 'Abrir porta' }).click();
  await expect(page.getByRole('status')).toContainText('Identifique-se');
});

test('freezer quente trava a porta e avisa a equipe', async ({ page }) => {
  await page.getByLabel('Temperatura do freezer de bebida (°C)').fill('-5');
  await expect(page.locator('#sensor-bebida')).toContainText('porta travada');
  await page.getByRole('button', { name: 'Identificar pessoa' }).click();
  await page.getByRole('button', { name: 'Abrir porta' }).click();
  await expect(page.getByRole('status')).toContainText('porta travada');
  await expect(page.locator('#log')).toContainText('Equipe avisada');
});

test('modo cobrar sozinho coloca o item direto no carrinho', async ({ page }) => {
  await page.getByRole('radio', { name: 'Cobrar sozinho' }).check();
  await page.getByRole('button', { name: 'Identificar pessoa' }).click();
  await page.getByRole('button', { name: 'Abrir porta' }).click();
  await page.getByRole('button', { name: 'Pegar 1' }).click();
  await expect(page.locator('#total')).toHaveText('Total: R$ 6,50');
  await expect(page.locator('#pending')).toHaveText('');
});

test('peso que não bate pede confirmação mesmo no modo automático', async ({ page }) => {
  await page.getByRole('radio', { name: 'Cobrar sozinho' }).check();
  await page.getByRole('button', { name: 'Identificar pessoa' }).click();
  await page.getByRole('button', { name: 'Abrir porta' }).click();
  await page.getByRole('button', { name: 'Peso que não bate' }).click();
  await expect(page.getByRole('status')).toContainText('Peso não bate');
  await expect(page.locator('#total')).toHaveText('Total: R$ 0,00');
});

test('loja fora do ar guarda a compra na fila e envia depois', async ({ page }) => {
  await page.getByLabel('Loja parceira fora do ar').check();
  await page.getByRole('button', { name: 'Identificar pessoa' }).click();
  await page.getByRole('button', { name: 'Abrir porta' }).click();
  await page.getByRole('button', { name: 'Pegar 1' }).click();
  await page.getByRole('button', { name: 'Confirmar 1 de Refrigerante de cola' }).click();
  await page.getByRole('button', { name: 'Finalizar compra' }).click();
  await expect(page.getByRole('status')).toContainText('na fila');
  await expect(page.locator('#queue-info')).toContainText(/Fila: [1-9]/);
  await page.getByLabel('Loja parceira fora do ar').uncheck();
  await expect(page.locator('#queue-info')).toContainText('Fila: 0 evento');
});

test('tema escuro é aplicado e a página não rola para os lados', async ({ page }) => {
  await page.getByRole('button', { name: /Tema/ }).click();
  await page.getByRole('button', { name: /Tema/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('acessibilidade: sem violações WCAG 2.1 A/AA no tema claro e no escuro', async ({ page }) => {
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
  }
});
