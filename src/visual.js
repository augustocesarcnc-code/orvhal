import { PROVAS } from "./system-trials.js";
import { acaoCripta, salasAtuais } from "./roteiro.js";
import { acaoExpedicao, objetivoExpedicao } from "./expedicoes.js";
import { abrir } from "./interface.js";
import { interagirNpc } from "./association-world.js";
import { $ } from "./canvas.js";
import { s } from "./save.js";
import { runtime } from "./runtime.js";
import { RK, TEMAS, fenda } from "./dungeons.js";
import { meuRank } from "./progression.js";
import { vidaMax } from "./player.js";
import { perto } from "./npcs.js";
import { el } from "./dom.js";
import { retrato } from "./inventory.js";

const icons = [
  '<path d="M3 17h6L20 4l-3 11H9l-6 5m1-8h6m8-9 3 1-1 4"/>',
  '<circle cx="12" cy="12" r="4"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3m0-14-3 3m-8 8-3 3"/>',
  '<path d="M12 3 4 8v8l8 5 8-5V8ZM12 7v10M7 12h10"/>',
  '<path d="M12 2 7 11h4l-2 10 10-13h-6l2-6ZM4 7l1 3m14 7 2-2"/>',
  '<path d="m12 2 7 5v10l-7 5-7-5V7Zm0 0v20M5 7l14 10m0-10L5 17"/>',
  '<path d="m3 21 3-7 5-2 2-5 8-4-3 8-5 2-2 5-8 3Zm10-10 2 2M9 7l3-4M17 17l4-3"/>',
  '<path d="m12 2 8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V6Zm0 5 4 5-4 5-4-5Z"/>',
];

export const skillIcon = (i) => svg(icons[i]);
export const svg = (path) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;

export function medalha(rank, pai, classe = "") {
  const m = el("span", rank, pai);
  m.className = "medalha " + classe;
  return m;
}

export function medidor(rotulo, valor, max, pai, tipo = "") {
  const linha = el("div", "", pai);
  linha.className = "medidor-bloco " + tipo;
  const legenda = el("div", "", linha);
  legenda.className = "medidor-legenda";
  el("span", rotulo, legenda);
  const numero = el("span", "", legenda);
  const barra = el("progress", "", linha);
  barra.setAttribute("aria-label", rotulo);
  const atualizar = (v, total) => {
    const visivel = Math.max(0, Math.round(v));
    const limite = Math.max(1, Math.round(total));
    if (barra.value !== visivel || barra.max !== limite) {
      barra.max = limite;
      barra.value = visivel;
    }
    const texto = `${visivel} / ${limite}`;
    if (numero.textContent !== texto) numero.textContent = texto;
  };
  atualizar(valor, max);
  return atualizar;
}

let hp, xp, objetivo, vidaChefe;
let vidaCalculada = 100;
export function montarHUD() {
  const painel = $("hud-personagem");
  painel.replaceChildren();
  $("hud").hidden = !s.criado;
  if (!s.criado) return;
  const icone = el("div", "", painel);
  icone.className = "hud-avatar";
  retrato(icone);
  const dados = el("div", "", painel);
  dados.className = "hud-dados";
  const titulo = el("div", "", dados);
  titulo.className = "hud-titulo";
  el("strong", s.nome, titulo);
  el("span", "Nível " + s.lv, titulo);
  medalha(RK[meuRank()], titulo);
  vidaCalculada = vidaMax();
  hp = medidor("Vida", runtime.h.vida, vidaCalculada, dados, "vida");
  xp = medidor("XP", s.xp, s.lv * 60, dados);
  objetivo = $("hud-objetivo");
}

export function atualizarHUD() {
  if (!s.criado || !hp) return;
  hp(runtime.h.vida, vidaCalculada);
  xp(s.xp, s.lv * 60);
  const chefe = runtime.ms.find((m) => m.chefe);
  const npc = !runtime.ativo && perto();
  const prova = runtime.provaAtiva;
  const local = prova
    ? PROVAS[prova.tipo].nome
    : runtime.treino
      ? "Salão de Treinamento"
      : runtime.exploracao
        ? runtime.exploracao.nome
        : runtime.defesaRuptura
          ? "Defesa de Veyr"
          : runtime.criptaNova
            ? runtime.campoFenda
              ? TEMAS[fenda][0]
              : "Cripta dos Esquecidos"
            : runtime.ativo
              ? TEMAS[fenda][0]
              : runtime.local === "associacao"
                ? "Associação dos Caçadores"
                : "Veyr";
  const detalhe =
    prova?.tipo === "vigilia" && !runtime.saidaCripta
      ? prova.restante > 0
        ? `Sobreviva por ${Math.ceil(prova.restante)} s · ${runtime.ms.length} inimigos`
        : `Limpe a câmara · ${runtime.ms.length} inimigos`
      : prova?.tipo === "dupla"
        ? `Margem ${prova.etapa}/2 · ${runtime.saidaCripta ? "Alcance o portal" : "Avance até o guardião"}`
        : runtime.treino
          ? `${Math.ceil(runtime.treino.restante)}s · ${Math.round(runtime.treino.dano / Math.max(1, 30 - runtime.treino.restante))} DPS · U · Histórico`
          : runtime.exploracao
            ? objetivoExpedicao()
            : runtime.defesaRuptura
              ? `${runtime.ms.length} invasores no pátio`
              : runtime.criptaNova
                ? runtime.saidaCripta
                  ? "Alcance o portal de saída"
                  : chefe
                    ? TEMAS[fenda][1]
                    : (salasAtuais()[
                        runtime.ms.length ? runtime.onda - 1 : runtime.onda
                      ]?.nome ?? "Recolha o saque")
                : runtime.ativo
                  ? chefe
                    ? TEMAS[fenda][1]
                    : `Onda ${Math.min(runtime.onda, 3)} de 3`
                  : npc
                    ? `E · Falar com ${npc.n}`
                    : s.sistema.capitulo === 0
                      ? runtime.local === "associacao"
                        ? "Campanha · Emita sua licença com Seren"
                        : "Campanha · Encontre Maelis na Associação"
                      : s.sistema.capitulo === 1
                        ? "Campanha · Enfrente o guardião da Cripta"
                        : "Centro dos caçadores";
  const chave = local + detalhe;
  if (objetivo.dataset.chave !== chave) {
    objetivo.dataset.chave = chave;
    objetivo.replaceChildren();
    el(
      "small",
      runtime.treino
        ? "EXERCÍCIO"
        : runtime.defesaRuptura
          ? "EMERGÊNCIA"
          : runtime.exploracao
            ? "EXPEDIÇÃO"
            : runtime.ativo
              ? "FENDA ATIVA"
              : "REFÚGIO",
      objetivo,
    );
    el("strong", local, objetivo);
    el("span", detalhe, objetivo);
    vidaChefe = chefe
      ? medidor("Chefe", chefe.vida, chefe.max, objetivo, "chefe")
      : null;
  }
  if (chefe && vidaChefe) vidaChefe(chefe.vida, chefe.max);
  const acao =
    acaoExpedicao() ??
    acaoCripta() ??
    (npc
      ? {
          rotulo: npc.setor,
          executar: () => interagirNpc(npc),
        }
      : null);
  const botao = $("interagir");
  botao.hidden = !acao || Boolean(runtime.aba);
  if (acao && botao.dataset.rotulo !== acao.rotulo) {
    botao.dataset.rotulo = acao.rotulo;
    botao.textContent = "E · " + acao.rotulo;
  }
  if (acao) botao.onclick = acao.executar;
}
