import { ganharXP } from "./progression.js";
import { EXPS } from "./catalogs.js";
import { s } from "./save.js";
import { runtime } from "./runtime.js";
import { el, bt } from "./dom.js";
import { feito, menu } from "./interface.js";
function dia() {
  const d = new Date().toDateString();
  if (!s.diaria || s.diaria.dia !== d)
    s.diaria = { dia: d, mortes: 0, fendas: 0, exp: 0, pego: {} };
  return s.diaria;
}

const QUESTS = [
  ["mortes", "Derrote 15 esqueletos", 15],
  ["fendas", "Feche 1 fenda", 1],
  ["exp", "Conclua 1 expedição", 1],
];

function abaQuests(d) {
  const q = dia();
  for (const [k, n, meta] of QUESTS)
    bt(
      `${n}: ${Math.min(q[k], meta)}/${meta}${q.pego[k] ? " (recebida)" : " · 50 de ouro e 1 ponto"}`,
      () => {
        q.pego[k] = true;
        s.ouro += 50;
        s.pts++;
        feito();
      },
      el("div", "", d),
      q[k] < meta || q.pego[k],
    );
}

function abaExp(d) {
  const e = s.exp;
  if (!e) {
    EXPS.forEach((x, i) =>
      bt(
        `${x[0]}: ${x[1]} min, ${x[2]} de ouro e ${x[3]} XP`,
        () => {
          s.exp = { i, fim: Date.now() + x[1] * 60000 };
          feito();
        },
        el("div", "", d),
      ),
    );
    return;
  }
  const x = EXPS[e.i],
    falta = Math.ceil((e.fim - Date.now()) / 1000);
  bt(
    falta > 0
      ? `${x[0]}: volta em ${Math.floor(falta / 60)}:${String(falta % 60).padStart(2, "0")}`
      : `Receber recompensa: ${x[0]}`,
    () => {
      s.ouro += x[2];
      ganharXP(x[3]);
      dia().exp++;
      s.exp = null;
      feito();
    },
    d,
    falta > 0,
  );
}

setInterval(() => {
  if (
    !runtime.ativo &&
    runtime.aba === "exp" &&
    s.exp &&
    Date.now() < s.exp.fim + 1500
  )
    menu();
}, 1000);
export { dia, abaQuests, abaExp };
