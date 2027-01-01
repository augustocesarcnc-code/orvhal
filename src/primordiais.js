import { modoOficial, fichaOficial, açãoOficial } from "./aventura-oficial.js";
import { abrirMundo } from "./mundo-certificado.js";
import { selecionarSaqueArsenal } from "./arsenal-expansao.js";
import { PECAS } from "./arsenal.js";
import { ILHAS, REFUGIOS } from "./primordiais-mapas.js";
import { ativarAmbiente } from "./ambientes.js";
import { runtime } from "./runtime.js";
import { s, salvar } from "./save.js";
import { bt, el } from "./dom.js";
import { abrir, menu } from "./interface.js";
import { novo, defesa } from "./player.js";
import { criatura, RK, fim } from "./dungeons.js";
import { aliados } from "./party.js";
import { transicaoPortal } from "./portais.js";
import { efeitoCombate } from "./combat-motion.js";
import { ganhar, ganharExclusivo, nomeComForja } from "./items.js";
import { alterarMaterial } from "./materiais.js";
import { ganharXP } from "./progression.js";
import { REQ } from "./rank.js";
import { pertoDo } from "./roteiro.js";
import { avisar } from "./sistema.js";
import { ctx, brilho } from "./canvas.js";
import { somVFX } from "./audio.js";

export const registroMar = () =>
  (s.primordiais ??= {
    autorizacoes: {},
    vitorias: {},
    segredos: {},
    historico: [],
  });
const retorno = {
  cidade: [600, 369],
  associacao: [754, 391],
  presidencia: [598, 638],
};
const GUARNICAO = [
  [
    ["Kael", "Tanque"],
    ["Élia", "Curandeiro"],
    ["Neral", "Guerreiro"],
  ],
  [
    ["Maelis", "Mago"],
    ["Rovan", "Arqueiro"],
    ["Sira", "Assassino"],
  ],
];
const perdas = (ilha) => Math.max(1, Math.round(s.lv * 60 * ilha.perda));

export async function viajarRefugio(destino) {
  if (runtime.ativo || runtime.carregando) return false;
  runtime.carregando = true;
  try {
    await ativarAmbiente(destino);
    const [x, y] = retorno[destino] ?? [600, 728];
    Object.assign(runtime.h, { x, y, anda: 0 });
    Object.assign(runtime, {
      local: destino,
      arteCampo: destino,
      teclas: {},
      alvo: null,
      aba: "",
      nomeLoja: undefined,
    });
    menu();
    return true;
  } catch {
    avisar("pessoal", "A passagem não pôde ser aberta.");
    return false;
  } finally {
    runtime.carregando = false;
  }
}

export function telaRotas(pai) {
  el(
    "p",
    "Rotas de caravana que ligam os refúgios do continente. O navio para as ilhas parte de Valdrak.",
    pai,
  );
  for (const id of ["cidade", "kaelthor", "aetheris", "valdrak"])
    bt(
      id === "cidade" ? "Voltar a Veyr" : `Viajar para ${REFUGIOS[id].nome}`,
      () => viajarRefugio(id),
      pai,
      runtime.local === id,
    );
}

export function telaPresidente(pai) {
  const oficial = modoOficial() ? fichaOficial() : null;
  const vitórias = oficial ? oficial.ilhasConcluidas ?? {} : registroMar().vitorias;
  el("h3", "Odran Veyl · Presidente da Associação", pai);
  el(
    "p",
    "“Há décadas medimos Fendas como se fossem tempestades. Em Nharok descobrimos que alguém, do outro lado, mede nossas respostas.”",
    pai,
  );
  el(
    "p",
    vitórias.nharok
      ? "“O relatório de Kharum confirmou a segunda costa. A corte de Vortharys acendeu sem que ninguém tocasse as fornalhas.”"
      : "“Valdrak tem os únicos navios capazes de atravessar as marés interrompidas. Leve minha convocação à Capitã Yara.”",
    pai,
  );
  el("h3", "Ordem de contenção · A Cicatriz de Varkel", pai);
  el("p", s.rotasRubras
    ? `Relatórios rubros arquivados: ${s.rotasRubras}. Auren quer comparar sua assinatura com a do selo.`
    : "Odran autoriza caçadores de Rank C a investigar a passagem selada. A retirada fica bloqueada durante o confronto.", pai);
  bt("Consultar ordem rubra na Central", () => abrir("portal"), pai);
  for (const [id, ilha] of Object.entries(ILHAS)) {
    const emitida = oficial ? oficial.convocacoes?.[id] : registroMar().autorizacoes[id];
    el("h3", ilha.ordem, pai);
    el(
      "p",
      `${ilha.nome} · nível ${ilha.nivel} · rank ${RK[ilha.rank]}${id === "vortharys" ? " · exige relatório de Nharok" : ""}. A convocação vale para caçadores e guildas.`,
      pai,
    );
    bt(
      emitida ? "Convocação emitida" : `Emitir convocação para ${ilha.nome}`,
      () => {
        if (oficial) return void açãoOficial("authorizeVoyage",{island:id});
        registroMar().autorizacoes[id] = true;
        salvar();
        menu();
      },
      pai,
      Boolean(
        emitida ||
        s.lv < ilha.nivel ||
        s.rankOficial < ilha.rank ||
        (id === "vortharys" && !vitórias.nharok),
      ),
    );
  }
}

let modo = "grupo",
  escolha = "nharok";
export function telaEmbarque(pai) {
  el(
    "p",
    "Capitã Yara · Embarque mediante convocação da Presidência. Uma raid de guilda reúne dois destacamentos de NPCs.",
    pai,
  );
  const sel = el("select", "", el("label", "Destino ", pai));
  for (const [id, ilha] of Object.entries(ILHAS))
    el("option", ilha.nome, sel).value = id;
  sel.value = escolha;
  sel.onchange = () => {
    escolha = sel.value;
    menu();
  };
  const ilha = ILHAS[escolha];
  el("h3", ilha.ordem, pai);
  el(
    "p",
    modoOficial() ? "Expedição oficial solo, com grupo de caçadores ou com dois destacamentos NPC da guilda. Após derrotar o Primordial, procure a caverna antes de retornar ao ancoradouro." : `Risco elevado. Uma derrota ou abandono durante combate custa ${perdas(ilha)} XP neste nível. Pode perder até um nível. Uma segunda penalidade em 24 horas pode reduzir um rank se você cair abaixo do nível exigido pelo rank atual.`,
    pai,
  );
  el(
    "p",
    modoOficial() ? "Derrota ou retirada após entrar em combate pode custar XP. A retirada antes do combate é livre." :
      "Retirada segura pela praia, fora de combate, sem penalidade. O chefe e a caverna rendem espólios exclusivos.",
    pai,
  );
  const formacao = el("select", "", el("label", "Formação ", pai));
  for (const [id, texto] of [
    ["solo", "Solo · risco máximo"],
    ["grupo", "Meu grupo atual"],
    ["raid", "Raid da guilda · dois grupos"],
  ])
    el("option", texto, formacao).value = id;
  if (modoOficial()) el("option","Raid de caçadores · grupos autenticados",formacao).value = "raid-jogadores";
  formacao.value = modo;
  formacao.onchange = () => {
    modo = formacao.value;
    menu();
  };
  if (modo === "raid")
    for (const [i, equipe] of guarnicao(aliados).entries())
      el(
        "p",
        `Grupo ${i + 1} · ${equipe.map((q) => q.join(" — ")).join(", ")}`,
        pai,
      );
  const oficial = modoOficial() ? fichaOficial() : null;
  const ultima = registroMar().historico[0];
  if (oficial?.ultimaPerdaMar)
    el("p",`Última perda de XP · ${ILHAS[oficial.ultimaPerdaMar.ilha].nome} · −${oficial.ultimaPerdaMar.xp} XP`,pai);
  else if (ultima)
    el(
      "p",
      `Última penalidade registrada · ${ILHAS[ultima.ilha].nome} · −${ultima.custo} XP (${ultima.causa}).`,
      pai,
    );
  const aviso = el(
    "input",
    "",
    el("label", " Li e aceito o risco desta expedição ", pai),
  );
  aviso.type = "checkbox";
  const apto = oficial ? Boolean(oficial.convocacoes?.[escolha] &&
    (modo!=="raid" || s.guilda || s.guildaFundada) && s.lv>=ilha.nivel && oficial.rank>=ilha.rank) : podeEmbarcar(escolha,modo);
  if (!apto)
    el(
      "p",
      "Requer convocação, nível e rank da operação. Para liderar uma raid, ingresse em uma guilda.",
      pai,
    );
  const embarque = bt(
    "Confirmar embarque",
    () => {
      if (aviso.checked) void embarcar(escolha, modo);
    },
    pai,
    true,
  );
  aviso.onchange = () => {
    embarque.disabled = !aviso.checked || !apto;
  };
}

function podeEmbarcar(id, formacao) {
  const ilha = ILHAS[id];
  return Boolean(
    ilha &&
    registroMar().autorizacoes[id] &&
    s.lv >= ilha.nivel &&
    s.rankOficial >= ilha.rank &&
    (formacao !== "raid" || s.guilda),
  );
}

function guarnicao(originais) {
  const selecionados = originais.slice(0, 3).map((a) => [a.n, a.funcao]);
  const disponiveis = GUARNICAO.flat().filter(
    ([n]) => !selecionados.some(([nome]) => nome === n),
  );
  const primeiro = [
    ...selecionados,
    ...disponiveis.splice(0, 3 - selecionados.length),
  ];
  return [primeiro, disponiveis.slice(0, 3)];
}

function equipes(originais, formacao) {
  if (formacao === "solo") return [];
  if (formacao !== "raid") return originais;
  return guarnicao(originais).flatMap((equipe, i) =>
    equipe.map(([n, funcao]) => ({
      n,
      funcao,
      esquadra: i,
      assist: 2,
      cd: 0,
      golpe: 0,
      anda: 0,
      dor: 0,
      ang: -Math.PI / 2,
    })),
  );
}

export async function embarcar(id, formacao) {
  if (modoOficial()) return abrirMundo(0,"maritima",id,formacao==="grupo",formacao);
  if (
    runtime.local !== "valdrak" ||
    runtime.ativo ||
    runtime.carregando ||
    !["solo", "grupo", "raid"].includes(formacao) ||
    !podeEmbarcar(id, formacao)
  )
    return false;
  runtime.carregando = true;
  try {
    await ativarAmbiente(id);
    const ilha = ILHAS[id];
    const antigos = aliados.splice(0).map((a) => ({ ...a }));
    aliados.push(...equipes(antigos, formacao));
    novo();
    Object.assign(runtime.h, { x: 599, y: 722 });
    for (const [i, a] of aliados.entries())
      Object.assign(a, {
        x: 548 + (i % 3) * 48,
        y: 715 + Math.floor(i / 3) * 13,
      });
    const chave = crypto.randomUUID();
    Object.assign(runtime, {
      local: id,
      arteCampo: id,
      ativo: true,
      criptaNova: false,
      exploracao: null,
      provaAtiva: null,
      aba: "",
      teclas: {},
      alvo: null,
      auto: false,
      ms: [],
      drops: [],
      efeitos: [],
      meteoros: [],
      rec: Array(9).fill(0),
      barreira: 0,
      furia: 0,
      tremor: 0,
      pocoesFenda: 0,
      portalAtual: { rank: ilha.rank, tipo: id },
      viagem: {
        id,
        chave,
        antigos,
        formacao,
        zona: 0,
        emCombate: false,
        curta: null,
        concluida: false,
        achou: false,
      },
    });
    registroMar().ativa = { id, chave, combate: false };
    salvar();
    transicaoPortal(true, ilha.rank, id);
    menu();
    return true;
  } catch {
    avisar("pessoal", "O navio não pôde partir.");
    return false;
  } finally {
    runtime.carregando = false;
  }
}

export function objetivoMar() {
  const v = runtime.viagem,
    ilha = v && ILHAS[v.id];
  if (!ilha) return null;
  if (v.raizes > 0) return "Raízes nos pés · Cura dissipa a lentidão";
  if (v.concluida) return "Chefe derrotado · retorne ao ancoradouro";
  if (v.caverna && v.zona === 3)
    return "Caverna limpa · investigue a relíquia e volte à superfície";
  return `${ilha.zonas[v.zona][0]}${v.emCombate ? " · elimine as criaturas" : " · siga o sinal no mapa"}`;
}

export function avancarMar() {
  const v = runtime.viagem;
  if (!v || v.concluida) return;
  const ilha = ILHAS[v.id];
  if (v.emCombate) {
    if (runtime.ms.length) return;
    v.emCombate = false;
    registroMar().ativa.combate = false;
    if (++v.zona === ilha.zonas.length) {
      v.concluida = true;
      delete registroMar().ativa;
      registroMar().vitorias[v.id] = (registroMar().vitorias[v.id] ?? 0) + 1;
      s.cristaisMana += ilha.cristaisMana;
      alterarMaterial("essencia", v.id === "nharok" ? 3 : 7);
      ganharXP(v.id === "nharok" ? 430 : 925);
      const drop = ganharExclusivo(
        ilha.recompensas[Math.floor(Math.random() * ilha.recompensas.length)],
      );
      const modelo = selecionarSaqueArsenal(s.classe, ilha.rank, v.id);
      const peca = PECAS[modelo];
      const arsenal = peca && ganhar(peca.slot, peca.t, peca.tipo, modelo);
      const nomes = [drop, arsenal].filter(Boolean).map(nomeComForja);
      avisar(
        "pessoal",
        `Convocação cumprida · ${ilha.cristaisMana} Cristais de Mana · ${nomes.join(" · ") || "essências recuperadas"}`,
      );
    }
    salvar();
    menu();
    return;
  }
  if ((v.zona === 2 && !v.caverna) || (v.zona === 3 && v.caverna)) return;
  const [, mx, my, qtd] = ilha.zonas[v.zona];
  const [x, y] = v.caverna ? [600, 370] : [mx, my];
  if (!pertoDo({ x, y }, 106)) return;
  const final = v.zona === ilha.zonas.length - 1;
  const fator = v.formacao === "raid" ? (final ? 1.9 : 1.34) : 1;
  if (final) {
    const [nome, arte, tom, vida, dano] = ilha.chefe;
    const chefe = criatura(x, y, vida * fator, dano, true, [arte, tom]);
    Object.assign(chefe, {
      nome,
      primordial: v.id,
      rank: ilha.rank,
      esc: v.id === "nharok" ? 2.15 : 2.5,
      esp: 2,
    });
    runtime.ms = [chefe];
  } else {
    runtime.ms = Array.from({ length: qtd }, (_, i) =>
      criatura(
        x + (i % 2 ? 1 : -1) * (17 + i * 8),
        y - i * 12,
        (ilha.nivel * 4 + 110 + v.zona * 30) * fator,
        ilha.nivel * 0.46 + 10,
        false,
        ilha.tema,
      ),
    );
    for (const m of runtime.ms) m.esc = 1.2 + v.zona * 0.16;
  }
  v.emCombate = true;
  registroMar().ativa.combate = true;
  salvar();
  menu();
}

export function golpearPrimordial(m, dt) {
  if (!m.apresentado) {
    m.apresentado = true;
    m.cena = 1.5;
    m.cor = m.primordial === "nharok" ? "#94c29f" : "#f8a27e";
    if (m.primordial === "vortharys") m.asas = true;
    efeitoCombate("pulso", m.x, m.y - 18, 125, 0, 1.05);
    somVFX("pulso", 116, "preparacao");
  }
  m.cena = Math.max(0, m.cena - dt);
  m.esp -= dt;
  if (m.esp <= 0) {
    const brasa = m.primordial === "vortharys";
    const fase = ((m.fasePrimordial ?? 0) + 1) % 3;
    m.fasePrimordial = fase;
    m.feriuNestaOnda = false;
    const x = runtime.h.x,
      y = runtime.h.y;
    const enfurecido = m.vida < m.max * 0.45;
    m.esp = enfurecido ? 3.65 : 5.1;
    const area = (x, y, r) => ({ x, y, r, t: enfurecido ? 0.9 : 1.2, trama: true, cor: m.cor });
    if (brasa) {
      m.areas =
        fase === 0
          ? [area(m.x, m.y, 128), area(x, y, 77)]
          : [area(x - 90, y, 53), area(x, y, 61), area(x + 90, y, 53)];
      runtime.faixa = {
        txt:
          fase === 0
            ? "Caldeira aberta · saia do núcleo"
            : "Chuva de escória · quebre a linha",
        t: 1.5,
      };
    } else {
      m.areas =
        fase === 0
          ? [area(m.x, m.y, 108)]
          : [area(x, y, 57), area(x + 43 * (fase - 1), y - 84, 44)];
      runtime.faixa = {
        txt: fase === 0 ? "Pisada do colosso" : "Raízes à superfície · mova-se",
        t: 1.5,
      };
    }
  }
  for (const a of m.areas ?? []) {
    if ((a.t -= dt) > 0) continue;
    efeitoCombate(
      m.primordial === "nharok" ? "impacto" : "meteoro",
      a.x,
      a.y,
      a.r,
      0,
      0.55,
    );
    somVFX("impacto", 118, "impacto");
    if (
      m.feriuNestaOnda ||
      Math.hypot(runtime.h.x - a.x, runtime.h.y - a.y) >= a.r ||
      runtime.barreira > 0
    )
      continue;
    const cobertura = aliados.some(
      (o) =>
        o.funcao === "Tanque" &&
        Math.hypot(o.x - runtime.h.x, o.y - runtime.h.y) < 80,
    );
    m.feriuNestaOnda = true;
    runtime.h.vida -= Math.max(6, m.dano * (cobertura ? 1.05 : 1.8) - defesa());
    runtime.h.dor = 0.28;
    if (m.primordial === "nharok")
      runtime.viagem.raizes = cobertura ? 0.7 : 1.65;
    else
      runtime.h.energia = Math.max(0, runtime.h.energia - (cobertura ? 6 : 12));
  }
  m.areas = (m.areas ?? []).filter((a) => a.t > 0);
}

function penalizar(ativa, causa) {
  if (!ativa || !ILHAS[ativa.id]) return "";
  const r = registroMar();
  if (r.ativa?.chave !== ativa.chave) return "";
  delete r.ativa;
  if (!ativa.combate && causa !== "derrota") return "";
  const custo = perdas(ILHAS[ativa.id]),
    agora = Date.now();
  const nivel = s.lv,
    rank = s.rankOficial;
  s.xp -= custo;
  if (s.xp < 0) {
    if (s.lv > 1) {
      s.lv--;
      s.xp = Math.max(0, s.lv * 60 + s.xp);
      const pontosAntes = s.pts;
      s.pts = Math.max(0, s.pts - 3);
      s.primordiais.debitoAtributos =
        (s.primordiais.debitoAtributos ?? 0) + Math.max(0, 3 - pontosAntes);
    } else s.xp = 0;
  }
  if (
    r.historico.some((a) => agora - a.quando < 86400000) &&
    rank > 0 &&
    s.lv < REQ[rank][0]
  )
    s.rankOficial--;
  r.historico = [
    { quando: agora, causa, custo, ilha: ativa.id, nivel, rank },
    ...r.historico,
  ].slice(0, 12);
  return `−${custo} XP${nivel !== s.lv ? " · nível " + s.lv : ""}${rank !== s.rankOficial ? " · rank " + RK[s.rankOficial] : ""}`;
}

export function recuperarViagem() {
  const ativa = registroMar().ativa;
  if (!ativa) return;
  const texto = penalizar(ativa, "abandono");
  if (texto) runtime.aviso = "Expedição interrompida · " + texto;
  salvar();
}

export function encerrarMar(causa) {
  const v = runtime.viagem;
  if (!v) return false;
  const texto = penalizar(registroMar().ativa, causa);
  aliados.splice(0, aliados.length, ...v.antigos);
  runtime.viagem = null;
  salvar();
  fim(
    texto
      ? `Expedição encerrada · ${texto}`
      : "Expedição encerrada · retirada registrada.",
    "valdrak",
  );
  return true;
}

async function atravessarCaverna() {
  const v = runtime.viagem;
  if (!v || runtime.carregando || v.emCombate) return;
  const ilha = ILHAS[v.id];
  const entrando = !v.caverna;
  runtime.carregando = true;
  try {
    const destino = entrando ? "caverna-" + v.id : v.id;
    await ativarAmbiente(destino);
    if (runtime.viagem !== v) {
      await ativarAmbiente(runtime.arteCampo);
      return;
    }
    runtime.arteCampo = destino;
    v.caverna = entrando;
    const [, x, y] = ilha.zonas[2];
    const [px, py] = entrando ? [600, 709] : [x + 20, y + 16];
    Object.assign(runtime.h, { x: px, y: py, anda: 0 });
    for (const [i, aliado] of aliados.entries())
      Object.assign(aliado, { x: px + ((i % 3) - 1) * 24, y: py + 16 });
    runtime.teclas = {};
    runtime.alvo = null;
    transicaoPortal(true, ilha.rank, v.id);
    menu();
  } catch {
    avisar("pessoal", "A passagem da caverna está indisponível.");
  } finally {
    runtime.carregando = false;
  }
}

export function acaoMar() {
  const v = runtime.viagem;
  if (!v || runtime.carregando) return null;
  const ilha = ILHAS[v.id];
  const [, entradaX, entradaY] = ilha.zonas[2];
  if (!v.caverna && v.zona === 2 && pertoDo({ x: entradaX, y: entradaY }, 57))
    return { rotulo: "Entrar na caverna", executar: atravessarCaverna };
  if (v.caverna && !v.emCombate && pertoDo({ x: 600, y: 709 }, 56))
    return { rotulo: "Voltar à superfície", executar: atravessarCaverna };
  if (!v.caverna && !v.emCombate && pertoDo({ x: 600, y: 722 }, 52))
    return {
      rotulo: "Embarcar de volta a Valdrak",
      executar: () => encerrarMar("retirada"),
    };
  const [nome, x, y, modelo] = ilha.segredo;
  if (
    v.caverna &&
    !v.emCombate &&
    v.zona >= 3 &&
    !registroMar().segredos[v.id] &&
    pertoDo({ x, y }, 44)
  )
    return {
      rotulo: `Investigar · ${nome}`,
      executar() {
        if (registroMar().segredos[v.id]) return;
        registroMar().segredos[v.id] = true;
        const peca = ganhar(
          v.id === "nharok" ? "peito" : "escudo",
          v.id === "nharok" ? 2 : 4,
          null,
          modelo,
        );
        avisar("pessoal", "Relíquia recuperada · " + nomeComForja(peca));
        salvar();
        menu();
      },
    };
  return null;
}

export function pontoMar() {
  const v = runtime.viagem;
  if (!v) return null;
  if (v.concluida || (v.caverna && v.zona === 3))
    return [600, v.caverna ? 709 : 722];
  if (v.caverna) return [600, 370];
  return ILHAS[v.id].zonas[v.zona].slice(1, 3);
}

export function pintarMar() {
  const v = runtime.viagem;
  if (!v) return;
  const ilha = ILHAS[v.id];
  const [x, y] = pontoMar();
  if (!v.emCombate) brilho(ctx, x, y, 32, "#d6bb6d77");
  if (v.caverna && v.zona >= 3 && !registroMar().segredos[v.id])
    brilho(ctx, ilha.segredo[1], ilha.segredo[2], 22, "#ac99ec82");
}
