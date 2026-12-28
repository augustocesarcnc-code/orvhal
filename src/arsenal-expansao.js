// Material: sombra, meio-tom, face polida, reflexo, ornamento e tecido.
const aço = ["#252633", "#525b6c", "#909cab", "#e5e7dd", "#e4bc78", "#452a31"];
const latão = ["#31252b", "#795642", "#ad8060", "#ffe0ab", "#f4aa68", "#563548"];
const breu = ["#211c2c", "#474254", "#81728c", "#d8c0da", "#fd869d", "#42263e"];
const jade = ["#182930", "#395b55", "#719574", "#c6ddae", "#a7f6b0", "#204844"];
const vidro = ["#252944", "#465e8f", "#8da6d2", "#e9f6ff", "#87f8ff", "#393361"];
const marfim = ["#39303d", "#796263", "#c9aba2", "#fff1cd", "#ffe090", "#653f50"];
const brasa = ["#2d1c2d", "#633456", "#a74464", "#ffe1a8", "#ff865b", "#642a3e"];
const lua = ["#242338", "#554478", "#9381b1", "#e9d9ff", "#f0baff", "#494061"];
const abismo = ["#161927", "#374663", "#6684a0", "#c6edff", "#70fff6", "#253946"];
const âmbar = ["#332027", "#755453", "#bb8a58", "#fff1bb", "#ffca66", "#62433a"];

// Cada linha define um conjunto, seus cortes e o contorno próprio da arma.
// Cortes: elmo, ombreira, caimento, emblema e perfil das grevas.
// Armas: nome, tipo, contorno em pixels LPC em torno da empunhadura, geometria do miolo.
const projetos = {
  guerreiro: [
    ["Sentinela da Escarpa", aço, [0, 0, 0, 0, 0], "Talhada do Desfiladeiro", "machado", "-3,-27 2,-26 3,-21 13,-28 19,-23 17,-12 10,-8 3,-11 2,11 -3,11", "fio"],
    ["Companhia do Martelo", latão, [1, 2, 2, 1, 2], "Ferro de Demolição", "maça", "-6,-27 -1,-31 7,-30 13,-23 11,-15 4,-13 2,12 -3,12 -3,-14 -10,-19 -10,-24", "rebite"],
    ["Juramento da Ponte", jade, [3, 5, 4, 4, 1], "Pilar da Travessia", "lança", "0,-48 4,-36 10,-34 8,-24 3,-19 2,15 -2,17 -4,-19 -9,-26 -6,-34 -3,-37", "veio"],
    ["Batalhão da Lua Ferida", lua, [4, 3, 3, 2, 3], "Fenda da Lua Ferida", "montante", "5,-45 12,-36 13,-24 5,-10 15,-6 11,-1 3,-2 3,12 -3,14 -5,-2 -13,0 -16,-4 -6,-11 -9,-30 -4,-40", "veio"],
    ["Herdeiro do Coração Ígneo", brasa, [5, 4, 5, 5, 4], "Sol de Cinza", "machado", "-3,-45 4,-41 4,-32 13,-40 25,-38 22,-25 17,-15 8,-12 4,-18 3,15 -4,17 -4,-19 -11,-10 -20,-15 -23,-28 -10,-26 -6,-35", "núcleo"],
  ],
  assassino: [
    ["Vigia dos Telhados", breu, [2, 1, 1, 3, 1], "Ponta de Ardósia", "adaga", "6,-23 9,-16 5,-7 9,-4 7,-1 2,-1 2,7 -3,9 -4,-1 -8,0 -7,-4 -2,-6 0,-16", "fio"],
    ["Dente de Cobre", latão, [6, 3, 3, 2, 0], "Anzol da Viela", "adaga", "-12,-21 -4,-24 6,-20 11,-14 9,-7 4,-4 8,0 4,3 2,2 2,9 -3,10 -4,0 -8,-1 -8,-4 1,-7 3,-12 -1,-17", "rebite"],
    ["Ordem da Máscara Cega", marfim, [7, 0, 4, 1, 2], "Silêncio de Osso", "adaga", "1,-29 6,-23 7,-15 11,-13 6,-6 10,-3 4,1 3,10 -3,10 -4,0 -11,-4 -6,-7 -7,-16 -3,-19", "veio"],
    ["Lua sob o Véu", lua, [3, 6, 2, 4, 3], "Quarto sem Estrelas", "adaga", "15,-31 17,-22 14,-14 8,-8 14,-6 8,0 3,-1 3,9 -1,12 -5,7 -4,-1 -10,-3 -8,-8 1,-10 6,-18 7,-25", "núcleo"],
    ["Testemunha do Vazio", abismo, [4, 5, 5, 5, 4], "Último Fôlego", "adaga", "-9,-33 4,-27 12,-19 11,-13 16,-9 5,-5 11,-1 5,4 4,12 -4,13 -4,2 -14,-1 -8,-6 -13,-14 -2,-11 2,-17 -6,-24", "vazio"],
  ],
  guardiao: [
    ["Porteiro da Muralha", aço, [1, 2, 0, 1, 2], "Malho de Guarnição", "maça", "-11,-25 9,-25 13,-21 13,-13 4,-10 2,13 -3,13 -4,-10 -12,-13 -15,-20", "rebite"],
    ["Guarda da Cisterna", jade, [0, 0, 2, 0, 0], "Pescoço da Eclusa", "machado", "0,-32 4,-27 6,-20 17,-23 19,-13 12,-8 4,-8 3,11 -3,15 -4,-8 -14,-10 -16,-15 -14,-24 -5,-20", "fio"],
    ["Muralha do Leão Branco", marfim, [5, 4, 3, 2, 3], "Cetro da Muralha", "maça", "-11,-32 -3,-30 0,-38 6,-33 14,-35 12,-21 8,-14 3,-12 3,14 -4,16 -4,-13 -12,-16 -15,-24", "núcleo"],
    ["Monólito de Nharok", abismo, [7, 5, 4, 4, 4], "Rocha que Respira", "maça", "-6,-37 1,-40 5,-34 14,-34 19,-27 14,-18 7,-18 4,-13 3,15 -3,16 -5,-13 -10,-19 -18,-23 -14,-33", "vazio"],
    ["Trono de Basalto", brasa, [6, 6, 5, 5, 1], "Pêndulo das Caldeiras", "machado", "-2,-43 4,-40 5,-30 20,-40 25,-35 27,-27 22,-12 10,-6 4,-13 4,18 -4,16 -5,-13 -12,-8 -23,-18 -23,-31 -15,-37 -5,-29", "veio"],
  ],
  mago: [
    ["Cartógrafo Astral", vidro, [2, 1, 4, 0, 0], "Vara de Mercúrio", "cajado", "-6,-34 1,-39 8,-31 5,-23 2,-19 2,16 -3,17 -4,-22 -8,-27", "núcleo"],
    ["Colégio das Lentes", latão, [3, 2, 0, 4, 1], "Lente de Fresnel", "cajado", "-8,-35 2,-39 12,-33 12,-24 6,-17 2,-15 2,17 -3,18 -4,-16 -13,-24 -13,-30", "vazio"],
    ["Observatório Lunar", lua, [5, 3, 2, 2, 2], "Horizonte Lunar", "cajado", "0,-48 3,-34 10,-42 16,-34 14,-24 5,-18 3,17 -2,20 -4,-17 -13,-21 -16,-32 -10,-41 -5,-33", "núcleo"],
    ["Voz das Marés", jade, [4, 5, 3, 5, 3], "Nautilus de Éter", "cajado", "-14,-39 -1,-45 11,-41 17,-31 13,-21 5,-16 3,-11 2,21 -3,20 -5,-14 -12,-19 -19,-27", "espiral"],
    ["Meridiano de Vortharys", brasa, [7, 4, 5, 1, 4], "Eixo do Céu Partido", "cajado", "-17,-44 -7,-38 -4,-46 0,-53 6,-45 8,-38 18,-47 22,-39 18,-30 7,-20 4,-13 3,21 -3,23 -5,-14 -10,-22 -20,-31", "vazio"],
  ],
  arqueiro: [
    ["Rastreador de Espinheiro", jade, [2, 1, 1, 3, 0], "Espinheiro Curvo", "arco", "-12,-24 -3,-20 3,-11 3,-5 1,0 3,7 0,15 -8,24 -15,25 -8,19 -5,12 -4,6 -4,-5 -6,-13", "fio"],
    ["Linha de Vento", aço, [0, 3, 2, 0, 2], "Arco de Falcoaria", "arco", "-14,-28 -7,-30 3,-20 6,-14 3,-6 2,2 5,9 2,16 -7,26 -16,29 -10,22 -6,13 -4,6 -4,-4 -2,-11 -6,-21", "rebite"],
    ["Arauto do Mangue", latão, [6, 5, 3, 2, 1], "Galho das Águas Fundas", "arco", "-20,-34 -11,-30 -7,-23 2,-23 6,-16 2,-11 4,-7 1,0 4,9 -1,18 -7,19 -10,27 -18,33 -14,24 -13,17 -7,11 -5,4 -5,-7 -3,-13 -9,-19 -12,-26", "veio"],
    ["Olhos da Serração", abismo, [7, 6, 0, 4, 3], "Abertura da Névoa", "arco", "-21,-37 -12,-38 -2,-30 7,-20 8,-12 4,-4 2,4 6,13 4,21 -5,31 -18,34 -15,27 -8,23 -3,15 -6,6 -5,-6 -1,-14 -6,-22 -13,-28", "núcleo"],
    ["Asa do Primeiro Dragão", âmbar, [5, 4, 5, 5, 4], "Ossatura do Alvorecer", "arco", "-24,-43 -12,-40 -9,-33 0,-35 9,-27 12,-17 5,-9 3,-1 5,8 10,15 6,23 -2,29 -10,28 -16,38 -24,42 -18,30 -15,21 -8,21 -3,13 -6,5 -6,-8 -1,-17 -5,-24 -13,-24 -17,-33", "vazio"],
  ],
  clerigo: [
    ["Ofício das Lanternas", marfim, [0, 1, 4, 0, 0], "Lanterna dos Enfermos", "cajado", "-2,-35 3,-39 8,-33 9,-25 5,-19 1,15 -4,17 -4,-21 -9,-25 -8,-32", "núcleo"],
    ["Peregrino do Sal", abismo, [2, 0, 1, 3, 1], "Báculo do Peregrino", "cajado", "-10,-38 -2,-41 8,-37 12,-30 10,-23 2,-19 -3,-23 -1,-27 4,-26 6,-30 1,-34 -5,-34 -6,-28 -3,-10 -2,18 -6,19 -7,-11 -12,-30", "fio"],
    ["Conclave da Aurora", âmbar, [5, 2, 2, 2, 2], "Custódia da Primeira Luz", "cajado", "0,-47 5,-38 12,-40 11,-33 18,-28 11,-24 10,-17 3,-14 2,19 -3,20 -4,-15 -12,-18 -11,-24 -18,-29 -11,-33 -11,-40 -5,-38", "vazio"],
    ["Custódios da Última Fonte", vidro, [3, 5, 3, 4, 3], "Taça da Água Eterna", "cajado", "-17,-43 -10,-38 0,-40 10,-38 17,-43 14,-30 9,-23 4,-21 3,-12 3,17 -3,20 -5,-13 -5,-20 -12,-26", "veio"],
    ["Altar da Segunda Manhã", jade, [4, 6, 5, 5, 4], "Coroa do Recomeço", "cajado", "-19,-41 -11,-32 -10,-44 -5,-39 0,-51 5,-39 10,-44 11,-32 19,-41 17,-24 7,-19 4,-14 3,21 -3,23 -5,-15 -10,-19 -17,-24", "espiral"],
  ],
};

const contrafaces = {
  guerreiro: ["Aço da Segunda Voz", aço, [1,1,5,1,2], "Montante do Juramento Mudo", "montante", "0,-39 4,-32 5,-12 10,-8 8,-5 3,-4 2,11 -3,12 -3,-4 -9,-6 -8,-9 -5,-12 -5,-31", "fio"],
  assassino: ["Limiar sem Pegadas", breu, [0,3,3,3,0], "Talho do Vidro Cego", "adaga", "10,-26 11,-20 7,-15 4,-6 10,-4 7,-1 3,-2 2,10 -3,11 -3,0 -8,2 -10,-2 -4,-5 -1,-13 4,-22", "veio"],
  guardiao: ["Bastião da Contraface", latão, [7,2,1,5,3], "Prumo das Muralhas", "maça", "0,-34 5,-30 10,-29 14,-24 11,-18 5,-15 3,-11 2,13 -3,14 -4,-12 -10,-17 -12,-22 -9,-28 -4,-29", "rebite"],
  mago: ["Observância de Mercúrio", vidro, [0,1,1,0,1], "Agulha dos Dois Céus", "cajado", "0,-46 5,-38 13,-35 13,-27 9,-20 4,-19 3,-12 3,17 -2,19 -3,-12 -7,-20 -4,-28 -3,-36", "vazio"],
  arqueiro: ["Serrilha de Vidro Verde", jade, [5,1,0,2,2], "Costela do Meridiano", "arco", "-17,-34 -9,-29 -3,-23 5,-18 6,-11 3,0 6,11 3,22 -4,25 -10,33 -18,32 -12,23 -7,17 -4,9 -3,-3 -2,-12 -5,-18 -12,-24", "veio"],
  clerigo: ["Ordem da Luz Velada", marfim, [2,0,5,4,4], "Lâmpada da Hora Vazia", "cajado", "-10,-37 -4,-39 0,-35 6,-40 12,-36 11,-27 5,-23 3,-14 2,18 -3,18 -3,-15 -9,-24 -12,-30", "núcleo"],
};

export const PARTES_DO_CONJUNTO = {
  elmo: "Elmo", peito: "Couraça", pernas: "Perneiras",
  luvas: "Manoplas", botas: "Botas", capa: "Capa",
};
const ORIGENS = [
  "Mercadores de Veyr", "Mercadores regionais", "Chefes de Fendas de rank C ou superior",
  "Chefes de Fendas S ou superiores e expedição de Nharok", "Chefe de Vortharys",
];
const cidades = {
  guerreiro: "kaelthor", assassino: "valdrak", guardiao: "kaelthor",
  mago: "aetheris", arqueiro: "valdrak", clerigo: "aetheris",
};

export const COLECOES = Object.fromEntries(Object.entries(projetos).map(([classe, linhas]) => [
  classe,
  [...linhas, contrafaces[classe]].map(([nome, metal, corte, arma, tipo, contorno, miolo], indice) => {
    const contraface = indice === linhas.length;
    const t = contraface ? 3 : indice;
    const id = `${classe}-${contraface ? "contraface" : t + 1}`;
    return {
      id, nome, arma, tipo, metal, corte, miolo, classe, t, contraface,
      origem: contraface ? "Câmara da Contraface · profundidade III" : ORIGENS[t],
      pontos: contorno.split(" ").map((ponto) => ponto.split(",").map(Number)),
      nivel: contraface ? 24 : [1, 5, 10, 19, 29][t],
      rank: contraface ? 2 : [0, 0, 2, 4, 4][t],
      local: t === 0 ? "cidade" : cidades[classe],
      modelos: Object.keys(PARTES_DO_CONJUNTO).concat("arma").map((slot) => `${slot}-${id}`),
    };
  }),
]));
// Equipamentos procedurais de saques antigos mantêm os IDs e atributos salvos.
const avulsos = [
  [aço, [0,1,0,0,0]], [latão, [1,0,2,1,2]], [âmbar, [3,2,3,2,1]],
  [lua, [6,3,4,4,3]], [abismo, [7,5,5,5,4]],
];
export const desenhoAvulso = (slot, t) => {
  if (!avulsos[t] || !Object.hasOwn(PARTES_DO_CONJUNTO, slot) || slot === "elmo" && t === 1) return;
  return `${slot}-avulso-${t}`;
};
const avulsosPorPeca = avulsos.flatMap(([metal, corte], t) =>
  Object.keys(PARTES_DO_CONJUNTO).flatMap((slot) => {
    const desenho = desenhoAvulso(slot, t);
    return desenho ? [[desenho, { metal, corte, t }]] : [];
  })
);
export const COLECAO_POR_PECA = Object.fromEntries([
  ...Object.values(COLECOES).flat().flatMap((colecao) =>
    colecao.modelos.map((modelo) => [modelo, colecao])
  ),
  ...avulsosPorPeca,
]);

export function selecionarSaqueArsenal(classe, rank, ilha, aleatorio = Math.random) {
  const rolagem = aleatorio();
  let tier;
  if (ilha === "vortharys") tier = rolagem < 0.08 ? 4 : null;
  else if (ilha === "nharok") tier = rolagem < 0.35 ? 3 : null;
  else if (rank >= 5 && rolagem < 0.12) tier = 3;
  else if (rank >= 2 && rolagem < 0.24) tier = 2;
  const colecao = COLECOES[classe]?.[tier];
  return colecao ? colecao.modelos[Math.floor(aleatorio() * colecao.modelos.length)] : null;
}
