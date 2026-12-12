import { escHtml, LOGO_SVG } from './layout';

function authWrapper(titulo: string, content: string): string {
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escHtml(titulo)} — Texlo</title>
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
  <link rel="stylesheet" href="/css/visto.css">
  <link rel="stylesheet" href="/css/visto-app.css">
</head>
<body class="auth-body">
  <main class="card auth-card">
    <a class="brand" href="/">
      <span class="brand-mark">${LOGO_SVG}</span>
      <span>Texlo</span>
    </a>
    ${content}
  </main>
  <script src="/js/visto.js"></script>
  <script src="/js/auth.js"></script>
</body>
</html>`;
}

export function renderLoginPage(): string {
  return authWrapper(
    'Entrar',
    `<div>
      <h1 style="font-size:24px;margin-bottom:6px">Entrar no console</h1>
      <p class="muted">Acesse sua operação da WhatsApp Cloud API.</p>
    </div>
    <div class="auth-err" id="auth-err" role="alert"></div>
    <form id="form-login" style="display:flex;flex-direction:column;gap:14px">
      <div class="field">
        <label for="login-email">E-mail</label>
        <input id="login-email" type="email" autocomplete="email" required placeholder="voce@empresa.com.br">
      </div>
      <div class="field">
        <label for="login-senha">Senha</label>
        <input id="login-senha" type="password" autocomplete="current-password" required placeholder="Sua senha">
      </div>
      <button type="submit" class="btn btn-primary" style="width:100%">Entrar</button>
    </form>
    <div style="display:flex;justify-content:space-between;font-size:13px;flex-wrap:wrap;gap:8px">
      <a href="/recuperar">Esqueci minha senha</a>
      <a href="/cadastro">Criar conta</a>
    </div>`,
  );
}

export function renderCadastroPage(): string {
  return authWrapper(
    'Criar conta',
    `<div>
      <h1 style="font-size:24px;margin-bottom:6px">Criar conta no Texlo</h1>
      <p class="muted">Conecte seu número da WhatsApp Cloud API e comece a atender.</p>
    </div>
    <div class="auth-err" id="auth-err" role="alert"></div>
    <form id="form-cadastro" style="display:flex;flex-direction:column;gap:14px">
      <div class="field"><label for="cad-nome">Seu nome</label><input id="cad-nome" type="text" required placeholder="Nome completo"></div>
      <div class="field"><label for="cad-empresa">Nome da empresa</label><input id="cad-empresa" type="text" required placeholder="Ex.: Padaria Central"></div>
      <div class="field"><label for="cad-email">E-mail</label><input id="cad-email" type="email" required placeholder="voce@empresa.com.br"></div>
      <div class="field"><label for="cad-senha">Senha (mín. 6 caracteres)</label><input id="cad-senha" type="password" required minlength="6"></div>
      <button type="submit" class="btn btn-primary" style="width:100%">Criar conta</button>
    </form>
    <div style="font-size:13px"><a href="/entrar">Já tenho conta — entrar</a></div>`,
  );
}

export function renderRecuperarPage(token?: string): string {
  if (token) {
    return authWrapper(
      'Redefinir senha',
      `<div>
        <h1 style="font-size:24px;margin-bottom:6px">Definir nova senha</h1>
        <p class="muted">Escolha uma nova senha para sua conta.</p>
      </div>
      <div class="auth-err" id="auth-err" role="alert"></div>
      <div class="auth-ok" id="auth-ok" role="status"></div>
      <form id="form-redefinir" style="display:flex;flex-direction:column;gap:14px">
        <input type="hidden" id="redef-token" value="${escHtml(token)}">
        <div class="field"><label for="redef-senha">Nova senha (mín. 6 caracteres)</label><input id="redef-senha" type="password" required minlength="6"></div>
        <button type="submit" class="btn btn-primary" style="width:100%">Salvar nova senha</button>
      </form>`,
    );
  }
  return authWrapper(
    'Recuperar senha',
    `<div>
      <h1 style="font-size:24px;margin-bottom:6px">Recuperar senha</h1>
      <p class="muted">Informe seu e-mail para receber um link de redefinição de uso único.</p>
    </div>
    <div class="auth-err" id="auth-err" role="alert"></div>
    <div class="auth-ok" id="auth-ok" role="status"></div>
    <form id="form-recuperar" style="display:flex;flex-direction:column;gap:14px">
      <div class="field"><label for="rec-email">E-mail cadastrado</label><input id="rec-email" type="email" required placeholder="voce@empresa.com.br"></div>
      <button type="submit" class="btn btn-primary" style="width:100%">Enviar link de recuperação</button>
    </form>
    <div style="font-size:13px"><a href="/entrar">Voltar para o login</a></div>`,
  );
}

export function render404Page(path = '/pagina-desconhecida'): string {
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Mensagem não entregue (404) — Texlo</title>
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
  <link rel="stylesheet" href="/css/visto.css">
  <link rel="stylesheet" href="/css/visto-app.css">
</head>
<body class="auth-body">
  <main class="card" style="max-width:500px;width:100%;display:flex;flex-direction:column;gap:20px">
    <a class="brand" href="/">
      <span class="brand-mark">${LOGO_SVG}</span>
      <span>Texlo</span>
    </a>
    <div style="background:var(--nevoa);border:1px solid var(--linha);border-radius:12px;padding:16px">
      <div class="bolha-row minha" style="max-width:100%">
        <div class="bolha bolha-minha" style="border-color:#F2B8B5">
          GET <span class="mono">${escHtml(path)}</span>
          <div class="bolha-meta" style="color:var(--perigo)">
            <span>HTTP 404 · não entregue</span>
            <span class="ticks" data-estado="erro" aria-label="Não entregue">
              <svg viewBox="0 0 18 12" aria-hidden="true"><path class="t1" d="M3 2.5 11 10.5M11 2.5 3 10.5"/></svg>
            </span>
          </div>
        </div>
      </div>
    </div>
    <div>
      <h1 style="font-size:24px;margin-bottom:6px">Mensagem não entregue</h1>
      <p class="muted">O endereço que você procurou não existe neste console. Volte ao inbox ou à página inicial para continuar.</p>
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      <a class="btn btn-primary" href="/inbox">Voltar ao inbox</a>
      <a class="btn" href="/">Ir para o início</a>
    </div>
  </main>
</body>
</html>`;
}
