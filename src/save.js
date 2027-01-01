import { migrarSistema } from "./system-state.js";
import { rankElegivel } from "./rank.js";
import {
  SLOTS,
  MAT,
  CLASSES,
  CAB,
  CORES,
  PELES,
  GUILDAS,
  GEMAS,
  EXPS,
} from "./catalogs.js";
import { contaAtiva, campanha, agendarCampanha, alertaCampanha } from "./campaign-account.js";
import { chaveDoSlot, slotAtivo, VERSAO_SAVE } from "./slots.js";

export const CHAVE = chaveDoSlot(slotAtivo());
export const VERSAO = VERSAO_SAVE;

const registro = (valor) =>
  valor && typeof valor === "object" && !Array.isArray(valor) ? valor : {};
const inteiro = (valor, padrao = 0, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(valor) && valor >= min && valor <= max ? valor : padrao;
const contadores = (valor, chaves) =>
  Object.fromEntries(
    chaves.map((chave) => [chave, inteiro(registro(valor)[chave])]),
  );

export function migrar(dados) {
  const fonte = registro(dados);
  const s = {
    ...fonte,
    versao: VERSAO,
    lv: inteiro(fonte.lv, 1, 1),
    xp: inteiro(fonte.xp),
    andar: inteiro(fonte.andar, 1, 1),
    pts: inteiro(fonte.pts),
    forca: inteiro(fonte.forca),
    vigor: inteiro(fonte.vigor),
    agil: inteiro(fonte.agil),
    energia: inteiro(fonte.energia),
    cristaisMana: inteiro(fonte.cristaisMana, inteiro(fonte.ouro, 30)),
    pocoes: inteiro(fonte.pocoes, 2),
    nome: typeof fonte.nome === "string" ? fonte.nome.slice(0, 16) : "",
    criado:
      fonte.criado === undefined
        ? Number(Boolean(fonte.nome))
        : Number(Boolean(fonte.criado)),
    cab: inteiro(fonte.cab, 0, 0, CAB.length - 1),
    cor: inteiro(fonte.cor, 0, 0, CORES.length - 1),
    pele: inteiro(fonte.pele, 0, 0, PELES.length - 1),
    classe:
      fonte.classe === "berserker"
        ? "guerreiro"
        : Object.hasOwn(CLASSES, fonte.classe)
          ? fonte.classe
          : null,
    guilda: Object.hasOwn(GUILDAS, fonte.guilda) ? fonte.guilda : null,
    doado: contadores(fonte.doado, Object.keys(GUILDAS)),
    gemas: contadores(fonte.gemas, Object.keys(GEMAS)),
    materiais: contadores(fonte.materiais, ["fragmento", "mana", "essencia", "retorno", "runa", "erva", "resina"]),
    comercio:
      typeof fonte.comercio?.dia === "string"
        ? { dia: fonte.comercio.dia, itens: registro(fonte.comercio.itens) }
        : null,
    tot: {
      ...contadores(fonte.tot, ["k", "f"]),
      por: contadores(
        fonte.tot?.por,
        Array.from({ length: 10 }, (_, i) => i),
      ),
    },
    eq: { ...registro(fonte.eq) },
    bag: [],
    cfg: { mus: 0.3, sfx: 0.5, tremor: 1, part: 1, num: 1, brilho: 1, aura: 1 },
    hab: {},
  };
  delete s.ouro;
  s.cfg.lootTab = fonte.cfg?.lootTab === "alternar" ? "alternar" : "manter";
  s.cfg.notificacoes = ["essenciais", "silenciosas"].includes(
    fonte.cfg?.notificacoes,
  )
    ? fonte.cfg.notificacoes
    : "todas";
  for (const [chave, padrao, minimo, maximo] of [
    ["hudEscala", 1, 0.8, 1.25],
    ["hudOpacidade", 0.82, 0.45, 1],
  ]) {
    const valor = fonte.cfg?.[chave];
    s.cfg[chave] = Number.isFinite(valor) ? Math.max(minimo, Math.min(maximo, valor)) : padrao;
  }
  s.cfg.hudTamanho = ["compacto", "amplo"].includes(fonte.cfg?.hudTamanho) ? fonte.cfg.hudTamanho : "padrao";
  s.cfg.hudOculto = fonte.cfg?.hudOculto === true;
  s.cfg.chatMinimizado = fonte.cfg?.chatMinimizado === true;
  s.cfg.somSistema = 0.6;
  for (const chave of ["mus", "sfx", "somSistema"]) {
    const valor = fonte.cfg?.[chave];
    if (Number.isFinite(valor)) s.cfg[chave] = Math.max(0, Math.min(1, valor));
  }
  for (const chave of ["tremor", "part", "num", "brilho", "aura"]) {
    const valor = fonte.cfg?.[chave];
    if (typeof valor === "boolean" || valor === 0 || valor === 1)
      s.cfg[chave] = Number(valor);
  }
  for (let i = 0; i < 7; i++) s.hab[i] = inteiro(fonte.hab?.[i], 0, 0, 5);
  if (
    !Number.isFinite(fonte.exp?.fim) ||
    inteiro(fonte.exp?.i, -1, 0, EXPS.length - 1) === -1
  )
    s.exp = null;
  if (typeof fonte.diaria?.dia === "string") {
    s.diaria = {
      dia: fonte.diaria.dia,
      ...contadores(fonte.diaria, ["mortes", "fendas", "exp"]),
      pego: registro(fonte.diaria.pego),
    };
  } else {
    delete s.diaria;
  }

  const ids = new Set();
  for (const item of Array.isArray(fonte.bag) ? fonte.bag : []) {
    if (
      !item ||
      !Object.hasOwn(SLOTS, item.slot) ||
      (typeof item.id !== "string" && !Number.isSafeInteger(item.id)) ||
      ids.has(item.id) ||
      inteiro(item.t, -1, 0, MAT.length - 1) === -1
    )
      continue;
    ids.add(item.id);
    s.bag.push({
      ...item,
      up: inteiro(item.up, 0, 0, 15),
      g: Array.isArray(item.g)
        ? item.g.filter((g) => Object.hasOwn(GEMAS, g)).slice(0, 2)
        : [],
    });
  }

  const antigos = {
    espada: ["arma", 2],
    armadura: ["peito", 1],
    botas: ["botas", 1],
  };
  for (const [chave, [slot, t]] of Object.entries(antigos)) {
    if (!Object.hasOwn(registro(fonte.tem), chave)) continue;
    let id = "legado-" + chave;
    while (ids.has(id)) id += "-";
    s.bag.push({ id, slot, t, up: 0, g: [] });
    if (s.eq[chave] === true || (chave !== slot && s.eq[chave]))
      s.eq[slot] = id;
  }
  delete s.tem;
  s.eq = Object.fromEntries(
    Object.entries(s.eq).filter(([slot, id]) =>
      s.bag.some((item) => item.slot === slot && item.id === id),
    ),
  );
  s.rankOficial = inteiro(
    fonte.rankOficial,
    Math.max(inteiro(fonte.visto, 0, 0, 6), rankElegivel(s)),
    0,
    6,
  );
  for (const campo of [
    "meritoAssociacao",
    "operacoesConcluidas",
    "fendasEmGrupo",
  ])
    s[campo] = inteiro(fonte[campo]);
  for (const campo of ["credenciais", "descobertas"])
    s[campo] = Array.isArray(fonte[campo])
      ? fonte[campo].filter((id) => typeof id === "string").slice(0, 12)
      : [];
  s.relatorios = Array.isArray(fonte.relatorios)
    ? fonte.relatorios
        .filter((r) => typeof r?.nome === "string" && Array.isArray(r?.equipe))
        .slice(0, 12)
    : [];
  if (
    s.exp?.plano &&
    (typeof s.exp.plano.nome !== "string" ||
      !Array.isArray(s.exp.plano.equipe) ||
      !["Concluída", "Parcial", "Retirada"].includes(s.exp.plano.resultado))
  )
    s.exp = null;
  s.fendaRubra = fonte.fendaRubra === true;
  s.rotasRubras = inteiro(fonte.rotasRubras);
  s.segundoDespertar = typeof fonte.segundoDespertar === "number" &&
    Number.isSafeInteger(fonte.segundoDespertar) && fonte.segundoDespertar > 0
    ? fonte.segundoDespertar : null;
  s.avaliacoes = Array.isArray(fonte.avaliacoes)
    ? fonte.avaliacoes
        .filter(
          (a) =>
            Number.isFinite(a?.quando) &&
            Number.isFinite(a?.energia) &&
            Number.isInteger(a?.rank) &&
            a.rank >= 0 &&
            a.rank <= 6,
        )
        .slice(0, 12)
    : [];
  const mar = registro(fonte.primordiais);
  const ilhas = ["nharok", "vortharys"];
  s.primordiais = {
    autorizacoes: Object.fromEntries(ilhas.map(id => [id, mar.autorizacoes?.[id] === true])),
    segredos: Object.fromEntries(ilhas.map(id => [id, mar.segredos?.[id] === true])),
    vitorias: contadores(mar.vitorias, ilhas),
    historico: Array.isArray(mar.historico) ? mar.historico.filter(x => Number.isFinite(x?.quando) && ilhas.includes(x.ilha)).slice(0, 12) : [],
    debitoAtributos: inteiro(mar.debitoAtributos),
  };
  if (ilhas.includes(mar.ativa?.id) && typeof mar.ativa.chave === "string")
    s.primordiais.ativa = { id: mar.ativa.id, chave: mar.ativa.chave, combate: mar.ativa.combate === true };
  s.sistema = migrarSistema(fonte.sistema);
  return s;
}

export function abrirSave(storage) {
  let dados;
  try {
    dados = JSON.parse(storage.getItem(CHAVE));
  } catch {
    return {
      estado: migrar(),
      aviso:
        "O progresso local não pôde ser lido. O registro original será preservado.",
      gravavel: false,
    };
  }
  if (dados?.versao > VERSAO) {
    return {
      estado: migrar(),
      aviso:
        "Este progresso foi salvo por uma versão mais recente. O registro original será preservado.",
      gravavel: false,
    };
  }
  return { estado: migrar(dados), aviso: "", gravavel: true };
}

const sessao = abrirSave({
  getItem: (chave) => contaAtiva() ? JSON.stringify(campanha().characters[slotAtivo()]) : globalThis.localStorage.getItem(chave),
});

export const s = sessao.estado;
export let avisoSave = sessao.aviso;

export function salvar() {
  if (!sessao.gravavel) return false;
  if (contaAtiva()) {
    avisoSave = alertaCampanha();
    return agendarCampanha(slotAtivo(), s);
  }
  try {
    localStorage.setItem(CHAVE, JSON.stringify(s));
    avisoSave = "";
    return true;
  } catch {
    avisoSave = "O progresso não pôde ser salvo neste navegador.";
    return false;
  }
}

export function apagarSave() {
  if (contaAtiva()) return agendarCampanha(slotAtivo(), null);
  try {
    localStorage.removeItem(CHAVE);
    return true;
  } catch {
    avisoSave = "O navegador não permitiu apagar o progresso local.";
    return false;
  }
}
