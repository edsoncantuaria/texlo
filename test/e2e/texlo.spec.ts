import { expect, test, type APIRequestContext } from '@playwright/test';
import {
  assinarPayload,
  E2E,
  payloadMensagem,
  payloadStatus,
  payloadTemplate,
} from '../support/ambiente';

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

const GRAPH = `http://127.0.0.1:${E2E.graphPort}`;

interface Estado {
  graph: Array<{ caminho: string; metodo: string; autorizado: boolean }>;
  mails: Array<{ para: string; bruto: string }>;
}

async function estadoFalso(request: APIRequestContext): Promise<Estado> {
  return (await (await request.get(`${GRAPH}/__estado`)).json()) as Estado;
}

function webhook(request: APIRequestContext, corpo: string, assinatura = assinarPayload(corpo)) {
  return request.post('/webhooks/whatsapp', {
    data: corpo,
    headers: { 'Content-Type': 'application/json', 'X-Hub-Signature-256': assinatura },
  });
}

test('onboarding em 4 passos + verificação do número e envio pela Cloud API', async ({
  page,
  request,
}) => {
  await page.goto('/conectar', { waitUntil: 'networkidle' });
  await expect(page.locator('#onb-steps .onb-step')).toHaveCount(4);
  await page.click('#onb-steps [data-step="3"]');
  await page.click('#btn-avancar-passo');
  await expect(page.locator('#onb-input')).toHaveValue('+55 11 4000-0000');
  await page.fill('#onb-dest', '+55 11 98765-4321');
  await page.click('#btn-testar-envio');
  await expect(page.locator('#onb-preview')).toContainText('+5511987654321');
  const chamadas = (await estadoFalso(request)).graph.filter((g) =>
    g.caminho.endsWith('/messages'),
  );
  expect(chamadas.length).toBeGreaterThan(0);
  expect(chamadas.every((g) => g.autorizado)).toBe(true);
});

test('inbox: filtros em 1 linha, envio real, estado via webhook e bloqueio fora da janela', async ({
  page,
  request,
}) => {
  await page.goto('/inbox', { waitUntil: 'networkidle' });
  await expect(page.locator('#conv-list .conv-item')).toHaveCount(8);

  await expect(page.locator('#filtro-combo-btn')).toContainText('All');
  await page.click('#filtro-combo-btn');
  await expect(page.locator('.filtro-combo-opcao')).toHaveCount(4);
  await page.locator('.filtro-combo-opcao[data-filtro="todas"]').click();

  await page.fill('#inbox-input', 'Sua pizza saiu do forno agora!');
  const resposta = page.waitForResponse(
    (r) => r.url().includes('/mensagens') && r.request().method() === 'POST',
  );
  await page.click('#btn-enviar-msg');
  const { wabaMessageId } = (await (await resposta).json()) as { wabaMessageId: string };
  const ultimoTick = page.locator('#chat-messages .ticks').last();
  await expect(ultimoTick).toHaveAttribute('data-estado', 'enviada');

  // O estado só muda quando a Meta avisa, com assinatura válida
  const lida = payloadStatus(wabaMessageId, 'read');
  expect((await webhook(request, lida, 'sha256=00')).status()).toBe(401);
  expect((await webhook(request, lida)).status()).toBe(200);
  await page.reload({ waitUntil: 'networkidle' });
  await expect(ultimoTick).toHaveAttribute('data-estado', 'lida');

  const rBloq = await request.post('/api/conversas/conv-8/mensagens', {
    data: { tipo: 'texto', texto: 'Tentativa fora da janela' },
  });
  expect(rBloq.status()).toBe(422);
  expect(((await rBloq.json()) as { code?: string }).code).toBe('TEXLO-JANELA-24H');
});

test('conversa detalhada: envio de template com variáveis', async ({ page }) => {
  await page.goto('/conversa/conv-1', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Message type' }).click();
  await page.getByRole('option', { name: 'Template' }).click();
  // Drawer do composer: respostas rápidas e prévia sob demanda
  await page.getByRole('button', { name: 'Quick replies' }).click();
  await expect(page.locator('#composer-drawer')).toHaveClass(/aberto/);
  await expect(page.locator('#det-rr')).toContainText('/cardapio');
  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(page.locator('#det-previa')).toBeVisible();
  await page.getByRole('button', { name: 'Close panel' }).click();
  await expect(page.locator('#composer-drawer')).not.toHaveClass(/aberto/);
  await page.getByRole('button', { name: 'Message type' }).click();
  await page.getByRole('option', { name: 'Template' }).click();
  await expect(page.getByRole('button', { name: 'Approved template' })).toBeVisible();
  await page.getByRole('button', { name: 'Approved template' }).click();
  await page.getByRole('option').first().click();
  await page.fill('#var-1', 'Ana');
  await page.fill('#var-2', '1842');
  await page.fill('#var-3', '17h35');
  await page.click('#det-enviar');
  await expect(page.locator('#det-msgs')).toContainText('Olá Ana, recebemos seu pedido #1842');
});

test('templates: criar com prévia ao vivo + validação', async ({ page }) => {
  await page.goto('/templates', { waitUntil: 'networkidle' });
  await page.click('#btn-novo-tpl');
  await page.fill('#tpl-nome', 'aviso_retirada_e2e');
  await page.fill('#tpl-corpo', 'Olá {{1}}, seu pedido #{{2}} está pronto.');
  await page.fill('#tpl-exemplos', 'Ana | 1842');
  await expect(page.locator('#tpl-previa-live')).toContainText('{{1}}');
  await page.click('#btn-salvar-tpl');
  await expect(page.locator('#tpl-grid')).toContainText('aviso_retirada_e2e');
});

test('campanhas: agendar com opt-in e cancelar em modal próprio', async ({ page, request }) => {
  const criado = await request.post('/api/templates', {
    data: { nome: 'aviso_geral_e2e', categoria: 'Marketing', corpo: 'Hoje temos novidades.' },
  });
  expect(criado.status()).toBe(201);
  expect((await webhook(request, payloadTemplate('aviso_geral_e2e', 'APPROVED'))).status()).toBe(
    200,
  );

  await page.goto('/campanhas', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'About campaigns and opt-in' }).click();
  await expect(page.locator('.info-pop.open')).toContainText('active opt-in');
  await expect(page.locator('.info-pop.open')).toContainText('draft');
  await page.keyboard.press('Escape');
  await page.click('#btn-nova-camp');
  await page.fill('#camp-nome', 'Campanha E2E Forno Alto');
  const quando = new Date(Date.now() + 7 * 86_400_000);
  const dd = String(quando.getUTCDate()).padStart(2, '0');
  const mm = String(quando.getUTCMonth() + 1).padStart(2, '0');
  await page.fill('#camp-data', `${dd}/${mm}/${quando.getUTCFullYear()} 17:30`);
  await page.click('#btn-agendar-camp');
  await expect(page.locator('#camp-tbody')).toContainText('Campanha E2E Forno Alto');
  await page.locator('#camp-tbody [data-cancelar]').first().click();
  await expect(page.locator('#modal-cancelar-camp')).toHaveClass(/open/);
  await page.click('#btn-confirmar-cancelar-camp');
  await expect(page.locator('#camp-tbody')).toContainText('Cancelled');
});

test('automações: criar automação e resposta rápida', async ({ page }) => {
  await page.goto('/automacoes', { waitUntil: 'networkidle' });
  await page.click('#btn-nova-aut');
  await page.fill('#aut-nome', 'Fluxo E2E Entrega');
  await page.fill('#aut-gatilho', 'entrega|motoboy');
  await page.fill('#aut-resposta', 'Vou verificar com o entregador.');
  await page.click('#btn-salvar-aut');
  await expect(page.locator('#aut-extra-list')).toContainText('Fluxo E2E Entrega');

  await page.click('#btn-editar-fora');
  await expect(page.locator('#modal-fora')).toHaveClass(/open/);
  await expect(page.getByRole('button', { name: 'Opening time' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Closing time' })).toBeVisible();
  await page.click('#modal-fora [data-close-modal]');
  await page.click('#btn-nova-rr');
  await page.fill('#rr-atalho', '/teste');
  await page.fill('#rr-titulo', 'Atalho E2E');
  await page.fill('#rr-texto', 'Texto rápido de teste.');
  await page.click('#btn-salvar-rr');
  await expect(page.locator('#rr-list')).toContainText('/teste');
});

test('métricas: trocar período e exportar CSV', async ({ page, request }) => {
  await page.goto('/metricas', { waitUntil: 'networkidle' });
  await expect(page.locator('#met-periodo')).toContainText('last 7 days');
  await expect(page.locator('#met-kpis')).toContainText('sent');
  await expect(page.locator('#met-kpis')).toContainText('replied');
  await expect(page.locator('#met-kpis .kpi')).toHaveCount(0);
  await page.getByRole('button', { name: 'Select period' }).click();
  await page.getByRole('option', { name: 'Last 30 days' }).click();
  await expect(page.locator('#met-periodo')).toContainText('last 30 days');
  const csvRes = await request.get('/api/metricas/export.csv?periodo=30d');
  expect(csvRes.status()).toBe(200);
  const linhas = (await csvRes.text()).trim().split('\n');
  expect(linhas[0]).toBe('dia,enviadas,entregues,lidas,respondidas');
  expect(linhas).toHaveLength(31);
});

test('celular: tabelas viram cards sem cortar campos nem ficar sob a barra inferior', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const telas = [
    { rota: '/metricas', corpos: ['#met-camp-body', '#met-atend-body'] },
    { rota: '/campanhas', corpos: ['#camp-tbody'] },
    { rota: '/configuracoes', corpos: ['#wh-tbody'] },
  ];
  for (const lang of ['en', 'pt-BR', 'es']) {
    for (const { rota, corpos } of telas) {
      await page.goto(`${rota}?lang=${lang}`, { waitUntil: 'networkidle' });
      for (const corpo of corpos) {
        await expect(page.locator(`${corpo} td[data-label]`).first()).toBeVisible();
        for (const linha of await page.locator(`${corpo} tr`).all()) {
          const ultimo = linha.locator('td').last();
          await expect(ultimo).toBeVisible();
          await expect(ultimo).toHaveAttribute('data-label', /\S/);
        }
      }
      const cortes = await page.evaluate(() =>
        [document.documentElement, ...document.querySelectorAll('.table-wrap')]
          .map((el) => el.scrollWidth - el.clientWidth)
          .filter((sobra) => sobra > 1),
      );
      expect(cortes, `Scroll horizontal em ${rota} (${lang})`).toEqual([]);

      const folga = await page.evaluate(() => {
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
        const barra = document.querySelector('.mobile-nav')!.getBoundingClientRect().top;
        return (
          barra -
          document.querySelector('.page-body')!.lastElementChild!.getBoundingClientRect().bottom
        );
      });
      expect(folga, `Fim de ${rota} (${lang}) sob a barra`).toBeGreaterThanOrEqual(0);
    }
  }
});

test('configurações: token só mascarado e webhook idempotente', async ({ page, request }) => {
  await page.goto('/configuracoes', { waitUntil: 'networkidle' });
  await expect(page.locator('#cfg-token')).toHaveValue('tok-…6789');
  expect(await page.content()).not.toContain(E2E.metaToken);
  expect(await page.content()).not.toContain(E2E.metaAppSecret);
  await page.click('#btn-testar-wh');
  await expect(page.locator('#toast')).toContainText('Register the URL in Meta');

  const corpo = payloadTemplate('promo_fim_de_semana', 'APPROVED');
  const r1 = (await (await webhook(request, corpo)).json()) as { processados: number };
  const r2 = await webhook(request, corpo);
  expect(r1.processados).toBe(1);
  expect(r2.status()).toBe(200);
  const lista = (await (await request.get('/api/webhooks')).json()) as {
    eventos: Array<{ eventoExternoId: string }>;
  };
  const repetidos = lista.eventos.filter(
    (e) => e.eventoExternoId === 'tpl:promo_fim_de_semana:APPROVED',
  );
  expect(repetidos).toHaveLength(1);
});

test('mensagem recebida entra sem opt-in e a equipe registra a autorização', async ({
  page,
  request,
}) => {
  const corpo = payloadMensagem('wamid.IN1', '5511977776666', 'Bom dia', 'Contato Webhook');
  expect((await webhook(request, corpo)).status()).toBe(200);
  await page.goto('/inbox', { waitUntil: 'networkidle' });
  await page.locator('#conv-list .conv-item', { hasText: 'Contato Webhook' }).click();
  await page.click('#btn-detalhes-contato');
  await expect(page.locator('#contato-painel')).toContainText('No authorization');
  await page.click('#btn-opt-in');
  await expect(page.locator('#contato-painel')).toContainText('Authorized by the contact');
});

test('recuperação de senha: link só por e-mail, de uso único', async ({ browser, request }) => {
  const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const page = await ctx.newPage();
  await page.goto('/recuperar');
  await page.fill('#rec-email', E2E.email);
  const resposta = page.waitForResponse((r) => r.url().endsWith('/api/auth/recuperar'));
  await page.click('#form-recuperar [type="submit"]');
  expect(await (await resposta).text()).not.toContain('token=');

  const mail = (await estadoFalso(request)).mails.find((m) => m.para === E2E.email);
  const base64 = mail?.bruto.split('\r\n\r\n')[1] ?? '';
  const texto = Buffer.from(base64, 'base64').toString('utf8');
  const token = /recuperar\?token=([a-f0-9]+)/.exec(texto)?.[1] ?? '';
  expect(token).not.toBe('');

  const trocar = () =>
    ctx.request.post(`${E2E.appUrl}/api/auth/redefinir`, {
      data: { token, novaSenha: E2E.senha },
    });
  expect((await trocar()).status()).toBe(200);
  expect((await trocar()).status()).toBe(400);
  await ctx.close();
});

test('recuperação de senha com SMTP recusando não responde ok', async ({ browser }) => {
  const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const conta = { nome: 'Conta Dois', email: 'recusa@texlo.test', senha: E2E.senha };
  expect(
    (await ctx.request.post(`${E2E.appUrl}/api/auth/cadastro`, { data: conta })).status(),
  ).toBe(201);
  const res = await ctx.request.post(`${E2E.appUrl}/api/auth/recuperar`, {
    data: { email: conta.email },
  });
  expect(res.status()).toBe(502);
  // A segunda conta não opera o número do deploy
  const envio = await ctx.request.post(`${E2E.appUrl}/api/conectar/testar`, {
    data: { destino: '+5511987654321' },
  });
  expect(envio.status()).toBe(403);
  await ctx.close();
});

test('hero: conversa de exemplo, ticks e estado final sem movimento', async ({ browser }) => {
  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    const ctx = await browser.newContext({
      storageState: { cookies: [], origins: [] },
      viewport: { width: 1440, height: 900 },
      reducedMotion,
    });
    const page = await ctx.newPage();
    await page.goto(`${E2E.appUrl}/`, { waitUntil: 'networkidle' });
    await expect(
      page.getByRole('img', { name: /Example conversation\. Ana Souza:/ }),
    ).toBeVisible();
    await expect(page.locator('.wa-cliente')).toHaveCount(2);
    await expect(page.locator('.wa-empresa .wa-ticks')).toHaveCount(2);
    await expect(page.locator('.wa-cliente .wa-ticks')).toHaveCount(0);

    const animacoes = await page.locator('.wa').evaluate((el) =>
      el.getAnimations({ subtree: true }).map((a) => ({
        fim: Number(a.effect!.getComputedTiming().endTime),
        propriedades: (a.effect as KeyframeEffect)
          .getKeyframes()
          .flatMap((k) => Object.keys(k))
          .filter((p) => !['offset', 'computedOffset', 'easing', 'composite'].includes(p)),
      })),
    );
    if (reducedMotion === 'reduce') expect(animacoes).toEqual([]);
    else {
      expect(Math.max(...animacoes.map((a) => a.fim))).toBeLessThanOrEqual(4100);
      for (const p of animacoes.flatMap((a) => a.propriedades)) {
        expect(['opacity', 'transform']).toContain(p);
      }
      await page
        .locator('.wa')
        .evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
    }

    const opacidades = (seletor: string) =>
      page.locator(seletor).evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity));
    expect(await opacidades('.wa-msg')).toEqual(['1', '1', '1', '1']);
    expect(await opacidades('.wa-enviada')).toEqual(['0', '0']);
    expect(await opacidades('.wa-entregue')).toEqual(['0', '0']);
    expect(await opacidades('.wa-lida')).toEqual(['1', '1']);

    await page.setViewportSize({ width: 390, height: 844 });
    const texto = (await page.locator('.abertura-texto').boundingBox())!;
    const conversa = (await page.locator('.wa').boundingBox())!;
    expect(conversa.y).toBeGreaterThanOrEqual(texto.y + texto.height);
    expect(conversa.width).toBeCloseTo(texto.width, 0);

    for (const [lang, legenda] of [
      ['pt-BR', 'Conversa de exemplo'],
      ['es', 'Conversación de ejemplo'],
    ]) {
      await page.goto(`${E2E.appUrl}/?lang=${lang}`);
      await expect(page.locator('.wa figcaption')).toHaveText(legenda!);
    }
    await ctx.close();
  }
});

test('idiomas: inglês por padrão, troca pela bandeira e ciclo parado sem movimento', async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    storageState: { cookies: [], origins: [] },
    reducedMotion: 'reduce',
  });
  const page = await ctx.newPage();
  await page.goto(`${E2E.appUrl}/`);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('.ciclo-etapas li')).toHaveCount(4);
  const opacidades = await page
    .locator('.ciclo-etapas li')
    .evaluateAll((itens) => itens.map((li) => getComputedStyle(li, '::before').opacity));
  expect(opacidades).toEqual(['1', '0.25', '0.25', '0.25']);
  for (const lang of ['pt-BR', 'es']) {
    await page.locator(`.land-header .idiomas a[href*="lang=${lang}"]`).click();
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await page.goto(`${E2E.appUrl}/entrar`);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await page.goto(`${E2E.appUrl}/`);
  }
  await ctx.close();
});
