import { menu } from "./interface.js";
import { grauPratica, registrarPratica } from "./system-journey.js";
import { moverNoPiso } from "./ambientes.js";
import { s } from "./save.js";
import { CLASSES } from "./characters.js";
import { cls, vidaMax, ataque } from "./player.js";
import { runtime } from "./runtime.js";
import { grau } from "./progression.js";
import { sfx } from "./audio.js";
import { faiscas } from "./effects.js";
import { ferir } from "./combat.js";
const HAB = [
  ["Avanço", "z", 4, 1],
  ["Onda", "x", 8, 1],
  ["Cura", "v", 14, 3],
  ["Fúria", "f", 20, 5],
  ["Gelo", "r", 12, 8],
  ["Meteoro", "t", 10, 12],
  ["Barreira", "g", 18, 16],
];

function habilidade(n) {
  if (!HAB[n] || !runtime.ativo || runtime.rec[n] > 0 || s.lv < HAB[n][3])
    return;
  const ameaca = runtime.ms.some(
    (m) =>
      m.nasce <= 0 &&
      m.vida > 0 &&
      (n === 5 ||
        Math.hypot(m.x - runtime.h.x, m.y - runtime.h.y) <
          [170, 110, 200, 170, 140, 0, 200][n]),
  );
  if (n === 5 && !ameaca) return;
  const praticou = ameaca && (n !== 2 || runtime.h.vida < vidaMax());
  if (praticou) {
    const aprendido = s.sistema.marcas.ressonancia;
    registrarPratica(n);
    if (!aprendido && s.sistema.marcas.ressonancia) menu();
  }
  runtime.rec[n] = HAB[n][2] * (1 - 0.06 * grau(n) - 0.025 * grauPratica(n));
  const pm =
    (cls("mago") ? 1.6 : 1) * (1 + 0.15 * grau(n) + 0.04 * grauPratica(n));
  if (n === 4) {
    sfx(1200, 0.4, "triangle", 300);
    runtime.efeitos.push({
      onda: [runtime.h.x, runtime.h.y],
      t: 0.45,
      c: "#bff4ff",
    });
    for (const m of runtime.ms)
      if (
        m.nasce <= 0 &&
        Math.hypot(m.x - runtime.h.x, m.y - runtime.h.y) < 140
      ) {
        m.gelo = m.chefe ? 1 : 3;
        ferir(m, ataque() * 1.2 * pm);
      }
    return;
  }
  if (n === 5) {
    const a = runtime.ms
      .filter((m) => m.nasce <= 0)
      .sort(
        (p, q) =>
          Math.hypot(p.x - runtime.h.x, p.y - runtime.h.y) -
          Math.hypot(q.x - runtime.h.x, q.y - runtime.h.y),
      )[0];
    if (!a) {
      runtime.rec[n] = 0;
      return;
    }
    runtime.meteoros.push({ x: a.x, y: a.y, t: 0.6, pm });
    sfx(900, 0.6, "sawtooth", 60);
    return;
  }
  if (n === 6) {
    runtime.barreira = cls("guardiao") ? 7 : 5;
    sfx(400, 0.4, "sine", 800);
    return;
  }
  sfx(300 + n * 120, 0.3, "sawtooth", 900);
  if (n === 2) {
    runtime.h.vida = Math.min(
      vidaMax(),
      runtime.h.vida + vidaMax() * (cls("clerigo") ? 0.5 : 0.35),
    );
    runtime.efeitos.push({ aura: 1, t: 1 });
    return;
  }
  if (n === 3) {
    runtime.furia = 8;
    faiscas(runtime.h.x, runtime.h.y - 10, "#ff6a3c", 40, 100);
    return;
  }
  if (n === 0) {
    const x = runtime.h.x,
      y = runtime.h.y;
    moverNoPiso(
      runtime.h,
      Math.cos(runtime.h.ang) * 140,
      Math.sin(runtime.h.ang) * 140,
    );
    runtime.efeitos.push({
      linha: [x, y - 10, runtime.h.x, runtime.h.y - 10],
      t: 0.3,
    });
    for (const m of runtime.ms) {
      const dx = runtime.h.x - x,
        dy = runtime.h.y - y,
        k = Math.max(
          0,
          Math.min(
            1,
            ((m.x - x) * dx + (m.y - y) * dy) / (dx * dx + dy * dy || 1),
          ),
        );
      if (
        m.nasce <= 0 &&
        Math.hypot(m.x - x - dx * k, m.y - y - dy * k) < 28 * m.esc
      )
        ferir(m, ataque() * 2 * pm);
    }
  } else {
    runtime.efeitos.push({ onda: [runtime.h.x, runtime.h.y], t: 0.45 });
    runtime.tremor = 0.25;
    for (const m of runtime.ms)
      if (
        m.nasce <= 0 &&
        Math.hypot(m.x - runtime.h.x, m.y - runtime.h.y) < 110
      )
        ferir(m, ataque() * 2.6 * pm);
  }
}

function suprema() {
  if (!runtime.ativo || !s.classe || runtime.rec[7] > 0) return;
  runtime.rec[7] = 30;
  const c = s.classe,
    v = ataque(),
    todos = (f, cor) => {
      for (const m of runtime.ms)
        if (m.nasce <= 0) {
          f(m);
          runtime.efeitos.push({ onda: [m.x, m.y], t: 0.45, c: cor });
        }
    };
  runtime.tremor = 0.5;
  runtime.faixa = { txt: CLASSES[c][3] + "!", t: 1.6 };
  sfx(120, 0.8, "sawtooth", 900);
  if (c === "guerreiro")
    todos((m) => {
      ferir(m, v * 4);
      m.gelo = 1;
    }, "#ffb060");
  else if (c === "assassino")
    todos((m) => {
      for (let i = 0; i < 4; i++) ferir(m, v * 1.4);
    }, "#d27bff");
  else if (c === "mago") todos((m) => ferir(m, v * 5.5), "#6fd8ff");
  else if (c === "guardiao") {
    runtime.barreira = 10;
    runtime.h.vida = vidaMax();
  } else if (c === "arqueiro") {
    runtime.furia = 0;
    todos((m) => {
      if (Math.hypot(m.x - runtime.h.x, m.y - runtime.h.y) > 240) return;
      runtime.efeitos.push({
        linha: [runtime.h.x, runtime.h.y - 14, m.x, m.y - 14],
        t: 0.3,
      });
      ferir(m, v * 3.1);
    }, "#64dbc5");
  } else {
    runtime.h.vida = vidaMax();
    todos((m) => {
      ferir(m, v * 3);
      m.gelo = 2;
    }, "#fff2a8");
  }
}
export function pulsoIntervalar() {
  if (!s.sistema.marcas.ressonancia || !runtime.ativo || runtime.rec[8] > 0)
    return;
  runtime.rec[8] = 22;
  runtime.efeitos.push({
    onda: [runtime.h.x, runtime.h.y],
    t: 0.62,
    c: "#b998ff",
  });
  sfx(265, 0.44, "triangle", 990);
  for (const m of runtime.ms) {
    if (m.nasce > 0 || Math.hypot(m.x - runtime.h.x, m.y - runtime.h.y) > 115)
      continue;
    m.gelo = Math.max(m.gelo ?? 0, m.chefe ? 0.6 : 1.8);
    ferir(m, ataque() * 1.4);
  }
}
export { HAB, habilidade, suprema };
