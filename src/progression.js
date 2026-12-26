import { vidaMax } from "./player.js";
import { GEMAS } from "./catalogs.js";
import { s } from "./save.js";
import { runtime } from "./runtime.js";
import { RK } from "./dungeons.js";
import { sfx } from "./audio.js";
import { faiscas } from "./effects.js";
import { chat } from "./party.js";
const REQ = [
    [1, 0, 0, 0, 0],
    [6, 60, 3, 0, 2],
    [12, 220, 10, 1, 3],
    [20, 600, 25, 3, 5],
    [30, 1400, 50, 5, 8],
    [45, 3500, 100, 8, 12],
    [65, 8000, 200, 10, 20],
  ],
  REQN = [
    "Nível",
    "Abates",
    "Fendas fechadas",
    "Maior forja",
    "Fendas do rank anterior",
  ];

const feitos = (i) => [
  s.lv,
  s.tot.k,
  s.tot.f,
  Math.max(0, ...s.bag.map((x) => x.up || 0)),
  i ? s.tot.por[i - 1] || 0 : 0,
];

const meuRank = () => {
  let r = 0;
  while (r < 6 && feitos(r + 1).every((v, j) => v >= REQ[r + 1][j])) r++;
  return r;
};

const aberta = (i) =>
  i < 7 ? i <= meuRank() : meuRank() === 6 && s.lv >= [75, 85, 95][i - 7];

const CORR = [
    "#9aa6c0",
    "#5fd08a",
    "#59c8ff",
    "#7a7cff",
    "#c77dff",
    "#ffd54a",
    "#ff5a6a",
  ],
  corRank = () => CORR[meuRank()];

function checarRank() {
  const r = meuRank();
  if (r > (s.visto || 0)) {
    s.visto = r;
    const m = `DESPERTAR: Rank ${RK[r]}`;
    runtime.faixa = { txt: m, t: 3.5 };
    runtime.tremor = 0.8;
    faiscas(runtime.h.x, runtime.h.y - 10, CORR[r], 90, 220);
    runtime.efeitos.push({ aura: 1, t: 1 });
    chat("sis", "Sistema", m);
  }
}

const PODERES = [
  ["Passo veloz", 5, "+12% de velocidade"],
  ["Instinto assassino", 10, "15% de golpe crítico"],
  ["Sede de batalha", 18, "recupera vida ao acertar"],
  ["Aura do caçador", 28, "queima inimigos próximos"],
  ["Segunda chance", 40, "revive uma vez por fenda"],
];

const poder = (i) => s.lv >= PODERES[i][1];

const gasto = () => Object.values(s.hab || {}).reduce((a, b) => a + b, 0),
  pontosH = () => Math.max(0, s.lv - 1 - gasto()),
  grau = (i) => s.hab?.[i] || 0;

function subiuNivel(antes) {
  chat(
    "sis",
    "Sistema",
    meuRank() > antes
      ? `Rank ${RK[meuRank()]} alcançado.`
      : `Você chegou ao nível ${s.lv}.`,
  );
  [523, 659, 784, 1047].forEach((f, i) =>
    setTimeout(() => sfx(f, 0.25, "triangle"), i * 90),
  );
  runtime.efeitos.push({ aura: 1, t: 1 });
  faiscas(runtime.h.x, runtime.h.y - 10, "#ffe08a", 30, 90);
  runtime.faixa = {
    txt:
      meuRank() > antes ? `Rank ${RK[meuRank()]} alcançado!` : `Nível ${s.lv}!`,
    t: 2.2,
  };
}
function ganharXP(v) {
  s.xp += v;
  while (s.xp >= s.lv * 60) {
    s.xp -= s.lv * 60;
    s.lv++;
    s.pts += 3;
    runtime.h.vida = vidaMax();
  }
}

export {
  ganharXP,
  REQ,
  REQN,
  feitos,
  meuRank,
  aberta,
  CORR,
  corRank,
  checarRank,
  PODERES,
  poder,
  pontosH,
  grau,
  GEMAS,
  subiuNivel,
};
