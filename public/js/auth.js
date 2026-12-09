(function () {
  'use strict';
  const V = window.Visto;
  if (!V) return;

  function mostrarErro(msg) {
    const el = document.getElementById('auth-err');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
  }
  function mostrarOk(msg) {
    const el = document.getElementById('auth-ok');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
  }

  document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('form-login');
    loginForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      document.getElementById('auth-err')?.classList.remove('show');
      const email = document.getElementById('login-email').value.trim();
      const senha = document.getElementById('login-senha').value;
      const r = await V.api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, senha }) });
      if (!r.ok) {
        mostrarErro(r.erro || 'E-mail ou senha incorretos.');
        return;
      }
      location.href = '/inbox';
    });

    const cadForm = document.getElementById('form-cadastro');
    cadForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      document.getElementById('auth-err')?.classList.remove('show');
      const nome = document.getElementById('cad-nome').value.trim();
      const empresa = document.getElementById('cad-empresa').value.trim();
      const email = document.getElementById('cad-email').value.trim();
      const senha = document.getElementById('cad-senha').value;
      const r = await V.api('/api/auth/cadastro', {
        method: 'POST',
        body: JSON.stringify({ nome, empresa, email, senha }),
      });
      if (!r.ok) {
        mostrarErro(r.erro || 'Não foi possível criar a conta.');
        return;
      }
      location.href = '/conectar';
    });

    const recForm = document.getElementById('form-recuperar');
    recForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      document.getElementById('auth-err')?.classList.remove('show');
      const email = document.getElementById('rec-email').value.trim();
      const r = await V.api('/api/auth/recuperar', { method: 'POST', body: JSON.stringify({ email }) });
      if (!r.ok) {
        mostrarErro(r.erro || 'Erro ao solicitar redefinição.');
        return;
      }
      mostrarOk(r.mensagem);
    });

    const redefForm = document.getElementById('form-redefinir');
    redefForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const token = document.getElementById('redef-token').value.trim();
      const novaSenha = document.getElementById('redef-senha').value;
      const r = await V.api('/api/auth/redefinir', {
        method: 'POST',
        body: JSON.stringify({ token, novaSenha }),
      });
      if (!r.ok) {
        mostrarErro(r.erro || 'Token inválido ou expirado.');
        return;
      }
      mostrarOk('Senha redefinida com sucesso! Redirecionando para o login...');
      setTimeout(() => {
        location.href = '/entrar';
      }, 1200);
    });
  });
})();
