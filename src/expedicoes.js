import RELATOS from "./relatos-expedicao.json" with { type: "json" };
import { fichaOficial, modoOficial } from "./aventura-oficial.js";
import { abrirMundo } from "./mundo-certificado.js";
import { desenharDrop } from "./drops.js";
import { descobrirPassagem } from "./system-journey.js";
import { TERRITORIOS } from "./territorios.js";
import { alterarMaterial } from "./materiais.js";
import { s, salvar } from "./save.js";
import { runtime } from "./runtime.js";
import { meuRank } from "./progression.js";
import { dia, abaExp } from "./quests.js";
import { el, bt } from "./dom.js";
import { menu } from "./interface.js";
import { criatura, entrar, fim } from "./dungeons.js";
import { novo } from "./player.js";
import { ativarAmbiente, prepararBau, pintarBau } from "./ambientes.js";
import { aliados } from "./party.js";
import { transicaoPortal, pintarPortal } from "./portais.js";
import { sfx } from "./audio.js";
import { pertoDo } from "./roteiro.js";
import { ganhar, ganharExclusivo } from "./items.js";
import { ctx, brilho } from "./canvas.js";

export const REGIOES = [
  {
    nome: "Bosque Sombrio",
    rank: 0,
    x: 47,
    y: 68,
    perigo: "Moderado",
    criaturas: "Lobos da bruma e guardião da clareira",
    recursos: "Erva-de-bruma e resina",
    objetivo: "Mapear os marcos do bosque e recuperar a carga de uma patrulha.",
    recompensa: "Ouro, materiais, elmo e acesso a uma fenda oculta.",
  },
  {
    nome: "Ruínas de Nhal",
    rank: 1,
    x: 25,
    y: 53,
    perigo: "Alto",
    criaturas: "Vigias espectrais",
    recursos: "Pedra gravada",
    objetivo: "Localizar as ruínas no vale antigo.",
    recompensa: "Rotas de patrulha e pedra gravada.",
  },
  {
    nome: "Vale dos Ecos",
    rank: 2,
    x: 34,
    y: 34,
    perigo: "Alto",
    criaturas: "Predadores do vale",
    recursos: "Flores sonoras",
    objetivo: "Mapear as trilhas dos ecos.",
    recompensa: "Flores sonoras e Cristais de Mana.",
  },
  {
    nome: "Montanhas de Vhar",
    rank: 2,
    x: 34,
    y: 17,
    perigo: "Severo",
    criaturas: "Colossos glaciais",
    recursos: "Minério de Vhar",
    objetivo: "Reconhecer as passagens de altitude.",
    recompensa: "Minério de Vhar.",
  },
  {
    nome: "Terras Corrompidas",
    rank: 3,
    x: 68,
    y: 31,
    perigo: "Crítico",
    criaturas: "Ferais corrompidos",
    recursos: "Resina negra",
    objetivo: "Identificar focos de corrupção.",
    recompensa: "Resina negra e rotas secretas.",
  },
  {
    nome: "Abismo Perdido",
    rank: 4,
    x: 83,
    y: 18,
    perigo: "Extremo",
    criaturas: "Sentinelas do Abismo",
    recursos: "Fragmentos do vazio",
    objetivo: "Encontrar o soterrado portão abissal.",
    recompensa: "Fragmentos do vazio.",
  },
];
const MARCOS = [
  {
    id: "monumento",
    nome: "Marco da Patrulha",
    x: 268,
    y: 335,
    material: "resina",
    cristaisMana: 8,
  },
  {
    id: "ervas",
    nome: "Ervas na margem",
    x: 903,
    y: 403,
    material: "erva",
    cristaisMana: 6,
  },
  {
    id: "capela",
    nome: "Capela da Névoa",
    x: 603,
    y: 203,
    material: "resina",
    cristaisMana: 12,
  },
  { id: "bau", nome: "Carga perdida", x: 843, y: 340, bau: true, cristaisMana: 28 },
  { id: "veio-bosque", nome: "Veio de mana", x: 518, y: 468, minerio: true, cristaisMana: 9 },
];
const ARTES = ["bosque", "nhal", "ecos", "vhar", "corrompidas", "perdido"];
const CRIATURAS = [
  ["wolf", "#7f9198"],
  ["vampire", "#8f99b2"],
  ["wolf", "#a891b2"],
  ["troll", "#9dcbd9"],
  ["orc", "#85a582"],
  ["vampire", "#a58ad9"],
];
function marcosRegiao(indice) {
  if (indice === 0) return MARCOS;
  const [, a, b, c] = TERRITORIOS[ARTES[indice]].roteiro;
  return [
    { ...a, id: ARTES[indice] + "-marco", material: "resina", cristaisMana: 12 },
    { ...b, id: ARTES[indice] + "-recurso", material: "erva", cristaisMana: 11 },
    {
      ...c,
      id: ARTES[indice] + "-guarda",
      guardado: true,
      material: "resina",
      cristaisMana: 17,
    },
    {
      x: 760,
      y: 410,
      id: ARTES[indice] + "-bau",
      nome: "Baú da patrulha",
      bau: true,
      cristaisMana: 35,
    },
  ];
}
const volta = { x: 600, y: 745 };
const portal = { x: 603, y: 165 };
const ranks = ["E", "D", "C", "B", "A"];
const GRID = 40;
const COLUNAS = 30;
const LINHAS = 20;
let regiao = 0;
let guiaPassiva = false;

function registro() {
  if (
    !s.exploracao ||
    typeof s.exploracao !== "object" ||
    Array.isArray(s.exploracao)
  ) {
    s.exploracao = {};
  }
  if (!Array.isArray(s.exploracao.marcos)) s.exploracao.marcos = [];
  if (!s.exploracao.materiais || typeof s.exploracao.materiais !== "object")
    s.exploracao.materiais = {};
  return s.exploracao;
}

export function telaExpedicoes(d) {
  const seletor = el("nav", "", d);
  seletor.className = "trilhas-tabs";
  const mapaTab = bt(
    "Expedições de campo",
    () => {
      guiaPassiva = false;
      menu();
    },
    seletor,
  );
  const passivaTab = bt(
    "Patrulhas delegadas",
    () => {
      guiaPassiva = true;
      menu();
    },
    seletor,
  );
  (guiaPassiva ? passivaTab : mapaTab).classList.add("on");
  if (guiaPassiva) {
    el(
      "p",
      "Envie patrulhas da Associação para trazer Cristais de Mana e experiência enquanto você explora Veyr.",
      d,
    );
    abaExp(d);
    return;
  }
  const grade = el("div", "", d);
  grade.className = "atlas-layout";
  const mapa = el("div", "", grade);
  mapa.className = "atlas";
  const centro = el("span", "Veyr", mapa);
  centro.className = "atlas-centro";
  for (const [i, r] of REGIOES.entries()) {
    const pino = bt(
      ranks[r.rank],
      () => {
        regiao = i;
        menu();
      },
      mapa,
    );
    pino.className = "atlas-pino";
    if (i === regiao) pino.classList.add("on");
    pino.style.left = r.x + "%";
    pino.style.top = r.y + "%";
    pino.title = r.nome;
    pino.setAttribute("aria-label", r.nome);
  }
  const trilhas = el("div", "", mapa);
  trilhas.className = "atlas-rotas";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  for (const r of REGIOES) {
    const rota = document.createElementNS(svg.namespaceURI, "path");
    rota.setAttribute("d", `M51 83 Q${r.x} 74 ${r.x} ${r.y}`);
    svg.append(rota);
  }
  trilhas.append(svg);
  const detalhes = el("section", "", grade);
  detalhes.className = "atlas-info";
  const r = REGIOES[regiao];
  el(
    "small",
    `RANK ${ranks[r.rank]} · PERIGO ${r.perigo.toUpperCase()}`,
    detalhes,
  );
  el("h3", r.nome, detalhes);
  el("p", r.objetivo, detalhes);
  for (const [chave, valor] of [
    ["Criaturas", r.criaturas],
    ["Recursos", r.recursos],
    ["Recompensas", r.recompensa],
  ]) {
    el("small", chave, detalhes);
    el("p", valor, detalhes);
  }
  const dados = registro();
  el(
    "p",
    `Registro: ${dados.marcos.length} marcos · ${dados.materiais.erva ?? 0} erva · ${dados.materiais.resina ?? 0} resina`,
    detalhes,
  );
  const rota = ARTES[regiao];
  if (fichaOficial()?.relatosExpedicao?.[rota]) {
    const [título,npc,fala] = RELATOS[rota];
    el("h4",título,detalhes);
    el("p",`${npc} · “${fala}”`,detalhes);
  }
  const rankSuficiente = meuRank() >= r.rank;
  bt(
    rankSuficiente ? "Explorar " + r.nome : `Requer Rank ${ranks[r.rank]}`,
    iniciarExpedicao,
    detalhes,
    !rankSuficiente,
  ).className = "primario";
}

async function iniciarExpedicao() {
  if (modoOficial()) return abrirMundo(0,"expedicao",ARTES[regiao]);
  if (runtime.carregando || meuRank() < REGIOES[regiao].rank) return;
  const indice = regiao;
  const arte = ARTES[indice];
  const tema = CRIATURAS[indice];
  runtime.carregando = true;
  try {
    await Promise.all([ativarAmbiente(arte), prepararBau()]);
  } catch {
    runtime.faixa = { txt: "Não foi possível carregar a expedição.", t: 3 };
    return;
  } finally {
    runtime.carregando = false;
  }
  novo();
  Object.assign(runtime.h, { x: 600, y: 710 });
  Object.assign(runtime, {
    local: "expedicao",
    arteCampo: arte,
    ativo: true,
    aba: "",
    onda: 0,
    criptaNova: false,
    auto: false,
    aviso: "",
    teclas: {},
    alvo: null,
    rec: Array(9).fill(0),
    barreira: 0,
    furia: 0,
    meteoros: [],
    efeitos: [],
    drops: [],
    faixa: { txt: "Expedição · " + REGIOES[indice].nome, t: 3 },
    exploracao: {
      indice,
      nome: REGIOES[indice].nome,
      marcos: marcosRegiao(indice),
      tema,
      visitado: new Uint8Array(COLUNAS * LINHAS),
      colhidos: new Set(indice === 0 && registro().marcos.includes("veio-bosque") ? ["veio-bosque"] : []),
      emboscada: false,
      elite: false,
      segura: false,
      imprevisto: Math.random() < 0.5,
    },
    ms: [
      criatura(530, 510, 35 + indice * 20, 7 + indice * 2, false, tema),
      criatura(744, 420, 35 + indice * 20, 7 + indice * 2, false, tema),
    ],
  });
  aliados.forEach((a, i) => {
    a.x = 600 + [-36, 36, -56, 56][i];
    a.y = 730;
  });
  runtime.portalAtual = { rank: indice, tipo: "expedicao" };
  transicaoPortal(true, indice, "expedicao");
  menu();
}

export function avancarExpedicao() {
  const e = runtime.exploracao;
  const h = runtime.h;
  const x = Math.floor(h.x / GRID),
    y = Math.floor(h.y / GRID);
  for (let py = Math.max(0, y - 2); py < Math.min(LINHAS, y + 3); py++) {
    for (let px = Math.max(0, x - 2); px < Math.min(COLUNAS, x + 3); px++)
      if (!e.visitado[py * COLUNAS + px]) {
        e.visitado[py * COLUNAS + px] = 1;
        e.nevoaSuja = true;
      }
  }
  if (!e.emboscada && pertoDo(e.marcos[0], 80)) {
    e.emboscada = true;
    if (e.imprevisto) {
      runtime.ms.push(
        criatura(
          e.marcos[0].x + 17,
          e.marcos[0].y + 24,
          42 + e.indice * 20,
          8 + e.indice * 2,
          false,
          e.tema,
        ),
      );
      runtime.faixa = { txt: "Evento · uma matilha seguia a patrulha", t: 3 };
    } else {
      e.recompensa = 6;
      runtime.faixa = {
        txt: "Evento · rastros revelaram suprimentos de patrulha",
        t: 3,
      };
    }
  }
  if (!e.elite && pertoDo(e.marcos[2], 120)) {
    e.elite = true;
    const guardiao = criatura(
      e.marcos[2].x - 19,
      e.marcos[2].y + 20,
      125 + e.indice * 34,
      13 + e.indice * 3,
      false,
      e.indice ? e.tema : ["orc", "#62796f"],
    );
    guardiao.esc = 1.45;
    guardiao.elite = true;
    runtime.ms.push(guardiao);
    runtime.faixa = { txt: "Elite · Guardião da Capela", t: 3 };
  }
}

export function derrotaExpedicao(m) {
  if (!m.elite) return;
  runtime.exploracao.segura = true;
  runtime.faixa = { txt: "Guardião derrotado · fenda oculta revelada", t: 3 };
}

export function acaoExpedicao() {
  const e = runtime.exploracao;
  if (!e) return null;
  if (pertoDo(volta, 45))
    return {
      rotulo: "Retornar em segurança a Veyr",
      executar() {
        const relatorioCompleto = e.colhidos.size - Number(e.colhidos.has("veio-bosque")) >= 3;
        if (relatorioCompleto) {
          dia().exp++;
          s.cristaisMana += 14;
        }
        fim(
          relatorioCompleto
            ? "Relatório de exploração entregue · 14 Cristais de Mana"
            : "Retorno seguro · descobertas registradas",
        );
      },
    };
  if (e.segura && pertoDo(portal, 43))
    return {
      rotulo: "Atravessar a fenda oculta",
      executar() {
        const dados = registro();
        dados.fendaOculta = true;
        descobrirPassagem();
        salvar();
        void entrar(0, "oculta");
      },
    };
  for (const marco of e.marcos) {
    if (
      e.colhidos.has(marco.id) ||
      !pertoDo(marco, 46) ||
      ((marco.id === "capela" || marco.guardado) && !e.segura)
    )
      continue;
    return {
      rotulo: marco.bau ? "Abrir baú escondido" : (marco.minerio ? "Minerar · " : "Investigar · ") + marco.nome,
      executar() {
        const dados = registro();
        if (e.colhidos.has(marco.id) || (marco.minerio && dados.marcos.includes(marco.id))) return;
        if (!dados.marcos.includes(marco.id)) dados.marcos.push(marco.id);
        if (marco.material)
          dados.materiais[marco.material] =
            Math.max(0, Number(dados.materiais[marco.material]) || 0) + 1;
        alterarMaterial(
          marco.bau ? "essencia" : marco.minerio || e.indice >= 2 ? "mana" : "fragmento",
          marco.minerio ? 2 : 1,
        );
        s.cristaisMana +=
          marco.cristaisMana + (marco.id === "monumento" ? (e.recompensa ?? 0) : 0);
        if (marco.bau) {
          ganhar("elmo", 1);
          if (!e.indice && !dados.exclusivoBosque) {
            const raro = ganharExclusivo("silvestre");
            if (raro) dados.exclusivoBosque = true;
          }
        }
        e.colhidos.add(marco.id);
        runtime.faixa = {
          txt: marco.minerio
            ? "Mineração · 9 Cristais de Mana e 2 núcleos condensados"
            : "Descoberta · " + marco.nome,
          t: 3,
        };
        sfx(400, 0.2, "sine", 800);
        salvar();
      },
    };
  }
  return null;
}

export function pintarExploracao(t) {
  const e = runtime.exploracao;
  if (!e) return;
  for (const o of [volta, ...e.marcos]) {
    if (
      e.colhidos.has(o.id) ||
      !e.visitado[Math.floor(o.y / GRID) * COLUNAS + Math.floor(o.x / GRID)]
    )
      continue;
    if (o.bau) pintarBau(o.x, o.y, t);
    if (o.minerio) desenharDrop({ x: o.x, y: o.y, tipo: "cristaisMana" }, t * 0.38);
    brilho(ctx, o.x, o.y, o.bau ? 28 : 19, o.bau ? "#ffc57980" : "#a5dfbe64");
  }
  if (e.segura) pintarPortal(portal.x, portal.y, 0.74, 1, t, "oculta");
}

let nevoa;
export function pintarNevoa(x = 0, y = 0, escala = 1, destino = ctx) {
  const e = runtime.exploracao;
  if (!e) return;
  if (escala === 1) {
    if (!e.nevoa || e.nevoaSuja) {
      nevoa ??= Object.assign(document.createElement("canvas"), {
        width: 1200,
        height: 800,
      });
      const f = nevoa.getContext("2d");
      f.clearRect(0, 0, 1200, 800);
      f.fillStyle = "#050a18bc";
      f.fillRect(0, 0, 1200, 800);
      f.globalCompositeOperation = "destination-out";
      f.filter = "blur(24px)";
      for (let py = 0; py < LINHAS; py++) {
        for (let px = 0; px < COLUNAS; px++) {
          if (!e.visitado[py * COLUNAS + px]) continue;
          const inicio = px;
          while (px + 1 < COLUNAS && e.visitado[py * COLUNAS + px + 1]) px++;
          f.fillRect(inicio * GRID, py * GRID, (px - inicio + 1) * GRID, GRID);
        }
      }
      f.filter = "none";
      f.globalCompositeOperation = "source-over";
      e.nevoa = nevoa;
      e.nevoaSuja = false;
    }
    destino.drawImage(e.nevoa, 0, 0);
    return;
  }
  destino.fillStyle = "#0a1026ee";
  for (let i = 0; i < e.visitado.length; i++)
    if (!e.visitado[i]) {
      destino.fillRect(
        x + (i % COLUNAS) * GRID * escala,
        y + Math.floor(i / COLUNAS) * GRID * escala,
        GRID * escala + 0.3,
        GRID * escala + 0.3,
      );
    }
}

export const objetivoExpedicao = () =>
  `Marcos investigados ${runtime.exploracao?.colhidos.size ?? 0}/4`;
