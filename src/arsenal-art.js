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
  espada: [
    [0, -24],
    [4, -17],
    [3, -3],
    [6, -2],
    [6, 1],
    [2, 1],
    [2, 8],
    [-2, 8],
    [-2, 1],
    [-6, 1],
    [-6, -2],
    [-3, -3],
    [-3, -17],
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
    [9, -23],
    [13, -19],
    [13, -9],
    [8, -5],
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
const paleta = (id) =>
  ["prisma", "fratura", "adaga"].includes(id)
    ? tintaArcana
    : ["fonte", "farol", "montante", "âncora"].includes(id)
      ? tintaSolar
      : tintaMetal;

function arma(x, id, puxada = 0) {
  if (id === "arco" || id === "silvestre") {
    const galho = id === "silvestre";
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
    linha(x, pontos, "#1d1a19", 5);
    linha(x, pontos, galho ? "#6f9c80" : "#ad754b", 3);
    linha(x, pontos, "#e1c496");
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

function veste(x, id, direcao) {
  const [slot, classe] = id.split("-");
  const [base, claro, metal] = CONJUNTOS[classe].tom;
  const pts = slot === "elmo" ? ELMOS[classe] : CORPETES[classe];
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
  if (slot === "elmo") {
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
}

const atlas = new Map();
export const MEDIDA_PECA = 88;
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
  DESENHOS_LEGADOS[i?.slot];
export const camadaArsenal = (desenho, mao = "") =>
  "@" + desenho + (mao ? ":" + mao : "");
const desenhoNoCorpo = (id) =>
  id === "aljava" || id.startsWith("peito-") || id.startsWith("elmo-");
export const camadaNaMao = (camada) =>
  camada.startsWith("@") && !desenhoNoCorpo(camada.slice(1));

export function giroArsenal(lin, col, pose, arco) {
  if (arco) return lin === 1 ? Math.PI : 0;
  if (pose === "estocada") return [0, -Math.PI / 2, Math.PI, Math.PI / 2][lin];
  if (pose === "conjuro")
    return [0, -0.15, 0.15, 0.2][lin] + [0, 0.1, 0.23, 0.38, 0.22, 0][col];
  return GIROS[lin][col];
}

export function pontaArsenal(lin, col, pose, id) {
  const [x, y] = MAOS[lin][col];
  const arco = id === "arco" || id === "silvestre";
  const ponta = id
    ? -(arco ? 20 : Math.min(...(PERFIS[id] ?? PERFIS.espada).map((p) => p[1])))
    : 6;
  const giro = giroArsenal(lin, col, pose, arco);
  return {
    x,
    y,
    pontaX: x + Math.sin(giro) * ponta,
    pontaY: y - Math.cos(giro) * ponta,
  };
}

export function folhaArsenal(camada, pose) {
  const chave = camada + ":" + pose;
  if (atlas.has(chave)) return atlas.get(chave);
  const [id, lado] = camada.slice(1).split(":");
  const n = pose === "walk" ? 9 : 6;
  const c = document.createElement("canvas");
  c.width = MEDIDA_PECA * n;
  c.height = MEDIDA_PECA * 4;
  const x = c.getContext("2d");
  const roupa = desenhoNoCorpo(id);
  for (let lin = 0; lin < 4; lin++)
    for (let col = 0; col < n; col++) {
      x.save();
      x.translate(
        col * MEDIDA_PECA + (MEDIDA_PECA - 64) / 2,
        lin * MEDIDA_PECA + (MEDIDA_PECA - 64) / 2,
      );
      if (roupa) {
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
        } else veste(x, id, lin);
      } else {
        const ataque = pose !== "walk";
        const apoio = lado === "esq" || id === "escudo";
        const [a, b] = ataque
          ? apoio
            ? OUTRA[lin]
            : MAOS[lin][col]
          : MAOS_PASSO[lin][col][apoio ? 1 : 0];
        const eArco = id === "arco" || id === "silvestre";
        const puxada = pose === "disparo" ? [0, 0.35, 1, 1, 0.18, 0][col] : 0;
        let giro = giroArsenal(lin, ataque ? col : 0, pose, eArco);
        if (id === "escudo") giro = ataque ? (col < 4 ? -0.18 : 0.3) : -0.08;
        if (!ataque) giro += BALANCO_PASSO[col];
        x.translate(a, b);
        x.rotate(giro * (lado === "esq" && id !== "escudo" ? -0.94 : 1));
        if (id === "escudo") x.scale(lin % 2 ? 0.68 : 0.88, 0.88);
        if (!ataque && id !== "escudo") {
          // O pivô da rotação fica no cabo, abaixo da guarda ou no centro do arco.
          if (eArco) x.translate(id === "silvestre" ? -4.5 : -8.5, 0);
          else x.translate(0, -4);
        }
        arma(x, id, puxada);
      }
      x.restore();
    }
  atlas.set(chave, c);
  return c;
}

export function pintarIconeArsenal(x, desenho) {
  x.save();
  x.translate(24, 24);
  if (desenho.startsWith("peito-") || desenho.startsWith("elmo-")) {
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
