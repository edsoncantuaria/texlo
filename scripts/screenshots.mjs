import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const BASE = 'http://127.0.0.1:8789';
const OUT = join(process.cwd(), 'docs', 'assets');
const PUBLIC_ASSETS = join(process.cwd(), 'public', 'assets');

const CAPTURAS = [
  { nome: 'landing-desktop.png', url: '/', width: 1440, height: 900, fullPage: true },
  { nome: 'landing-mobile.png', url: '/', width: 390, height: 844, fullPage: true },
  { nome: 'conectar-desktop.png', url: '/conectar', width: 1440, height: 900, fullPage: true },
  { nome: 'inbox-desktop.png', url: '/inbox', width: 1440, height: 900, fullPage: false },
  { nome: 'inbox-mobile.png', url: '/inbox', width: 390, height: 844, fullPage: false },
  {
    nome: 'conversa-desktop.png',
    url: '/conversa/conv-1',
    width: 1440,
    height: 900,
    fullPage: true,
  },
  { nome: 'templates-desktop.png', url: '/templates', width: 1440, height: 900, fullPage: true },
  { nome: 'campanhas-desktop.png', url: '/campanhas', width: 1440, height: 900, fullPage: true },
  { nome: 'automacoes-desktop.png', url: '/automacoes', width: 1440, height: 900, fullPage: true },
  { nome: 'metricas-desktop.png', url: '/metricas', width: 1440, height: 900, fullPage: true },
  { nome: 'metricas-mobile.png', url: '/metricas', width: 390, height: 844, inteira: true },
  {
    nome: 'configuracoes-desktop.png',
    url: '/configuracoes',
    width: 1440,
    height: 900,
    fullPage: true,
  },
  { nome: 'estados-desktop.png', url: '/estados', width: 1440, height: 900, fullPage: true },
  { nome: '404-desktop.png', url: '/404', width: 1440, height: 900, fullPage: false },
];

async function esperarHealth(url, tentativas = 40) {
  for (let i = 0; i < tentativas; i += 1) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // aguarda servidor subir
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

async function entrar(page) {
  const email = process.env.SEED_EMAIL;
  const senha = process.env.SEED_PASSWORD;
  if (!email || !senha) throw new Error('Defina SEED_EMAIL e SEED_PASSWORD usados no seed.');
  const res = await page.request.post(`${BASE}/api/auth/login`, { data: { email, senha } });
  if (!res.ok()) throw new Error(`Login falhou: HTTP ${res.status()}`);
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  mkdirSync(PUBLIC_ASSETS, { recursive: true });

  let proc = null;
  const jaRodando = await esperarHealth(`${BASE}/health`, 2);
  if (!jaRodando) {
    proc = spawn('npx', ['wrangler', 'dev', '--port', '8789'], { stdio: 'ignore' });
    const ok = await esperarHealth(`${BASE}/health`, 50);
    if (!ok) {
      proc.kill();
      throw new Error('wrangler dev não respondeu em /health.');
    }
  }

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await entrar(page);
    // Com credenciais configuradas, o cabeçalho mostra o número devolvido pela Graph API.
    await page.request.post(`${BASE}/api/conectar/verificar`);
    for (const cap of CAPTURAS) {
      await page.setViewportSize({ width: cap.width, height: cap.height });
      await page.goto(`${BASE}${cap.url}`, { waitUntil: 'networkidle' });
      // Espera a passagem do ciclo na landing terminar.
      await page.waitForTimeout(cap.url === '/' ? 5200 : 450);

      const texto = await page.locator('body').innerText();
      if (/lorem ipsum/i.test(texto) || /\bundefined\b/.test(texto) || /\bNaN\b/.test(texto)) {
        throw new Error(`Conteúdo inválido detectado em ${cap.url}`);
      }

      // Janela na altura do documento: a barra inferior fixa fica no fim, sem cobrir conteúdo.
      if (cap.inteira) {
        const altura = await page.evaluate(() => document.documentElement.scrollHeight);
        await page.setViewportSize({ width: cap.width, height: altura });
      }

      await page.screenshot({ path: join(OUT, cap.nome), fullPage: Boolean(cap.fullPage) });
    }

    // OG image 1280x640 a partir do hero da landing
    await page.setViewportSize({ width: 1280, height: 640 });
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(700);
    await page.screenshot({ path: join(PUBLIC_ASSETS, 'og.png'), fullPage: false });
    await page.screenshot({ path: join(OUT, 'og.png'), fullPage: false });
  } finally {
    await browser.close();
    if (proc) proc.kill();
  }
  process.stdout.write(`Capturas geradas: ${CAPTURAS.length} telas + og.png em docs/assets/.\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
