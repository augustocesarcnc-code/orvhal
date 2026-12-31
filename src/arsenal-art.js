import { arteVeyr, imagemVeyr } from "./colecao-veyr.js";
import { ARCOS_LEGADOS, ARMAS_LEGADAS, VESTES_LEGADAS, MEMBROS_LEGADOS, pintarArmaLegada, pintarMembroLegado, pintarVesteLegada } from "./arsenal-legado.js";
import { PILOTOS_LPC, RESOLUCAO_REFINO, armaRefino, vestirRefino, membrosRefino } from "./arsenal-refino.js";
import { COLECAO_POR_PECA, desenhoAvulso } from "./arsenal-expansao.js";
import { vestirColecao, vestirMembros, forjarArma, proporcaoForja, recorteMembroLPC } from "./arsenal-sprites.js";
import {
  PECAS,
  CONJUNTOS,
  AMOSTRAS_LEGADAS,
  DESENHOS_LEGADOS,
} from "./arsenal.js";

const tintaMetal = ["#18242d", "#547286", "#bbdbe1", "#f2ce80"];
const tintaArcana = ["#221d3f", "#665386", "#c3b3ff", "#b4f4ff"];
const tintaSolar = ["#3c2b22", "#92683d", "#f4daa3", "#fff8c6"];
const forma = (x, pontos, cor) => {
  x.fillStyle = cor;
  x.beginPath();
  pontos.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
  x.closePath();
  x.fill();
};
const caixa = (x, a, b, w, h, cor) => {
  x.fillStyle = cor;
  x.fillRect(a, b, w, h);
};
const linha = (x, pontos, cor, largura = 1) => {
  x.strokeStyle = cor;
  x.lineWidth = largura;
  x.beginPath();
  pontos.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
  x.stroke();
};

const PERFIS = {
  "vinco-rubro": [[0,-31],[5,-22],[6,-16],[2,-11],[1,13],[-2,13],[-2,-11],[-7,-16],[-4,-22]],
  voz: [[-1,-38],[9,-28],[5,-25],[11,-20],[7,-15],[9,-9],[4,-5],[13,-4],[8,1],[3,2],[3,12],[-3,12],[-3,2],[-9,2],[-11,-4],[-3,-7],[-7,-13],[-4,-18],[-8,-25]],
  mandibula: [[-2,-33],[4,-31],[5,-18],[10,-29],[18,-26],[20,-16],[13,-7],[7,-3],[3,-12],[3,13],[-3,13],[-3,-11],[-12,-4],[-18,-12],[-16,-25],[-10,-22],[-7,-12]],
  caldeira: [[0,-40],[11,-36],[10,-29],[5,-25],[10,-19],[3,-12],[2,17],[-3,17],[-3,-13],[-10,-19],[-5,-25],[-11,-29],[-10,-37]],
  escarpa: [[-4,-28],[1,-30],[3,-18],[8,-26],[17,-22],[15,-12],[9,-8],[4,-10],[2,13],[-2,13],[-3,-12],[-10,-9],[-12,-15],[-8,-23]],
  ferrao: [[-9,-23],[-2,-22],[7,-17],[10,-12],[10,-7],[4,-4],[8,0],[3,3],[2,9],[-2,9],[-2,2],[-7,2],[-7,-1],[-2,-4],[3,-9],[-1,-14]],
  halita: [[0,-37],[8,-32],[13,-22],[9,-14],[4,-15],[3,16],[-2,16],[-3,-15],[-10,-13],[-13,-22],[-9,-29]],
  egide: [[-12,-13],[-5,-17],[0,-20],[6,-17],[13,-13],[14,-1],[11,10],[1,20],[-9,13],[-13,5]],

  espada: [
    [0, -28],
    [5, -22],
    [4, -12],
    [3, -5],
    [8, -5],
    [6, -2],
    [6, 1],
    [2, 1],
    [2, 8],
    [-2, 8],
    [-2, 1],
    [-6, 1],
    [-6, -2],
    [-8, -5],
    [-3, -6],
    [-4, -13],
    [-5, -22],
  ],
  montante: [
    [0, -32],
    [6, -24],
    [5, -5],
    [10, -7],
    [10, -3],
    [3, 0],
    [3, 11],
    [-3, 11],
    [-3, 0],
    [-10, -3],
    [-10, -7],
    [-5, -5],
    [-6, -24],
  ],
  machado: [
    [-2, -23],
    [2, -23],
    [3, -18],
    [10, -27],
    [16, -23],
    [17, -16],
    [15, -10],
    [10, -6],
    [6, -8],
    [3, -9],
    [2, 11],
    [-2, 11],
    [-2, -10],
    [-8, -8],
    [-8, -18],
  ],
  lança: [
    [0, -33],
    [5, -24],
    [3, -17],
    [5, -15],
    [2, -12],
    [2, 14],
    [-2, 14],
    [-2, -12],
    [-5, -15],
    [-3, -17],
    [-5, -24],
  ],
  adaga: [
    [-4, -17],
    [3, -14],
    [5, -9],
    [3, -3],
    [5, -2],
    [3, 1],
    [1, 1],
    [1, 7],
    [-2, 7],
    [-2, 1],
    [-6, -1],
    [-3, -4],
    [-2, -9],
  ],
  martelo: [
    [-8, -23],
    [7, -23],
    [11, -19],
    [11, -10],
    [7, -7],
    [2, -7],
    [2, 10],
    [-3, 10],
    [-3, -7],
    [-8, -7],
    [-11, -11],
    [-11, -20],
  ],
  âncora: [
    [-4, -27],
    [3, -27],
    [8, -22],
    [13, -24],
    [14, -14],
    [9, -6],
    [4, -8],
    [2, 12],
    [-3, 12],
    [-4, -8],
    [-10, -6],
    [-15, -13],
    [-12, -24],
    [-7, -21],
  ],
  prisma: [
    [0, -29],
    [8, -19],
    [5, -12],
    [2, -10],
    [2, 15],
    [-2, 15],
    [-2, -10],
    [-6, -12],
    [-8, -19],
  ],
  fratura: [
    [-5, -27],
    [8, -25],
    [5, -21],
    [10, -15],
    [4, -12],
    [2, -8],
    [2, 16],
    [-2, 16],
    [-2, -8],
    [-8, -11],
    [-10, -19],
  ],
  fonte: [
    [0, -29],
    [3, -24],
    [8, -24],
    [5, -18],
    [8, -13],
    [2, -11],
    [2, 15],
    [-2, 15],
    [-2, -11],
    [-8, -13],
    [-5, -18],
    [-8, -24],
    [-3, -24],
  ],
  farol: [
    [-5, -27],
    [5, -27],
    [8, -20],
    [7, -13],
    [3, -8],
    [2, 16],
    [-2, 16],
    [-3, -8],
    [-7, -13],
    [-8, -20],
  ],
  escudo: [
    [0, -15],
    [10, -12],
    [11, 0],
    [8, 9],
    [0, 16],
    [-8, 9],
    [-11, 0],
    [-10, -12],
  ],
};
const escudoArte = (id) => id === "escudo" || id === "egide";
const arcoArte = (id) => id === "arco" || id === "silvestre" || id === "raizes" || COLECAO_POR_PECA[id]?.tipo === "arco" || arteVeyr(id)?.tipo === "arco";
const PALETAS_RARAS = {
  "vinco-rubro": ["#261922", "#704653", "#f7b8ad", "#ff7474"],
  voz: ["#203638", "#4f9082", "#aff2c9", "#dbbd71"],
  mandibula: ["#241619", "#7b3637", "#ffc08c", "#ff5834"],
  caldeira: ["#261926", "#5b3d78", "#ffc0bc", "#ff7b40"],
  escarpa: ["#21343e", "#466473", "#c0eafb", "#edbe88"],
  ferrao: ["#371d28", "#855268", "#ffcf9a", "#ffc063"],
  halita: ["#292047", "#6766b5", "#c9e9fd", "#e6c179"],
  egide: ["#211d31", "#554861", "#ffb98a", "#ee7547"],
};
const paleta = (id) => PALETAS_RARAS[id] ?? (
  ["prisma", "fratura", "adaga"].includes(id)
    ? tintaArcana
    : ["fonte", "farol", "montante", "âncora"].includes(id)
      ? tintaSolar
      : tintaMetal);

export function arma(x, id, puxada = 0) {
  const arte = arteVeyr(id);
  if (arte?.arma) {
    const { imagem } = imagemVeyr(id);
    if (imagem.naturalWidth) x.drawImage(imagem, -16, -arte.punho, 32, 56);
    return;
  }
  const colecao = COLECAO_POR_PECA[id];
  if (pintarArmaLegada(x, id, puxada)) return;
  if (colecao?.pontos) return forjarArma(x, colecao, puxada);
  if (arcoArte(id)) {
    const galho = id !== "arco";
    const pontos = galho
      ? [
          [-8, -24],
          [1, -19],
          [7, -10],
          [4, -1],
          [7, 9],
          [1, 19],
          [-8, 24],
        ]
      : [
          [-6, -22],
          [1, -23],
          [7, -14],
          [9, -5],
          [9, 5],
          [7, 14],
          [1, 23],
          [-6, 22],
        ];
    if (id === "raizes") {
      linha(x, [[-7,-27],[8,-19],[13,-10],[4,0],[13,11],[7,20],[-9,27]], "#25443f", 4);
      linha(x, [[-2,-21],[10,-15],[14,-15],[8,-8]], "#e6dd7b", 1.3);
      linha(x, [[-2,21],[9,15],[14,13],[10,6]], "#b7ffce", 1.3);
      for (const [a,b] of [[9,-16],[12,-8],[9,16]]) {
        forma(x, [[a-3,b],[a+3,b-5],[a+4,b+2],[a,b+5]], "#79d4b1");
      }
    }
    linha(x, pontos, "#1d1a19", 5);
    linha(x, pontos, galho ? "#6f9c80" : "#ad754b", 3);
    linha(x, pontos, "#e1c496");
    for (const [px, py] of pontos.slice(1, -1)) {
      caixa(x, px - 1, py, 2, 2, "#493326");
      caixa(x, px - 1, py, 1, 1, "#f6db9f");
    }
    linha(x, [pontos[0], [-7 - puxada * 8, 0], pontos.at(-1)], "#efe0c2");
    caixa(x, galho ? 2 : 6, -3, 5, 6, "#492e26");
    if (puxada) {
      linha(
        x,
        [
          [-6 - puxada * 8, 0],
          [17, 0],
        ],
        "#d9eff4",
      );
      forma(
        x,
        [
          [17, -2],
          [22, 0],
          [17, 2],
        ],
        "#b9e2ea",
      );
    }
    return;
  }
  const pts = PERFIS[id] ?? PERFIS.espada;
  const [escuro, corpo, reflexo, metal] = paleta(id);
  x.strokeStyle = "#0c101a";
  x.lineWidth = 1.9;
  forma(x, pts, corpo);
  x.stroke();
  x.save();
  x.clip();
  const h = Math.min(...pts.map((p) => p[1]));
  forma(
    x,
    [
      [-22, h],
      [-2, h],
      [-1, 18],
      [-22, 18],
    ],
    escuro,
  );
  forma(
    x,
    [
      [-1, h],
      [18, h],
      [1, -4],
      [-1, -7],
    ],
    reflexo,
  );
  for (let i = 2; i < 11; i += 3)
    linha(
      x,
      [
        [-4, i],
        [4, i - 1],
      ],
      metal,
      1.1,
    );
  if (id === "machado" || id === "martelo" || id === "âncora") {
    linha(
      x,
      [
        [-11, -18],
        [-4, -12],
        [5, -12],
        [11, -18],
      ],
      metal,
      2,
    );
    caixa(x, -2, -18, 5, 4, escuro);
    caixa(x, -1, -17, 2, 2, reflexo);
  } else if (
    ["prisma", "fratura", "fonte", "farol", "escudo", "montante"].includes(id)
  ) {
    const y = id === "escudo" ? 0 : -18;
    forma(
      x,
      [
        [0, y - 6],
        [4, y],
        [0, y + 6],
        [-4, y],
      ],
      escuro,
    );
    forma(
      x,
      [
        [0, y - 4],
        [2, y],
        [0, y + 3],
        [-2, y],
      ],
      metal,
    );
    caixa(x, -1, y - 2, 1, 3, "#fff4dc");
  } else
    linha(
      x,
      [
        [0, h + 4],
        [0, -6],
      ],
      metal,
    );
  if (PALETAS_RARAS[id]) {
    linha(x, [[-13,-21],[-5,-12],[0,-17],[6,-10],[15,-23]], metal, 1.05);
    linha(x, [[-6,6],[0,2],[7,6]], metal, 1);
    for (const y of [-25,-19,-10,4]) caixa(x, -1.5, y, 3, 1.3, reflexo);
    if (id === "caldeira" || id === "halita")
      forma(x, [[0,-35],[5,-26],[0,-17],[-5,-26]], reflexo);
    if (id === "egide")
      linha(x, [[-8,-9],[-3,-5],[1,-10],[6,-4],[2,7],[0,12]], reflexo, 1.8);
  }
  x.restore();
}

const CORPETES = {
  guerreiro: [
    [-12, -9],
    [-8, -12],
    [-2, -8],
    [4, -9],
    [9, -12],
    [13, -8],
    [10, -1],
    [7, -2],
    [7, 7],
    [4, 11],
    [-7, 9],
    [-7, -3],
    [-11, -1],
  ],
  assassino: [
    [-9, -11],
    [-4, -12],
    [1, -7],
    [7, -11],
    [11, -6],
    [6, -1],
    [5, 8],
    [-1, 12],
    [-8, 8],
    [-5, -2],
  ],
  guardiao: [
    [-15, -11],
    [-10, -13],
    [-4, -9],
    [4, -9],
    [9, -13],
    [15, -10],
    [14, 0],
    [9, 2],
    [8, 9],
    [0, 12],
    [-8, 9],
    [-9, 2],
    [-14, 0],
  ],
  mago: [
    [-12, -11],
    [-6, -11],
    [0, -7],
    [5, -11],
    [12, -11],
    [15, 1],
    [8, 1],
    [6, 4],
    [9, 15],
    [-8, 15],
    [-6, 4],
    [-9, 1],
    [-15, 1],
  ],
  arqueiro: [
    [-9, -11],
    [-4, -9],
    [6, -11],
    [10, -7],
    [9, -2],
    [6, -2],
    [6, 10],
    [-7, 10],
    [-7, -1],
    [-10, -4],
  ],
  clerigo: [
    [-13, -10],
    [-7, -13],
    [-2, -9],
    [2, -9],
    [7, -13],
    [13, -10],
    [11, 4],
    [7, 2],
    [9, 14],
    [0, 11],
    [-9, 14],
    [-7, 2],
    [-11, 4],
  ],
};
const ELMOS = {
  guerreiro: [
    [-9, 0],
    [-10, -7],
    [-6, -12],
    [5, -12],
    [10, -7],
    [9, 2],
    [5, 3],
    [5, -1],
    [-5, -1],
    [-5, 3],
  ],
  assassino: [
    [-10, 3],
    [-11, -5],
    [-7, -11],
    [0, -15],
    [7, -11],
    [11, -5],
    [10, 3],
    [4, 8],
    [-5, 7],
  ],
  guardiao: [
    [-10, -8],
    [-6, -12],
    [-2, -11],
    [0, -17],
    [3, -11],
    [6, -12],
    [10, -8],
    [10, 1],
    [5, 6],
    [-5, 6],
    [-10, 1],
  ],
  mago: [
    [-10, 3],
    [-13, -1],
    [-8, -5],
    [-7, -10],
    [-1, -17],
    [7, -9],
    [9, -4],
    [13, -1],
    [9, 3],
  ],
  arqueiro: [
    [-9, 4],
    [-11, -3],
    [-9, -10],
    [-3, -13],
    [8, -10],
    [11, -4],
    [9, 4],
    [6, 1],
    [-6, 1],
  ],
  clerigo: [
    [-10, -3],
    [-10, -7],
    [-5, -5],
    [-2, -8],
    [0, -12],
    [2, -8],
    [5, -5],
    [10, -7],
    [10, -3],
    [6, 0],
    [-6, 0],
  ],
};

function vestirCicatriz(x, slot, direcao) {
  const contorno = "#15131c";
  const aco = "#513744";
  const chapa = "#86575a";
  const fio = "#d09981";
  if (slot === "elmo") {
    forma(x, [[-9,4],[-9,-5],[-6,-10],[2,-11],[7,-8],[9,-3],[8,5],[4,8],[-4,8]], contorno);
    forma(x, [[-8,3],[-8,-4],[-5,-9],[1,-10],[6,-7],[8,-2],[7,4],[3,7],[-3,7]], aco);
    forma(x, [[-7,-4],[-4,-8],[1,-9],[5,-6],[3,-4],[-3,-3],[-6,2]], chapa);
    linha(x, [[-7,-3],[-4,-8],[1,-9],[5,-6]], fio, .85);
    if (direcao === 0) {
      linha(x, [[2,-8],[2,-4],[0,6]], fio, .7);
      return;
    }
    forma(x, [[-7,-1],[-3,-3],[3,-3],[7,-1],[5,2],[2,4],[0,3],[-3,4],[-6,2]], contorno);
    linha(x, [[-6,-1],[-3,-2],[4,-2],[7,0]], fio, .9);
    for (const px of [-5,5]) caixa(x, px, 3, 1, 1, fio);
    return;
  }
  forma(x, [[-12,-8],[-7,-11],[-3,-8],[3,-8],[6,-11],[12,-8],[10,-1],[7,2],[7,9],[-7,9],[-7,2],[-10,-1]], contorno);
  forma(x, [[-10,-7],[-7,-9],[-3,-6],[3,-6],[6,-9],[10,-7],[8,-1],[6,1],[6,8],[-6,8],[-6,1],[-9,-2]], aco);
  linha(x, [[-10,-7],[-7,-9],[-4,-6]], fio, .95);
  linha(x, [[5,-7],[7,-9],[10,-7]], chapa, 1.2);
  for (const y of [-4,0,4]) {
    forma(x, [[-6,y],[-1,y+2],[5,y-1],[5,y+2],[-1,y+5],[-6,y+3]], chapa);
    linha(x, [[-5,y+1],[-1,y+3],[4,y]], fio, .72);
  }
  if (direcao !== 0) linha(x, [[-3,-5],[-1,1],[1,4],[1,7]], contorno, 1);
}

function veste(x, id, direcao) {
  const [slot, classe] = id.split("-");
  if (pintarVesteLegada(x, id, direcao)) return;
  if (id === "capa-raizes") {
    const perfil = direcao % 2;
    if (perfil) x.transform(.67, 0, direcao === 1 ? .3 : -.3, 1, direcao === 1 ? 3 : -3, 0);
    forma(x, [[-8,-8],[8,-8],[10,3],[9,12],[6,16],[2,13],[-1,17],[-4,14],[-8,16],[-11,9]], "#101b1c");
    forma(x, [[-7,-7],[7,-7],[9,4],[7,12],[6,14],[2,11],[-1,15],[-4,12],[-8,14],[-9,8]], "#384b37");
    linha(x, [[-6,-5],[-2,1],[-5,5],[-3,9],[-5,12]], "#8e9460", 1);
    linha(x, [[4,-5],[2,0],[5,3],[3,9],[5,11]], "#708662", 1.25);
    linha(x, [[-1,-6],[0,-2],[-3,4],[-1,7],[-2,13]], "#192a25", 1.3);
    return;
  }
  if (id === "elmo-contraface") {
    forma(x, [[-9,2],[-8,-6],[-4,-10],[2,-11],[7,-8],[9,-3],[7,5],[3,9],[-4,8]], "#101927");
    forma(x, [[-8,1],[-7,-6],[-4,-9],[2,-10],[6,-7],[7,-3],[5,5],[2,7],[-3,7]], "#344557");
    forma(x, [[-7,-3],[-4,-8],[1,-9],[3,-6],[0,-3],[-3,-2],[-6,2]], "#6c8590");
    linha(x, [[3,-9],[1,-4],[3,-1],[0,2],[2,7]], "#a2f1d7", .9);
    if (direcao !== 0) {
      forma(x, [[-7,-1],[-3,-2],[0,-1],[-3,1],[-6,1]], "#101927");
      forma(x, [[3,-1],[6,-2],[6,1],[3,1]], "#142430");
      linha(x, [[-6,3],[-4,6],[-2,6]], "#969aab", .8);
    }
    return;
  }
  if (classe === "cicatriz") return vestirCicatriz(x, slot, direcao);
  const especial = {
    colosso: ["guardiao", ["#223c39", "#5a8b6e", "#c4e7a4"]],
    coroa: ["guardiao", ["#372329", "#7a4942", "#ffc182"]],
    legiao: ["guerreiro", ["#2c2f3a", "#68758a", "#d4a06d"]],
    presidente: ["clerigo", ["#262340", "#4f5483", "#edbd72"]],
    lanterna: ["arqueiro", ["#1a3c48", "#315b70", "#faad6a"]],
  }[classe];
  const corte = especial?.[0] ?? classe;
  const [base, claro, metal] = especial?.[1] ?? CONJUNTOS[corte].tom;
  if (slot === "capa") {
    const d = direcao === 1 ? -1 : 1;
    forma(x, [[-8,-8],[8,-8],[12,14],[16*d,20],[5,18],[-5,20],[-12,14]], "#101826");
    forma(x, [[-7,-7],[7,-6],[10,12],[13*d,18],[4,16],[-6,18],[-10,13]], base);
    linha(x, [[-8,0],[-6,8],[-7,16],[2,15],[6,13],[7,4]], claro, 2.1);
    linha(x, [[-10,13],[-6,17],[4,15],[12*d,18]], metal, 1.2);
    return;
  }
  const pts = slot === "elmo" ? ELMOS[corte] : CORPETES[corte];
  x.strokeStyle = "#101322";
  x.lineWidth = 1.2;
  forma(x, pts, base);
  x.stroke();
  x.save();
  x.clip();
  forma(
    x,
    [
      [-15, -13],
      [-3, -10],
      [2, 12],
      [-15, 14],
    ],
    claro,
  );
  linha(x, pts.slice(0, Math.ceil(pts.length / 2)), metal + "85", 0.85);
  for (const y of [-7, -4, 1, 5]) {
    caixa(x, -7 + (y % 3), y, 1, 1, metal + "90");
    caixa(x, 6 - (y % 4), y + 1, 2, 1, "#17192766");
  }
  if (slot === "elmo") {
    linha(x, [[-2,-11],[-1,-6],[-1,3],[-3,6]], metal + "9c");
    if (direcao !== 0) caixa(x, -6, -3, 12, 3, "#171620");
    caixa(x, direcao === 1 ? -4 : 2, -2, 3, 1, metal);
    linha(
      x,
      [
        [-10, -6],
        [-4, -9],
        [3, -9],
        [10, -6],
      ],
      metal,
    );
  } else {
    linha(
      x,
      [
        [-13, -8],
        [-5, -4],
        [0, -6],
        [6, -4],
        [13, -8],
      ],
      metal,
    );
    linha(
      x,
      [
        [direcao === 1 ? -5 : -4, -8],
        [direcao === 1 ? 1 : 6, 8],
      ],
      "#171927",
      2,
    );
    caixa(x, -2, 4, 4, 3, metal);
    if (classe === "guardiao")
      for (const y of [0, 4, 8])
        linha(
          x,
          [
            [-8, y],
            [8, y],
          ],
          claro,
        );
    if (["mago", "clerigo"].includes(classe))
      linha(
        x,
        [
          [-4, -2],
          [0, 0],
          [4, -2],
          [0, -5],
          [-4, -2],
        ],
        metal,
      );
  }
  x.restore();
  if (slot === "elmo") {
    if (corte === "guardiao") {
      for (const d of [-1,1]) {
        forma(x, [[d*6,-8],[d*(classe==="coroa"?16:12),-16],[d*11,-7],[d*11,2],[d*7,4]], base);
        linha(x, [[d*7,-9],[d*(classe==="coroa"?15:11),-15],[d*11,-6]], metal, 1.3);
      }
    } else if (corte === "mago") {
      forma(x, [[-3,-15],[4,-18],[7,-14],[3,-11]], claro);
      linha(x, [[0,-15],[2,-13],[0,-10]], metal, 1.1);
    } else if (corte === "assassino" && direcao !== 0) {
      forma(x, [[-8,0],[0,3],[8,0],[5,7],[0,10],[-5,7]], "#1b1527");
      linha(x, [[-7,2],[0,5],[7,2]], metal, 1.1);
    } else if (corte === "clerigo") {
      for (const d of [-1,1]) linha(x, [[d*8,-2],[d*13,-7],[d*10,-10]], metal, 1.4);
    }
    return;
  }
  for (const d of [-1, 1]) {
    const borda = corte === "guardiao" ? 17 : corte === "guerreiro" ? 15 : 11;
    const y = classe === "colosso" ? -17 : corte === "mago" ? -9 : -12;
    if (corte === "arqueiro" && d < 0) continue;
    forma(x, [[d*4,-7],[d*7,y],[d*borda,y+1],[d*(borda+2),y+5],[d*10,-2]], base);
    linha(x, [[d*6,-8],[d*8,y+1],[d*borda,y+2],[d*(borda-1),y+6]], metal, 1);
    if (corte === "guardiao" || corte === "guerreiro") {
      linha(x, [[d*(borda-1),y+5],[d*(borda-2),y+8],[d*8,-1]], claro, 2);
      caixa(x, d*10 - 1, y+4, 2, 2, metal);
    }
  }
  if (["mago","clerigo"].includes(corte)) {
    forma(x, [[-6,0],[-4,13],[0,18],[4,13],[6,0],[0,7]], base);
    linha(x, [[-4,6],[-2,14],[0,16],[2,14],[4,6]], metal, 1);
  }
  if (classe === "presidente") {
    linha(x, [[-9,-9],[2,6],[9,10]], "#9487e6", 3);
    caixa(x, 1, 3, 4, 3, metal);
  }
  if (classe === "legiao") {
    forma(x, [[-4,0],[4,0],[4,12],[0,16],[-4,12]], "#663b40");
    linha(x, [[-4,1],[0,4],[4,1]], metal, 1.2);
  }
  if (classe === "colosso")
    linha(x, [[-10,-7],[-7,5],[0,9],[7,5],[10,-8]], metal, 1.6);
}

const atlas = new Map();
const atlasRefino = new Map();
export const MEDIDA_PECA = 112;
// Punhos medidos no corpo_walk.png de 64 px: repouso + oito quadros de passada.
// Cada quadro contém a mão principal e a mão de apoio.
const MAOS_PASSO_OESTE = [
  [
    [39, 48],
    [24.5, 46],
  ],
  [
    [35, 48],
    [30, 46],
  ],
  [
    [37, 48],
    [28, 46],
  ],
  [
    [41.5, 49],
    [26, 46],
  ],
  [
    [43, 49],
    [24.5, 47],
  ],
  [
    [45, 49],
    [23.5, 47],
  ],
  [
    [43, 49],
    [25.5, 47],
  ],
  [
    [40, 49],
    [27, 46],
  ],
  [
    [38, 48],
    [29, 46],
  ],
];
const MAOS_PASSO = [
  [
    [
      [43.5, 47],
      [20.5, 47],
    ],
    [
      [43.5, 47],
      [20.5, 47],
    ],
    [
      [43.5, 45],
      [20.5, 48],
    ],
    [
      [42.5, 44],
      [20.5, 49],
    ],
    [
      [43.5, 45],
      [20.5, 48],
    ],
    [
      [43.5, 47],
      [20.5, 47],
    ],
    [
      [43.5, 48],
      [20.5, 45],
    ],
    [
      [43.5, 49],
      [21.5, 44],
    ],
    [
      [43.5, 48],
      [20.5, 45],
    ],
  ],
  MAOS_PASSO_OESTE,
  [
    [
      [43.5, 48],
      [20.5, 48],
    ],
    [
      [43.5, 48],
      [20.5, 48],
    ],
    [
      [43.5, 46],
      [20.5, 49],
    ],
    [
      [43.5, 46],
      [21.5, 50],
    ],
    [
      [43.5, 46],
      [20.5, 49],
    ],
    [
      [43.5, 48],
      [20.5, 48],
    ],
    [
      [43.5, 49],
      [20.5, 46],
    ],
    [
      [42.5, 50],
      [20.5, 46],
    ],
    [
      [43.5, 49],
      [20.5, 46],
    ],
  ],
  MAOS_PASSO_OESTE.map((quadro) => quadro.map(([x, y]) => [64 - x, y])),
];
// Punho que segura cada peça: a arma na mão direita do personagem e o escudo na
// esquerda, inclusive de frente e de perfil, quando os lados da tela se invertem.
export function maoDoPasso(lin, col, apoio) {
  let i = apoio ? 1 : 0;
  if (lin === 1 || lin === 2) i = 1 - i;
  const [x, y] = MAOS_PASSO[lin][col][i];
  return lin % 2 ? [x, y] : [x < 32 ? x + 1.5 : x - 2, y + 1];
}
// A mão distante fica atrás do corpo. Em combate, a pose LPC orienta o golpe.
export function ordemDasMaos(partes, lin, caminhando) {
  if (lin !== 0 && !caminhando) return partes;
  const fundo = [], corpo = [], frente = [];
  for (const p of partes) {
    if (!camadaNaMao(p)) corpo.push(p);
    else if (lin === 0 || lin === 1 && !maoDeApoio(p) || lin === 3 && maoDeApoio(p))
      fundo.push(p);
    else frente.push(p);
  }
  if (lin === 0) {
    const capa = corpo.findIndex((p) => p.startsWith("@capa-") && p.endsWith(":refino"));
    if (capa >= 0) {
      const [tecido] = corpo.splice(capa, 1);
      corpo.splice(corpo.findIndex((p) => p.startsWith("@peito-")) + 1, 0, tecido);
    }
  }
  return [...fundo, ...corpo, ...frente];
}
const BALANCO_PASSO = [0, 0, -0.13, -0.22, -0.13, 0, 0.13, 0.22, 0.13];
const MAOS = [
  [
    [42, 46],
    [41, 44],
    [34, 45],
    [42, 37],
    [51, 32],
    [53, 37],
  ],
  [
    [29, 44],
    [20, 48],
    [25, 45],
    [15, 44],
    [11, 32],
    [14, 33],
  ],
  [
    [42, 46],
    [34, 45],
    [26, 42],
    [42, 45],
    [50, 43],
    [54, 40],
  ],
  [
    [36, 43],
    [42, 49],
    [42, 45],
    [43, 40],
    [53, 33],
    [52, 33],
  ],
];
const GIROS = [
  [-0.25, -1.2, -1.75, 0.45, 1.45, 2],
  [-0.2, -0.65, 0.9, -1.25, -1.6, -0.85],
  [0.25, 1.25, 1.8, -0.75, -1.6, -2.1],
  [0.28, 0.6, -0.6, 1.3, 1.65, 0.85],
];
// Head and torso centers sampled against the exported 64 px LPC frames.
const CABECA = [
  [
    [32, 26],
    [32, 27],
    [31, 27],
    [33, 26],
    [34, 26],
    [34, 26],
  ],
  [
    [33, 26],
    [31, 28],
    [31, 26],
    [30, 26],
    [29, 26],
    [29, 26],
  ],
  [
    [32, 26],
    [32, 26],
    [31, 28],
    [34, 27],
    [35, 26],
    [35, 26],
  ],
  [
    [32, 26],
    [34, 28],
    [34, 26],
    [35, 26],
    [36, 26],
    [36, 26],
  ],
];
const TORSO = [
  [
    [32, 41],
    [32, 42],
    [31, 42],
    [32, 41],
    [33, 41],
    [33, 41],
  ],
  [
    [33, 41],
    [32, 43],
    [32, 41],
    [31, 41],
    [31, 41],
    [30, 41],
  ],
  [
    [32, 41],
    [32, 41],
    [31, 43],
    [33, 42],
    [34, 41],
    [34, 41],
  ],
  [
    [31, 41],
    [32, 43],
    [32, 41],
    [33, 41],
    [34, 41],
    [35, 41],
  ],
];
const OUTRA = [
  [23, 45],
  [35, 43],
  [22, 45],
  [25, 43],
];
export const desenhoItem = (i) =>
  PECAS[i?.modelo]?.desenho ??
  AMOSTRAS_LEGADAS[i?.armaTipo] ??
  DESENHOS_LEGADOS[i?.slot] ??
  desenhoAvulso(i?.slot, i?.t);
export const camadaArsenal = (desenho, mao = "") =>
  "@" + desenho + (mao ? ":" + mao : "");
const desenhoNoCorpo = (id) => id === "aljava" || /^(peito|elmo|capa|pernas|luvas|botas)-/.test(id);
export const camadaNaMao = (camada) =>
  camada.startsWith("@") && !desenhoNoCorpo(camada.slice(1));

export const camadaEscudo = (camada) => escudoArte(camada.slice(1).split(":")[0]);
export const maoDeApoio = (camada) => camadaEscudo(camada) || camada.endsWith(":esq");
const ESCALA_ARMA = 1.14;

export function giroArsenal(lin, col, pose, arco) {
  if (arco) return lin === 1 ? Math.PI : 0;
  if (pose === "estocada") return [0, -Math.PI / 2, Math.PI, Math.PI / 2][lin];
  if (pose === "conjuro")
    return [0, -0.15, 0.15, 0.2][lin] + [0, 0.1, 0.23, 0.38, 0.22, 0][col];
  return GIROS[lin][col];
}

export function pilotoDoDesenho(id) {
  const colecao = COLECAO_POR_PECA[id];
  const piloto = PILOTOS_LPC[colecao?.classe];
  return piloto && piloto.id === colecao.id ? piloto : null;
}

export function pontaArsenal(lin, col, pose, id, refinado = false) {
  const [x, y] = MAOS[lin][col];
  const arco = arcoArte(id);
  const pontos = COLECAO_POR_PECA[id]?.pontos ?? PERFIS[id] ?? PERFIS.espada;
  const piloto = refinado ? pilotoDoDesenho(id) : null;
  const pVeyr = arteVeyr(id);
  const [tx, ty] = piloto?.ponta ?? (pVeyr?.arma ? [0, -pVeyr.punho] : null) ?? ARMAS_LEGADAS[id]?.[4] ?? (!id ? [0, -6] : arco ? [0, -20] : pontos.reduce((a, b) => b[1] < a[1] ? b : a));
  const giro = giroArsenal(lin, col, pose, arco);
  const escala = id && !piloto ? ESCALA_ARMA : 1;
  const coleção = COLECAO_POR_PECA[id];
  const [a, b] = coleção?.pontos && !piloto ? proporcaoForja(coleção) : [1, 1];
  return {
    x,
    y,
    pontaX: x + (Math.cos(giro) * tx * a - Math.sin(giro) * ty * b) * escala,
    pontaY: y + (Math.sin(giro) * tx * a + Math.cos(giro) * ty * b) * escala,
  };
}

export function folhaArsenal(camada, pose) {
  const [id, ...opcoes] = camada.slice(1).split(":");
  const lado = opcoes.includes("esq") ? "esq" : "";
  const arte = arteVeyr(id);
  if (arte) {
    const { imagem } = imagemVeyr(id, pose);
    if (!imagem.naturalWidth) return null;
    // O pacote já contém os quadros LPC completos das vestes.
    if (!arte.arma) return imagem;
  }
  const colecao = COLECAO_POR_PECA[id];
  const piloto = opcoes.includes("refino") ? pilotoDoDesenho(id) : null;
  const cache = piloto || ARMAS_LEGADAS[id] || ARCOS_LEGADOS[id] || VESTES_LEGADAS[id] || MEMBROS_LEGADOS[id] ? atlasRefino : atlas;
  const chave = camada + ":" + pose;
  if (cache.has(chave)) {
    const folha = cache.get(chave);
    cache.delete(chave);
    cache.set(chave, folha);
    return folha;
  }
  const n = pose === "walk" ? 9 : 6;
  const c = document.createElement("canvas");
  const roupa = desenhoNoCorpo(id);
  const slot = id.split("-")[0];
  const armaLonga = (ARMAS_LEGADAS[id]?.[4]?.[1] ?? 0) < -32 || PERFIS[id]?.some(([, y]) => y < -34);
  const manual = Boolean(ARMAS_LEGADAS[id] || ARCOS_LEGADOS[id] || VESTES_LEGADAS[id] || MEMBROS_LEGADOS[id]);
  const resolução = piloto || manual ? RESOLUCAO_REFINO : 1;
  const arcoLongo = ["arma-arqueiro-4", "arma-arqueiro-5"].includes(id);
  const t = arte?.arma ? 144 : manual ? roupa ? 76 : arcoLongo || pose !== "walk" && armaLonga ? 148 : 116 : piloto
    ? roupa ? 72 : pose === "walk" ? 104 : 128
    : !roupa && colecao ? 176 : pose === "walk" || roupa ? MEDIDA_PECA : armaLonga ? 144 : 128;
  c.dataset.resolucao = resolução;
  c.width = t * n * resolução;
  c.height = t * 4 * resolução;
  const x = c.getContext("2d");
  x.scale(resolução,resolução);
  x.imageSmoothingEnabled = false;
  for (let lin = 0; lin < 4; lin++)
    for (let col = 0; col < n; col++) {
      x.save();
      x.beginPath();
      x.rect(col * t, lin * t, t, t);
      x.clip();
      x.translate(col * t + (t - 64) / 2, lin * t + (t - 64) / 2);
      if (colecao && ["pernas", "botas", "luvas"].includes(slot)) {
        const mãos = pose === "walk"
          ? [maoDoPasso(lin, col, false), maoDoPasso(lin, col, true)]
          : [MAOS[lin][col], OUTRA[lin]];
        if (MEMBROS_LEGADOS[id]) pintarMembroLegado(x, id, slot, recorteMembroLPC(slot, pose, lin, col), mãos);
        else if (piloto) membrosRefino(x, slot, piloto, recorteMembroLPC(slot, pose, lin, col), mãos);
        else vestirMembros(x, slot, colecao, pose, lin, col, mãos);
      } else if (roupa) {
        const pontos = id.startsWith("elmo-") ? CABECA : TORSO;
        const [a, b] = pontos[lin][pose === "walk" ? 0 : col];
        const passo =
          pose === "walk" &&
          (lin % 2 ? col === 1 || col === 5 : col === 3 || col === 7)
            ? 1
            : 0;
        x.translate(a, b + passo);
        if (id === "aljava") {
          x.rotate(-0.45);
          forma(
            x,
            [
              [-11, -12],
              [-5, -12],
              [-6, 8],
              [-10, 8],
            ],
            "#513a2e",
          );
          linha(
            x,
            [
              [-10, 8],
              [-10, -12],
              [-5, -12],
            ],
            "#b48b5c",
            2,
          );
          for (const desloc of [-10, -8, -6]) {
            linha(
              x,
              [
                [desloc, -10],
                [desloc, -17],
              ],
              "#c1b18b",
            );
            forma(
              x,
              [
                [desloc, -15],
                [desloc - 1, -19],
                [desloc + 2, -18],
                [desloc + 1, -15],
              ],
              "#c5d6b2",
            );
          }
        } else if (VESTES_LEGADAS[id]) veste(x, id, lin);
        else if (colecao) {
          const balanço = pose === "walk" ? BALANCO_PASSO[col] * 8 : (col - 2) * 0.45;
          if (piloto) vestirRefino(x, slot, piloto, lin, balanço);
          else vestirColecao(x, slot, colecao, lin, balanço);
        } else veste(x, id, lin);
      } else {
        const ataque = pose !== "walk";
        const apoio = lado === "esq" || escudoArte(id);
        // De frente a figura da arma é espelhada para a mão direita.
        const espelho = !ataque && lin === 2;
        let [a, b] = ataque
          ? apoio
            ? OUTRA[lin]
            : MAOS[lin][col]
          : maoDoPasso(lin, col, apoio);
        if (espelho) {
          x.translate(64, 0);
          x.scale(-1, 1);
          a = 64 - a;
        }
        const eArco = arcoArte(id);
        const puxada = pose === "disparo" ? [0, 0.35, 1, 1, 0.18, 0][col] : 0;
        let giro = giroArsenal(lin, ataque ? col : 0, pose, eArco);
        if (escudoArte(id)) giro = ataque ? (col < 4 ? -0.18 : 0.3) : -0.08;
        if (!ataque) {
          giro += BALANCO_PASSO[col];
          if (colecao && lin === 2) giro += eArco ? 0.57 : 0.44;
        }
        // de costas a lâmina abre para fora e aparece ao lado do corpo
        if (!ataque && lin === 0 && !eArco && !escudoArte(id)) giro += 0.65;
        x.translate(a, b);
        x.rotate(giro * (lado === "esq" && !escudoArte(id) ? -0.94 : 1));
        if (escudoArte(id)) x.scale(lin % 2 ? 0.56 : 0.74, 0.74);
        else if (!piloto) x.scale(ESCALA_ARMA, ESCALA_ARMA);
        if (colecao?.pontos && (ARMAS_LEGADAS[id] || ARCOS_LEGADOS[id])) x.scale(...proporcaoForja(colecao));
        if (ARCOS_LEGADOS[id]) x.translate(id === "arma-arqueiro-5" ? -5 : -4, 0);
        else if (!arte && !ataque && !escudoArte(id)) {
          // O pivô da rotação fica no cabo, abaixo da guarda ou no centro do arco.
          if (!colecao && eArco) x.translate(id === "arco" ? -8.5 : -4.5, 0);
          else if (!colecao) x.translate(0, -4);
        }
        if (piloto) armaRefino(x, piloto, puxada);
        else arma(x, id, puxada);
      }
      x.restore();
    }
  if (cache.size >= (cache === atlasRefino ? 27 : 72)) cache.delete(cache.keys().next().value);
  cache.set(chave, c);
  return c;
}

export function pintarIconeArsenal(x, desenho) {
  const arte = arteVeyr(desenho);
  if (arte) {
    const { imagem, pronta } = imagemVeyr(desenho);
    const pintar = (fonte) => {
      if (!fonte) return;
      x.imageSmoothingEnabled = false;
      if (arte.arma) {
        const escala = 42 / fonte.height;
        const largura = fonte.width * escala;
        x.drawImage(fonte, (48-largura)/2, 3, largura, 42);
        return;
      }
      const [a, b, largura, altura] = desenho.startsWith("elmo-") ? [9,3,46,34] : [6,25,52,34];
      const escala = 44 / Math.max(largura, altura);
      x.drawImage(fonte, a, 128+b, largura, altura, (48-largura*escala)/2,
        (48-altura*escala)/2, largura*escala, altura*escala);
    };
    if (imagem.naturalWidth) pintar(imagem);
    else void pronta.then(pintar);
    return;
  }
  x.save();
  const colecao = COLECAO_POR_PECA[desenho];
  if (colecao) {
    const slot = desenho.split("-")[0];
    const piloto = pilotoDoDesenho(desenho);
    if (slot === "arma") {
      const arco = ARCOS_LEGADOS[desenho];
      const armaManual = ARMAS_LEGADAS[desenho];
      const minimo = arco?.[4]?.[1] ?? armaManual?.[4]?.[1] ?? Math.min(...colecao.pontos.map(([, b]) => b));
      const maximo = arco?.[5]?.[1] ?? (armaManual ? colecao.tipo === "adaga" ? 12 : 17 : Math.max(...colecao.pontos.map(([, b]) => b)));
      x.translate(24, 24);
      x.rotate(0.44);
      const escala = Math.min(0.98, 40 / (maximo - minimo));
      x.scale(escala, escala);
      x.translate(0, -(maximo + minimo) / 2);
      if (piloto) armaRefino(x, piloto);
      else arma(x, desenho);
    } else {
      const a = folhaArsenal("@" + desenho + (piloto ? ":refino" : ""), "walk");
      const res = Number(a.dataset.resolucao);
      const t = a.height / (4 * res);
      const m = (t - 64) / 2;
      const [sx, sy, largura, altura] = {
        elmo: [13,4,38,34], peito: [6,25,52,34], capa: [9,26,46,39],
        pernas: [19,43,27,16], botas: [17,51,31,13], luvas: [13,29,38,22],
      }[slot];
      const fator = 44 / Math.max(largura, altura);
      const frente = slot === "capa" ? 0 : 2;
      x.imageSmoothingEnabled = false;
      x.drawImage(a, (m+sx)*res, (frente*t+m+sy)*res, largura*res, altura*res,
        (48-largura*fator)/2, (48-altura*fator)/2, largura*fator, altura*fator);
    }
    x.restore();
    return;
  }
  x.translate(24, 24);
  if (desenho.startsWith("capa-")) {
    x.scale(1.18, 1.18);
    x.translate(0, -4.5);
    veste(x, desenho, 0);
  } else if (desenho.startsWith("peito-") || desenho.startsWith("elmo-")) {
    x.scale(1.35, 1.35);
    veste(x, desenho, 2);
  } else {
    x.rotate(desenho === "escudo" ? -0.12 : 0.53);
    x.scale(0.81, 0.81);
    x.translate(0, 5);
    arma(x, desenho);
    if (desenho === "adaga") {
      x.translate(-10, -2);
      x.rotate(-0.35);
      arma(x, desenho);
    }
  }
  x.restore();
}
