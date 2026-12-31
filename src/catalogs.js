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
    "+20 de movimento, 25% de crítico e mais cadência por Agilidade",
    "#d27bff",
    "Mil cortes",
  ],
  mago: [
    "Mago",
    "Magias 60% mais fortes e Energia aumenta o poder arcano",
    "#6fd8ff",
    "Tempestade",
  ],
  guardiao: [
    "Tanque",
    "+30% de vida, +6 de defesa e defesa extra por Vitalidade",
    "#7dffa8",
    "Bastião",
  ],
  arqueiro: [
    "Arqueiro",
    "Agilidade aumenta o dano e a cadência com arco",
    "#64dbc5",
    "Saraivada",
  ],
  clerigo: [
    "Curandeiro",
    "+10% de vida, regeneração e cura fortalecida por Energia",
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
  laminas: ["Lâminas de Veyr", "Cristais de Mana"],
  vigias: ["Vigias da Fenda", "XP"],
  forja: ["Forja Antiga", "desconto na forja"],
  meridiano: ["Meridiano Partido", "acesso ao observatório"],
  veu: ["Véu de Ardósia", "reconhecimento discreto"],
  concordia: ["Concórdia da Última Ponte", "convocações estratégicas"],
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
