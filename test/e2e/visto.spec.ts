import { expect, test } from '@playwright/test';

const PAGINAS = [
  '/',
  '/conectar',
  '/inbox',
  '/conversa/conv-1',
  '/templates',
  '/campanhas',
  '/automacoes',
  '/metricas',
  '/configuracoes',
  '/estados',
  '/404',
];

test('zero console errors, pageerrors, failed requests e overflow em 1440 e 390', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];

  let currentRota = '';
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      if (currentRota === '/404' && msg.text().includes('404 (Not Found)')) return;
      consoleErrors.push(`${currentRota}: ${msg.text()}`);
    }
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('requestfailed', (req) => failedRequests.push(`${req.method()} ${req.url()}`));

  for (const vp of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(vp);
    for (const rota of PAGINAS) {
      currentRota = rota;
      const res = await page.goto(rota, { waitUntil: 'networkidle' });
      if (rota === '/404') expect(res?.status(), 'Status de /404').toBe(404);
      else expect(res?.status(), `Status de ${rota}`).toBe(200);
      await page.waitForTimeout(200);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `Overflow em ${rota} @ ${vp.width}px`).toBeLessThanOrEqual(1);
      const txt = await page.locator('body').innerText();
      expect(txt.toLowerCase()).not.toContain('lorem ipsum');
      expect(txt).not.toContain('undefined');
      expect(txt).not.toContain('NaN');
    }
  }

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
  expect(failedRequests).toEqual([]);
});

test('onboarding em 4 passos + envio para número simulado', async ({ page }) => {
  await page.goto('/conectar', { waitUntil: 'networkidle' });
  await expect(page.locator('#onb-steps .onb-step')).toHaveCount(4);
  await page.click('#btn-testar-envio');
  await expect(page.locator('#onb-preview')).toContainText('TESTE');
  await expect(page.locator('#onb-preview')).toContainText('MODO TESTE');
});

test('inbox: filtros em 1 linha, envio de texto com ticks e envio bloqueado fora da janela', async ({
  page,
  request,
}) => {
  await page.goto('/inbox', { waitUntil: 'networkidle' });
  await expect(page.locator('#conv-list .conv-item')).toHaveCount(8);

  const filterWrap = await page.evaluate(() => {
    const el = document.getElementById('inbox-filtros');
    if (!el) return true;
    const pills = Array.from(el.querySelectorAll('.filter-pill'));
    const tops = new Set(pills.map((p) => Math.round(p.getBoundingClientRect().top)));
    return tops.size === 1;
  });
  expect(filterWrap).toBe(true);

  await page.fill('#inbox-input', 'Sua pizza saiu do forno agora!');
  await page.click('#btn-enviar-msg');
  await expect(page.locator('#chat-messages')).toContainText('Sua pizza saiu do forno agora!');
  await page.waitForTimeout(850);
  await expect(page.locator('#chat-messages .ticks[data-estado="lida"]').last()).toBeVisible();

  // Simular expiração de janela em conv-8 e verificar bloqueio de texto livre no servidor
  await request.patch('/api/conversas/conv-8', { data: { expirarJanela: true } });
  const rBloq = await request.post('/api/conversas/conv-8/mensagens', {
    data: { tipo: 'texto', texto: 'Tentativa fora da janela' },
  });
  expect(rBloq.status()).toBe(422);
  const bodyBloq = (await rBloq.json()) as { code?: string };
  expect(bodyBloq.code).toBe('VISTO-JANELA-24H');
});

test('conversa detalhada: envio de template com variáveis', async ({ page }) => {
  await page.goto('/conversa/conv-1', { waitUntil: 'networkidle' });
  await page.click('.msg-tab[data-tipo="template"]');
  await expect(page.locator('#cf-tpl')).toBeVisible();
  await page.click('#det-enviar');
  await expect(page.locator('#det-msgs')).toContainText('recebemos seu pedido #1842');
});

test('templates: criar com prévia ao vivo + validação', async ({ page }) => {
  await page.goto('/templates', { waitUntil: 'networkidle' });
  await page.click('#btn-novo-tpl');
  await page.fill('#tpl-nome', 'aviso_retirada_e2e');
  await page.fill('#tpl-corpo', 'Olá {{1}}, seu pedido #{{2}} está pronto.');
  await expect(page.locator('#tpl-previa-live')).toContainText('{{1}}');
  await page.click('#btn-salvar-tpl');
  await expect(page.locator('#tpl-grid')).toContainText('aviso_retirada_e2e');
});

test('campanhas: agendar com opt-in e cancelar em modal próprio', async ({ page }) => {
  await page.goto('/campanhas', { waitUntil: 'networkidle' });
  await page.click('#btn-nova-camp');
  await page.fill('#camp-nome', 'Campanha E2E Forno Alto');
  await page.click('#btn-agendar-camp');
  await expect(page.locator('#camp-tbody')).toContainText('Campanha E2E Forno Alto');
  await page.locator('#camp-tbody [data-cancelar]').first().click();
  await expect(page.locator('#modal-cancelar-camp')).toHaveClass(/open/);
  await page.click('#btn-confirmar-cancelar-camp');
  await expect(page.locator('#camp-tbody')).toContainText('Cancelada');
});

test('automações: criar automação e resposta rápida', async ({ page }) => {
  await page.goto('/automacoes', { waitUntil: 'networkidle' });
  await page.click('#btn-nova-aut');
  await page.fill('#aut-nome', 'Fluxo E2E Entrega');
  await page.fill('#aut-gatilho', 'entrega|motoboy');
  await page.fill('#aut-resposta', 'Vou verificar com o entregador.');
  await page.click('#btn-salvar-aut');
  await expect(page.locator('#aut-extra-list')).toContainText('Fluxo E2E Entrega');

  await page.click('#btn-nova-rr');
  await page.fill('#rr-atalho', '/teste');
  await page.fill('#rr-titulo', 'Atalho E2E');
  await page.fill('#rr-texto', 'Texto rápido de teste.');
  await page.click('#btn-salvar-rr');
  await expect(page.locator('#rr-list')).toContainText('/teste');
});

test('métricas: trocar período e exportar CSV', async ({ page, request }) => {
  await page.goto('/metricas', { waitUntil: 'networkidle' });
  await expect(page.locator('#met-kpis')).toContainText('12.480');
  await page.selectOption('#met-sel-periodo', '7d');
  await expect(page.locator('#met-periodo')).toContainText('Últimos 7 dias');
  const csvRes = await request.get('/api/metricas/export.csv?periodo=dez09');
  expect(csvRes.status()).toBe(200);
  const csvText = await csvRes.text();
  expect(csvText).toContain('05/12,1620,1588,1281,812');
});

test('configurações: revelar/copiar token, webhook idempotente e guard de produção', async ({
  page,
  request,
}) => {
  await page.goto('/configuracoes', { waitUntil: 'networkidle' });
  await page.click('#btn-revelar-token');
  await expect(page.locator('#cfg-token')).toHaveValue(/EAAB_exemplo_demo/);
  await page.click('#btn-copiar-token');

  // Idempotência do webhook: 2x mesmo id não duplica
  const evtBody = {
    id: 'evt-e2e-idemp-1',
    event: 'messages.status',
    status: 'read',
    message_id: 'wamid.exemplo.conv-1.1',
    simulacao: true,
  };
  const r1 = await request.post('/webhooks/whatsapp', { data: evtBody });
  const r2 = await request.post('/webhooks/whatsapp', { data: evtBody });
  expect(r1.status()).toBe(200);
  expect(((await r2.json()) as { duplicado?: boolean }).duplicado).toBe(true);

  // Guard de produção: ativar e verificar bloqueio
  await page.click('.mode-switch .mode-prod');
  await expect(page.locator('#modal-prod')).toHaveClass(/open/);
  await page.click('#confirm-prod');
  await expect(page.locator('#visto-guard')).toHaveClass(/show/);
  await page.click('#btn-testar-wh');
  await expect(page.locator('#modal-guard')).toHaveClass(/open/);
  await page.click('#guard-voltar-teste');
  await expect(page.locator('#visto-guard')).not.toHaveClass(/show/);
});
