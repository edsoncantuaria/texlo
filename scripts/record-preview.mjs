import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const BASE = 'http://127.0.0.1:8789';
const OUT_GIF = join(process.cwd(), 'docs', 'assets', 'preview.gif');
const TMP_DIR = join(process.cwd(), '.tmp-gif-frames');

async function esperarHealth(url, tentativas = 40) {
  for (let i = 0; i < tentativas; i += 1) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // aguarda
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
  mkdirSync(join(process.cwd(), 'docs', 'assets'), { recursive: true });
  rmSync(TMP_DIR, { recursive: true, force: true });
  mkdirSync(TMP_DIR, { recursive: true });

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
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await entrar(page);
    const etapas = [
      { url: '/', acao: async () => page.waitForTimeout(5000) },
      { url: '/inbox', acao: async () => page.click('#inbox-filtros [data-filtro="aguardando"]') },
      {
        url: '/conversa/conv-1',
        acao: async () =>
          page
            .getByRole('button', { name: 'Message type' })
            .click()
            .then(() => page.getByRole('option', { name: 'Template' }).click()),
      },
      { url: '/templates', acao: async () => page.click('#tpl-filtros [data-tf="aprovado"]') },
      {
        url: '/metricas',
        acao: async () =>
          page
            .getByRole('button', { name: 'Select period' })
            .click()
            .then(() => page.getByRole('option', { name: 'Last 7 days' }).click()),
      },
      { url: '/configuracoes', acao: async () => page.click('#btn-testar-wh') },
    ];

    let frameIdx = 1;
    for (const et of etapas) {
      await page.goto(`${BASE}${et.url}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(350);
      await page.screenshot({
        path: join(TMP_DIR, `frame-${String(frameIdx++).padStart(3, '0')}.png`),
      });
      await et.acao().catch(() => {});
      await page.waitForTimeout(450);
      await page.screenshot({
        path: join(TMP_DIR, `frame-${String(frameIdx++).padStart(3, '0')}.png`),
      });
    }

    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-framerate',
        '1.2',
        '-i',
        join(TMP_DIR, 'frame-%03d.png'),
        '-vf',
        'scale=760:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128[p];[s1][p]paletteuse',
        OUT_GIF,
      ],
      { stdio: 'ignore' },
    );

    const bytes = statSync(OUT_GIF).size;
    process.stdout.write(`preview.gif gerado (${(bytes / 1024).toFixed(0)} KB).\n`);
  } finally {
    await browser.close();
    rmSync(TMP_DIR, { recursive: true, force: true });
    if (proc) proc.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
