import { brilho } from "./canvas.js";
import {
  gerador,
  limitar,
  pigmento,
  plasma,
  rgba,
  suave,
  superficie,
} from "./vfx-textures.js";

// E, D, C, B, A, S, SS, SSS, X e Z. Silhueta, matéria e fluxo identificam cada rank.
const RANKS = [
  {
    cor: [110, 164, 224],
    acento: [210, 234, 255],
    w: 35,
    h: 62,
    lados: 1,
    desvio: 4,
    motivo: "cinza",
    ritmo: 0.7,
  },
  {
    cor: [57, 192, 136],
    acento: [190, 241, 155],
    w: 37,
    h: 59,
    lados: 3,
    desvio: 7,
    motivo: "raiz",
    ritmo: -0.55,
  },
  {
    cor: [42, 197, 241],
    acento: [184, 254, 255],
    w: 30,
    h: 70,
    lados: 5,
    desvio: 10,
    motivo: "prisma",
    ritmo: 1,
  },
  {
    cor: [65, 123, 255],
    acento: [168, 215, 255],
    w: 39,
    h: 66,
    lados: 2,
    desvio: 11,
    motivo: "ferro",
    ritmo: -0.9,
  },
  {
    cor: [158, 91, 250],
    acento: [223, 184, 255],
    w: 39,
    h: 71,
    lados: 3,
    desvio: 6,
    motivo: "raiz",
    ritmo: 0.8,
  },
  {
    cor: [231, 153, 64],
    acento: [255, 234, 165],
    w: 43,
    h: 69,
    lados: 4,
    desvio: 5,
    motivo: "coroa",
    ritmo: -0.65,
    corona: true,
  },
  {
    cor: [64, 170, 242],
    acento: [203, 253, 255],
    w: 30,
    h: 76,
    lados: 6,
    desvio: 13,
    motivo: "geada",
    ritmo: 1.15,
  },
  {
    cor: [208, 48, 100],
    acento: [255, 172, 202],
    w: 33,
    h: 74,
    lados: 3,
    desvio: 12,
    motivo: "ferro",
    ritmo: -1.2,
  },
  {
    cor: [250, 107, 35],
    acento: [255, 231, 177],
    w: 47,
    h: 65,
    lados: 5,
    desvio: 12,
    motivo: "brasa",
    ritmo: 1.2,
  },
  {
    cor: [102, 84, 239],
    acento: [215, 144, 253],
    w: 40,
    h: 79,
    lados: 2,
    desvio: 17,
    motivo: "eclipse",
    ritmo: -1.1,
  },
];

const TIPOS = {
  individual: { cor: [35,150,146], acento: [216,255,219], w: 31, h: 76, motivo: "raiz", ritmo: .83 },
  evolucao: { cor: [57,132,203], acento: [199,237,254], w: 29, h: 72, motivo: "raiz", ritmo: .93 },
  penalidade: { cor: [117,95,184], acento: [182,178,237], w: 26, h: 70, motivo: "eclipse" },
  vermelha: { cor: [202,42,68], acento: [255,156,147], w: 38, h: 70, motivo: "brasa", ritmo: -1.4, desvio: 18 },
  nharok: { cor: [70,169,115], acento: [185,246,175], horizonte: 13, motivo: "raiz", w: 37, h: 64 },
  vortharys: { cor: [238,97,41], acento: [255,222,165], horizonte: 14, motivo: "brasa", desvio: 17, w: 46, h: 73 },
  cidade: { motivo: "coroa", corona: true },
  retorno: { horizonte: 10, w: 31, h: 62, ritmo: -0.64 },
  oculta: {
    cor: [72, 213, 173],
    acento: [217, 252, 182],
    motivo: "raiz",
    w: 25,
    desvio: 10,
  },
  dupla: {
    cor: [132, 92, 255],
    acento: [101, 235, 252],
    motivo: "eclipse",
    par: true,
  },
  classe: {
    cor: [157, 118, 250],
    acento: [225, 214, 255],
    motivo: "prisma",
    w: 28,
  },
  vigilia: {
    cor: [229, 93, 69],
    acento: [255, 187, 110],
    motivo: "brasa",
    ritmo: -1.6,
  },
  guilda: {
    cor: [224, 173, 80],
    acento: [255, 248, 204],
    motivo: "coroa",
    corona: true,
  },
  instavel: {
    cor: [241, 105, 86],
    acento: [255, 220, 160],
    motivo: "ferro",
    desvio: 21,
    ritmo: 1.8,
  },
  ruptura: {
    cor: [234, 70, 130],
    acento: [255, 173, 198],
    motivo: "ferro",
    lados: 2,
    desvio: 24,
    ritmo: -1.8,
    par: true,
  },
  desconhecida: {
    cor: [117, 130, 171],
    acento: [204, 218, 251],
    motivo: "eclipse",
    horizonte: -1,
    w: 25,
    desvio: 16,
  },
  expedicao: {
    cor: [95, 182, 159],
    acento: [222, 236, 182],
    horizonte: 11,
    motivo: "raiz",
  },
  treino: {
    cor: [111, 160, 251],
    acento: [173, 234, 255],
    horizonte: 12,
    motivo: "prisma",
  },
};
const atlas = new Image();
atlas.src = new URL("../assets/efeitos/horizontes.webp", import.meta.url).href;
const cache = new Map();
const TAU = Math.PI * 2;
const N = 68;

function contorno(pontos, escala = 1) {
  const path = new Path2D();
  const ultimo = pontos.at(-1);
  path.moveTo((ultimo[0] + pontos[0][0]) * escala / 2, (ultimo[1] + pontos[0][1]) * escala / 2);
  for (let i = 0; i < pontos.length; i++) {
    const [a, b] = pontos[i];
    const [c, d] = pontos[(i + 1) % pontos.length];
    path.quadraticCurveTo(a * escala, b * escala, (a + c) * escala / 2, (b + d) * escala / 2);
  }
  path.closePath();
  return path;
}

export function naturezaPortal(rank, tipo = "comum") {
  const i = Math.max(0, Math.min(rank | 0, RANKS.length - 1));
  const id = i + ":" + tipo;
  if (cache.has(id)) return cache.get(id);
  const p = { ...RANKS[i], horizonte: i, ...TIPOS[tipo] };
  const seed = [...tipo].reduce((valor, letra) => (valor * 31 + letra.charCodeAt(0)) | 0, i + 47);
  const rng = gerador(seed);
  const fase = rng() * TAU;
  const pontos = Array.from({ length: N }, (_, j) => {
    const a = (j / N) * TAU;
    const cisalha = Math.sin(a * 2 - fase) * p.desvio * .41;
    const fratura = p.desvio * (
      Math.sin(a * p.lados + fase) * .27 +
      Math.sin(a * 5 + Math.sin(a * 2) + fase) * .18 +
      Math.sin(a * 9 - fase) * .09
    );
    return [
      (p.w + fratura) * Math.cos(a) * (.9 - Math.sin(a) * .12) + cisalha,
      Math.sin(a) * (p.h + fratura * .42),
    ];
  });
  const borda = superficie(180, 216);
  const x = borda.getContext("2d");
  x.translate(90, 108);
  const material = plasma(p.cor, seed);
  const luz = plasma(p.acento, seed + 6);
  const path = contorno(pontos);
  const arco = x.createLinearGradient(-55, -80, 55, 78);
  arco.addColorStop(0, rgba(p.acento, 0.85));
  arco.addColorStop(0.22, rgba(p.cor, 0.36));
  arco.addColorStop(0.48, "#13132b");
  arco.addColorStop(0.76, rgba(p.cor, 0.9));
  arco.addColorStop(1, rgba(p.acento, 0.92));
  x.strokeStyle = rgba(p.cor, 0.28);
  x.lineWidth = 15;
  x.stroke(contorno(pontos, 1.08));
  x.strokeStyle = arco;
  x.lineWidth = 5.5;
  x.stroke(contorno(pontos, 1.025));
  x.lineWidth = 1.1;
  x.strokeStyle = rgba(p.acento, 0.8);
  x.stroke(path);
  for (let j = 0; j < N; j += 2) {
    const [a, b] = pontos[j];
    const [c, d] = pontos[(j + 2) % N];
    const ang = Math.atan2(d - b, c - a);
    pigmento(x, material, a, b, 16 + rng() * 23, 7 + rng() * 13, ang, .84);
    if (j % 6 === 0) {
      pigmento(x, luz, a, b, 9 + rng() * 17, 3 + rng() * 6, ang, .8);
      const largura = 12 + rng() * 9;
      x.beginPath();
      x.moveTo(a,b);
      x.bezierCurveTo(a + Math.cos(ang - .6) * largura, b + Math.sin(ang - .6) * largura,
        c * 1.26, d * 1.12, c * 1.17, d * 1.14);
      x.strokeStyle = rgba(p.cor,.23);
      x.lineWidth = .55;
      x.stroke();
    }
  }
  Object.assign(p, { path, garganta: contorno(pontos,.72), borda, material, luz });
  cache.set(id, p);
  return p;
}

const recortes = new WeakMap();
export function amostraPortal(
  p,
  cena,
  x,
  y,
  escala,
  largura = 1200,
  altura = 800,
) {
  if (!cena?.naturalWidth) return null;
  const origem = cena.currentSrc || cena.src;
  const anterior = recortes.get(p);
  if (
    anterior?.origem === origem &&
    anterior.x === x &&
    anterior.y === y &&
    anterior.escala === escala
  )
    return anterior.imagem;
  const imagem = anterior?.imagem ?? superficie(52, 96);
  const amostra = imagem.getContext("2d");
  const w = (p.w + 11) * 2 * escala,
    h = (p.h + 10) * 2 * escala;
  const dx = cena.naturalWidth / largura,
    dy = cena.naturalHeight / altura;
  amostra.clearRect(0, 0, 52, 96);
  amostra.drawImage(
    cena,
    (x - w / 2) * dx,
    (y - h / 2) * dy,
    w * dx,
    h * dy,
    0,
    0,
    52,
    96,
  );
  recortes.set(p, { origem, x, y, escala, imagem });
  return imagem;
}

function refratar(x, p, t, w, h, refracao) {
  x.save();
  x.globalAlpha *= 0.4;
  for (let j = 0; j < 8; j++) {
    const ondula = Math.sin(j * 0.67 - t * 3) * (3 + p.desvio * 0.25);
    x.drawImage(
      refracao,
      0,
      j * 12,
      52,
      12,
      -w / 2 + ondula,
      -h / 2 + (j * h) / 8,
      w,
      h / 8 + 0.2,
    );
  }
  x.restore();
}

function fluxos(x, p, t, detalhes) {
  const giro = t * p.ritmo;
  const redemoinho = ["cinza", "eclipse", "coroa"].includes(p.motivo);
  const subida = p.motivo === "brasa";
  for (let i = 0; i < (detalhes ? 5 : 2); i++) {
    const fase = giro + i * 1.78;
    const centro = (i - 2) * p.w * .37;
    const curva = Math.sin(fase) * (redemoinho ? 25 : 15);
    const fluxo = subida ? Math.cos(fase * .61) * 15 : 0;
    x.beginPath();
    x.moveTo(centro - curva * .22, p.h + fluxo);
    x.bezierCurveTo(
      centro + curva - p.w * .47, p.h * .34,
      -centro * .8 + curva, -p.h * .19,
      centro * .22 - curva * .35, -p.h * .9 + fluxo,
    );
    x.strokeStyle = rgba(i % 2 ? p.acento : p.cor, .12 + .18 * (0.5 + Math.sin(fase) * .5));
    x.lineWidth = i % 2 ? .9 : 2.3;
    x.stroke();
  }
}

export function comporPortal(
  x,
  p,
  t,
  abertura = 1,
  detalhes = true,
  amostra = null,
) {
  const f = suave(abertura);
  if (f <= 0) return;
  x.save();
  x.globalAlpha *= Math.min(1, f * 2.8);
  x.scale(0.025 + f * 0.975, 0.18 + f * 0.82);
  x.imageSmoothingEnabled = true;
  const giro = t * p.ritmo;
  const pulso = 0.5 + Math.sin(t * 2.1) * 0.5;
  const w = (p.w + 11) * 2,
    h = (p.h + 10) * 2;
  x.save();
  x.clip(p.path);
  const fundo = x.createRadialGradient(-p.w * 0.15, -16, 2, 2, 5, p.h);
  fundo.addColorStop(0, "#02030a");
  fundo.addColorStop(0.54, "#080d1b");
  fundo.addColorStop(1, rgba(p.cor, 0.98));
  x.fillStyle = fundo;
  x.fillRect(-90, -108, 180, 216);
  if (amostra) refratar(x, p, t, w, h, amostra);
  if (atlas.complete && atlas.naturalWidth && p.horizonte >= 0) {
    x.globalAlpha *= 0.56;
    x.drawImage(
      atlas,
      p.horizonte * 88,
      0,
      88,
      144,
      -p.w * 1.29 + Math.sin(t * 0.53) * 4,
      -p.h - 6,
      p.w * 2.58,
      p.h * 2 + 12,
    );
    x.globalAlpha /= 0.56;
  }
  const turbulencia =
    p.motivo === "ferro" || p.motivo === "prisma" || p.motivo === "geada"
      ? 0.23
      : 0.51;
  pigmento(x, p.material, 0, 0, 143, 194, giro * turbulencia, 0.67);
  pigmento(
    x,
    p.luz,
    p.w * 0.18 * Math.sin(giro),
    -13,
    93,
    163,
    -giro * turbulencia,
    0.34,
  );
  x.save();
  x.translate(p.w * .08 * Math.sin(giro), -p.h * .05);
  x.strokeStyle = rgba(p.acento, .24);
  x.lineWidth = 2;
  x.stroke(p.garganta);
  x.restore();
  fluxos(x, p, t, detalhes);
  if (p.par) {
    for (const lado of [-1, 1]) {
      x.save();
      x.translate(p.w * lado * 0.43, lado * 8);
      x.rotate(lado * 0.16);
      x.scale(0.48, 0.78);
      x.strokeStyle = rgba(
        lado < 0 ? p.acento : p.cor,
        0.64 + pulso * lado * 0.17,
      );
      x.lineWidth = 2.9;
      x.stroke(p.path);
      pigmento(x, p.luz, 0, 0, 112, 164, lado * giro * 0.62, 0.68);
      x.restore();
    }
  }
  x.restore();
  x.drawImage(p.borda, -90, -108);
  pigmento(x, p.material, 0, p.h * 0.91, p.w * 4.6, 36, 0, 0.82 + pulso * 0.17);
  brilho(x, 0, p.h * 0.45, 40, rgba(p.cor, 0.26 + pulso * 0.1));
  if (p.corona) pigmento(x, p.luz, 0, -p.h * 0.91, 94, 26, 0, 0.72);
  if (detalhes) {
    for (let j = 0; j < 4; j++) {
      const ciclo = (t * (0.25 + (j % 4) * 0.055) + j * 0.618) % 1;
      const a = j * 2.399 + giro * 0.38;
      const xx = (p.w + 13 + ciclo * 22) * Math.cos(a);
      const yy = p.h * Math.sin(a) - ciclo * 27;
      const vel = p.motivo === "brasa" ? 9 : 4;
      x.strokeStyle = rgba(
        j % 3 ? p.cor : p.acento,
        Math.sin(ciclo * Math.PI) * 0.8,
      );
      x.beginPath();
      x.moveTo(xx, yy);
      x.quadraticCurveTo(
        xx + Math.sin(a) * vel,
        yy - 4,
        xx + Math.sin(a) * 2,
        yy - 7 - ciclo * vel,
      );
      x.lineWidth = j % 4 ? 0.7 : 1.4;
      x.stroke();
    }
  }
  x.restore();
}

export function portalNaTela(x, p, w, h, q, entrando, detalhes) {
  if (q >= 1) return;
  x.save();
  x.translate(w / 2, h / 2);
  const curva = entrando ? Math.sin(Math.PI * q) : 1 - suave(q);
  const escala = Math.min(w, h) / 148;
  x.globalAlpha = limitar(curva * (detalhes ? 0.77 : 0.44));
  x.globalCompositeOperation = "screen";
  const raio = escala * (entrando ? 49 + q * q * 340 : 91 - q * 78);
  pigmento(x, p.material, 0, 0, raio * 2.4, raio * 2.15, q * p.ritmo * 0.75);
  if (detalhes)
    pigmento(x, p.luz, -raio * .13, raio * .15, raio * 1.4, raio * 2.4, -q * .64, .35);
  x.restore();
}
