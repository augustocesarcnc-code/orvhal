import { brilho } from "./canvas.js";
import { MOVIMENTOS } from "./combat-motion.js";
import { s } from "./save.js";
import {
  gerador,
  limitar,
  movimentoReduzido,
  pigmento,
  plasma,
  rgba,
  suave,
  superficie,
} from "./vfx-textures.js";

const TAM = 144,
  QUADROS = 18,
  COLUNAS = 6,
  TAU = Math.PI * 2;
const ESPECTRO = {
  punho: [[205, 181, 147], [255, 244, 218], "ar"],
  corte: [[105, 181, 231], [231, 251, 255], "gume"],
  estocada: [[110, 165, 251], [222, 246, 255], "gume"],
  avanco: [[74, 178, 250], [188, 251, 255], "ar"],
  avancoSombra: [[179, 73, 228], [246, 162, 255], "ar"],
  ventania: [[77, 195, 224], [216, 253, 255], "gume"],
  eclipse: [[154, 40, 215], [253, 201, 255], "gume"],
  brasa: [[251, 89, 34], [255, 225, 132], "fogo"],
  furia: [[238, 46, 57], [255, 177, 108], "fogo"],
  impacto: [[184, 117, 74], [255, 216, 157], "pedra"],
  cura: [[60, 216, 164], [210, 255, 191], "vida"],
  gelo: [[67, 172, 253], [213, 250, 255], "cristal"],
  meteoro: [[251, 103, 22], [255, 236, 168], "fogo"],
  escudo: [[167, 152, 250], [222, 241, 255], "vidro"],
  pulso: [[149, 88, 251], [171, 245, 255], "vazio"],
  raio: [[86, 131, 255], [242, 249, 255], "raio"],
  purifica: [[240, 179, 71], [255, 251, 211], "vida"],
  flecha: [[81, 217, 158], [224, 255, 200], "ar"],
  arcano: [[135, 94, 251], [233, 211, 255], "vazio"],
  supGuerreiro: [[250, 104, 46], [255, 237, 175], "pedra"],
  supAssassino: [[137, 42, 225], [252, 173, 249], "gume"],
  supGuardiao: [[247, 172, 63], [255, 250, 197], "vidro"],
  supMago: [[95, 99, 255], [235, 248, 255], "raio"],
  supArqueiro: [[60, 205, 145], [227, 255, 177], "ar"],
  supClerigo: [[245, 177, 65], [255, 248, 208], "vida"],
};

const atlas = new Map();
const icones = new Map();
const atan = (x, y) => Math.atan2(y, x);
const seno = (q) => Math.sin(Math.PI * limitar(q));
const ponto = (a, r, achatado = 1) => [
  Math.cos(a) * r,
  Math.sin(a) * r * achatado,
];

function faixa(x, pontos, cores, largura, alpha = 1) {
  x.save();
  const [a, b] = pontos[0];
  const [c, d] = pontos.at(-1);
  const tinta = x.createLinearGradient(a, b, c, d);
  tinta.addColorStop(0, rgba(cores[0], 0));
  tinta.addColorStop(0.42, rgba(cores[0], 0.52 * alpha));
  tinta.addColorStop(0.9, rgba(cores[1], 0.98 * alpha));
  tinta.addColorStop(1, rgba(cores[1], 0.2 * alpha));
  x.lineCap = "round";
  x.lineJoin = "round";
  x.beginPath();
  x.moveTo(a, b);
  for (let i = 1; i < pontos.length - 1; i++) {
    const [u, v] = pontos[i],
      [r, s] = pontos[i + 1];
    x.quadraticCurveTo(u, v, (u + r) / 2, (v + s) / 2);
  }
  x.lineTo(c, d);
  for (const peso of [2.6, 1, 0.24]) {
    x.strokeStyle = peso === 2.6 ? rgba(cores[0], alpha * 0.17) : tinta;
    x.lineWidth = Math.max(0.35, largura * peso);
    x.stroke();
  }
  x.restore();
}

function onda(x, r, t, cores, grossura = 3, achatado = 0.43) {
  for (let i = 0; i < 5; i++) {
    const pontos = Array.from({ length: 11 }, (_, j) => {
      const a = (i * TAU) / 5 + j * 0.125 + t * 0.35;
      return ponto(a, r + Math.sin(j * 0.8 + i) * 1.7, achatado);
    });
    faixa(x, pontos, cores, grossura, 0.84);
  }
}

function fagulhas(x, t, rng, cores, qtd, alcance, sobe = false) {
  for (let i = 0; i < qtd; i++) {
    const a = rng() * TAU,
      dist = rng() * alcance + 4;
    const impulso = 1 - (1 - t) ** (sobe ? 1.1 : 2.5);
    const [u, v] = ponto(a, dist * impulso, 0.59);
    const yy = v - (sobe ? t * 49 * rng() : Math.sin(t * Math.PI) * 13);
    const l = rng() * (sobe ? 11 : 8) * (1 - t);
    x.strokeStyle = rgba(i % 4 ? cores[0] : cores[1], 0.63 + rng() * 0.36);
    x.lineWidth = 0.5 + rng() * 1.15;
    x.beginPath();
    x.moveTo(u, yy);
    x.lineTo(u - Math.cos(a) * l, yy + (sobe ? l : -Math.sin(a) * l));
    x.stroke();
  }
}

function lasca(x, u, v, altura, largura, giro, cores, pedra = false) {
  x.save();
  x.translate(u, v);
  x.rotate(giro);
  const g = x.createLinearGradient(-largura, 0, largura, -altura);
  g.addColorStop(0, pedra ? "#171023" : rgba(cores[0], 0.14));
  g.addColorStop(0.58, rgba(cores[0], 0.83));
  g.addColorStop(1, rgba(cores[1], 0.95));
  x.fillStyle = g;
  x.beginPath();
  x.moveTo(-largura, 1);
  x.lineTo(-largura * 0.72, -altura * 0.61);
  x.lineTo(largura * 0.22, -altura);
  x.lineTo(largura, -altura * 0.3);
  x.lineTo(largura * 0.42, 3);
  x.closePath();
  x.fill();
  x.strokeStyle = rgba(cores[1], 0.57);
  x.lineWidth = 0.75;
  x.stroke();
  x.restore();
}

function ramo(x, u, v, dx, dy, rng, cores, peso) {
  const pts = [[u, v]];
  for (let i = 1; i <= 9; i++) {
    const f = i / 9;
    pts.push([
      u + f * dx + (rng() - 0.5) * 17 * seno(f),
      v + f * dy + (rng() - 0.5) * 9,
    ]);
  }
  faixa(x, pts, cores, peso);
  for (const i of [2, 5, 7]) {
    const [a, b] = pts[i];
    const desvio = (i % 3 ? 1 : -1) * (9 + 13 * rng());
    faixa(
      x,
      [
        [a, b],
        [a + desvio * 0.53, b + 7],
        [a + desvio, b + 14],
      ],
      cores,
      peso * 0.46,
    );
  }
}

function desenharQuadro(x, id, t) {
  const estilo = ESPECTRO[id];
  const [cor, claro, familia] = estilo;
  const suprema = id.startsWith("sup");
  const seed = id.length * 113 + id.charCodeAt(0) * 5 + 7;
  const rng = gerador(seed);
  const tex = plasma(cor, seed);
  const nucleo = plasma(claro, seed + 16);
  const apertura = 1 - (1 - t) ** 2.4;
  const r = 13 + 55 * apertura;
  x.globalAlpha = (1 - suave((t - 0.48) / 0.52)) * (0.73 + seno(t) * 0.27);
  if (t < 0.33) brilho(x, 0, 0, 58, rgba(cor, 0.14 * (1 - t * 3)));
  x.globalCompositeOperation = "screen";
  pigmento(x, tex, 0, 9, r * 2.25, r * 1.24, t * 0.52, 0.84);
  switch (familia) {
    case "gume": {
      const leques =
        id === "supAssassino"
          ? 4
          : id === "eclipse"
            ? 2
            : id === "ventania"
              ? 3
              : 1;
      for (let i = 0; i < leques; i++) {
        const base =
          -1.48 + i * (id === "eclipse" ? 1.44 : 2.29) + apertura * 0.7;
        const curva = Array.from({ length: 20 }, (_, j) => {
          const f = j / 19,
            a = base + f * (id === "estocada" ? 1.04 : 2.55);
          return ponto(
            a,
            r * (0.64 + seno(f) * 0.31) + i * 3,
            id === "ventania" ? 0.54 : 0.87,
          );
        });
        faixa(x, curva, estilo, suprema ? 9 : 6);
        for (let j = 2; j < curva.length; j += 3) {
          const [u, v] = curva[j],
            [a, b] = curva[j - 2];
          pigmento(
            x,
            j % 2 ? nucleo : tex,
            u,
            v,
            32 + j,
            9 + (j % 4) * 2,
            atan(u - a, v - b),
            0.75,
          );
        }
      }
      break;
    }
    case "ar": {
      if (id === "supArqueiro") {
        for (let i = 0; i < 9; i++) {
          const a = -1.84 + i * 0.46,
            d = 25 + r * (0.45 + rng() * 0.56);
          const [u, v] = ponto(a, d, 0.54);
          faixa(
            x,
            [
              [0, -6],
              [u * 0.64, v * 0.69],
              [u, v],
            ],
            estilo,
            2.8,
          );
          pigmento(x, nucleo, u, v, 25, 8, atan(u, v), 0.86);
        }
        onda(x, r * 0.87, t, estilo, 1.8);
      } else {
        for (let i = 0; i < 9; i++) {
          const u = rng() * r - 31,
            v = (rng() - 0.5) * r * 0.64;
          const d = r * 0.52 + rng() * 17;
          faixa(
            x,
            [
              [u - d, v * 0.9],
              [u, v],
              [u + d * 0.83, v * 0.37],
            ],
            estilo,
            0.8 + rng() * 3,
          );
          pigmento(x, tex, u, v, d * 2, 7 + rng() * 15, -v * 0.006, 0.72);
        }
      }
      break;
    }
    case "pedra":
    case "fogo": {
      const solo = familia === "pedra";
      onda(x, r, -t, estilo, t < 0.35 ? 4.6 : 1.9);
      if (solo && suprema) onda(x, r * 0.79, t + 0.2, estilo, 2.3);
      for (let i = 0; i < (suprema ? 14 : 10); i++) {
        const a = i * 2.399 + 0.3,
          d = r * (0.3 + rng() * 0.68);
        const [u, v] = ponto(a, d, 0.4);
        const h = (5 + rng() * 36) * seno(t * 0.83 + 0.15);
        if (solo) {
          ramo(x, u * 0.23, v * 0.23, u * 0.77, v * 0.77, rng, estilo, 1.4);
          x.globalCompositeOperation = "source-over";
          lasca(
            x,
            u,
            v - h * 0.42,
            h * 0.45 + 3,
            4 + rng() * 5,
            a * t,
            estilo,
            true,
          );
          x.globalCompositeOperation = "screen";
        }
        pigmento(
          x,
          i % 4 ? tex : nucleo,
          u,
          v - h * 0.62,
          24 + h * 0.61,
          16 + h,
          Math.sin(a) * 0.6,
          0.9,
        );
      }
      break;
    }
    case "cristal": {
      onda(x, r, t, estilo, 2.3);
      x.globalCompositeOperation = "source-over";
      for (let i = 0; i < 18; i++) {
        const a = i * 2.399,
          d = r * (0.21 + rng() * 0.74);
        const [u, v] = ponto(a, d, 0.46);
        const h = (9 + rng() * 33) * apertura;
        lasca(x, u, v + 8, h, 2 + rng() * 6, u / 100, estilo);
        pigmento(x, nucleo, u, v - h * 0.7, 11, 20, u / 100, 0.68);
      }
      x.globalCompositeOperation = "screen";
      break;
    }
    case "vidro": {
      onda(x, r, 0, estilo, 2.4);
      const veios = suprema ? 10 : 6;
      for (let i = 0; i < veios; i++) {
        const c = i / (veios - 1) - 0.5;
        const base = r * c * 2;
        const pontos = Array.from({ length: 10 }, (_, k) => {
          const a = k / 9,
            curvatura = seno(a);
          return [base * (0.16 + 0.8 * curvatura), 20 - r * a * 1.22];
        });
        faixa(x, i % 3 ? pontos : pontos.reverse(), estilo, i % 3 ? 1.5 : 3);
        pigmento(
          x,
          i % 2 ? tex : nucleo,
          base * 0.62,
          -r * 0.38,
          28,
          r * 1.35,
          c * 0.48,
          0.7,
        );
      }
      break;
    }
    case "vida": {
      onda(x, r * 0.84, -t, estilo, 2.0);
      const colunas = suprema ? 7 : id === "purifica" ? 4 : 3;
      for (let i = 0; i < colunas; i++) {
        const a = t * 2.1 + (i * TAU) / colunas;
        const [u, v] = ponto(a, r * (suprema ? 0.73 : 0.38), 0.29);
        const h = 21 + rng() * 38;
        faixa(
          x,
          [
            [u, v + 18],
            [u - 11 * Math.sin(a), v - h * 0.4],
            [u + 6, v - h],
          ],
          estilo,
          2.6,
        );
        pigmento(
          x,
          i % 2 ? nucleo : tex,
          u,
          v - h * 0.43,
          22 + rng() * 16,
          h * 2,
          0.17 * Math.sin(a),
          0.92,
        );
      }
      break;
    }
    case "vazio": {
      for (let i = 0; i < (id === "pulso" ? 4 : 2); i++) {
        const rr = r * (0.48 + i * 0.16);
        onda(
          x,
          rr,
          t + i * 1.32,
          i % 2 ? [claro, cor] : estilo,
          i % 2 ? 1.3 : 3.8,
          0.49 + i * 0.05,
        );
      }
      pigmento(x, nucleo, 0, -3, r * 1.36, 64, t * 3, 0.76);
      break;
    }
    case "raio": {
      const n = suprema ? 5 : 2;
      for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) / 2) * 19 + rng() * 7;
        const v = 20 + rng() * 27;
        ramo(
          x,
          u,
          v,
          (rng() - 0.5) * 44,
          -90 - rng() * 19,
          rng,
          estilo,
          suprema ? 4.7 : 3.4,
        );
        pigmento(x, nucleo, u, v - 11, 40, 46, 0, 0.89);
      }
      onda(x, r * 0.73, t, estilo, 2.1);
      break;
    }
  }
  fagulhas(
    x,
    t,
    rng,
    estilo,
    suprema ? 43 : 23,
    69,
    ["vida", "fogo", "vidro"].includes(familia),
  );
}

function folha(id) {
  if (atlas.has(id)) return atlas.get(id);
  const c = superficie(TAM * COLUNAS, TAM * (QUADROS / COLUNAS));
  const x = c.getContext("2d");
  for (let i = 0; i < QUADROS; i++) {
    const a = (i % COLUNAS) * TAM,
      b = Math.floor(i / COLUNAS) * TAM;
    x.save();
    x.beginPath();
    x.rect(a, b, TAM, TAM);
    x.clip();
    x.translate(a + TAM / 2, b + TAM / 2);
    x.scale(TAM / 160, TAM / 160);
    desenharQuadro(x, id, (i + 0.4) / QUADROS);
    x.restore();
  }
  atlas.set(id, c);
  return c;
}

export function prepararArteCombate() {
  const fila = Object.keys(ESPECTRO);
  const continuar = () => {
    if (!fila.length) return;
    const gerar = () => {
      folha(fila.shift());
      continuar();
    };
    if (typeof requestIdleCallback === "function")
      requestIdleCallback(gerar, { timeout: 900 });
    else setTimeout(gerar, 78);
  };
  continuar();
}

function pintarProjetil(x, p) {
  const estilo = ESPECTRO[p.tipo];
  const [cor, claro] = estilo;
  const fogo = p.tipo === "meteoro",
    flecha = p.tipo === "flecha";
  const t = p.tempo ?? 0;
  const r = fogo ? 1.9 : flecha ? 0.77 : 1.11;
  x.save();
  x.translate(p.x, p.y);
  x.rotate(p.ang);
  if (fogo && p.b) {
    x.save();
    x.rotate(-p.ang);
    x.translate(p.b.x - p.x, p.b.y - p.y);
    x.scale(1.5, 0.53);
    brilho(x, 0, 0, 29 + 26 * limitar(t / p.dur), rgba(cor, 0.41));
    x.restore();
  }
  x.scale(r, r);
  x.globalCompositeOperation = "screen";
  const tex = plasma(cor, 714);
  pigmento(x, tex, -27, 0, 94, fogo ? 45 : 24, Math.sin(t * 9) * 0.14, 0.94);
  pigmento(x, plasma(claro, 715), -3, 0, 53, fogo ? 27 : 16, t * 4, 0.82);
  for (let i = -1; i <= 1; i++) {
    const w = Math.sin(t * 14 + i * 1.4) * 4;
    faixa(
      x,
      [
        [-52, i * 7],
        [-29, i * 7 + w],
        [-9, i * 2 - w],
        [8, 0],
      ],
      estilo,
      fogo ? 3.7 : 1.8,
    );
  }
  x.globalCompositeOperation = "source-over";
  if (flecha) {
    x.strokeStyle = "#eddfaa";
    x.lineWidth = 1.4;
    x.beginPath();
    x.moveTo(-17, 0);
    x.lineTo(11, 0);
    x.stroke();
    lasca(x, 9, 0, 8, 2.7, Math.PI / 2, estilo);
  } else if (fogo) {
    lasca(
      x,
      -2,
      3,
      10,
      5.5,
      t * 6,
      [
        [170, 74, 42],
        [255, 177, 107],
      ],
      true,
    );
  }
  x.restore();
}

function pintarRastro(x, o) {
  const v = o.rastroArma;
  if (!v || v.length < 2) return;
  const cor = ESPECTRO[v.at(-1).tipo] ?? ESPECTRO.corte;
  x.save();
  x.globalCompositeOperation = "screen";
  x.fillStyle = rgba(cor[0], 0.24);
  x.beginPath();
  v.forEach((p, i) => (i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y)));
  for (let i = v.length - 1; i >= 0; i--) x.lineTo(v[i].maoX, v[i].maoY);
  x.closePath();
  x.fill();
  faixa(
    x,
    v.map((p) => [p.x, p.y]),
    cor,
    2.3,
  );
  x.restore();
}

export function pintarPreparacao(x, o, noChao = false) {
  const a = o.movimento;
  if (!a || !ESPECTRO[a.perfil.efeito]) return;
  const { perfil, decorrido } = a;
  const p = limitar(decorrido / perfil.impacto);
  const [cor, claro, familia] = ESPECTRO[perfil.efeito];
  const escola = ESPECTRO[MOVIMENTOS[a.classe]?.efeito]?.[0] ?? cor;
  const cima =
    perfil.suprema ||
    ["vida", "vidro", "vazio", "raio", "cristal", "fogo"].includes(familia);
  if (noChao ? !cima : p >= 1) return;
  x.save();
  x.imageSmoothingEnabled = true;
  x.globalCompositeOperation = "screen";
  if (noChao) {
    const tam = perfil.suprema ? 152 : 87;
    pigmento(
      x,
      plasma(cor, 931),
      o.x,
      o.y + 10,
      tam * (0.5 + p),
      tam * 0.42,
      0,
      (0.52 + p * 0.29) * (a.executado ? 0.75 : 1),
    );
    pigmento(
      x,
      plasma(escola, 932),
      o.x,
      o.y + 8,
      tam * 0.61,
      tam * 0.23,
      -0.12,
      0.54,
    );
  } else {
    const mao = o.rastroArma?.at(-1) ?? { maoX: o.x, maoY: o.y - 14 };
    pigmento(
      x,
      plasma(claro, 933),
      mao.maoX,
      mao.maoY,
      26 + p * 28,
      9 + p * 18,
      o.ang ?? 0,
      p * 0.9,
    );
    pigmento(
      x,
      plasma(escola, 932),
      mao.maoX,
      mao.maoY,
      42 * p,
      28 * p,
      (o.ang ?? 0) + 0.42,
      p * 0.74,
    );
  }
  x.restore();
}

function pintarAssinatura(x, marca) {
  if (!marca) return;
  const { classe, pose, tempo } = marca;
  const estilo = ESPECTRO[MOVIMENTOS[classe]?.efeito];
  if (!estilo) return;
  const q = limitar(tempo / 0.46),
    r = 22 + q * 53;
  const [, luz] = estilo;
  const tex = plasma(luz, 966);
  x.save();
  x.translate(marca.x, marca.y - 9);
  x.globalAlpha *= (1 - q) ** 1.18;
  x.globalCompositeOperation = "screen";
  if (pose === "slash" || pose === "estocada") x.rotate(marca.ang);
  switch (classe) {
    case "guerreiro":
      for (let i = -1; i <= 1; i++) {
        const y = i * 12;
        faixa(
          x,
          [
            [-r, y + 13],
            [-r * 0.44, y],
            [r * 0.32, y - 6],
            [r, y - 24],
          ],
          estilo,
          2.9,
        );
        pigmento(x, tex, r * 0.8, y - 17, 39, 9, -0.34, 0.76);
      }
      break;
    case "assassino":
      for (const lado of [-1, 1]) {
        faixa(
          x,
          [
            [-r * 0.8, lado * 17],
            [-r * 0.25, lado * 48],
            [r * 0.29, lado * r * 0.66],
            [r, lado * 8],
          ],
          estilo,
          2.7,
        );
        pigmento(
          x,
          tex,
          -lado * 14,
          lado * r * 0.66,
          62,
          13,
          -lado * 0.15,
          0.76,
        );
      }
      break;
    case "guardiao":
      for (let i = -2; i <= 2; i++) {
        const u = r * i * 0.4;
        const y = 17 - i * i * 3;
        faixa(
          x,
          [
            [u, y],
            [u * 1.06, y - 20],
            [u * 0.78, y - 44],
          ],
          estilo,
          2.4,
        );
        pigmento(x, tex, u, y - 19, 17, 53, i * -0.1, 0.65);
      }
      break;
    case "mago":
      for (let i = 0; i < 3; i++) {
        const a = (i * TAU) / 3 + q * 4;
        const [u, v] = ponto(a, r * 0.7, 0.55);
        ramo(
          x,
          u * 0.19,
          v * 0.21 - 13,
          u * 0.81,
          v * 0.79 - 5,
          gerador(704 + i * 25),
          estilo,
          1.8,
        );
        pigmento(x, tex, u, v - 18, 22, 17, a, 0.65);
      }
      break;
    case "arqueiro":
      for (let i = -2; i <= 2; i++) {
        const a = i * 0.29 - 0.43;
        const [u, v] = ponto(a, r + 14, 0.81);
        faixa(
          x,
          [
            [-14, -7],
            [u * 0.42, v * 0.41],
            [u, v],
          ],
          estilo,
          1.8,
        );
        pigmento(x, tex, u, v, 33, 8, a, 0.84);
      }
      break;
    case "clerigo":
      for (let i = 0; i < 5; i++) {
        const a = (i * TAU) / 5 + q * 1.6;
        const [u, v] = ponto(a, r * 0.78, 0.64);
        faixa(
          x,
          [
            [u * 0.4, v + 9],
            [u + 9, v - 8],
            [u - 5, v - 22],
          ],
          estilo,
          1.55,
        );
        pigmento(x, tex, u - 8, v - 24, 16, 26, Math.cos(a) * 0.6, 0.69);
      }
      break;
  }
  x.restore();
}

export function pintarArteCombate(x, o, visivel = () => true) {
  x.save();
  x.imageSmoothingEnabled = true;
  if (!movimentoReduzido.matches && s.cfg.part) {
    pintarRastro(x, o);
    pintarAssinatura(x, o.assinaturaCombate);
  }
  for (const e of o.arteCombate ?? []) {
    if (!visivel(e.x, e.y, e.raio)) continue;
    x.save();
    x.translate(e.x, e.y);
    const estilo = ESPECTRO[e.tipo];
    const q = Math.min(QUADROS - 1, Math.floor((e.tempo / e.dur) * QUADROS));
    const tamanho = e.raio * 2;
    if (["gume", "ar"].includes(estilo[2])) x.rotate(e.ang);
    x.drawImage(
      folha(e.tipo),
      (q % COLUNAS) * TAM,
      Math.floor(q / COLUNAS) * TAM,
      TAM,
      TAM,
      -e.raio,
      -e.raio,
      tamanho,
      tamanho,
    );
    x.restore();
  }
  for (const p of o.projeteis ?? [])
    if (visivel(p.x, p.y, p.tipo === "meteoro" ? 108 : 58))
      pintarProjetil(x, p);
  x.restore();
}

// Cada suprema afeta a composição de tela com a mesma matéria do impacto.
const CLIMAX = {
  supGuerreiro: [
    [0.31, 0.72, 0.66, 0.15, -0.33],
    [0.69, 0.7, 0.6, 0.14, 0.31],
  ],
  supAssassino: [
    [0.29, 0.37, 0.59, 0.13, -0.45],
    [0.7, 0.59, 0.61, 0.12, 0.48],
  ],
  supGuardiao: [
    [0.29, 0.5, 0.38, 0.72, -0.22],
    [0.71, 0.5, 0.38, 0.72, 0.22],
  ],
  supMago: [
    [0.38, 0.32, 0.19, 0.8, 0.15],
    [0.62, 0.34, 0.17, 0.83, -0.17],
  ],
  supArqueiro: [
    [0.37, 0.64, 0.65, 0.1, -0.28],
    [0.62, 0.36, 0.66, 0.1, -0.36],
  ],
  supClerigo: [
    [0.5, 0.67, 0.74, 0.41, 0.01],
    [0.5, 0.32, 0.36, 0.53, 0.06],
  ],
};

export function pintarClimax(x, o, w, h) {
  const c = o.cinemaCombate;
  if (!c || movimentoReduzido.matches || !s.cfg.part) return;
  const q = limitar(c.tempo / c.dur);
  const [cor, claro] = ESPECTRO[c.tipo];
  const onda = seno(q);
  const r = Math.min(w, h) * (0.42 + q * 0.35);
  x.save();
  const vinheta = x.createRadialGradient(
    w * 0.5,
    h * 0.51,
    r * 0.21,
    w * 0.5,
    h * 0.51,
    r * 1.29,
  );
  vinheta.addColorStop(0, "transparent");
  vinheta.addColorStop(0.59, "transparent");
  vinheta.addColorStop(1, rgba(cor, onda * 0.25));
  x.fillStyle = vinheta;
  x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = "screen";
  const arte = plasma(claro, 242);
  for (const [u, v, tw, th, ang] of CLIMAX[c.tipo]) {
    pigmento(
      x,
      arte,
      w * u,
      h * v,
      w * tw * (0.76 + q * 0.4),
      h * th,
      ang,
      onda * 0.24,
    );
  }
  x.restore();
}

export function iconeCombate(tipo) {
  if (icones.has(tipo)) return icones.get(tipo);
  const c = superficie(54, 54);
  const x = c.getContext("2d");
  const estilo = ESPECTRO[tipo];
  const g = x.createLinearGradient(1, 1, 53, 53);
  g.addColorStop(0, "#162844");
  g.addColorStop(1, "#0b101c");
  x.fillStyle = g;
  x.fillRect(0, 0, 54, 54);
  x.strokeStyle = rgba(estilo[0], 0.72);
  x.strokeRect(1, 1, 52, 52);
  if (["flecha", "meteoro", "arcano"].includes(tipo)) {
    x.translate(29, 24);
    x.scale(0.71, 0.71);
    pintarProjetil(x, { tipo, x: 6, y: 2, ang: -0.56 });
  } else {
    x.translate(27, 27);
    x.scale(0.42, 0.42);
    desenharQuadro(x, tipo, 0.43);
  }
  const img = `<img class="icone-combate" alt="" width="27" height="27" draggable="false" src="${c.toDataURL()}">`;
  icones.set(tipo, img);
  return img;
}

export function pintarProtecao(x, o, t, barreira, furia, classe) {
  if (barreira <= 0 && furia <= 0) return;
  x.save();
  x.globalCompositeOperation = "screen";
  x.imageSmoothingEnabled = true;
  if (barreira > 0) {
    const [cor, claro] =
      ESPECTRO[classe === "guardiao" ? "supGuardiao" : "escudo"];
    const tex = plasma(cor, 621);
    const alpha = Math.min(1, barreira * 3);
    pigmento(
      x,
      tex,
      o.x,
      o.y - 14,
      65,
      78,
      Math.sin(t * 0.0016) * 0.22,
      0.58 * alpha,
    );
    for (const lado of [-1, 1]) {
      const flex = Math.sin(t * 0.0021 + lado) * 4;
      faixa(
        x,
        [
          [o.x + lado * 9, o.y + 9],
          [o.x + lado * (33 + flex), o.y - 7],
          [o.x + lado * 24, o.y - 30],
          [o.x + lado * 7, o.y - 49],
        ],
        [cor, claro],
        1.9,
        alpha,
      );
    }
  }
  if (furia > 0)
    pigmento(
      x,
      plasma(ESPECTRO.furia[0], 622),
      o.x,
      o.y - 10,
      44,
      61,
      Math.sin(t * 0.004) * 0.2,
      Math.min(0.69, furia),
    );
  x.restore();
}
