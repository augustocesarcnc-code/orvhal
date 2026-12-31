import { PECAS_VEYR } from "./colecao-veyr.js";
import { COLECOES, PARTES_DO_CONJUNTO } from "./arsenal-expansao.js";
export const PECAS = {
  ...PECAS_VEYR,
  "capa-raizes": {
    nome: "Véu das Raízes", slot: "capa", desenho: "capa-raizes",
    t: 2, chance: .075, origem: "Fenda oculta · Ocultador das Raízes",
    historia: "Tecido resinoso revestido de lâminas de casca, colhido sob o Bosque Sombrio.",
  },
  "elmo-contraface": {
    nome: "Máscara do Fio Partido", slot: "elmo", desenho: "elmo-contraface",
    t: 3, chance: .09, origem: "Câmara da Contraface · Neral",
    historia: "Duas metades de lúnula escurecida guardam uma costura de vidro verde.",
  },
  "vinco-rubro": {
    nome: "Vinco de Varkel", slot: "arma", tipo: "lança", desenho: "vinco-rubro",
    t: 2, chance: .08, origem: "Fenda Vermelha · Varkel, Rei da Cicatriz",
    historia: "O fio cor de brasa segue as estrias da cicatriz que mantinha a Fenda selada.",
  },
  "elmo-cicatriz": {
    nome: "Elmo da Cicatriz", slot: "elmo", desenho: "elmo-cicatriz",
    conjunto: "cicatriz", t: 2, chance: .045, origem: "Fenda Vermelha · Varkel, Rei da Cicatriz",
    historia: "Lâminas de aço escurecido protegem as faces sob uma viseira rebitada.",
  },
  "peito-cicatriz": {
    nome: "Couraça da Cicatriz", slot: "peito", desenho: "peito-cicatriz",
    conjunto: "cicatriz", t: 2, chance: .055, origem: "Fenda Vermelha · Varkel, Rei da Cicatriz",
    historia: "Sobreposições de aço temperado distribuem o golpe entre as costelas.",
  },
  estandarte: {
    nome: "Fio do Estandarte",
    slot: "arma",
    tipo: "espada",
    classes: ["guerreiro"],
    desenho: "espada",
    t: 1,
    preco: 75,
    origem: "Armeiro de Veyr",
    historia: "A guarda reproduz as ameias da muralha.",
  },
  talhador: {
    nome: "Talhador de Basalto",
    slot: "arma",
    tipo: "machado",
    classes: ["guerreiro", "guardiao"],
    desenho: "machado",
    t: 1,
    preco: 110,
    origem: "Armeiro de Veyr",
    historia: "O gume foi aberto entre dois veios de obsidiana.",
  },
  vigia: {
    nome: "Pique do Vigia",
    slot: "arma",
    tipo: "lança",
    classes: ["guerreiro"],
    desenho: "lança",
    t: 1,
    preco: 90,
    origem: "Armeiro de Veyr",
    historia: "A cruzeta segura a ponta no avanço.",
  },
  juramento: {
    nome: "Juramento do Ossário",
    slot: "arma",
    tipo: "montante",
    classes: ["guerreiro", "guardiao"],
    desenho: "montante",
    t: 2,
    chance: 0.08,
    origem: "Rei Ossário · Cripta",
    historia: "As incisões contam os nomes esquecidos da guarda real.",
    passivo: "alcance",
  },
  eclipse: {
    nome: "Par de Eclipse",
    slot: "arma",
    tipo: "adaga",
    classes: ["assassino"],
    desenho: "adaga",
    t: 1,
    preco: 75,
    origem: "Armeiro de Veyr",
    historia: "Duas lâminas curvas feitas para se cruzarem sem tocar no punho.",
  },
  martelo: {
    nome: "Peso do Bastião",
    slot: "arma",
    tipo: "maça",
    classes: ["guardiao"],
    desenho: "martelo",
    t: 1,
    preco: 90,
    origem: "Armeiro de Veyr",
    historia: "Uma cunha maciça presa entre anéis de bronze.",
  },
  parapeito: {
    nome: "Parapeito de Veyr",
    slot: "escudo",
    desenho: "escudo",
    t: 1,
    preco: 78,
    origem: "Armeiro de Veyr",
    historia: "A quilha desvia o impacto para fora do corpo.",
  },
  prisma: {
    nome: "Prisma da Geada",
    slot: "arma",
    tipo: "cajado",
    classes: ["mago"],
    desenho: "prisma",
    t: 1,
    preco: 75,
    origem: "Armeiro de Veyr",
    historia: "Um cristal suspenso entre as lâminas de um diapasão.",
  },
  freixo: {
    nome: "Arco de Freixo Curvo",
    slot: "arma",
    tipo: "arco",
    classes: ["arqueiro"],
    desenho: "arco",
    t: 1,
    preco: 75,
    origem: "Armeiro de Veyr",
    historia: "Os dois recurvos absorvem parte do recuo no disparo.",
  },
  fonte: {
    nome: "Vara da Primeira Fonte",
    slot: "arma",
    tipo: "cajado",
    classes: ["clerigo"],
    desenho: "fonte",
    t: 1,
    preco: 75,
    origem: "Armeiro de Veyr",
    historia: "A estrutura faz sombra em forma de estrela quando erguida.",
  },
  fratura: {
    nome: "Órbita de Fratura",
    slot: "arma",
    tipo: "cajado",
    classes: ["mago"],
    desenho: "fratura",
    t: 3,
    chance: 0.12,
    origem: "Fenda dupla · Duas Margens",
    historia: "Seu núcleo gira na direção contrária à sombra.",
    passivo: "magia",
  },
  silvestre: {
    nome: "Arco da Bruma Partida",
    slot: "arma",
    tipo: "arco",
    classes: ["arqueiro"],
    desenho: "silvestre",
    t: 2,
    chance: 0.09,
    origem: "Baú do Bosque Sombrio",
    historia: "Galhos de teixo formam pontas voltadas umas para as outras.",
    passivo: "alcance",
  },
  farol: {
    nome: "Farol do Silêncio",
    slot: "arma",
    tipo: "cajado",
    classes: ["clerigo"],
    desenho: "farol",
    t: 4,
    chance: 0.07,
    origem: "Vigília · desafio do Sistema",
    historia: "O vidro pulsa quando outra pessoa encontra o caminho.",
    passivo: "cura",
  },
  abissal: {
    nome: "Âncora de Vhar",
    slot: "arma",
    tipo: "maça",
    classes: ["guardiao"],
    desenho: "âncora",
    t: 4,
    chance: 0.05,
    origem: "Guardiões de Fendas de rank SS ou superior",
    historia: "O metal escuro concentra o impacto em duas mandíbulas.",
    passivo: "vigor",
  },
};

// Os despojos marítimos preservam slots, tiers e aprimoramento do arsenal.
const TESOUROS = [
  ["lamina-nharok", "Lâmina das Três Vozes", "arma", "montante", "voz", 3, 0.24, "Nharok"],
  ["arco-nharok", "Arco das Raízes Cantantes", "arma", "arco", "raizes", 3, 0.21, "Nharok"],
  ["peito-nharok", "Couraça do Colosso Verde", "peito", null, "peito-colosso", 2, 0.28, "Nharok"],
  ["machado-vortharys", "Mandíbula de Vorthar", "arma", "machado", "mandibula", 4, 0.18, "Vortharys"],
  ["cajado-vortharys", "Cetro da Caldeira", "arma", "cajado", "caldeira", 4, 0.18, "Vortharys"],
  ["escudo-vortharys", "Égide da Lava Fria", "escudo", null, "egide", 4, 0.23, "Vortharys"],
  ["elmo-vortharys", "Máscara da Coroa Fendida", "elmo", null, "elmo-coroa", 4, 0.20, "Vortharys"],
];
for (const [id, nome, slot, tipo, desenho, t, chance, lugar] of TESOUROS)
  PECAS[id] = { nome, slot, tipo, desenho, t, chance, exclusivoNaval: true, origem: `Convocação de ${lugar}` };

Object.assign(PECAS, {
  "peito-kaelthor": { nome: "Couraça de placas da Legião", slot: "peito", desenho: "peito-legiao", t: 2, preco: 420, origem: "Legião de Kaelthor" },
  "machado-kaelthor": { nome: "Machado das Escarpas", slot: "arma", tipo: "machado", desenho: "escarpa", t: 2, preco: 390, origem: "Legião de Kaelthor" },
  "adaga-kaelthor": { nome: "Ferrão da Sentinela", slot: "arma", tipo: "adaga", desenho: "ferrao", t: 2, preco: 330, origem: "Legião de Kaelthor" },
  "cajado-aetheris": { nome: "Órbita de Halita", slot: "arma", tipo: "cajado", desenho: "halita", t: 2, preco: 380, origem: "Observatório de Aetheris" },
  "capa-valdrak": { nome: "Manto da Última Lanterna", slot: "capa", desenho: "capa-lanterna", t: 2, preco: 355, origem: "Mercado de Valdrak" },
});

const TROFÉUS_GUARDIÕES = [
  ["capa-marulho", "Manto do Marulho", "capa", 1, .11, "O Afogado"],
  ["elmo-rikk", "Viseira do Mineiro Cego", "elmo", 2, .10, "Chefe Rikk"],
  ["peito-astrolabio", "Couraça do Astrolábio Partido", "peito", 2, .09, "Gorum"],
  ["capa-lua-cinza", "Pele da Lua Cinzenta", "capa", 2, .085, "Alfa Cinzento"],
  ["elmo-casulo", "Máscara do Casulo", "elmo", 3, .08, "Astério"],
  ["peito-geleira", "Couraça do Passo Branco", "peito", 3, .075, "Gigante do Passo Branco"],
  ["elmo-voto", "Voto de Varn", "elmo", 3, .07, "Conde Varn"],
  ["peito-premonicao", "Couraça da Premonição Ígnea", "peito", 4, .055, "Senhor das Brasas"],
  ["capa-abissal", "Asa da Vigília Abissal", "capa", 4, .045, "O Primordial Abissal"],
];
for (const [id, nome, slot, t, chance, chefe] of TROFÉUS_GUARDIÕES)
  PECAS[id] = { nome, slot, t, chance, desenho: id, origem: `Fenda · ${chefe}` };
export const TROFÉUS_POR_FENDA = ["juramento", ...TROFÉUS_GUARDIÕES.map(([id]) => id)];

export const CONJUNTOS = {
  cicatriz: { nome: "Cicatriz de Varkel", ataque: 2, defesa: 3 },
  guerreiro: {
    nome: "Estandarte Partido",
    tom: ["#38505f", "#a6c9d5", "#daaf68"],
    ataque: 3,
    defesa: 0,
  },
  assassino: {
    nome: "Véu do Eclipse",
    tom: ["#352641", "#ac87bf", "#c25f9c"],
    ataque: 3,
    defesa: 0,
  },
  guardiao: {
    nome: "Bastião de Bronze",
    tom: ["#4b4238", "#a69373", "#f1bb6e"],
    ataque: 0,
    defesa: 4,
  },
  mago: {
    nome: "Ordem do Prisma",
    tom: ["#292759", "#8276bd", "#98bffe"],
    ataque: 3,
    defesa: 0,
  },
  arqueiro: {
    nome: "Patrulha de Freixo",
    tom: ["#324b39", "#90b28a", "#c99a62"],
    ataque: 2,
    defesa: 1,
  },
  clerigo: {
    nome: "Vigília da Fonte",
    tom: ["#4e4a4a", "#decec0", "#f3d794"],
    ataque: 0,
    defesa: 3,
  },
};

const VESTES = {
  guerreiro: ["Loriga do Estandarte", "Elmo aberto do Estandarte"],
  assassino: ["Casaco do Eclipse", "Máscara do Eclipse"],
  guardiao: ["Couraça do Bastião", "Elmo do Bastião"],
  mago: ["Manto do Prisma", "Capuz do Prisma"],
  arqueiro: ["Gibão de Freixo com aljava", "Capuz de Freixo"],
  clerigo: ["Vestes da Primeira Fonte", "Diadema da Fonte"],
};
for (const [classe, nomes] of Object.entries(VESTES)) {
  for (const [i, slot] of ["peito", "elmo"].entries())
    PECAS[slot + "-" + classe] = {
      nome: nomes[i],
      slot,
      classes: [classe],
      desenho: slot + "-" + classe,
      conjunto: classe,
      t: 1,
      preco: i ? 50 : 65,
      origem: "Armaduras de Veyr",
      historia: "Peça do conjunto " + CONJUNTOS[classe].nome + ".",
    };
}

for (const colecao of Object.values(COLECOES).flat()) {
  const { id, nome, arma, tipo, classe, t, origem, nivel, rank, local, modelos } = colecao;
  const defensivo = classe === "guardiao" || classe === "clerigo";
  CONJUNTOS[id] = {
    nome, ataque: defensivo ? 0 : t + 1, defesa: defensivo ? t + 2 : 0,
  };
  for (const modelo of modelos) {
    const slot = modelo.slice(0, modelo.indexOf("-"));
    const eArma = slot === "arma";
    PECAS[modelo] = {
      nome: eArma ? arma : PARTES_DO_CONJUNTO[slot] + " · " + nome,
      slot, t, classes: [classe], desenho: modelo,
      tipo: eArma ? tipo : undefined,
      conjunto: eArma ? undefined : id,
      historia: eArma ? "Arma da coleção " + nome + "." : "Peça da coleção " + nome + ".",
      origem: t === 1 ? "Mercadores de " + { kaelthor: "Kaelthor", valdrak: "Valdrak", aetheris: "Aetheris" }[local] : origem,
      nivel, rank, local,
      preco: t < 2 ? (eArma ? [45, 175][t] : [20, 80][t]) : undefined,
    };
  }
}

export const AMOSTRAS = {
  guerreiro: "estandarte",
  assassino: "eclipse",
  guardiao: "martelo",
  mago: "prisma",
  arqueiro: "freixo",
  clerigo: "fonte",
};

export const AMOSTRAS_LEGADAS = {
  adaga: "eclipse",
  arco: "freixo",
  cajado: "prisma",
  maça: "martelo",
  machado: "talhador",
  maça: "martelo",
  lança: "vigia",
  montante: "juramento",
};

export const DESENHOS_LEGADOS = { arma: "espada", escudo: "escudo" };
