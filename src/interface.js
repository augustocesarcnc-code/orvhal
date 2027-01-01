import { modoOficial, açãoOficial } from "./aventura-oficial.js";
import { fichaDoMundo, intençãoMundo, retirarMundo, abrirMundo } from "./mundo-certificado.js";
import { contaAtiva } from "./campaign-account.js";
import { painelRegistro } from "./registro-associacao.js";
import { ESPECIALIZACOES } from "./especializacoes.js";
import { ENTIDADES } from "./entidades-catalogo.js";
import { grauTalento, tecnicaSecreta } from "./skills.js";
import { registroEntidade, invocarVestigio, usarEgide } from "./reliquias.js";
import { telaBau } from "./vault.js";
import { telaEmbarque, telaPresidente, telaRotas } from "./primordiais.js";
import { REFUGIOS } from "./primordiais-mapas.js";
import { iconeCombate } from "./combat-art.js";
import { GOLPES, MOVIMENTOS } from "./combat-motion.js";
import {
  tipoGolpe,
  danoBasico,
  alcanceGolpe,
  golpesPorSegundo,
} from "./combat.js";
import { telaSistema } from "./system-panel.js";
import { alternarHUD, alternarTelaCheia } from "./hud.js";
import { ordemBarra, trocarBarra } from "./barra.js";
import { telaLicenca, telaInteligencia } from "./association.js";
import { avisar, notificar, contarNaoLidas } from "./sistema.js";
import { contratosOficiais } from "./missoes.js";
import { quadroIncursao } from "./incursoes.js";
import { telaTreino, guardarTreino } from "./treinamento.js";
import { telaLoja } from "./lojas.js";
import { telaExpedicoes } from "./expedicoes.js";
import { svg, skillIcon, medalha, medidor, montarHUD } from "./visual.js";
import { somInterface } from "./audio.js";
import { el, bt } from "./dom.js";
import { config, trocarPersonagem } from "./configuration.js";
import { $ } from "./canvas.js";
import { s, salvar, avisoSave } from "./save.js";
import { CLASSES, CORES, PELES, cabelo, pele } from "./characters.js";
import {
  vidaMax,
  ataque,
  defesa,
  veloc,
  energiaMax,
  regeneracaoEnergia,
  chanceCritica,
  perfilClasse,
  bonusArco,
  bonusArcano,
  bonusCura,
} from "./player.js";
import { usa } from "./equipment.js";
import { nomeComForja, val } from "./items.js";
import { runtime } from "./runtime.js";
import { mochila } from "./inventory.js";
import { RK, TEMAS, entrar, fim, pocao, podeUsarRetorno, usarPedraRetorno } from "./dungeons.js";
import {
  medirEnergia,
  leituraDePoder,
  elegivelSegundoDespertar,
  REQ,
  REQN,
  feitos,
  meuRank,
  aberta,
  CORR,
  PODERES,
  poder,
  pontosH,
  grau,
} from "./progression.js";
import { abaExp, abaQuests } from "./quests.js";
import { abaGuilda } from "./guilds.js";
import { telaForja } from "./forja.js";
import {
  HAB,
  CHAVES_HABILIDADES,
  habilidade,
  suprema,
  pulsoIntervalar,
  custoHabilidade,
  recargaHabilidade,
  descreverHabilidade,
  energiaSuficiente,
} from "./skills.js";
import { aliados, ALIADOS, convidar } from "./party.js";
import { atacar } from "./combat.js";
import { tinta } from "./assets.js";
const feito = () => {
  runtime.h.vida = Math.min(runtime.h.vida, vidaMax());
  runtime.h.energia = runtime.ativo
    ? Math.min(runtime.h.energia, energiaMax())
    : energiaMax();
  salvar();
  menu();
};

import { convocaçãoVigente } from "./guildas-era.js";
import { painelGrupoOficial, painelCanalRaid } from "./grupo-oficial.js";

const TIT = {
  perso: "Criação de personagem",
  editarBarra: "Editar barra de habilidades",
  menuJogo: "Menu do jogo",
  sistema: "Jornada do caçador",
  treino: "Salão de Treinamento",
  exércitoMundo: "Exército em combate",
  canalRaid: "Canal da raid",
  inv: "Inventário",
  bau: "Baú de armazenamento",
  presidente: "Presidência da Associação",
  rotaMaritima: "Rotas do continente",
  embarque: "Expedições marítimas de Valdrak",
  marco: "Ponto de interesse",
  status: "Status",
  quests: "Missões diárias",
  loja: "Loja da Nessa",
  forja: "Forja",
  guilda: "Guildas",
  exp: "Expedições",
  portal: "Fendas",
  grupo: "Grupo",
  rank: "Despertar",
  avaliacao: "Avaliação de Despertar",
  licenca: "Registro de Caçadores",
  inteligencia: "Arquivo de Inteligência",
  contratos: "Contratos da Associação",
  patrulha: "Comando de Operações",
  poder: "Habilidades",
  joias: "Joias",
  config: "Configurações",
};

function abrir(k) {
  if (runtime.bauOcupado) return;
  somInterface(runtime.aba === k ? "fechar" : "abrir");
  runtime.aba = runtime.aba === k ? "" : k;
  runtime.teclas = {};
  runtime.alvo = null;
  menu();
}

function escolha(d, rot, campo, n, nomes) {
  const l = el("div", "", d);
  el("small", rot + " ", l);
  for (let i = 0; i < n; i++) {
    const e = bt(
      nomes ? nomes[i] : "●",
      () => {
        s[campo] = i;
        feito();
      },
      l,
    );
    if (!nomes)
      e.style.color =
        (campo === "cor" ? CORES : PELES)[i] ||
        (campo === "cor" ? "#e0661f" : "#f2c4a0");
    if ((s[campo] || 0) === i) e.className = "on";
  }
}

let classeInicial = "";

function seletorClasse(pai, finalizandoLegado = false) {
  const label = el("label", "Classe inicial", pai);
  label.className = "criacao-classe";
  const campo = el("select", "", label);
  el("option", "Selecione uma classe", campo).value = "";
  for (const [id, [nome]] of Object.entries(CLASSES))
    el("option", nome, campo).value = id;
  const detalhes = el("p", "", pai);
  detalhes.className = "classe-detalhes";
  detalhes.id = "classe-detalhes";
  campo.setAttribute("aria-describedby", detalhes.id);

  const confirmar = bt(
    finalizandoLegado ? "Confirmar classe" : "Começar aventura",
    () => {
      if (
        (finalizandoLegado && s.classe) ||
        !Object.hasOwn(CLASSES, campo.value)
      )
        return;
      s.classe = campo.value;
      if (!finalizandoLegado) {
        s.nome = s.nome || "Caçador";
        s.criado = 1;
        runtime.h.vida = vidaMax();
        runtime.faixa = { txt: "Bem-vindo, " + s.nome, t: 3 };
      }
      runtime.aba = "";
      notificar("classe", `Classe definida · ${CLASSES[s.classe][0]}.`);
      feito();
    },
    pai,
    true,
  );
  confirmar.className = "primario";
  campo.onchange = () => {
    classeInicial = campo.value;
    const classe = CLASSES[campo.value];
    const base = perfilClasse(campo.value);
    detalhes.textContent = classe
      ? `Ataque inicial ${Math.round(base.ataque * base.multiplicadorAtaque)} · Energia inicial ${base.reserva}. ${classe[1]}.`
      : "";
    confirmar.disabled = !Object.hasOwn(CLASSES, campo.value);
  };
  campo.value = classeInicial || s.classe || "";
  campo.onchange();
}

function perso(d) {
  if (s.criado) {
    if (!s.classe) seletorClasse(d, true);
    return;
  }
  if (avisoSave) el("p", avisoSave, d).setAttribute("role", "status");
  d.classList.add("criacao");
  const vitrine = el("div", "", d);
  vitrine.className = "vitrine";
  const c = el("canvas", "", vitrine);
  c.width = c.height = 64;

  const x = c.getContext("2d"),
    draw = () => {
      x.clearRect(0, 0, 64, 64);
      for (const n of [
        "corpo" + pele(),
        "calca",
        "camisa",
        "cabeca" + pele(),
        cabelo(),
      ]) {
        const g = tinta(n + "_walk");
        if (g && g.width) x.drawImage(g, 0, 128, 64, 64, 0, 0, 64, 64);
      }
    };
  draw();
  const campos = el("div", "", d);
  campos.className = "criacao-campos";
  const label = el("label", "Nome do caçador", campos);
  const n = el("input", "", label);
  n.value = s.nome || "";
  n.placeholder = "Nome do caçador";
  n.setAttribute("aria-label", "Nome do caçador");
  n.maxLength = 16;
  n.oninput = () => {
    s.nome = n.value;
    salvar();
  };
  escolha(campos, "Cabelo", "cab", 5, [
    "Bagunçado",
    "Curto",
    "Solto",
    "Longo",
    "Espetado",
  ]);
  escolha(campos, "Cor", "cor", 8);
  escolha(campos, "Pele", "pele", 4);
  seletorClasse(campos);
}

let ultimoAvisoInterface = "";
let ultimoAvisoSave = "";
let operacoesAbertas = !matchMedia("(max-width: 840px)").matches;

function menu() {
  if (runtime.aba === "perso" && s.criado && s.classe) runtime.aba = "";
  const topo = $("topo"),
    barra = $("barra"),
    p = $("painel"),
    y = p.scrollTop;
  topo.innerHTML = barra.innerHTML = p.innerHTML = "";
  runtime.botoes = [];
  montarHUD();
  document.body.classList.toggle("em-combate", runtime.ativo);
  const MI = {
    sistema: [
      s.sistema.manifesto ? "Sistema" : "Campanha",
      '<path d="M3 6 12 2l9 4v12l-9 4-9-4V6Zm0 0 9 5 9-5m-9 5v11"/>',
    ],
    rank: ["Despertar", '<path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>'],
    poder: ["Poderes", '<path d="M13 2L4 14h7l-1 8 10-13h-7z"/>'],
    joias: ["Joias", '<path d="M6 3h12l4 6-10 12L2 9zM2 9h20"/>'],
    inv: ["Mochila", '<path d="M6 8h12l1 13H5zM9 8a3 3 0 016 0M9 13h6"/>'],
    status: [
      "Status",
      '<circle cx="12" cy="7" r="4"/><path d="M4 21c0-5 4-8 8-8s8 3 8 8"/>',
    ],
    quests: ["Missões", '<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h3"/>'],
    forja: [
      "Forja",
      '<path d="M4 10h12l4-3v5h-5l-2 4h3v3H6v-3h3l-2-4c-2 0-3-1-3-2z"/>',
    ],
    guilda: ["Guilda", '<path d="M5 3h14v12l-7 6-7-6zM12 7v8M8 10h8"/>'],
    grupo: [
      "Grupo",
      '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20c0-8 12-8 12 0M14 14c4-2 8 0 8 5"/>',
    ],
    portal: [
      "Fendas",
      '<ellipse cx="12" cy="12" rx="7" ry="10"/><path d="M12 6c4 3 2 9-1 9s-3-4 0-5"/>',
    ],
    config: [
      "Ajustes",
      '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>',
    ],
    loja: ["Mercado", '<path d="M3 9h18l-2-5H5Zm2 0v11h14V9M9 20v-6h6v6"/>'],
    exp: [
      "Expedições",
      '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Zm6-3v15m6-12v15"/>',
    ],
    sair: ["Fugir", '<path d="M10 4H4v16h6M9 12h12M17 8l4 4-4 4"/>'],
  };
  const acesso = el("div", "", topo);
  acesso.className = "nav-principal";
  const extras = el("div", "", topo);
  extras.className = "nav-retratil";
  extras.id = "operacoes-extras";
  extras.hidden = !operacoesAbertas;
  for (const k of runtime.ativo
    ? ["sair", ...(!runtime.mundo && s.sistema.manifesto ? ["sistema"] : []), "config"]
    : [
        "inv",
        "status",
        "rank",
        "poder",
        "quests",
        "sistema",
        "forja",
        ...(runtime.local === "associacao" ? [] : ["guilda"]),
        "grupo",
        "portal",
        "loja",
        "exp",
        "config",
      ]) {
    const b = bt(
      "",
      () => (k === "sair" ? (runtime.mundo ? retirarMundo() : fim("Você fugiu.")) : abrir(k)),
      ["sair", "inv", "quests", "sistema", "portal", "config"].includes(k) ? acesso : extras,
    );
    if (k === "sair" && (s.fendaRubra || runtime.mundo?.type === "vermelha" && runtime.mundo.state === "active")) {
      b.disabled = true;
      MI[k][0] = "Retirada selada";
    }
    if (k === "sair" && runtime.mundo?.state === "vitória")
      MI[k][0] = runtime.mundo.type==="maritima" ? "Retornar a Valdrak" : "Retornar à Associação";
    b.title = MI[k][0];
    b.setAttribute("aria-label", MI[k][0]);
    b.innerHTML = svg(MI[k][1]);
    b.dataset.operacao = k;
    if (k === "sistema") {
      const mensagens = contarNaoLidas();
      const selo = el("small", String(mensagens), b);
      selo.dataset.mensagensSistema = "";
      selo.setAttribute("aria-hidden", "true");
      selo.hidden = !mensagens;
    }
    b.classList.toggle("nav-ativa", runtime.aba === k);
    if (k === "portal") b.classList.add("nav-fenda");
  }
  if (extras.childElementCount) {
    const alternar = bt("", () => {
      operacoesAbertas = !operacoesAbertas;
      extras.hidden = !operacoesAbertas;
      alternar.setAttribute("aria-expanded", operacoesAbertas);
    }, topo);
    alternar.title = "Mais operações";
    alternar.setAttribute("aria-label", alternar.title);
    alternar.setAttribute("aria-controls", extras.id);
    alternar.setAttribute("aria-expanded", operacoesAbertas);
    alternar.innerHTML = svg('<path d="M4 7h16M4 12h16M4 17h16"/>');
  }
  if (runtime.aviso && runtime.aviso !== ultimoAvisoInterface)
    avisar("interface", runtime.aviso, "ORVHAL");
  ultimoAvisoInterface = runtime.aviso;
  if (avisoSave && s.criado && avisoSave !== ultimoAvisoSave)
    avisar("interface", avisoSave, "SALVAMENTO");
  ultimoAvisoSave = avisoSave;
  const recursos = el("div", "", barra);
  recursos.className = "recursos";
  recursos.title = "Cristais de Mana";
  recursos.setAttribute("aria-label", "Cristais de Mana");
  el("span", "CRISTAIS", recursos);
  el("strong", runtime.mundo ? fichaDoMundo()?.cristais ?? 0 : s.cristaisMana, recursos);
  const dock = el("div", "", barra);
  dock.className = "dock";
  const slot = (ic, n, fn, tipo, num) => {
    const b = bt("", fn, dock);
    b.title =
      typeof tipo === "number"
        ? `${n} · ${custoHabilidade(tipo)} EN · ${formato(recargaHabilidade(tipo))} s de recarga`
        : n;
    b.classList.add("acao");
    b.setAttribute("aria-label", n + (num ? " · " + num : ""));
    el("i", num, b);
    el("b", "", b).innerHTML = ic;
    const l = el("span", n, b);
    runtime.botoes.push({ b, l, n, tipo });
    if (n.startsWith("Nv ")) b.dataset.bloqueio = n;
    return b;
  };
  if (runtime.mundo) {
    const oficiais = runtime.mundo.abilities;
    slot(iconeCombate("corte"),"Atacar",()=>intençãoMundo("attack"),null,"1").dataset.mundo = "attack";
    const ações = [];
    if (oficiais) {
      const técnicas = ["avanco","onda","cura","furia","gelo","meteoro","barreira"];
      técnicas.forEach((comando,i)=>{
        const {available,level,cost,cooldown} = oficiais[comando];
        const nome = available ? HAB[i][0] : "Nv "+level;
        const b = slot(skillIcon(i),nome,()=>intençãoMundo(comando),null,String(i+2));
        b.dataset.mundo = comando;
        b.title = `${HAB[i][0]} · ${cost} EN · ${cooldown/1000} s`;
      });
      ações.push(["Suprema","suprema","E","pulso"]);
      if (oficiais.tecnica?.available) ações.push([oficiais.tecnica.name,"tecnica","P","pulso"]);
      if (oficiais.pulso?.available) ações.push([oficiais.pulso.name,"pulso","Y","pulso"]);
      if (oficiais.egide?.available) ações.push([oficiais.egide.name,"egide","K","escudo"]);
    } else ações.push(["Técnica","skill","2","pulso"]);
    ações.push(["Guarda","guard","H","escudo"],["Esquiva","dash",oficiais ? "C" : "X","avanco"]);
    if (runtime.mundo.raid) slot(iconeCombate("pulso"),"Canal da raid",()=>abrir("canalRaid"),null,"");
    if (runtime.mundo.returnStones) ações.push(["Pedra de Retorno","returnStone","U","avanco"]);
    if (runtime.mundo.pocoes) ações.push(["Poção","potion","9","cura"]);
    if (runtime.mundo.army && Object.keys(runtime.mundo.army).length) {
      slot(iconeCombate("pulso"),"Exército",()=>abrir("exércitoMundo"),null,"I");
      ações.push(["Convocar","summon","L","pulso"],["Dispensar","dismiss","J","gelo"]);
    } else if (!runtime.mundo.army && fichaDoMundo()?.vestigio) {
      ações.push(["Convocar","summon","L","pulso"],["Dispensar","dismiss","J","gelo"]);
    }
    for (const [nome,comando,tecla,ícone] of ações)
      slot(iconeCombate(ícone),nome,()=>intençãoMundo(comando),null,tecla).dataset.mundo = comando;
  } else {
  slot(iconeCombate(GOLPES[tipoGolpe()].efeito), "Atacar", atacar, null, "1");
  ordemBarra().forEach((i, pos) => {
    const [n, , , nv] = HAB[i];
    slot(
      skillIcon(i),
      s.lv < nv ? "Nv " + nv : n,
      () => habilidade(i),
      s.lv < nv ? null : i,
      pos + 2,
    );
  });
  slot(
    svg('<path d="M5 6l6 6-6 6M13 6l6 6-6 6"/>'),
    runtime.correr ? "Correndo" : "Correr",
    () => {
      runtime.correr = !runtime.correr;
      menu();
    },
    null,
    "⇧",
  ).className = runtime.correr ? "on" : "";
  if (s.classe)
    slot(
      iconeCombate(MOVIMENTOS[s.classe].efeito),
      CLASSES[s.classe][3],
      suprema,
      7,
      "E",
    ).className = "sup";
  slot(
    svg(
      '<path d="M10 2h4M10 2v6l-5 9a3 3 0 003 4h8a3 3 0 003-4l-5-9V2M7 15h10"/>',
    ),
    `Poção ${s.pocoes}`,
    pocao,
    null,
    "9",
  );
  slot(
    svg('<path d="M20 11a8 8 0 10-2 6M20 4v7h-7"/>'),
    runtime.auto ? "Auto on" : "Auto off",
    () => {
      runtime.auto = !runtime.auto;
      menu();
    },
    null,
    "0",
  ).className = runtime.auto ? "on" : "";
  if (runtime.treino) {
    bt("Guardar", guardarTreino, dock).title = "Erguer guarda · H";
    bt("Histórico", () => abrir("treino"), dock).title =
      "Exercícios e histórico · U";
  }
  if (s.sistema.marcas.ressonancia)
    slot(
      iconeCombate("pulso"),
      "Pulso do Intervalo",
      pulsoIntervalar,
      8,
      "Y",
    ).classList.add("intervalo-pulso");
  if (runtime.ativo && s.sistema.egide)
    slot(iconeCombate("escudo"), "Égide Rúnica", usarEgide, null, "K").title = "Égide Rúnica · 22 de mana · recarga de 15 s";
  if (runtime.ativo && Object.keys(ENTIDADES).some(registroEntidade))
    slot(iconeCombate("pulso"), "Convocar entidade", invocarVestigio, null, "L").title = "Convoca a primeira entidade disponível · gerencie no Exército";
  if (runtime.ativo && grauTalento() >= 2) {
    const especialidade = ESPECIALIZACOES[s.classe];
    slot(iconeCombate(especialidade.efeito), especialidade.secreto, tecnicaSecreta, null, "P").title =
      especialidade.secreto + " · 28 de mana · recarga de 19 s";
  }
  const editar = bt("", () => abrir("editarBarra"), dock);
  editar.className = "acao editar-barra";
  editar.type = "button";
  editar.title = "Editar barra de habilidades";
  editar.setAttribute("aria-label", editar.title);
  editar.innerHTML = svg(
    '<path d="m4 16 12-12 4 4L8 20H4v-4Zm9-9 4 4M4 20h16"/>',
  );
  editar.dataset.operacao = "editarBarra";
  }
  if (!s.criado) {
    runtime.aba = "perso";
    topo.innerHTML = barra.innerHTML = "";
  }
  const telaAnterior = p.dataset.tela;
  const trocouTela = telaAnterior !== runtime.aba;
  p.hidden = !runtime.aba;
  p.dataset.tela = runtime.aba;
  $("orvhal").inert = Boolean(runtime.aba);
  if (trocouTela && !runtime.aba && telaAnterior !== "perso") {
    document.querySelector(`[data-operacao="${telaAnterior}"]`)?.focus();
  }
  if (!runtime.aba) return;
  const cab = el("header", "", p);
  cab.className = "painel-cab";
  const texto = el("div", "", cab);
  el(
    "small",
    runtime.aba === "perso"
      ? s.criado
        ? "COMPLETAR CRIAÇÃO"
        : "NOVO CAÇADOR"
      : runtime.aba === "sistema" && s.sistema.manifesto
        ? "SISTEMA · INTERVALO"
        : runtime.local === "associacao"
          ? "ASSOCIAÇÃO DOS CAÇADORES"
          : REFUGIOS[runtime.local]?.nome ?? "SISTEMA / VEYR",
    texto,
  );
  el(
    "h2",
    runtime.aba === "sistema" && s.sistema.manifesto
      ? "Arquivo do Intervalo"
      : (runtime.aba === "loja" && REFUGIOS[runtime.local] ? runtime.nomeLoja ?? "Mercado local" : TIT[runtime.aba]),
    texto,
  ).id = "titulo-painel";
  if (runtime.aba !== "perso" || s.criado) {
    const fechar = bt("✕", () => abrir(runtime.aba), cab);
    fechar.className = "fechar";
    fechar.title = "Fechar janela";
    if (trocouTela) fechar.focus();
  }
  const d = el("div", "", p);
  d.className = "painel-corpo";
  if (runtime.aba === "inv") {
    bt("Baú compartilhado", () => abrir("bau"), d, runtime.ativo);
    mochila(d);
  }
  if (runtime.aba === "bau") telaBau(d);
  if (runtime.aba === "presidente") telaPresidente(d);
  if (runtime.aba === "rotaMaritima") telaRotas(d);
  if (runtime.aba === "embarque") telaEmbarque(d);
  if (runtime.aba === "marco" && runtime.marcoContinente) {
    el("h3", runtime.marcoContinente.setor, d);
    el("p", runtime.marcoContinente.fala, d);
  }
  if (runtime.aba === "perso") perso(d);
  if (runtime.aba === "canalRaid" && runtime.mundo?.raid) painelCanalRaid(d);
  if (runtime.aba === "exércitoMundo" && runtime.mundo?.army) {
    const luta = runtime.mundo;
    el("p",`${luta.summons.length}/${luta.summonLimit} entidades em campo`,d);
    for (const entidade of Object.values(luta.army)) {
      const ficha = el("article","",d);
      ficha.className = "atlas-info";
      const ativa = luta.summons.some(a=>a.id===entidade.id);
      el("strong",entidade.nome,ficha);
      el("p",`Rank ${ENTIDADES[entidade.id].rank} · ${entidade.role} · ${entidade.cost} EN`,ficha);
      bt(ativa ? "Dispensar" : "Convocar",()=>{
        intençãoMundo(ativa ? "dismiss" : "summon",entidade.id);
        abrir("exércitoMundo");
      },ficha,!ativa && (luta.summonCooldowns[entidade.id]>0 || luta.mana<entidade.cost ||
        luta.summons.length>=luta.summonLimit || ["treino","individual"].includes(luta.type)));
    }
  }
  if (runtime.aba === "treino") telaTreino(d);
  if (runtime.aba === "menuJogo") {
    d.classList.add("menu-jogo-acoes");
    bt("Trocar personagem", trocarPersonagem, d);
    if (!s.classe)
      bt("Completar criação do personagem", () => abrir("perso"), d);
    bt("Áudio e vídeo", () => abrir("config"), d);
    bt(s.cfg.hudOculto ? "Mostrar interface · F8" : "Ocultar interface · F8", () => {
      alternarHUD();
      abrir("menuJogo");
    }, d);
    bt("Tela cheia · F10", alternarTelaCheia, d);
    if (runtime.ativo && !runtime.mundo) bt("Usar Pedra de Retorno", usarPedraRetorno, d, !podeUsarRetorno());
  }
  if (runtime.aba === "config") config(d);
  if (runtime.aba === "editarBarra") editarHabilidades(d);
  if (runtime.aba === "joias" && modoOficial()) {
    for (const item of s.bag) {
      const área = el("article","",d);
      área.className = "atlas-info";
      el("strong",nomeComForja(item),área);
      for (const gema of ["rubi","safira","esmeralda","topazio"])
        if(s.gemas[gema]) bt("Inserir "+gema,()=>void açãoOficial("gem",{item:item.id,gem: gema}),área,item.g.length>=2);
    }
  }
  if (runtime.aba === "forja") telaForja(d);
  if (runtime.aba === "guilda") abaGuilda(d);
  if (["rank", "avaliacao"].includes(runtime.aba)) abaDespertar(d);
  if (runtime.aba === "licenca") telaLicenca(d);
  if (runtime.aba === "inteligencia") telaInteligencia(d);
  if (runtime.aba === "contratos") contratosOficiais(d);
  if (runtime.aba === "patrulha") abaExp(d);
  if (runtime.aba === "poder") abaPoderes(d);
  if (runtime.aba === "grupo" && modoOficial()) painelGrupoOficial(d);
  if (runtime.aba === "grupo") {
    el("h3","Companheiros de Veyr",d);
    el("p",modoOficial() ? "Até quatro NPCs podem acompanhar uma entrada individual." :
      "Grupo de até cinco caçadores, incluindo você.",d);
    for (const n in ALIADOS)
      bt(
        `${aliados.some((a) => a.n === n) ? "Remover" : "Convidar"} ${n}`,
        () => convidar(n),
        d,
      );
  }
  if (runtime.aba === "quests") abaQuests(d);
  if (runtime.aba === "sistema") telaSistema(d);
  if (runtime.aba === "exp") {
    bt("Rotas do continente", () => abrir("rotaMaritima"), d, runtime.ativo);
    if (runtime.local === "valdrak") bt("Embarque marítimo", () => abrir("embarque"), d);
    telaExpedicoes(d);
  }
  if (runtime.aba === "status") abaStatus(d);
  if (runtime.aba === "loja") telaLoja(d);
  if (runtime.aba === "portal") {
    if (contaAtiva()) painelRegistro(d, true);
    if (modoOficial()) {
      for(let i=0;i<=meuRank();i++)
        bt(i===0 ? "E · Cripta" : `${RK[i]} · ${TEMAS[i][0]}`,()=>void entrar(i),d);
      const registro = fichaDoMundo();
      const convocação = convocaçãoVigente();
      if (convocação) bt("Responder à ruptura em Veyr",()=>void abrirMundo(convocação.rank,"ruptura"),d,
        registro.rupturaConcluida===convocação.id || registro.rank<convocação.rank);
      if (registro.descobertaBosque) bt("Atravessar a Fenda Oculta",()=>void entrar(0,"oculta"),d);
      if (registro.rank===6 && registro.despertar)
        for (let i=7;i<=9;i++) if (i===7 || registro.vitoriasAvancadas?.[i-1])
          bt(`${RK[i]} · ${TEMAS[i][0]}`,()=>void entrar(i),d);
      if (meuRank()>=1 && registro.capitulo>=3) bt("Entrar na Fenda Dupla",()=>void abrirMundo(1,"dupla"),d);
      if(meuRank()>=2) bt("Entrar na Fenda Vermelha",()=>void entrar(2,"vermelha"),d);
      if(s.segundoDespertar) {
        bt("Entrar na Fenda Individual",()=>void abrirMundo(2,"individual"),d);
        if(meuRank()>=3) bt("Entrar na Fenda Secreta",()=>void abrirMundo(3,"secreta"),d);
      }
      return;
    }
    quadroIncursao(d);
    el("p", "Uma incursão acima do rank oficial tem inimigos reforçados. Cair pode custar até 16% do XP de um nível.", d);
    el("h3", "Treinamento de campo", d);
    const b = bt("E · Cripta", () => entrar(0), d);
    b.title = "Acesso individual à rota da Cripta para reconhecimento.";
    const rankOficial = meuRank();
    const desafio = rankOficial + 1;
    if (rankOficial < 6 && s.lv >= 5) {
      el("p", `Incursão de risco · acima do seu rank ${RK[rankOficial]}. Derrota custa até 4% do XP de um nível.`, d);
      bt(`Desafiar Rank ${RK[desafio]} · incursão de risco`, () => void entrar(desafio), d);
    }
    el("h3", "Incursão selada", d);
    el("p", "Rank C · a saída convencional e as Pedras de Retorno ficam bloqueadas. Derrote Varkel para abrir a passagem.", d);
    bt("Entrar na Fenda Vermelha", () => void entrar(2, "vermelha"), d, meuRank() < 2);
  }
  p.scrollTop = y;
}

function editarHabilidades(pai) {
  el(
    "p",
    "Mude a ordem dos atalhos de 2 a 8 com as setas. O jogo continua enquanto você edita.",
    pai,
  );
  const lista = el("ol", "", pai);
  lista.className = "lista-atalhos";
  ordemBarra().forEach((id, posicao) => {
    const linha = el("li", "", lista);
    const icone = el("span", "", linha);
    icone.innerHTML = skillIcon(id);
    el("span", `${posicao + 2} · ${HAB[id][0]}`, linha);
    for (const [seta, delta] of [
      ["↑", -1],
      ["↓", 1],
    ]) {
      const destino = posicao + delta;
      const mover = bt(
        seta,
        () => {
          trocarBarra(posicao, destino);
          salvar();
          menu();
          $("painel")
            .querySelector(
              `[data-habilidade="${id}"][data-delta="${delta}"]:enabled`,
            )
            ?.focus();
        },
        linha,
        destino < 0 || destino >= HAB.length,
      );
      mover.setAttribute(
        "aria-label",
        `Mover ${HAB[id][0]} para ${delta < 0 ? "cima" : "baixo"}`,
      );
      mover.dataset.habilidade = id;
      mover.dataset.delta = delta;
    }
  });
}

function barraViva() {
  if (runtime.mundo) {
    for (const {b} of runtime.botoes) {
      const ação = b.dataset.mundo;
      const técnica = runtime.mundo.abilities?.[ação];
      b.disabled = (runtime.mundo.cooldowns[ação] ?? 0)>0 ||
        Boolean(técnica && (!técnica.available || runtime.mundo.mana < técnica.cost)) ||
        (ação === "skill" && runtime.mundo.mana<8) || (ação === "summon" && Boolean(runtime.mundo.entity));
    }
    return;
  }
  atualizarRecursosStatus();
  for (const o of runtime.botoes)
    if (typeof o.tipo === "number") {
      const r = runtime.rec[o.tipo];
      const label = r > 0 ? Math.ceil(r) + "s" : o.n;
      if (o.l.textContent !== label) o.l.textContent = label;
      o.b.classList.toggle("recarregando", r > 0);
      if (r > 0) {
        if (o.b.dataset.recarga !== label) o.b.dataset.recarga = label;
      } else if (o.b.dataset.recarga) delete o.b.dataset.recarga;
      o.b.classList.toggle("sem-energia", !energiaSuficiente(o.tipo));
    }
}

const formato = (valor) =>
  valor.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

export function abaStatus(d) {
  const oficial = modoOficial() ? fichaDoMundo().combate : null;
  const arma = usa("arma");
  const classe = CLASSES[s.classe];
  if (classe) {
    el("h3", classe[0], d);
    el("p", classe[1], d).className = "status-nota";
  }
  const valores = el("dl", "", d);
  valores.className = "status-valores";
  const selos = [
    ["Ataque", `${ataque()}`, "Valor de ataque com o conjunto atual"],
    [
      "Dano básico",
      formato(danoBasico()),
      "Por golpe, antes de crítico e efeitos temporários",
    ],
    [
      "Velocidade de ataque",
      `${formato(golpesPorSegundo())} golpes/s`,
      "Cadência teórica do ataque básico",
    ],
    ["Defesa", `${defesa()}`, "Redução de dano por acerto"],
    ["Vida", "", `${formato(vidaMax())} de vida máxima`, "vida"],
    [
      "Energia para habilidades",
      "",
      `${formato(regeneracaoEnergia())} recuperada por segundo em combate`,
      "energia",
    ],
    ["Movimento", `${veloc()} un./s`, "Sem correr"],
    [
      "Chance de crítico",
      `${formato(chanceCritica() * 100)}%`,
      "Golpes críticos causam o dobro de dano",
    ],
  ];
  const leitura = oficial ? [
    ["Nível",s.lv,"Registro de Auren"],["Rank oficial",RK[s.rankOficial],"Registro de Auren"],
    ["Ataque",oficial.power,"Dano básico antes de crítico"],["Defesa",oficial.defense,"Reduz o dano recebido"],
    ["Vida máxima",oficial.hp,"Valor na entrada da incursão"],["Reserva de mana",oficial.mana,"Valor na entrada da incursão"],
    ["Cadência",`${formato(1000/oficial.cadence)} golpes/s`,"Ataques básicos"],["Alcance",oficial.reach,"Unidades"],
  ] : selos;
  for (const [rotulo, valor, detalhe, id] of leitura) {
    const linha = el("div", "", valores);
    el("dt", rotulo, linha);
    const numero = el("dd", valor, linha);
    if (id) numero.dataset.recursoStatus = id;
    el("small", detalhe, linha);
  }
  if (!oficial) {
  atualizarRecursosStatus();
  el(
    "p",
    `${arma ? `${nomeComForja(arma)} · +${val(arma)} de ataque da arma` : "Sem arma equipada"} · alcance básico de ${formato(alcanceGolpe())} unidades`,
    d,
  ).className = "status-nota";
  if (s.classe === "mago")
    el("p", `Energia: +${formato(bonusArcano() * 100)}% de dano arcano`, d);
  if (s.classe === "arqueiro")
    el("p", `Agilidade: +${formato(bonusArco() * 100)}% de dano com arco`, d);
  if (s.classe === "clerigo")
    el(
      "p",
      `Energia: +${formato(bonusCura() * 100)}% de cura das habilidades`,
      d,
    );
  }
  el(
    "h3",
    `${s.pts} ${s.pts === 1 ? "ponto disponível" : "pontos disponíveis"}`,
    d,
  );
  const atributos = el("div", "", d);
  atributos.className = "atributos";
  for (const [campo, nome, efeito] of [
    ["forca", "Força", "+3 de ataque antes dos bônus"],
    [
      "agil",
      "Agilidade",
      "+4 de movimento. Também aumenta a cadência do ataque básico.",
    ],
    [
      "vigor",
      "Vitalidade",
      "+15 de vida máxima antes dos bônus. Para o Tanque, cada 3 pontos também dão +1 de defesa.",
    ],
    [
      "energia",
      "Energia",
      "+4 de reserva, +0,06 de regeneração por segundo e −1% de recarga por ponto, até −20%",
    ],
  ]) {
    const linha = el("div", "", atributos);
    bt(
      `${nome} ${s[campo]} +1`,
      () => {
        if (s.pts <= 0) return;
        if (modoOficial()) {
          void açãoOficial("attribute",{attribute:campo==="energia" ? "espirito" : campo});
          return;
        }
        s[campo]++;
        s.pts--;
        feito();
      },
      linha,
      s.pts <= 0,
    ).title = efeito;
  }
}

function atualizarRecursosStatus() {
  if (!["status", "sistema"].includes(runtime.aba)) return;
  for (const item of $("painel").querySelectorAll("[data-recurso-status]")) {
    const vida = item.dataset.recursoStatus === "vida";
    const maximo = vida ? vidaMax() : energiaMax();
    const atual = vida
      ? Math.ceil(runtime.h.vida)
      : Math.floor(runtime.h.energia);
    const texto = `${Math.max(0, Math.min(maximo, atual))} / ${maximo}`;
    if (item.textContent !== texto) item.textContent = texto;
  }
}

function abaDespertar(d) {
  const autenticado = contaAtiva();
  if (autenticado) {
    painelRegistro(d, runtime.aba !== "avaliacao");
    if (modoOficial()) return;
    const aventura = el("details", "", d);
    aventura.className = "atlas-info";
    aventura.open = Boolean(runtime.medindoEnergia || runtime.exibirAvaliacaoAventura);
    aventura.addEventListener("toggle", () => { runtime.exibirAvaliacaoAventura = aventura.open; });
    el("summary", "Medição da aventura", aventura);
    d = aventura;
  }
  const r = meuRank();
  const leituras = el("dl", "", d);
  leituras.className = "status-valores";
  for (const [rotulo, valor] of [
    ["Nível", s.lv], ["Reserva de mana", energiaMax()],
    ["Poder de combate", leituraDePoder()], [autenticado ? "Rank de aventura" : "Rank oficial", RK[r]],
  ]) {
    const cartao = el("div", "", leituras);
    el("dt", rotulo, cartao);
    el("dd", String(valor), cartao);
  }
  const faixa = el("div", "", d);
  faixa.className = "rank-faixa";
  for (let i = 0; i <= 6; i++) {
    const marca = medalha(
      RK[i],
      faixa,
      i === r ? "rank-atual" : i > r ? "rank-travado" : "",
    );
    marca.style.setProperty("--rank", CORR[i]);
    marca.title =
      i === r ? "Rank atual" : i > r ? "Rank bloqueado" : "Rank concluído";
  }
  const proximo = el("section", "", d);
  proximo.className = "rank-meta";
  el(
    "h3",
    r === 6 ? "Rank máximo alcançado" : `Avaliação de Rank ${RK[r + 1]}`,
    proximo,
  );
  if (runtime.aba === "avaliacao") {
    const instrumento = el("div", "", proximo);
    instrumento.className = "cristal-avaliacao";
    instrumento.dataset.ativo = String(runtime.medindoEnergia === true);
    instrumento.setAttribute("aria-hidden", "true");
    el("i", "", instrumento);
    bt(
      autenticado ? "Medir energia de aventura" : "Medir energia",
      () => {
        if (runtime.medindoEnergia) return;
        medirEnergia();
        if (runtime.medindoEnergia) menu();
        else avisar("pessoal", "Aproxime-se de Auren para a medição.");
      },
      proximo,
      runtime.medindoEnergia,
    ).className = "primario";
    if (runtime.medindoEnergia) el("p", "Medição em andamento…", proximo).setAttribute("role", "status");
    const ultima = s.avaliacoes[0];
    if (ultima)
      el(
        "p",
        `Última medição: ${ultima.energia} unidades · Rank ${RK[ultima.rank]}`,
        proximo,
      );
  } else {
    el(
      "p",
      "Auren realiza a avaliação junto ao cristal na Associação.",
      proximo,
    );
  }
  if (s.segundoDespertar)
    el("p", "Segundo Despertar confirmado · +12 de mana permanente.", proximo);
  else if (elegivelSegundoDespertar())
    el("p", "A cicatriz de Varkel emite uma segunda assinatura. Auren precisa medi-la.", proximo);
  if (r === 6) return;
  feitos(r + 1).forEach((v, j) => {
    const q = REQ[r + 1][j];
    if (q) medidor(REQN[j], Math.min(v, q), q, proximo);
  });
}

export function abaPoderes(d) {
  if (modoOficial()) {
    const ficha = fichaDoMundo();
    el("p",`Técnica oficial · grau ${ficha.habilidade ?? 0}/5. O aprendizado consome uma Pedra Rúnica.`,d);
    bt("Aprimorar técnica",()=>void açãoOficial("skill"),d,!s.materiais.runa ||
      (ficha.habilidade ?? 0)>=5 || s.lv<3+(ficha.habilidade ?? 0));
    if (ficha.capitulo>=2) bt(ficha.egideOficial ? "Égide Rúnica aprendida · K" : "Aprender Égide Rúnica",
      ()=>void açãoOficial("learnEgide"),d,ficha.egideOficial || !s.materiais.runa);
    const especialidade = ESPECIALIZACOES[s.classe];
    if (ficha.especializacao===s.classe && especialidade) {
      const grau = ficha.talentosOficiais?.[s.classe] ?? 0;
      const nível = Math.floor((ficha.dominioHabilidades?.[CHAVES_HABILIDADES[especialidade.pratica]] ?? 0)/10);
      el("h3",especialidade.nome,d);
      el("p",`Talento ${grau}/3 · ${especialidade.secreto} ${grau>=2 ? "· P" : "no grau 2"}`,d);
      if (grau<3) bt(`Desenvolver talento · ${3*(grau+1)} Créditos`,()=>void açãoOficial("learnTalent"),d,
        nível<grau+1 || (ficha.creditosSistema ?? 0)<3*(grau+1));
    }
    el("h3","Domínio das técnicas",d);
    for (const [i,chave] of CHAVES_HABILIDADES.entries()) {
      const usos = ficha.dominioHabilidades?.[chave] ?? 0;
      el("p",`${HAB[i][0]} · ${Math.floor(usos/10)}/5 · ${usos}/50 usos confirmados`,d);
    }
    return;
  }
  el(
    "p",
    `${pontosH()} pontos disponíveis · +15% de dano e −6% de recarga por grau`,
    d,
  ).className = "pontos";
  const grade = el("div", "", d);
  grade.className = "habilidades";
  HAB.forEach(([n, , , nv], i) => {
    const card = bt(
      "",
      () => {
        s.hab = { ...s.hab, [i]: grau(i) + 1 };
        notificar("pratica", `${n} aprimorada · grau ${grau(i)}.`, {
          agrupar: "hab-" + i,
        });
        somInterface("equipar");
        feito();
      },
      grade,
      !pontosH() || grau(i) >= 5 || s.lv < nv,
    );
    const simbolo = el("span", "", card);
    simbolo.className = "habilidade-icone";
    simbolo.innerHTML = skillIcon(i);
    const texto = el("div", "", card);
    el("strong", n, texto);
    el(
      "small",
      s.lv < nv ? `Desbloqueia no nível ${nv}` : `Grau ${grau(i)}/5`,
      texto,
    );
    el(
      "small",
      `${custoHabilidade(i)} EN · ${formato(recargaHabilidade(i))} s de recarga`,
      texto,
    );
    el("small", descreverHabilidade(i), texto);
  });
  for (const [id, nome] of [
    [7, CLASSES[s.classe]?.[3]],
    [8, s.sistema.marcas.ressonancia && "Pulso Intervalar"],
  ]) {
    if (!nome) continue;
    const linha = el("div", "", d);
    el("strong", nome, linha);
    el(
      "p",
      `${custoHabilidade(id)} EN · ${formato(recargaHabilidade(id))} s de recarga · ${descreverHabilidade(id)}`,
      linha,
    );
  }
  el(
    "p",
    "O dano base não inclui críticos nem bônus temporários.",
    d,
  ).className = "status-nota";
  el("h3", "Poderes passivos", d);
  const lista = el("div", "", d);
  lista.className = "passivas";
  PODERES.forEach(([n, nv, x], i) => {
    const linha = el("div", "", lista);
    el("strong", n, linha);
    el("small", poder(i) ? x : `Nível ${nv} · ${x}`, linha);
  });
}

export { feito, abrir, menu, barraViva };
