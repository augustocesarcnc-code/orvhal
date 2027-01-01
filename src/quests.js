import { modoOficial, fichaOficial, açãoOficial } from "./aventura-oficial.js";
import { notificar } from "./sistema.js";
import { telaOperacoes } from "./operations.js";
import { ganharXP } from "./progression.js";
import { EXPS } from "./catalogs.js";
import { s } from "./save.js";
import { el, bt } from "./dom.js";
import { feito } from "./interface.js";
function dia() {
  const d = new Date().toDateString();
  if (!s.diaria || s.diaria.dia !== d)
    s.diaria = { dia: d, mortes: 0, fendas: 0, exp: 0, pego: {} };
  return s.diaria;
}

const QUESTS = [
  ["mortes", "Derrote 15 inimigos em Fendas", 15],
  ["fendas", "Feche 1 fenda", 1],
  ["exp", "Conclua 1 expedição", 1],
];

function abaQuests(d) {
  const oficial = modoOficial();
  const q = oficial ? fichaOficial()?.agendaCampo ?? {pego:{}} : dia();
  for (const [k, n, meta] of QUESTS)
    bt(
      `${n}: ${Math.min(q[k] ?? 0, meta)}/${meta}${q.pego[k] ? " (recebida)" : " · 50 Cristais de Mana e 1 ponto"}`,
      () => {
        if (oficial) return void açãoOficial("claimFieldQuest",{objective:k});
        q.pego[k] = true;
        s.cristaisMana += 50;
        s.pts++;
        notificar("atributo", `+1 ponto de atributo · ${s.pts} livres.`);
        notificar("concluida", `${n} · 50 Cristais de Mana.`);
        feito();
      },
      el("div", "", d),
      (q[k] ?? 0) < meta || q.pego[k],
    );
}

function abaExp(d) {
  telaOperacoes(d, patrulhaLegada);
}

function patrulhaLegada(d) {
  const e = s.exp;
  const x = EXPS[e.i];
  const premio = bt(
    `Receber recompensa: ${x[0]}`,
    () => {
      if (s.exp !== e || Date.now() < e.fim) return;
      s.cristaisMana += x[2];
      ganharXP(x[3]);
      dia().exp++;
      s.exp = null;
      feito();
    },
    d,
  );
  acompanharPatrulha(e.fim, (falta) => {
    premio.disabled = Boolean(falta);
    premio.textContent = falta
      ? `${x[0]}: volta em ${falta}`
      : `Receber recompensa: ${x[0]}`;
  });
}

let relogio;
export function acompanharPatrulha(fim, atualizar) {
  const painel = document.querySelector(".painel-corpo");
  clearTimeout(relogio);
  function passo() {
    if (!painel?.isConnected) return;
    const segundos = Math.max(0, Math.ceil((fim - Date.now()) / 1000));
    atualizar(
      segundos
        ? `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")}`
        : "",
    );
    if (segundos) relogio = setTimeout(passo, 1000);
  }
  passo();
}
export { dia, abaQuests, abaExp };
