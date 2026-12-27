const SLOTS = {
    arma: ["Espada", "ataque", 6],
    elmo: ["Elmo", "defesa", 2],
    peito: ["Peitoral", "defesa", 4],
    botas: ["Botas", "velocidade", 9],
    pernas: ["Perneiras", "defesa", 3],
    anel: ["Anel", "ataque", 3],
    amuleto: ["Amuleto", "vida", 20],
    escudo: ["Escudo", "defesa", 3],
    capa: ["Capa", "velocidade", 6],
    luvas: ["Luvas", "ataque", 3],
    cinto: ["Cinto", "vida", 18],
    brinco: ["Brinco", "defesa", 2],
  },
  MAT = ["de ferro", "de aço", "de ouro", "mítico", "celestial"];

const CLASSES = {
  guerreiro: ["Guerreiro", "+20% de ataque", "#ffb060", "Terremoto"],
  assassino: [
    "Assassino",
    "+20 de velocidade e golpes críticos",
    "#d27bff",
    "Mil cortes",
  ],
  mago: ["Mago", "habilidades 60% mais fortes", "#6fd8ff", "Tempestade"],
  guardiao: ["Tanque", "+30% de vida e +6 de defesa", "#7dffa8", "Bastião"],
  arqueiro: [
    "Arqueiro",
    "Disparo à distância e precisão",
    "#64dbc5",
    "Saraivada",
  ],
  clerigo: [
    "Curandeiro",
    "regenera vida e +10% de vida",
    "#fff2a8",
    "Julgamento",
  ],
};

const CAB = ["cabelo", "cab0", "cab1", "cab2", "cab3"],
  CORES = [
    null,
    "#3a3238",
    "#8a5a30",
    "#ffd86a",
    "#e8e8f0",
    "#ff5a6a",
    "#6aa8ff",
    "#8cff9a",
  ],
  PELES = [null, "#e0b090", "#b07850", "#7a4c34"];

const GUILDAS = {
  laminas: ["Lâminas de Veyr", "ouro"],
  vigias: ["Vigias da Fenda", "XP"],
  forja: ["Forja Antiga", "desconto na forja"],
};

const GEMAS = {
  rubi: ["Rubi", "+4% de ataque", "#ff4d6d"],
  safira: ["Safira", "+5% de defesa", "#4da6ff"],
  esmeralda: ["Esmeralda", "+4% de vida", "#4dffa0"],
  topazio: ["Topázio", "+3% de velocidade", "#ffc93c"],
};

const EXPS = [
  ["Patrulha na estrada", 1, 15, 20],
  ["Minas antigas", 5, 60, 80],
  ["Ruínas do norte", 15, 180, 220],
  ["Porto afundado", 30, 350, 450],
  ["Montanha de ferro", 60, 700, 900],
  ["Fronteira do vazio", 120, 1400, 2000],
];

export { SLOTS, MAT, CLASSES, CAB, CORES, PELES, GUILDAS, GEMAS, EXPS };

export const ARMAS = {
  machado: {
    nome: "Machado",
    classes: ["guerreiro", "guardiao"],
    detalhe: "Corte pesado.",
  },
  lança: {
    nome: "Lança",
    classes: ["guerreiro"],
    detalhe: "Estocada de longo alcance.",
  },
  montante: {
    nome: "Montante",
    classes: ["guerreiro", "guardiao"],
    detalhe: "Corte em arco largo.",
  },
  adaga: {
    nome: "Adaga",
    classes: ["assassino"],
    detalhe: "Precisão e combate próximo.",
  },
  arco: {
    nome: "Arco",
    classes: ["arqueiro"],
    detalhe: "Ataques à distância e mobilidade.",
  },
  cajado: {
    nome: "Cajado",
    classes: ["mago", "clerigo"],
    detalhe: "Canalização mágica e suporte.",
  },
  maça: {
    nome: "Maça",
    classes: ["guardiao", "guerreiro"],
    detalhe: "Frente de combate e controle.",
  },
};
