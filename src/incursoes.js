import { modoOficial } from "./aventura-oficial.js";
import { GUILDAS } from "./catalogs.js";
import { alertarEmergencia, resolverEmergencia } from "./system-journey.js";
import { temLicenca } from "./association.js";
import { s, salvar } from "./save.js";
import { runtime } from "./runtime.js";
import { RK, TEMAS, entrar, criatura, fim } from "./dungeons.js";
import { aberta, meuRank } from "./progression.js";
import { el, bt } from "./dom.js";
import { menu } from "./interface.js";
import { avisar } from "./sistema.js";
import { aliados, EQUIPE_NPC } from "./party.js";
import { ativarAmbiente } from "./ambientes.js";
import { novo } from "./player.js";
import { alterarMaterial } from "./materiais.js";
import { transicaoPortal } from "./portais.js";

const LUGARES = [
  "Veyr · Cripta dos Esquecidos",
  "Charcos do Sul",
  "Cavernas de Mana",
  "Marcha do Forte",
  "Bosques Uivantes",
  "Ruínas de Nhal",
  "Passo de Vhar",
  "Ermos Rubros",
  "Caldeira Infernal",
  "Limite Abissal",
];
const FASES = {
  detectada: "Detectada",
  avaliacao: "Em avaliação",
  recruta: "Recrutando caçadores",
  formada: "Equipe formada",
  andamento: "Incursão em andamento",
  concluida: "Concluída",
  instavel: "Instável",
  ruptura: "Ruptura dimensional",
};
const DURACAO = {
  detectada: 3,
  avaliacao: 5,
  recruta: 150,
  formada: 65,
  instavel: 22,
  concluida: 38,
};
const papel = (nome) =>
  EQUIPE_NPC[nome] ?? { Sira: "Arqueiro", Neral: "Guerreiro" }[nome];
let decorrido = 0,
  ciclo = 0;
export const eventoAtual = () => s.incursao ?? null;

function instalarEvento() {
  const elegiveis = TEMAS.map((_, i) => i).filter(aberta);
  const indice =
    elegiveis[Math.min(elegiveis.length - 1, ciclo++ % elegiveis.length)] ?? 0;
  s.incursao = {
    id: Date.now(),
    indice,
    fase: "detectada",
    abriu: Date.now(),
    fila: false,
    cacadores: [],
    rup: false,
  };
  decorrido = 0;
  avisar("mundo", `Fenda detectada · ${LUGARES[indice]}`);
  salvar();
}
function transitar(fase) {
  const e = eventoAtual();
  e.fase = fase;
  decorrido = 0;
  if (fase === "ruptura") alertarEmergencia(e);
  avisar("mundo", `${FASES[fase]} · ${TEMAS[e.indice][0]}`);
  if (fase === "recruta" && s.disponivelIncursao === true && aberta(e.indice))
    avisar(
      "mundo",
      "Solicitação de caçadores disponíveis · consulte a Central de Incursões.",
    );
  salvar();
  if (runtime.aba === "portal") menu();
}
function comporEquipe() {
  const montada = aliados
    .map((a) => a.n)
    .filter((nome) => Boolean(papel(nome)));
  if (montada.length) return montada.slice(0, 4);
  const risco = eventoAtual().indice;
  return s.classe === "clerigo"
    ? ["Kael", risco >= 2 ? "Maelis" : "Rovan"]
    : s.classe === "guardiao"
      ? ["Élia", "Rovan"]
      : ["Kael", "Élia"];
}
export function atualizarIncursao(dt) {
  if (!s.criado || runtime.carregando || document.hidden) return;
  if (runtime.ativo) {
    if (runtime.incursaoAtiva) {
      runtime.incursaoAtiva.restante -= dt;
      if (runtime.incursaoAtiva.restante <= 0) {
        const sessao = runtime.incursaoAtiva;
        aliados.splice(0, aliados.length, ...sessao.antigos);
        runtime.incursaoAtiva = null;
        transitar("instavel");
        fim("A janela da incursão terminou. A Associação aguarda a contenção.");
      }
    }
    return;
  }
  let e = eventoAtual();
  if (!e || !Object.hasOwn(FASES, e.fase) || e.fase === "andamento") {
    instalarEvento();
    return;
  }
  decorrido += dt;
  const relogio = document.querySelector("[data-incursao-tempo]");
  if (relogio && DURACAO[e.fase]) {
    const falta = Math.max(0, Math.ceil(DURACAO[e.fase] - decorrido));
    const txt = `Nesta fase: ${Math.floor(falta / 60)}:${String(falta % 60).padStart(2, "0")}`;
    if (relogio.textContent !== txt) relogio.textContent = txt;
  }
  if (e.fase === "detectada" && decorrido >= DURACAO.detectada)
    transitar("avaliacao");
  else if (e.fase === "avaliacao" && decorrido >= DURACAO.avaliacao)
    transitar("recruta");
  else if (e.fase === "recruta" && e.fila && e.espera <= decorrido) {
    e.cacadores = comporEquipe();
    transitar("formada");
  } else if (
    (e.fase === "recruta" || e.fase === "formada") &&
    decorrido >= DURACAO[e.fase]
  )
    transitar("instavel");
  else if (e.fase === "instavel" && decorrido >= DURACAO.instavel) {
    e.rup = true;
    transitar("ruptura");
  } else if (e.fase === "concluida" && decorrido >= DURACAO.concluida) {
    instalarEvento();
    if (runtime.aba === "portal") menu();
  }
}

function solicitar() {
  const e = eventoAtual();
  if (
    s.disponivelIncursao === false ||
    e?.fase !== "recruta" ||
    e.fila ||
    !aberta(e.indice)
  )
    return;
  e.fila = true;
  e.espera = decorrido + 5;
  avisar("mundo", "Inscrição recebida · buscando caçadores NPC");
  salvar();
  menu();
}
function sairDaFila() {
  const e = eventoAtual();
  if (!e?.fila || !["recruta", "formada"].includes(e.fase)) return;
  e.fila = false;
  e.cacadores = [];
  transitar("recruta");
  menu();
}

function convocar() {
  const e = eventoAtual();
  if (e?.fase !== "formada" || !aberta(e.indice) || runtime.ativo) return;
  const antigos = aliados.splice(0);
  for (const n of e.cacadores)
    aliados.push({
      n,
      x: runtime.h.x,
      y: runtime.h.y,
      ang: 1.57,
      dir: 2,
      anda: 0,
      golpe: 0,
      dor: 0,
      cd: 0,
      assist: 5,
      funcao: papel(n),
    });
  runtime.incursaoAtiva = { id: e.id, antigos, restante: 360 };
  transitar("andamento");
  avisar("mundo", "Convocação aceita · a equipe está entrando na Fenda");
  void entrar(e.indice).then(() => {
    if (!runtime.ativo) {
      aliados.splice(0, aliados.length, ...antigos);
      runtime.incursaoAtiva = null;
      transitar("formada");
    }
  });
}

export function finalizarIncursao(sucesso) {
  const sessao = runtime.incursaoAtiva;
  if (!sessao) return;
  runtime.incursaoAtiva = null;
  aliados.splice(0, aliados.length, ...sessao.antigos);
  const e = eventoAtual();
  if (e?.id !== sessao.id) return;
  if (sucesso) {
    const cristaisMana = 30 + e.indice * 16;
    s.cristaisMana += cristaisMana;
    alterarMaterial("essencia", 1);
    s.incursaoVitorias = (s.incursaoVitorias ?? 0) + 1;
    if (s.classe) {
      const treino = (s.treinamento ??= {
        historico: [],
        proficiencia: {},
        premio: null,
      });
      treino.proficiencia[s.classe] = Math.min(
        100,
        (treino.proficiencia[s.classe] ?? 0) + 1,
      );
    }
    avisar("pessoal", `Recompensa da Associação · ${cristaisMana} Cristais de Mana e 1 essência`);
    transitar("concluida");
  } else {
    e.fila = false;
    transitar("recruta");
  }
}

async function responder() {
  const e = eventoAtual();
  if (e?.fase !== "ruptura" || runtime.ativo || runtime.carregando) return;
  runtime.carregando = true;
  try {
    await ativarAmbiente("cidade");
  } finally {
    runtime.carregando = false;
  }
  novo();
  runtime.h.x = 824;
  runtime.h.y = 675;
  Object.assign(runtime, {
    local: "ruptura",
    arteCampo: "cidade",
    ativo: true,
    defesaRuptura: true,
    aba: "",
    auto: false,
    teclas: {},
    alvo: null,
    rec: Array(9).fill(0),
    efeitos: [],
    meteoros: [],
    barreira: 0,
    furia: 0,
    drops: [],
    ms: [0, 1, 2, 3].map((i) =>
      criatura(737 + i * 47, 590, 34 + e.indice * 12, 7 + e.indice, false, [
        "zombie",
        "#788bc6",
      ]),
    ),
  });
  if (e.indice >= 2) {
    runtime.invasao = { onda: 1, indice: e.indice };
    const própria = s.guildaFundada;
    const organização = própria?.nome ?? GUILDAS[s.guilda]?.[0];
    if (organização && aliados.length < 4) {
      const emCampo = new Set((própria?.ativos ?? []).flatMap(op => op.equipe));
      const candidatos = própria ? Object.keys(própria.membros ?? {}) : ["Kael", "Maelis", "Élia"];
      const reforco = candidatos.find(nome => EQUIPE_NPC[nome] && !emCampo.has(nome)
        && (própria?.carreira?.[nome]?.indisponivel ?? 0) <= Date.now()/1000
        && !aliados.some(a => a.n === nome));
      if (reforco) {
        runtime.invasao.recruta = {
          n: reforco, funcao: EQUIPE_NPC[reforco], aliado: true,
          x: 795, y: 680, ang: 0, dir: 2, cd: 0, anda: 0, golpe: 0,
        };
        aliados.push(runtime.invasao.recruta);
        avisar("mundo", `${organização} enviou ${reforco} para defender Veyr.`);
      }
    }
  }
  runtime.portalAtual = { rank: e.indice, tipo: "ruptura" };
  transicaoPortal(true, e.indice, "ruptura");
  avisar("mundo", "Emergência · proteja o pátio de Veyr");
  menu();
}

export function restaurarDefesa() {
  const reforco = runtime.invasao?.recruta;
  const indice = aliados.indexOf(reforco);
  if (indice >= 0) aliados.splice(indice, 1);
  runtime.invasao = null;
  runtime.defesaRuptura = false;
}

export function concluirRuptura() {
  if (!runtime.defesaRuptura || runtime.ms.length) return;
  const invasao = runtime.invasao;
  if (invasao?.onda === 1) {
    invasao.onda++;
    const { indice } = invasao;
    const arauto = criatura(823, 590, 155 + 34 * indice, 15 + indice * 3, true, ["orc", "#bb7363"]);
    Object.assign(arauto, { nome: "Arauto da Brecha", desafio: "guardiao" });
    runtime.ms.push(arauto, ...[773, 873].map(x => criatura(x, 614, 40 + indice * 8, 9 + indice, false, ["orc", "#91966f"])));
    avisar("mundo", "Associação · o Arauto da Brecha cruzou a ruptura. Defenda o pátio.");
    return;
  }
  s.rupturasContidas = (s.rupturasContidas ?? 0) + 1;
  resolverEmergencia(eventoAtual());
  const cristais = invasao ? 100 : 60;
  const essencias = invasao ? 3 : 2;
  s.cristaisMana += cristais;
  alterarMaterial("essencia", essencias);
  transitar("concluida");
  fim(`Ruptura contida · ${cristais} Cristais de Mana e ${essencias} essências.`);
}

export function quadroIncursao(pai) {
  if (modoOficial()) {
    const q = el("section","",pai);
    q.className = "quadro-incursao atlas-info";
    el("h3","Incursões da Associação",q);
    for (let rank=0;rank<=meuRank();rank++) bt(`${RK[rank]} · ${TEMAS[rank][0]}`,()=>void entrar(rank),q);
    return;
  }
  if (!eventoAtual()) instalarEvento();
  const e = eventoAtual(),
    i = e.indice;
  const q = el("section", "", pai);
  q.className = "quadro-incursao atlas-info";
  bt(
    s.disponivelIncursao === false
      ? "Marcar disponibilidade"
      : "Marcar indisponibilidade",
    () => {
      s.disponivelIncursao = s.disponivelIncursao === false;
      if (!s.disponivelIncursao && e.fila) sairDaFila();
      salvar();
      menu();
    },
    q,
  );
  if (DURACAO[e.fase]) el("p", "", q).dataset.incursaoTempo = "";
  el("small", "ASSOCIAÇÃO · " + FASES[e.fase].toUpperCase(), q);
  const desconhecida = ["detectada", "avaliacao"].includes(e.fase);
  el("h3", desconhecida ? "Assinatura em análise" : TEMAS[i][0], q);
  el(
    "p",
    desconhecida
      ? `${LUGARES[i]} · Classificação desconhecida`
      : `${LUGARES[i]} · Rank ${RK[i]} · ${i < 2 ? "comum" : i < 4 ? "instável" : i < 7 ? "corrompida" : "primordial"}`,
    q,
  );
  el(
    "p",
    `Detectada às ${new Date(e.abriu).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} · Mobilização: 2 min 30 s · Incursão: 6 min em jogo`,
    q,
  );
  el(
    "p",
    desconhecida
      ? "A avaliação revelará o perigo, os requisitos e a recompensa."
      : `Perigo ${i < 3 ? "moderado" : i < 6 ? "alto" : "extremo"} · 3 caçadores recomendados · requer Rank ${RK[Math.min(i, 6)]} · bônus de ${30 + i * 16} Cristais de Mana e 1 essência`,
    q,
  );
  if (
    e.fase === "recruta" &&
    !e.fila &&
    temLicenca("solo") &&
    s.disponivelIncursao !== false
  ) {
    bt(
      "Convocação individual",
      () => {
        if (e.fase !== "recruta" || e.fila || !aberta(i)) return;
        e.fila = true;
        e.cacadores = [];
        transitar("formada");
      },
      q,
      !aberta(i),
    );
  }
  if (e.fase === "recruta" && !e.fila)
    bt(
      "Solicitar participação",
      solicitar,
      q,
      !aberta(i) || s.disponivelIncursao === false,
    ).className = "primario";
  if (e.fila && ["recruta", "formada"].includes(e.fase)) {
    el(
      "p",
      e.fase === "recruta"
        ? "Na fila da Associação · equipe local em formação"
        : e.cacadores.length
          ? "Integrantes convocados"
          : "Convocação individual",
      q,
    );
    for (const n of e.cacadores) el("p", `${n} · ${papel(n)} · NPC`, q);
    bt("Desistir da fila", sairDaFila, q);
  }
  if (e.fase === "formada")
    bt("Aceitar convocação", convocar, q).className = "primario";
  if (e.fase === "ruptura")
    bt("Responder à ruptura em Veyr", responder, q).className = "primario";
  if (e.fase === "instavel")
    el(
      "small",
      "Abra passagem para a equipe de contenção. A Associação anunciará a emergência.",
      q,
    );
  if (e.fase === "concluida")
    el(
      "p",
      "Relatório arquivado. A Associação continua a monitorar a região.",
      q,
    );
}
