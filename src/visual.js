import { dadosSede } from "./sedes-guildas.js";
import { objetivoMar, acaoMar } from "./primordiais.js";
import { REFUGIOS, ILHAS, CAVERNAS } from "./primordiais-mapas.js";
import { iconeCombate } from "./combat-art.js";
import { PROVAS, provaDeOndas } from "./system-trials.js";
import { acaoCripta, salasAtuais } from "./roteiro.js";
import { acaoExpedicao, objetivoExpedicao } from "./expedicoes.js";
import { abrir } from "./interface.js";
import { interagirNpc } from "./association-world.js";
import { $ } from "./canvas.js";
import { s } from "./save.js";
import { runtime } from "./runtime.js";
import { RK, TEMAS, fenda } from "./dungeons.js";
import { meuRank } from "./progression.js";
import { vidaMax, energiaMax } from "./player.js";
import { perto } from "./npcs.js";
import { el } from "./dom.js";
import { aplicarHUD } from "./hud.js";

const efeitos = [
  "avanco",
  "ventania",
  "cura",
  "furia",
  "gelo",
  "meteoro",
  "escudo",
];
export const skillIcon = (i) => iconeCombate(efeitos[i]);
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

let hp, xp, energia, objetivo, vidaChefe;
let vidaCalculada = 100;
export function montarHUD() {
  const painel = $("hud-personagem");
  painel.replaceChildren();
  $("hud").hidden = !s.criado;
  aplicarHUD();
  if (!s.criado) return;
  const dados = el("div", "", painel);
  dados.className = "hud-dados";
  const titulo = el("div", "", dados);
  titulo.className = "hud-titulo";
  el("strong", s.nome, titulo);
  el("span", "Nv. " + s.lv, titulo);
  medalha(RK[meuRank()], titulo);
  vidaCalculada = vidaMax();
  hp = medidor("Vida", runtime.h.vida, vidaCalculada, dados, "vida");
  energia = medidor(
    "Energia",
    Math.floor(runtime.h.energia),
    energiaMax(),
    dados,
    "energia",
  );
  xp = medidor("XP", s.xp, s.lv * 60, dados);
  objetivo = $("hud-objetivo");
}

export function atualizarHUD() {
  if (!s.criado || !hp) return;
  hp(runtime.h.vida, vidaCalculada);
  xp(s.xp, s.lv * 60);
  energia(Math.floor(runtime.h.energia), energiaMax());
  const chefe = runtime.ms.find((m) => m.chefe);
  const npc = !runtime.ativo && perto();
  const prova = runtime.provaAtiva;
  const local = (runtime.local === "sede" ? dadosSede(runtime.sedeGuilda,s.guildaFundada,runtime.salaSede)?.bastião : null) ?? (CAVERNAS[runtime.arteCampo] ?? ILHAS[runtime.local] ?? REFUGIOS[runtime.local])?.nome ?? (prova
    ? prova.testemunha ? "Cárcere das Vozes" : PROVAS[prova.tipo].nome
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
                : "Veyr");
  const detalhe = objetivoMar() ?? (
    provaDeOndas(prova?.tipo) && !runtime.saidaCripta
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
                    ? chefe.nome ?? TEMAS[fenda][1]
                    : (salasAtuais()[
                        runtime.ms.length ? runtime.onda - 1 : runtime.onda
                      ]?.nome ?? "Recolha o saque")
                : runtime.ativo
                  ? chefe
                    ? chefe.nome ?? TEMAS[fenda][1]
                    : `Onda ${Math.min(runtime.onda, 3)} de 3`
                  : npc
                    ? `E · Falar com ${npc.n}`
                    : s.sistema.capitulo === 0
                      ? runtime.local === "associacao"
                        ? "Campanha · Emita sua licença com Seren"
                        : "Campanha · Encontre Maelis na Associação"
                      : s.sistema.capitulo === 1
                        ? "Campanha · Enfrente o guardião da Cripta"
                        : "Centro dos caçadores");
  const chave = [local, detalhe, runtime.ativo, chefe?.nome ?? Boolean(chefe)].join("|");
  if (objetivo.dataset.chave !== chave) {
    objetivo.dataset.chave = chave;
    objetivo.replaceChildren();
    el("strong", s.fendaRubra ? "Fenda Vermelha" : local, objetivo);
    if (detalhe !== "Centro dos caçadores" && !detalhe.startsWith("E ·"))
      el("span", detalhe.replace(/^Campanha · /, ""), objetivo);
    vidaChefe = chefe
      ? medidor("Chefe", chefe.vida, chefe.max, objetivo, "chefe")
      : null;
  }
  if (chefe && vidaChefe) vidaChefe(chefe.vida, chefe.max);
  const acao =
    acaoMar() ??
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
