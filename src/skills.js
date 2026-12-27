import { menu } from "./interface.js";
import { grauPratica, registrarPratica } from "./system-journey.js";
import { moverNoPiso } from "./ambientes.js";
import { s } from "./save.js";
import { CLASSES } from "./characters.js";
import { cls, vidaMax, ataque } from "./player.js";
import { runtime } from "./runtime.js";
import { grau } from "./progression.js";
import { ferir } from "./combat.js";
import { passivoArma } from "./equipment.js";
import {
  MOVIMENTOS,
  animarCombate,
  efeitoCombate,
  lancar,
  maoCombate,
} from "./combat-motion.js";

const HAB = [
  ["Avanço", "z", 4, 1],
  ["Onda", "x", 8, 1],
  ["Cura", "v", 14, 3],
  ["Fúria", "f", 20, 5],
  ["Gelo", "r", 12, 8],
  ["Meteoro", "t", 10, 12],
  ["Barreira", "g", 18, 16],
];
export const CHAVES_HABILIDADES = [
  "avanco",
  "onda",
  "cura",
  "furia",
  "gelo",
  "meteoro",
  "barreira",
];

const recargaEnergia = () => 1 - Math.min(20, s.energia) / 100;

const vivos = () => runtime.ms.filter((m) => m.nasce <= 0 && m.vida > 0);
const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const aoRedor = (o, raio) => vivos().filter((m) => distancia(o, m) < raio);

function restaurar(fracao, visual = "cura") {
  const h = runtime.h;
  h.vida = Math.min(
    vidaMax(),
    h.vida + vidaMax() * fracao * (passivoArma("cura") ? 1.12 : 1),
  );
  efeitoCombate(visual, h.x, h.y - 12, 39, 0, 0.73);
}

function executar(n, h, pm, alvo) {
  const v = ataque() * pm;
  switch (n) {
    case 0: {
      const x = h.x,
        y = h.y;
      moverNoPiso(h, Math.cos(h.ang) * 140, Math.sin(h.ang) * 140);
      if (cls("assassino")) {
        runtime.efeitos.push({ fantasma: { x, y }, t: 0.33 });
        runtime.efeitos.push({
          fantasma: { x: (x + h.x) / 2, y: (y + h.y) / 2 },
          t: 0.26,
        });
      }
      const dx = h.x - x,
        dy = h.y - y;
      efeitoCombate(
        cls("assassino") ? "eclipse" : "estocada",
        x,
        y - 9,
        Math.max(28, Math.hypot(dx, dy)),
        h.ang,
        0.38,
      );
      for (const m of vivos()) {
        const k = Math.max(
          0,
          Math.min(
            1,
            ((m.x - x) * dx + (m.y - y) * dy) / (dx * dx + dy * dy || 1),
          ),
        );
        if (Math.hypot(m.x - x - dx * k, m.y - y - dy * k) < 28 * m.esc)
          ferir(m, v * 2);
      }
      break;
    }
    case 1:
      efeitoCombate("ventania", h.x, h.y - 9, 110, h.ang, 0.51);
      efeitoCombate("ventania", h.x, h.y - 9, 110, h.ang + Math.PI, 0.47);
      runtime.tremor = 0.25;
      for (const m of aoRedor(h, 110)) ferir(m, v * 2.6);
      break;
    case 2:
      restaurar(cls("clerigo") ? 0.5 : 0.35);
      break;
    case 3:
      runtime.furia = 8;
      efeitoCombate("brasa", h.x, h.y - 11, 47, 0, 0.63);
      break;
    case 4:
      efeitoCombate("gelo", h.x, h.y - 7, 140, 0, 0.68);
      for (const m of aoRedor(h, 140)) {
        m.gelo = m.chefe ? 1 : 3;
        ferir(m, v * 1.2);
      }
      break;
    case 5: {
      const ponto = { x: alvo.x, y: alvo.y };
      lancar(
        "meteoro",
        { x: ponto.x - 135, y: ponto.y - 305 },
        ponto,
        620,
        () => {
          efeitoCombate("meteoro", ponto.x, ponto.y, 100, 0, 0.65);
          runtime.tremor = 0.35;
          for (const m of aoRedor(ponto, 100)) ferir(m, v * 4);
        },
      );
      break;
    }
    case 6:
      runtime.barreira = cls("guardiao") ? 7 : 5;
      efeitoCombate("escudo", h.x, h.y - 10, 44, 0, 0.67);
      break;
  }
}

function habilidade(n) {
  const h = runtime.h;
  if (
    !HAB[n] ||
    !runtime.ativo ||
    runtime.rec[n] > 0 ||
    s.lv < HAB[n][3] ||
    h.golpe > 0
  )
    return;
  const alvo =
    n === 5
      ? vivos().sort((a, b) => distancia(a, h) - distancia(b, h))[0]
      : null;
  if (n === 5 && !alvo) return;
  const praticou =
    Boolean(alvo) ||
    aoRedor(h, [170, 110, 200, 170, 140, 0, 200][n]).length > 0;
  if (praticou && (n !== 2 || h.vida < vidaMax())) {
    const aprendido = s.sistema.marcas.ressonancia;
    registrarPratica(n);
    if (!aprendido && s.sistema.marcas.ressonancia) menu();
  }
  runtime.rec[n] =
    HAB[n][2] *
    (1 - 0.06 * grau(n) - 0.025 * grauPratica(n)) *
    recargaEnergia();
  const pm =
    (cls("mago") ? 1.6 : 1) *
    (1 + 0.15 * grau(n) + 0.04 * grauPratica(n)) *
    (passivoArma("magia") ? 1.08 : 1);
  animarCombate(h, MOVIMENTOS[CHAVES_HABILIDADES[n]], () =>
    executar(n, h, pm, alvo),
  );
}

const contatoSupremo = {
  guerreiro(h, v) {
    efeitoCombate("impacto", h.x, h.y, 105, h.ang, 0.67);
    for (const m of vivos()) {
      efeitoCombate("impacto", m.x, m.y, 30, 0, 0.48);
      ferir(m, v * 4);
      m.gelo = 1;
    }
  },
  assassino(h, v) {
    for (const m of vivos()) {
      efeitoCombate("eclipse", m.x, m.y - 9, 45, h.ang, 0.58);
      for (let i = 0; i < 4; i++) ferir(m, v * 1.4);
    }
  },
  mago(h, v) {
    for (const m of vivos()) {
      efeitoCombate("raio", m.x, m.y - 14, 51, 0, 0.67);
      ferir(m, v * 5.5 * (passivoArma("magia") ? 1.08 : 1));
    }
  },
  guardiao(h) {
    runtime.barreira = 10;
    h.vida = vidaMax();
    efeitoCombate("escudo", h.x, h.y - 9, 56, 0, 0.79);
  },
  arqueiro(h, v) {
    runtime.furia = 0;
    for (const m of aoRedor(h, 240)) {
      lancar("flecha", maoCombate(h), { x: m.x, y: m.y - 9 }, 495, (p) => {
        efeitoCombate("estocada", p.x, p.y, 29, p.ang, 0.37);
        if (
          runtime.ms.includes(m) &&
          Math.hypot(m.x - p.x, m.y - 9 - p.y) < 30 * m.esc
        )
          ferir(m, v * 3.1);
      });
    }
  },
  clerigo(h, v) {
    restaurar(1, "purifica");
    for (const m of vivos()) {
      efeitoCombate("purifica", m.x, m.y - 5, 33, 0, 0.61);
      ferir(m, v * 3);
      m.gelo = 2;
    }
  },
};

function suprema() {
  const h = runtime.h,
    c = s.classe;
  if (
    !runtime.ativo ||
    !Object.hasOwn(contatoSupremo, c) ||
    runtime.rec[7] > 0 ||
    h.golpe > 0
  )
    return;
  runtime.rec[7] = 30 * recargaEnergia();
  runtime.faixa = { txt: CLASSES[c][3] + "!", t: 1.6 };
  const v = ataque();
  animarCombate(h, MOVIMENTOS[c], () => {
    runtime.tremor = 0.5;
    contatoSupremo[c](h, v);
  });
}

export function pulsoIntervalar() {
  const h = runtime.h;
  if (
    !s.sistema.marcas.ressonancia ||
    !runtime.ativo ||
    runtime.rec[8] > 0 ||
    h.golpe > 0
  )
    return;
  runtime.rec[8] = 22 * recargaEnergia();
  animarCombate(h, MOVIMENTOS.pulso, () => {
    efeitoCombate("pulso", h.x, h.y - 7, 115, 0, 0.62);
    for (const m of aoRedor(h, 115)) {
      m.gelo = Math.max(m.gelo ?? 0, m.chefe ? 0.6 : 1.8);
      ferir(m, ataque() * 1.4);
    }
  });
}
export { HAB, habilidade, suprema };
