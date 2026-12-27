import { brilho } from "./canvas.js";
import { arteBrilho } from "./combat-motion.js";

const QUADRO = 112,
  FRAMES = 14;
const ATLAS = new Map();
const ESPECTRO = {
  punho: ["#c2c5da", "#f3ebed"],
  corte: ["#7cc2de", "#e5fcff"],
  estocada: ["#7da6eb", "#fcfcff"],
  ventania: ["#63b3ce", "#d2ffff"],
  eclipse: ["#ba6bcc", "#f1baff"],
  brasa: ["#ff5b28", "#fff0aa"],
  impacto: ["#c88742", "#ffefb5"],
  cura: ["#7ee8c4", "#faffdd"],
  gelo: ["#64bcff", "#e2feff"],
  meteoro: ["#ee652e", "#fff5ab"],
  escudo: ["#d5aa4d", "#fff3b0"],
  pulso: ["#a78cf5", "#f6dcff"],
  raio: ["#6c87ff", "#ecfdff"],
  purifica: ["#eab857", "#fffbd5"],
  flecha: ["#74bd97", "#e9ffdc"],
  arcano: ["#806dfa", "#e4e0ff"],
};

function segmento(x, pontos, cor, largura = 1) {
  x.strokeStyle = cor;
  x.lineWidth = largura;
  x.beginPath();
  pontos.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
  x.stroke();
}
function poligono(x, pontos, cor) {
  x.fillStyle = cor;
  x.beginPath();
  pontos.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
  x.closePath();
  x.fill();
}
const polar = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];

function runas(x, r, cor, miolo, progresso) {
  for (let j = 0; j < 10; j++) {
    const ang = (j * Math.PI) / 5 + progresso * 0.32,
      p = polar(ang, r);
    x.save();
    x.translate(...p);
    x.rotate(ang);
    segmento(
      x,
      [
        [-3, -2],
        [0, -4],
        [4, 0],
        [0, 4],
        [-3, 2],
      ],
      cor,
      1.4,
    );
    segmento(
      x,
      [
        [-3, -2],
        [0, 0],
        [4, 0],
      ],
      miolo,
      0.75,
    );
    x.restore();
  }
}
function faixa(x, cen, h, cor, miolo, f, costas = false) {
  const inicio = -1.18 + f * 0.52 + cen,
    fim = inicio + 1.85;
  const a = costas ? -1 : 1;
  x.beginPath();
  x.moveTo(...polar(inicio, h * 0.55));
  x.quadraticCurveTo(...polar(inicio + 0.45, h), ...polar(fim, h * 0.8));
  x.quadraticCurveTo(
    ...polar(fim - 0.35, h * 0.62),
    ...polar(inicio, h * 0.55),
  );
  x.fillStyle = cor;
  x.fill();
  x.save();
  x.scale(1, a);
  x.beginPath();
  x.moveTo(...polar(inicio, h * 0.65));
  x.quadraticCurveTo(
    ...polar(inicio + 0.48, h * 0.93),
    ...polar(fim, h * 0.78),
  );
  x.strokeStyle = miolo;
  x.lineWidth = 1.4;
  x.stroke();
  x.restore();
}

function quadroEfeito(x, tipo, f) {
  const [cor, miolo] = ESPECTRO[tipo];
  const abertura = Math.sin(Math.PI * f),
    r = 8 + f * 39;
  x.globalAlpha = Math.min(1, (1 - f) * 2.8);
  if (["corte", "ventania", "eclipse"].includes(tipo)) {
    if (tipo === "eclipse") {
      x.rotate(0.6);
      faixa(x, 0, 42, cor, miolo, f, true);
      x.rotate(-1.2);
      x.scale(1, -1);
    }
    faixa(x, 0, 38 + abertura * 14, cor, miolo, f);
    if (tipo === "ventania") faixa(x, 0.5, 28, miolo, cor, f);
  } else if (tipo === "estocada" || tipo === "punho") {
    for (let j = 0; j < 4; j++) {
      const y = (j - 1.5) * 5;
      poligono(
        x,
        [
          [3, y],
          [r * 0.75, y - 3],
          [r + 9, y + (j - 1.5) * 2],
          [r * 0.5, y + 2],
        ],
        j % 2 ? cor : miolo,
      );
    }
  } else if (tipo === "gelo") {
    for (let j = 0; j < 9; j++) {
      x.save();
      x.rotate(j * 0.698);
      x.translate(r * 0.56, 0);
      poligono(
        x,
        [
          [0, -4],
          [r * 0.5, -2],
          [r * 0.37, 4],
          [-4, 6],
        ],
        cor,
      );
      poligono(
        x,
        [
          [0, -4],
          [r * 0.5, -2],
          [-4, 2],
        ],
        miolo,
      );
      x.restore();
    }
  } else if (["cura", "purifica", "escudo", "pulso"].includes(tipo)) {
    if (tipo === "escudo") {
      for (let j = 0; j < 6; j++) {
        const a = (j * Math.PI) / 3;
        poligono(
          x,
          [
            polar(a - 0.5, r * 0.85),
            polar(a, r),
            polar(a + 0.5, r * 0.85),
            polar(a, r * 0.54),
          ],
          cor + "60",
        );
        segmento(
          x,
          [polar(a - 0.5, r * 0.85), polar(a, r), polar(a + 0.5, r * 0.85)],
          miolo,
          1.6,
        );
      }
    }
    runas(x, r * 0.91, cor, miolo, f);
    if (tipo === "cura" || tipo === "purifica") {
      const h = r * 0.8 + 6;
      poligono(
        x,
        [
          [-r * 0.19, 9],
          [-5, -h],
          [2, -h - 4],
          [r * 0.2, 9],
        ],
        cor + "86",
      );
      segmento(
        x,
        [
          [0, -h],
          [0, 9],
        ],
        miolo,
        2.6,
      );
    } else if (tipo === "pulso") {
      x.rotate(f);
      segmento(
        x,
        Array.from({ length: 9 }, (_, j) =>
          polar((j * Math.PI) / 4, j % 2 ? r * 0.36 : r * 0.83),
        ),
        miolo,
        1.4,
      );
    }
  } else if (tipo === "arcano") {
    const fase = f * Math.PI * 1.8;
    for (let i = 0; i < 3; i++) {
      x.save();
      x.rotate(fase + (i * Math.PI * 2) / 3);
      const haste = [
        [-4, 0],
        [0, -r],
        [7, -r * 0.75],
        [3, -1],
      ];
      poligono(x, haste, cor);
      segmento(x, [haste[0], haste[1], haste[2]], miolo, 1.2);
      x.restore();
    }
    runas(x, r * 0.76, cor, miolo, f);
  } else if (tipo === "raio") {
    const a = [
      [-8, 13],
      [2, -3],
      [-5, -11],
      [9, -23],
      [3, -39],
    ];
    x.rotate(Math.sin(f * 25) * 0.25);
    segmento(x, a, cor, 7);
    segmento(x, a, miolo, 2);
    segmento(
      x,
      [
        [2, -3],
        [18, 2],
        [25, -11],
      ],
      cor,
      2.5,
    );
    segmento(
      x,
      [
        [-5, -11],
        [-22, -7],
        [-29, -22],
      ],
      cor,
      2.5,
    );
  } else {
    for (let i = 0; i < 7; i++) {
      const a = i * 0.897;
      x.save();
      x.rotate(a);
      poligono(
        x,
        [
          [3, -3],
          [r * 0.47, -8],
          [r + 4, 0],
          [r * 0.55, 4],
        ],
        cor + "bc",
      );
      segmento(
        x,
        [
          [r * 0.28, 0],
          [r * 0.65, -2],
          [r, 0],
        ],
        miolo,
        1.6,
      );
      if (tipo === "meteoro" || tipo === "brasa")
        poligono(
          x,
          [
            [r * 0.45, -4],
            [r * 0.72, -r * 0.26],
            [r * 0.75, -4],
            [r * 0.9, -10],
            [r * 0.8, 3],
          ],
          miolo,
        );
      if (tipo === "impacto")
        segmento(
          x,
          [
            [4, 0],
            [r * 0.43, 8],
            [r * 0.67, 3],
            [r * 0.95, 7],
          ],
          "#604054",
          2,
        );
      x.restore();
    }
  }
  if (tipo !== "escudo") {
    for (let i = 0; i < 9; i++) {
      const [a, b] = polar(i * 2.399 + f * 0.2, r * (0.8 + (i % 4) * 0.12));
      x.fillStyle = i % 3 === 0 ? miolo : cor;
      x.fillRect(a, b, 1.4 + abertura, 1.2 + abertura);
    }
  }
}

function folha(tipo) {
  if (ATLAS.has(tipo)) return ATLAS.get(tipo);
  const c = document.createElement("canvas");
  c.width = QUADRO * FRAMES;
  c.height = QUADRO;
  const x = c.getContext("2d");
  for (let i = 0; i < FRAMES; i++) {
    x.save();
    x.translate(i * QUADRO + QUADRO / 2, QUADRO / 2);
    quadroEfeito(x, tipo, i / FRAMES);
    x.restore();
  }
  ATLAS.set(tipo, c);
  return c;
}

export const prepararArteCombate = () => Object.keys(ESPECTRO).forEach(folha);

function pintarProjetil(x, p) {
  x.save();
  x.translate(p.x, p.y);
  x.rotate(p.ang);
  const [cor, miolo] = ESPECTRO[p.tipo];
  if (p.tipo === "flecha") {
    segmento(
      x,
      [
        [-34, 0],
        [-11, 0],
      ],
      cor + "86",
      2,
    );
    segmento(
      x,
      [
        [-16, 0],
        [9, 0],
      ],
      "#e7cfac",
      1.5,
    );
    poligono(
      x,
      [
        [8, -3],
        [15, 0],
        [8, 3],
      ],
      miolo,
    );
    poligono(
      x,
      [
        [-12, -3],
        [-17, -3],
        [-14, 0],
        [-17, 3],
        [-12, 3],
        [-9, 0],
      ],
      cor,
    );
  } else {
    const fogo = p.tipo === "meteoro";
    poligono(
      x,
      [
        [-42, 0],
        [-20, -7],
        [-8, -8],
        [10, 0],
        [-8, 8],
        [-20, 5],
      ],
      cor + "96",
    );
    poligono(
      x,
      [
        [-13, 0],
        [-1, -5],
        [9, 0],
        [-1, 5],
      ],
      miolo,
    );
    if (fogo)
      poligono(
        x,
        [
          [-3, -6],
          [5, -3],
          [7, 4],
          [-3, 6],
          [-8, 1],
        ],
        "#67352c",
      );
  }
  x.restore();
}

export function pintarArteCombate(x, o, visivel = () => true) {
  for (const e of o.arteCombate ?? []) {
    if (!visivel(e.x, e.y, e.raio)) continue;
    x.save();
    x.translate(e.x, e.y);
    x.rotate(e.ang);
    const tamanho = e.raio * 2,
      q = Math.min(FRAMES - 1, Math.floor((e.tempo / e.dur) * FRAMES));
    if (arteBrilho() && q < 5)
      brilho(x, 0, 0, e.raio * 0.65, ESPECTRO[e.tipo][0] + "33");
    x.drawImage(
      folha(e.tipo),
      q * QUADRO,
      0,
      QUADRO,
      QUADRO,
      -tamanho / 2,
      -tamanho / 2,
      tamanho,
      tamanho,
    );
    x.restore();
  }
  for (const p of o.projeteis ?? [])
    if (visivel(p.x, p.y, 42)) pintarProjetil(x, p);
}

const ICONES = new Map();
export function iconeCombate(tipo) {
  if (ICONES.has(tipo)) return ICONES.get(tipo);
  const c = document.createElement("canvas");
  c.width = c.height = 54;
  const x = c.getContext("2d");
  x.translate(27, 27);
  x.fillStyle = "#101826";
  x.fillRect(-27, -27, 54, 54);
  const [cor, miolo] = ESPECTRO[tipo];
  poligono(
    x,
    [
      [-26, -15],
      [-15, -26],
      [15, -26],
      [26, -15],
      [26, 15],
      [15, 26],
      [-15, 26],
      [-26, 15],
    ],
    "#192338",
  );
  segmento(
    x,
    [
      [-22, -14],
      [-14, -22],
      [14, -22],
      [22, -14],
    ],
    cor,
    1,
  );
  x.scale(0.65, 0.65);
  if (tipo === "flecha") pintarProjetil(x, { tipo, x: 5, y: 1, ang: -0.78 });
  else if (tipo === "meteoro")
    pintarProjetil(x, { tipo, x: 5, y: 4, ang: 0.8 });
  else if (tipo === "cura") {
    quadroEfeito(x, tipo, 0.45);
    poligono(
      x,
      [
        [-3, -11],
        [3, -11],
        [3, -3],
        [11, -3],
        [11, 3],
        [3, 3],
        [3, 11],
        [-3, 11],
        [-3, 3],
        [-11, 3],
        [-11, -3],
        [-3, -3],
      ],
      miolo,
    );
  } else quadroEfeito(x, tipo, 0.47);
  const src = c.toDataURL();
  const img = `<img class="icone-combate" alt="" width="27" height="27" draggable="false" src="${src}">`;
  ICONES.set(tipo, img);
  return img;
}
