const ref = (nome, salas, obstaculos, luzes) => ({
  nome,
  salas,
  obstaculos,
  luzes,
  frente: [],
});

export const REFUGIOS = {
  presidencia: ref(
    "Salão da Presidência",
    [
      [358, 278, 843, 740],
      [320, 325, 890, 590],
    ],
    [[493, 155, 708, 293]],
    [[600, 307, 110, "#e2b87950"]],
  ),
  kaelthor: ref(
    "Kaelthor",
    [
      [458, 220, 747, 766],
      [276, 329, 916, 506],
      [353, 466, 812, 571],
    ],
    [],
    [[383, 420, 85, "#ffa56a60"]],
  ),
  aetheris: ref(
    "Aetheris",
    [
      [431, 174, 769, 774],
      [222, 276, 951, 421],
      [322, 411, 839, 520],
    ],
    [],
    [
      [598, 295, 110, "#a27bff54"],
      [795, 392, 75, "#826fff4f"],
    ],
  ),
  valdrak: ref(
    "Valdrak",
    [
      [451, 207, 749, 773],
      [269, 225, 947, 436],
      [365, 395, 856, 535],
    ],
    [],
    [
      [746, 370, 85, "#ffc67555"],
      [426, 460, 78, "#ed9b6160"],
    ],
  ),
};

export const ILHAS = {
  nharok: {
    ...ref(
      "Ilha de Nharok",
      [
        [503, 171, 692, 773],
        [226, 322, 600, 420],
        [605, 252, 1031, 368],
        [268, 282, 412, 403],
        [837, 211, 1045, 335],
      ],
      [[268, 283, 304, 319]],
      [
        [410, 500, 82, "#79ecc548"],
        [595, 283, 90, "#69a98e60"],
      ],
    ),
    ordem: "Operação Raiz Profunda",
    rank: 1,
    nivel: 8,
    perda: 0.16,
    tema: ["troll", "#698d6b"],
    chefe: ["Kharum, o Colosso das Raízes", "minotaur", "#7da485", 740, 23],
    zonas: [
      ["Ponte das Costelas", 590, 628, 2],
      ["Ruínas das Três Vozes", 903, 282, 3],
      ["Caverna das Marés", 340, 352, 3],
      ["Pátio de Kharum", 604, 181, 1],
    ],
    segredo: ["Cálice das Três Vozes", 408, 372, "peito-nharok"],
    recompensas: ["lamina-nharok", "arco-nharok", "peito-nharok"],
    cristaisMana: 185,
  },
  vortharys: {
    ...ref(
      "Ilha de Vortharys",
      [
        [474, 222, 734, 780],
        [302, 285, 614, 402],
        [685, 290, 927, 376],
        [828, 228, 1005, 355],
        [521, 177, 706, 291],
      ],
      [],
      [
        [434, 450, 83, "#ff6f434f"],
        [599, 271, 130, "#ff84376f"],
      ],
    ),
    ordem: "Operação Coroa de Cinzas",
    rank: 4,
    nivel: 29,
    perda: 0.22,
    tema: ["minotaur", "#ae654c"],
    chefe: ["Vorthar, a Coroa Fendida", "troll", "#dd7444", 1540, 43],
    zonas: [
      ["Estrada das Escórias", 620, 637, 3],
      ["Terraço das Fornalhas", 894, 292, 4],
      ["Caverna de Obsidiana", 363, 324, 4],
      ["Trono da Caldeira", 608, 218, 1],
    ],
    segredo: ["Selo enterrado", 796, 357, "escudo-vortharys"],
    recompensas: [
      "machado-vortharys",
      "cajado-vortharys",
      "escudo-vortharys",
      "elmo-vortharys",
    ],
    cristaisMana: 470,
  },
};

export const CAVERNAS = {
  "caverna-nharok": ref(
    "Caverna das Marés",
    [
      [509, 156, 711, 768],
      [156, 292, 1060, 404],
      [440, 112, 771, 196],
    ],
    [],
    [[551, 369, 112, "#74e7d653"]],
  ),
  "caverna-vortharys": ref(
    "Caverna de Obsidiana",
    [
      [509, 125, 705, 768],
      [243, 260, 972, 417],
      [432, 111, 778, 170],
    ],
    [],
    [[581, 365, 116, "#ff8b394d"]],
  ),
};

const npc = (n, p, setor, x, y, cor, extras = {}) => ({
  n,
  p,
  setor,
  x,
  y,
  roupa: "camisa|" + cor,
  cabelo: "cab2|#d4b98e",
  ang: Math.PI / 2,
  anda: 0,
  golpe: 0,
  dor: 0,
  ...extras,
});

export const NPCS_NOVOS = {
  presidencia: [
    npc(
      "Presidente Odran Veyl",
      "presidente",
      "Convocações da Presidência",
      601,
      326,
      "#403a71",
      {
        rank: 6,
        tom: "#aa7859",
        cabelo: "cab3|#e6e7ef",
        roupa: "@peito-presidente",
        arma: "@espada",
        escudo: null,
      },
    ),
    npc(
      "Capitã Lessa",
      "presidente",
      "Ajudante de operações",
      470,
      509,
      "#4d507e",
      { arma: "@lança" },
    ),
    npc(
      "Tarel",
      "retornoPresidencia",
      "Voltar à Associação",
      602,
      675,
      "#233c65",
    ),
  ],
  kaelthor: [
    npc("Brava Ondren", "loja", "Armas da Legião", 432, 437, "#953b35", {
      categoria: "armas",
      arma: "@machado",
    }),
    npc("Mestre Ivo", "loja", "Armaduras das Escarpas", 730, 396, "#804f36", {
      categoria: "armaduras",
      arma: "@martelo",
    }),
    npc(
      "Comandante Rovem",
      "marco",
      "Memorial das Sentinelas",
      620,
      322,
      "#833a34",
      {
        fala: "As fileiras de Kaelthor guardaram a passagem por treze invernos. As lâminas agora apontam para o mar.",
      },
    ),
    npc("Ressa", "rotaMaritima", "Estrada do Passo", 600, 681, "#664e55"),
  ],
  aetheris: [
    npc("Mirael", "joias", "Ateliê de Relíquias", 440, 461, "#654879", {
      arma: "@prisma",
    }),
    npc("Anvia", "loja", "Cajados e catalisadores", 764, 392, "#53376b", {
      categoria: "armas",
      arma: "@fonte",
    }),
    npc(
      "Observadora Sael",
      "marco",
      "Observatório de Halita",
      635,
      303,
      "#404773",
      {
        fala: "O orrério parou enquanto a maré girava. Procure três marcas nas ruínas de Nharok.",
      },
    ),
    npc("Eloren", "rotaMaritima", "Portal das Estradas", 601, 681, "#453c61"),
  ],
  valdrak: [
    npc(
      "Capitã Yara",
      "embarque",
      "Cais das Convocações",
      828,
      297,
      "#425968",
      { arma: "@adaga" },
    ),
    npc("Bram Sal", "loja", "Mercado das Docas", 417, 353, "#96512d", {
      categoria: "alquimia",
    }),
    npc("Mestre Doran", "bau", "Cofre Portuário", 590, 508, "#475571"),
    npc("Etra", "rotaMaritima", "Caravana de Valdrak", 599, 680, "#725840"),
    npc("Faroleira Noa", "marco", "Farol das Correntes", 678, 301, "#3f5868", {
      fala: "Repare nas luzes: duas são de Valdrak. A terceira nunca acompanhou um navio de volta.",
    }),
  ],
};
