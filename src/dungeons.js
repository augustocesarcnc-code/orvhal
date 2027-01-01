import { modoOficial, rotaPendente } from "./aventura-oficial.js";
import { abrirMundo } from "./mundo-certificado.js";
import { FAUNA, GUARDIOES, RISCOS, TÁTICAS_POR_ESPÉCIE } from "./bestiario.js";
import { ESPECIALIZACOES } from "./especializacoes.js";
import { ganharExclusivo, nome } from "./items.js";
import { quantidade } from "./materiais.js";
import { encerrarMar } from "./primordiais.js";
import { perderOcorrencia } from "./system-missions.js";
import { recolherSaqueFinal } from "./economy.js";
import { concluirCapitulo, observarRetorno } from "./system-journey.js";
import { atravessarProva, resolverProva } from "./system-trials.js";
import { avisar } from "./sistema.js";
import { alterarMaterial } from "./materiais.js";
import { finalizarIncursao, restaurarDefesa } from "./incursoes.js";
import { CAMPOS } from "./territorios.js";
import { ativarAmbiente, prepararBau } from "./ambientes.js";
import { transicaoPortal } from "./portais.js";
import { salasAtuais } from "./roteiro.js";
import { checarRank, ganharXP } from "./progression.js";
import { dia } from "./quests.js";
import { s, salvar } from "./save.js";
import { vidaMax, novo } from "./player.js";
import { runtime } from "./runtime.js";
import { menu } from "./interface.js";
import { aliados, chat } from "./party.js";
export function criatura(x, y, vida, dano, chefe = false, tema = null) {
  return {
    x,
    y,
    vida,
    max: vida,
    dano,
    chefe,
    tema,
    tática: !chefe && tema ? TÁTICAS_POR_ESPÉCIE[tema[0]] : undefined,
    dir: 2,
    anda: 0,
    golpe: 0,
    acertou: true,
    esc: chefe ? 1.8 : 1,
    espera: 1,
    dor: 0,
    nasce: 0.8,
  };
}
function chamar() {
  runtime.onda++;
  const chefe = runtime.onda === 4;
  const risco = Math.max(0, fenda - s.rankOficial);
  const escala = RISCOS[fenda] * (1 + Math.min(risco, 4) * .11);
  const perfil = GUARDIOES[fenda];
  const fauna = FAUNA[fenda];
  const sala = salasAtuais()[runtime.onda - 1];
  runtime.ms = Array.from({ length: chefe ? 1 : runtime.onda + 4 }, (_, i) => {
    const x = sala
      ? sala.x + (chefe ? 0 : ((i % 4) - 1.5) * 27)
      : chefe
        ? 600
        : 260 + Math.random() * 680;
    const y = sala
      ? sala.y -
        (chefe
          ? 3
          : runtime.onda === 1
            ? 32 + Math.floor(i / 4) * 24
            : 2 + Math.floor(i / 4) * 20)
      : chefe
        ? 220
        : 180 + Math.random() * 130;
    const rubra = s.fendaRubra;
    const monstro = criatura(
      x, y,
      (chefe ? rubra ? 340 : 300 : 26) * escala,
      (chefe ? 16 : 5) * escala,
      chefe,
      rubra ? chefe ? ["minotaur", "#ab5064"] : ["orc", "#914655"] : null,
    );
    if (!chefe && !rubra) {
      Object.assign(monstro, { ...fauna, flanco: i % 2 ? 1 : -1 });
      if (fenda >= 2 && runtime.onda >= 2 && i === 0 && !runtime.provaAtiva) {
        const raro = fenda >= 4 && Math.random() < .035;
        const comandante = !raro && runtime.onda === 3 && fenda >= 4;
        Object.assign(monstro, {
          categoria: raro ? "Raro" : comandante ? "Comandante" : "Elite",
          nome: raro ? `${fauna.nome} das Sete Marcas` : fauna.nome,
          tema: raro ? [fauna.tema[0], "#d8b787"] : fauna.tema,
          cor: raro ? "#ebc58a" : comandante ? "#c091ec" : "#9dbedc",
          comandante, esc: raro ? 1.4 : 1.21,
          vida: monstro.max * (raro ? 2.4 : 1.7), max: monstro.max * (raro ? 2.4 : 1.7),
          dano: monstro.dano * (raro ? 1.65 : 1.29),
        });
      }
    }
    if (chefe && !rubra && !runtime.provaAtiva && runtime.portalAtual?.tipo === "comum")
      Object.assign(monstro, { ...perfil, guardião: true, esc: fenda >= 5 ? 2.1 : 1.8 });
    if (rubra && !chefe && i === 0) monstro.essencia = "brasa";
    if (!rubra && chefe && fenda === 0 && !runtime.provaAtiva) monstro.essencia = "ossario";
    if (rubra && chefe) Object.assign(monstro, { nome: "Varkel, Rei da Cicatriz", rubro: true, reincidente: s.rotasRubras > 0 });
    if (chefe && runtime.portalAtual?.tipo === "oculta") {
      Object.assign(monstro, { nome: "Ocultador das Raízes", tema: ["wolf", "#8caf92"], desafio: "assassino", essencia: "raiz" });
    }
    const prova = runtime.provaAtiva?.tipo;
    const alvo = s.sistema.prova?.alvo;
    if (chefe && prova === "dupla" && runtime.provaAtiva.margemAvancada && runtime.provaAtiva.etapa === 2) {
      Object.assign(monstro, { nome: "Vigia do Espelho", tema: ["troll", "#90b7d7"], desafio: "mago",
        vida: monstro.max * 1.4, max: monstro.max * 1.4 });
    }
    if (chefe && prova === "classe" && Object.hasOwn(ESPECIALIZACOES, alvo)) {
      const desafio = ESPECIALIZACOES[alvo];
      monstro.nome = desafio.perfil;
      monstro.tema = desafio.inimigos;
      monstro.desafio = alvo;
    }
    return monstro;
  });
}

const RK = ["E", "D", "C", "B", "A", "S", "SS", "SSS", "X", "Z"],
  MULT = [1, 1.7, 2.6, 3.8, 5.5, 8, 12, 17, 24, 34],
  TEMAS = [
    ["Cripta", "Rei Ossário", "caveira", "esq"],
    ["Pântano podre", "O Afogado", "zombie", "#8fbf7a"],
    ["Cavernas de Cristais", "Chefe Rikk", "goblin", "#9ccf5a"],
    ["Fortaleza Corrompida", "Gorum", "orc", "#6f9f5f"],
    ["Floresta Uivante", "Alfa Cinzento", "wolf", "#b0a8a0"],
    ["Ruínas do Reino Perdido", "Astério", "minotaur", "#b07a5a"],
    ["Passo Congelado", "Troll de gelo", "troll", "#9fd8ff"],
    ["Templo Rubro", "Conde Varn", "vampire", "#e0c0d8"],
    ["Forja Vulcânica", "Senhor das brasas", "minotaur", "#ff6a4a"],
    ["Dimensão Abissal", "O Primordial", "vampire", "#9a6bff"],
  ];

let fenda = 0;

async function entrar(r, tipo = "comum") {
  if (modoOficial()) {
    const rota = tipo === "oculta" ? "secreta" : tipo;
    if (!["comum","vermelha","dupla","secreta","individual"].includes(rota)) return rotaPendente();
    return abrirMundo(r,rota);
  }
  if (runtime.carregando || (s.fendaRubra && (tipo !== "vermelha" || runtime.ativo)) ||
      (tipo === "vermelha" && (r !== 2 || runtime.ativo || (!s.fendaRubra && s.rankOficial < 2))))
    return false;
  runtime.carregando = true;
  try {
    await Promise.all([
      ativarAmbiente(CAMPOS[r]?.arte ?? "cripta"),
      prepararBau(),
    ]);
  } catch {
    runtime.faixa = {
      txt: "Não foi possível carregar a Fenda. Tente novamente.",
      t: 3,
    };
    return false;
  } finally {
    runtime.carregando = false;
  }
  fenda = r;
  novo();
  runtime.teclas = {};
  runtime.alvo = null;
  runtime.onda = 0;
  runtime.criptaNova = true;
  runtime.campoFenda = CAMPOS[r];
  runtime.arteCampo = runtime.campoFenda?.arte ?? "cripta";
  runtime.exploracao = null;
  runtime.treino = null;
  runtime.saidaCripta = false;
  runtime.bauCripta = false;
  runtime.guardiaoDerrotado = false;
  runtime.pocoesFenda = 0;
  runtime.h.y = runtime.campoFenda?.entrada.y ?? 733;
  runtime.ms = [];
  runtime.ativo = true;
  runtime.local = "cripta";
  runtime.aba = "";
  runtime.aviso = "";
  runtime.rec = Array(9).fill(0);
  runtime.meteoros = [];
  runtime.barreira = 0;
  runtime.furia = 0;
  runtime.efeitos = [];
  runtime.tremor = 0;
  runtime.faixa = { txt: `Fenda aberta · ${TEMAS[r][0]}`, t: 2.6 };
  runtime.drops = [];
  aliados.forEach((a, i) => {
    a.x = runtime.h.x + [-50, 50, -65, 65][i];
    a.y = runtime.h.y + 30;
  });
  chat("sis", "Sistema", `Você entrou: ${TEMAS[r][0]} ${RK[r]}.`);
  runtime.portalAtual = { rank: r, tipo };
  if (tipo === "vermelha") {
    s.fendaRubra = true;
    avisar("mundo", "Fenda Vermelha selada · derrote Varkel e alcance a saída.");
    salvar();
  }
  transicaoPortal(true, r, tipo);
  menu();
  return true;
}

function fim(t, destino = "cidade", desfecho = "") {
  if (s.fendaRubra && !["derrota", "conclusao"].includes(desfecho)) {
    avisar("mundo", "O selo rubro bloqueia a retirada.");
    return false;
  }
  s.fendaRubra = false;
  if (runtime.viagem) return encerrarMar("abandono");
  const portal = runtime.portalAtual;
  const risco = portal?.rank - s.rankOficial;
  if (desfecho === "derrota" && portal?.tipo === "comum" && risco > 0 && !runtime.incursaoAtiva) {
    const perda = Math.min(s.xp, Math.ceil(s.lv * 60 * Math.min(.16, .04 * risco)));
    s.xp -= perda;
    if (perda) t += ` · ${perda} XP perdidos pela diferença de rank.`;
  }
  perderOcorrencia();
  if (runtime.provaAtiva) resolverProva(false);
  runtime.mandatoGuilda = false;
  restaurarDefesa();
  if (runtime.incursaoAtiva) finalizarIncursao(false);
  chat("sis", "Sistema", t);
  runtime.ativo = false;
  runtime.local = destino;
  runtime.arteCampo = destino;
  runtime.criptaNova = false;
  runtime.exploracao = null;
  runtime.treino = null;
  runtime.aba = "";
  void ativarAmbiente(destino).catch(console.error);
  runtime.portalAtual = null;
  transicaoPortal(false, portal?.rank, portal?.tipo);
  runtime.ms = [];
  runtime.aviso = t;
  runtime.faixa = { txt: t, t: 3 };
  runtime.teclas = {};
  runtime.alvo = null;
  novo();
  if (destino === "valdrak") runtime.h.y = 711;
  salvar();
  menu();
}

export function concluirFenda() {
  if (!runtime.ativo || runtime.carregando ||
      ((s.fendaRubra || runtime.provaAtiva?.tipo === "individual") &&
       (!runtime.guardiaoDerrotado || !runtime.saidaCripta || runtime.ms.length)))
    return;
  if (s.fendaRubra) {
    s.rotasRubras++;
    s.cristaisMana += 130;
    alterarMaterial("runa", 1);
    alterarMaterial("essencia", 2);
    ganharXP(175);
    const raros = ["vinco-rubro", "elmo-cicatriz", "peito-cicatriz"]
      .map(modelo => ganharExclusivo(modelo)).filter(Boolean);
    avisar("mundo", raros.length
      ? `Selo rompido · ${raros.map(item => nome(item) + " +0").join(", ")}`
      : "Selo rompido · 130 Cristais, duas Essências e uma Pedra Rúnica.");
  }
  if (runtime.portalAtual?.tipo === "oculta" && runtime.guardiaoDerrotado) {
    const trofeu = ganharExclusivo("capa-raizes");
    if (trofeu) avisar("mundo", `Tesouro oculto · ${nome(trofeu)} +0`);
  }
  recolherSaqueFinal();
  if (runtime.provaAtiva) return atravessarProva();
  observarRetorno();
  concluirCapitulo();
  dia().fendas++;
  s.tot.f++;
  if (aliados.length) s.fendasEmGrupo = (s.fendasEmGrupo ?? 0) + 1;
  s.tot.por[fenda] = (s.tot.por[fenda] || 0) + 1;
  checarRank();
  if (runtime.mandatoGuilda && fenda === 5 && aliados.length) {
    runtime.mandatoGuilda = false;
    s.mandatoGuildaFeito = new Date().toDateString();
    s.cristaisMana += 250;
    s.meritoAssociacao += 20;
    alterarMaterial("essencia", 2);
    avisar("mundo", "Mandato de guilda concluído · Selo do Reino Perdido");
  }
  finalizarIncursao(true);
  fim("Fenda fechada! O que caiu está no inventário.", "cidade", "conclusao");
}

export function podeUsarRetorno() {
  return runtime.ativo && runtime.criptaNova && !s.fendaRubra && !runtime.carregando &&
    !runtime.provaAtiva && !runtime.incursaoAtiva && quantidade("retorno") > 0;
}

export function usarPedraRetorno() {
  if (!podeUsarRetorno()) return false;
  alterarMaterial("retorno", -1);
  fim("Pedra de Retorno consumida · Veyr alcançada.");
  return true;
}

function pocao() {
  if (runtime.ativo && s.pocoes && runtime.h.vida < vidaMax()) {
    s.pocoes--;
    runtime.pocoesFenda = (runtime.pocoesFenda ?? 0) + 1;
    runtime.h.vida = Math.min(vidaMax(), runtime.h.vida + 60);
    salvar();
    menu();
  }
}
export { chamar, RK, MULT, TEMAS, fenda, entrar, fim, pocao };
