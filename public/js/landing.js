(function () {
  'use strict';
  const V = window.Texlo;
  if (!V) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const folha = document.getElementById('protocolo');
  if (!folha) {
    V.initReveal();
    return;
  }

  const passos = {
    template: folha.querySelector('[data-passo="template"]'),
    janela: folha.querySelector('[data-passo="janela"]'),
    envio: folha.querySelector('[data-passo="envio"]'),
    webhook: folha.querySelector('[data-passo="webhook"]'),
  };
  const selos = folha.querySelectorAll('[data-selo]');
  const ticksSlot = folha.querySelector('#protocolo-ticks');
  const janelaTempo = folha.querySelector('[data-janela-tempo]');
  const janelaFill = folha.querySelector('[data-janela-fill]');
  const carimboFalha = folha.querySelector('[data-carimbo-falha]');
  const status = folha.querySelector('#protocolo-status');
  const ORDEM = ['template', 'janela', 'envio', 'webhook'];
  let agendados = [];

  const anunciar = (texto) => {
    if (status) status.textContent = texto;
  };

  function zerar() {
    agendados.forEach(clearTimeout);
    agendados = [];
    Object.values(passos).forEach((el) => el && el.classList.remove('ativo', 'ok'));
    selos.forEach((s) => s.setAttribute('hidden', ''));
    if (carimboFalha) carimboFalha.setAttribute('hidden', '');
    if (ticksSlot) ticksSlot.innerHTML = V.ticksHtml('enviada');
    if (janelaTempo) janelaTempo.textContent = '24:00';
    if (janelaFill) janelaFill.style.transform = 'scaleX(0)';
  }

  function acender(estado) {
    if (ticksSlot) ticksSlot.innerHTML = V.ticksHtml(estado, !reduced);
  }

  function passo(nome, aviso) {
    const el = passos[nome];
    if (el) {
      el.classList.add('ativo');
      el.classList.add('ok');
    }
    if (aviso) anunciar(aviso);
  }

  function abrirSelo(nome) {
    const selo = folha.querySelector(`[data-selo="${nome}"]`);
    if (selo) selo.removeAttribute('hidden');
  }

  function contarJanela() {
    if (!janelaTempo || !janelaFill) return;
    const marcasy = [24, 20, 12, 4];
    marcasy.forEach((min, i) => {
      agendados.push(
        setTimeout(() => {
          janelaTempo.textContent = `${String(min).padStart(2, '0')}:00`;
          janelaFill.style.transform = `scaleX(${1 - min / 24})`;
        }, reduced ? 0 : 350 * (i + 1)),
      );
    });
  }

  function falhar() {
    zerar();
    passo('template', 'Protocolo interrompido: a Meta recusou o envio.');
    abrirSelo('aprovado');
    passo('janela');
    const envio = passos.envio;
    if (envio) envio.classList.add('ativo');
    acender('falha');
    if (carimboFalha) carimboFalha.removeAttribute('hidden');
    if (passos.janela && !reduced) passos.janela.classList.add('ok');
    anunciar('Falha: webhook failed. Estado final; o protocolo não avança.');
  }

  function rodar() {
    zerar();
    const d = reduced ? 0 : 1;
    passo('template');
    agendados.push(setTimeout(() => abrirSelo('aprovado'), reduced ? 0 : 250));
    agendados.push(
      setTimeout(() => {
        passo('janela');
        contarJanela();
      }, d * 1100),
    );
    agendados.push(
      setTimeout(() => {
        passo('envio');
        acender('enviada');
        agendados.push(setTimeout(() => acender('entregue'), d * 500));
        agendados.push(setTimeout(() => acender('lida'), d * 1000));
      }, d * 2300),
    );
    agendados.push(
      setTimeout(() => {
        passo('webhook');
        abrirSelo('assinado');
        anunciar('Protocolo concluído: mensagem lida e webhook assinado.');
      }, d * 3900),
    );
    if (reduced) {
      if (janelaTempo) janelaTempo.textContent = '04:00';
      if (janelaFill) janelaFill.style.transform = 'scaleX(0.83)';
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    rodar();
    document.getElementById('btn-rodar-protocolo')?.addEventListener('click', rodar);
    document.getElementById('btn-falha-protocolo')?.addEventListener('click', falhar);
    V.initReveal();
  });
})();
