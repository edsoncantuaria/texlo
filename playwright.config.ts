import { defineConfig } from '@playwright/test';
import { E2E } from './test/support/ambiente';

const vars = {
  APP_URL: E2E.appUrl,
  ALLOW_SIGNUP: 'true',
  META_APP_ID: '123456789012',
  META_APP_SECRET: E2E.metaAppSecret,
  META_WABA_ID: E2E.metaWabaId,
  META_PHONE_NUMBER_ID: E2E.metaPhoneId,
  META_ACCESS_TOKEN: E2E.metaToken,
  META_WEBHOOK_VERIFY_TOKEN: E2E.metaVerifyToken,
  META_GRAPH_BASE_URL: `http://127.0.0.1:${E2E.graphPort}/v21.0`,
  SMTP_HOST: '127.0.0.1',
  SMTP_PORT: String(E2E.smtpPort),
  SMTP_SECURE: 'none',
  SMTP_FROM: E2E.smtpFrom,
};
const varFlags = Object.entries(vars)
  .map(([k, v]) => `--var '${k}:${v}'`)
  .join(' ');

export default defineConfig({
  testDir: './test/e2e',
  globalSetup: './test/e2e/global-setup.ts',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  // Em máquina compartilhada, a primeira rodada após `npm ci` paga o arranque a
  // frio do workerd/D1 e do Chromium; 5s de padrão gerou falhas espúrias de e2e.
  // As asserções continuam obrigatórias — só esperam mais pela atualização.
  expect: { timeout: 15_000 },
  reporter: [['list']],
  use: {
    baseURL: E2E.appUrl,
    storageState: 'test-results/sessao.json',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'node test/support/servicos-falsos.mjs',
      env: {
        FAKE_GRAPH_PORT: String(E2E.graphPort),
        FAKE_SMTP_PORT: String(E2E.smtpPort),
        FAKE_META_TOKEN: E2E.metaToken,
      },
      url: `http://127.0.0.1:${E2E.graphPort}/__estado`,
      reuseExistingServer: false,
      timeout: 20_000,
    },
    {
      command: [
        `node -e "require('node:fs').rmSync('${E2E.persist}',{recursive:true,force:true})"`,
        `npx wrangler d1 execute texlo-db --local --persist-to ${E2E.persist} --file=schema.sql`,
        'npm run seed',
        `npx wrangler dev --port 8789 --persist-to ${E2E.persist} ${varFlags}`,
      ].join(' && '),
      env: { SEED_EMAIL: E2E.email, SEED_PASSWORD: E2E.senha, D1_PERSIST_DIR: E2E.persist },
      url: `${E2E.appUrl}/health`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
