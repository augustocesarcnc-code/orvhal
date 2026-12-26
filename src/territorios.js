// Coordinate system shared by art, camera, portals and navigation (1200 × 800).
const campo = (arte, setores, centros, obstaculos, luzes, frente = []) => ({
  arte,
  salas: setores,
  obstaculos,
  luzes,
  frente,
  roteiro: centros.map(([nome, x, y]) => ({ nome, x, y, entrada: y + 100 })),
  tesouro: { x: centros[2][1] + 42, y: centros[2][2] + 31 },
  saida: { x: centros[3][1], y: centros[3][2] - 58 },
  entrada: { x: 600, y: 710 },
});

export const CAMPOS = [
  null,
  campo(
    "pantano",
    [
      [407, 546, 753, 755],
      [315, 334, 889, 597],
      [374, 137, 801, 440],
      [238, 369, 373, 482],
    ],
    [
      ["Calçada Submersa", 562, 604],
      ["Dique das Raízes", 407, 434],
      ["Águas do Afogado", 747, 340],
      ["Cisterna Venenosa", 594, 224],
    ],
    [[790, 447, 855, 499]],
    [
      [422, 328],
      [756, 250],
    ],
  ),
  campo(
    "cristais",
    [
      [413, 556, 780, 756],
      [331, 322, 884, 607],
      [351, 130, 829, 426],
      [819, 373, 957, 498],
    ],
    [
      ["Galeria dos Mineiros", 647, 605],
      ["Veio Ressonante", 751, 451],
      ["Câmara das Drusas", 472, 345],
      ["Núcleo de Rikk", 600, 222],
    ],
    [[356, 502, 402, 567]],
    [
      [400, 244],
      [797, 464],
    ],
  ),
  campo(
    "forte",
    [
      [382, 544, 821, 759],
      [304, 311, 895, 601],
      [384, 134, 821, 421],
    ],
    [
      ["Portão da Guarda", 603, 624],
      ["Pátio das Correntes", 446, 482],
      ["Passo dos Estandartes", 716, 333],
      ["Tribunal de Gorum", 593, 221],
    ],
    [[782, 476, 843, 525]],
    [
      [381, 475],
      [846, 330],
    ],
  ),
  campo(
    "floresta",
    [
      [424, 558, 750, 758],
      [320, 352, 888, 612],
      [380, 134, 828, 423],
      [250, 378, 391, 475],
    ],
    [
      ["Trilha dos Ossos", 589, 618],
      ["Bosquete dos Sentinelas", 755, 477],
      ["Clareira dos Uivos", 471, 372],
      ["Covil do Alfa", 612, 222],
    ],
    [[361, 522, 413, 580]],
    [
      [442, 267],
      [749, 535],
    ],
  ),
  campo(
    "ruinas",
    [
      [375, 538, 797, 758],
      [306, 298, 888, 611],
      [368, 132, 825, 398],
      [835, 362, 965, 494],
    ],
    [
      ["Via das Colunas", 605, 616],
      ["Praça do Juramento", 428, 463],
      ["Arquivo Soterrado", 739, 348],
      ["Trono de Astério", 587, 224],
    ],
    [[782, 486, 854, 545]],
    [
      [400, 335],
      [824, 281],
    ],
  ),
  campo(
    "geleira",
    [
      [397, 544, 783, 757],
      [331, 301, 884, 617],
      [370, 132, 809, 397],
    ],
    [
      ["Garganta de Gelo", 615, 622],
      ["Terraço das Agulhas", 721, 486],
      ["Ponte do Granizo", 462, 339],
      ["Coroa do Inverno", 602, 217],
    ],
    [[785, 424, 844, 472]],
    [
      [472, 249],
      [756, 290],
    ],
  ),
  campo(
    "templo",
    [
      [389, 545, 813, 758],
      [320, 313, 884, 613],
      [368, 134, 833, 414],
      [235, 409, 369, 500],
    ],
    [
      ["Nave das Cinzas", 605, 621],
      ["Capela das Sete Velas", 463, 470],
      ["Claustro Rubro", 736, 354],
      ["Altar de Varn", 604, 226],
    ],
    [[795, 471, 854, 536]],
    [
      [404, 371],
      [830, 267],
    ],
  ),
  campo(
    "forja",
    [
      [404, 553, 796, 758],
      [325, 326, 891, 619],
      [374, 133, 822, 424],
    ],
    [
      ["Ponte de Escória", 612, 626],
      ["Fundição Partido-Ferro", 761, 463],
      ["Câmara dos Foles", 484, 350],
      ["Cadinho das Brasas", 608, 215],
    ],
    [[423, 497, 480, 554]],
    [
      [348, 430],
      [827, 410],
    ],
  ),
  campo(
    "abismo",
    [
      [442, 550, 755, 758],
      [339, 314, 858, 616],
      [395, 132, 814, 420],
    ],
    [
      ["Orla do Silêncio", 615, 620],
      ["Memorial Suspenso", 464, 481],
      ["Entre as Sombras", 732, 349],
      ["Horizonte Primordial", 601, 218],
    ],
    [[775, 467, 839, 533]],
    [
      [416, 310],
      [790, 219],
    ],
  ),
];

export const TERRITORIOS = {
  nhal: campo(
    "nhal",
    [
      [411, 500, 785, 763],
      [275, 294, 936, 566],
      [421, 141, 794, 392],
    ],
    [
      ["Entrada", 600, 705],
      ["Pátio", 389, 419],
      ["Arquivo", 833, 377],
      ["Obelisco", 602, 204],
    ],
    [[723, 466, 771, 516]],
    [[477, 290]],
  ),
  ecos: campo(
    "ecos",
    [
      [402, 510, 788, 765],
      [286, 288, 936, 550],
      [438, 142, 784, 380],
    ],
    [
      ["Entrada", 600, 705],
      ["Margem", 367, 429],
      ["Ervas altas", 836, 404],
      ["Marco Norte", 600, 205],
    ],
    [[711, 454, 779, 500]],
    [[492, 288]],
  ),
  vhar: campo(
    "vhar",
    [
      [443, 507, 783, 764],
      [284, 284, 935, 556],
      [423, 142, 775, 401],
    ],
    [
      ["Entrada", 605, 708],
      ["Mirante Nevado", 345, 445],
      ["Filão de Vhar", 834, 362],
      ["Pedra das Avalanches", 604, 210],
    ],
    [[446, 470, 477, 517]],
    [[490, 293]],
  ),
  corrompidas: campo(
    "corrompidas",
    [
      [415, 508, 791, 762],
      [269, 284, 940, 565],
      [418, 138, 790, 399],
    ],
    [
      ["Entrada", 605, 707],
      ["Pomar Morto", 355, 436],
      ["Poço Tóxico", 845, 365],
      ["Raiz da Corrupção", 601, 204],
    ],
    [[767, 458, 790, 509]],
    [[485, 265]],
  ),
  perdido: campo(
    "perdido",
    [
      [432, 508, 788, 761],
      [275, 291, 936, 566],
      [423, 141, 779, 392],
    ],
    [
      ["Entrada", 600, 707],
      ["Degrau do Vazio", 351, 424],
      ["Penhasco dos Fragmentos", 836, 371],
      ["Portão Soterrado", 605, 206],
    ],
    [[728, 469, 780, 519]],
    [[470, 267]],
  ),
  treino: campo(
    "treino",
    [[284, 240, 916, 745]],
    [
      ["Entrada", 600, 705],
      ["Esquiva", 435, 470],
      ["Alvos", 757, 404],
      ["Arena", 600, 320],
    ],
    [],
    [
      [334, 298],
      [865, 313],
    ],
  ),
};

export function campoPorArte(chave) {
  return TERRITORIOS[chave] ?? CAMPOS.find((c) => c?.arte === chave);
}
