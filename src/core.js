import { modoOficial } from "./aventura-oficial.js";
import { passoMundo, retomarMundo } from "./mundo-certificado.js";
import { entrar } from "./dungeons.js";
import { recuperarViagem } from "./primordiais.js";
import { prepararArteCombate } from "./combat-art.js";
import { perderOcorrencia, atualizarDiariaSistema } from "./system-missions.js";
import { sincronizarCampanha } from "./system-journey.js";
import { resolverProva } from "./system-trials.js";
import { atualizarRotulos } from "./loot-labels.js";
import { atualizarTutorial } from "./tutorial.js";
import { atualizarSistema } from "./sistema.js";
import { atualizarIncursao } from "./incursoes.js";
import { circularVeyr } from "./npcs.js";
import { ativarAmbiente } from "./ambientes.js";
import { tocarAmbiente } from "./portais.js";
import { atualizarHUD } from "./visual.js";
import "./input.js";
import { spritesProntos } from "./assets.js";
import { s } from "./save.js";
import { runtime } from "./runtime.js";
import { menu, barraViva } from "./interface.js";
import { chat } from "./party.js";
import { passo } from "./combat.js";
import { ajustarResolucao, desenhar } from "./renderer.js";
import { novo } from "./player.js";

function loop(t) {
  const intervalo = runtime.ant ? t - runtime.ant : 0;
  const dt = Math.min(0.05, intervalo / 1000);
  runtime.ant = t;
  if (runtime.mundo) passoMundo(dt);
  else {
    if (!modoOficial()) atualizarTutorial();
    passo(dt);
    circularVeyr(dt);
    if (!modoOficial()) atualizarIncursao(dt);
  }
  atualizarSistema(dt);
  tocarAmbiente(dt);
  barraViva();
  runtime.faixa.t -= dt;
  for (const e of runtime.efeitos) {
    e.t -= dt;
    if (e.p) {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.vy += 140 * dt;
    }
  }
  runtime.efeitos = runtime.efeitos.filter((e) => e.t > 0);
  atualizarHUD();
  ajustarResolucao(intervalo);
  desenhar(t);
  atualizarRotulos();
  requestAnimationFrame(loop);
}

async function iniciar() {
  await Promise.all([spritesProntos, ativarAmbiente("cidade")]);
  prepararArteCombate();
  novo();
  if (!modoOficial()) {
    recuperarViagem();
    if (s.fendaRubra) await entrar(2,"vermelha");
    sincronizarCampanha();
    perderOcorrencia();
    atualizarDiariaSistema();
    if (s.sistema.prova) resolverProva(false);
  }
  if (!s.criado) runtime.aba = "perso";

  chat(
    "sis",
    "Sistema",
    modoOficial()
      ? "Bem-vindo a Veyr. Abra Grupo para convidar outros caçadores. Mundo e Guilda exibem falas de NPCs."
      : "Bem-vindo a Veyr. Mundo e Guilda exibem falas de NPCs.",
  );

  await retomarMundo();
  menu();
  requestAnimationFrame(loop);
}

export const jogoPronto = iniciar().catch((error) => {
  console.error(error);
  const painel = document.getElementById("painel");
  painel.hidden = false;
  painel.textContent =
    "Falha ao carregar Orvhal. Recarregue a página para tentar novamente.";
});
