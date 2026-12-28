import { REQ, REQN, feitosDoRegistro, rankElegivel } from "./rank.js";
import { menu } from "./interface.js";
import { perto } from "./npcs.js";
import { HAB } from "./skills.js";
import { avisar, notificar } from "./sistema.js";
import { vidaMax, ataque, defesa, energiaMax } from "./player.js";
import { GEMAS } from "./catalogs.js";
import { s, salvar } from "./save.js";
import { runtime } from "./runtime.js";
import { RK } from "./dungeons.js";
import { sfx } from "./audio.js";
import { faiscas } from "./effects.js";
import { chat } from "./party.js";
const feitos = (i) => feitosDoRegistro(s, i);
const meuRank = () => s.rankOficial;
const aberta = (i) =>
  i < 7 ? i <= meuRank() : meuRank() === 6 && s.lv >= [75, 85, 95][i - 7];

const CORR = [
    "#508dff",
    "#57e2ef",
    "#67df83",
    "#b37dff",
    "#ebc65a",
    "#ff914d",
    "#ff5158",
  ],
  corRank = () => CORR[meuRank()];

function checarRank() {
  const elegivel = rankElegivel(s);
  if (elegivel <= meuRank() || runtime.rankAnunciado === elegivel) return;
  runtime.rankAnunciado = elegivel;
  avisar(
    "mundo",
    "Seu registro permite uma nova medição de energia. Procure Auren.",
  );
}

export const leituraDePoder = () => Math.round(ataque() * 2 + defesa() * 4 + vidaMax());

export const elegivelSegundoDespertar = () =>
  !s.segundoDespertar && s.rankOficial >= 2 && s.rotasRubras > 0 && s.sistema.manifesto;

export function medirEnergia() {
  if (
    runtime.local !== "associacao" ||
    perto()?.p !== "avaliacao" ||
    runtime.medindoEnergia
  )
    return;
  const r = rankElegivel(s);
  const anterior = meuRank();
  const faixa = r > anterior ? r : anterior;
  runtime.medindoEnergia = true;
  for (const [i, f] of [220, 330, 440, 660].entries())
    setTimeout(() => {
      faiscas(600, 235, CORR[faixa], 12 + faixa * 5, 100 + faixa * 15);
      sfx(f + faixa * 34, 0.4, "triangle", f * 2);
    }, i * 185);
  setTimeout(() => {
    runtime.medindoEnergia = false;
    if (runtime.local !== "associacao" || perto()?.p !== "avaliacao") return;
    s.rankOficial = Math.max(s.rankOficial, faixa);
    const ressonancia = elegivelSegundoDespertar();
    if (ressonancia) {
      s.segundoDespertar = Date.now();
      notificar("classe", "Segundo Despertar · a cicatriz de Varkel abriu uma nova reserva de mana.",
        { nivel: "cinema" });
    }
    const energia = energiaMax();
    s.avaliacoes.unshift({ quando: Date.now(), energia, poder: leituraDePoder(), rank: s.rankOficial });
    s.avaliacoes.length = Math.min(s.avaliacoes.length, 12);
    runtime.efeitos.push({ aura: 1, t: 1.2 });
    runtime.tremor = faixa >= 5 ? 0.65 : 0;
    salvar();
    avisar(
      "mundo",
      faixa > anterior
        ? `DESPERTAR · Rank ${RK[faixa]}`
        : `Avaliação concluída · Rank ${RK[faixa]}`,
    );
    avisar("pessoal", `Mana medida · ${energia}`);
    menu();
  }, 800);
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
  runtime.efeitos.push({ aura: 1, t: 1 });
  faiscas(runtime.h.x, runtime.h.y - 10, "#ffe08a", 30, 90);
  runtime.faixa = {
    txt:
      meuRank() > antes ? `Rank ${RK[meuRank()]} alcançado!` : `Nível ${s.lv}!`,
    t: 2.2,
    registrada: true,
  };
}
function ganharXP(v) {
  const anterior = s.lv;
  s.xp += v;
  while (s.xp >= s.lv * 60) {
    s.xp -= s.lv * 60;
    s.lv++;
    const debito = Math.min(3, s.primordiais?.debitoAtributos ?? 0);
    s.pts += 3 - debito;
    if (debito) s.primordiais.debitoAtributos -= debito;
    runtime.h.vida = vidaMax();
  }
  if (s.lv === anterior) return;
  notificar("nivel", `Nível ${s.lv} alcançado.`, { agrupar: "nivel" });
  notificar(
    "atributo",
    `${(s.lv - anterior) * 3} pontos de atributos recebidos. Você tem ${s.pts} pontos livres.`,
    { agrupar: "atributos-livres" },
  );
  const novas = [...HAB.map(([nome, , , nv]) => [nome, nv]), ...PODERES].filter(
    ([, nv]) => nv > anterior && nv <= s.lv,
  );
  for (const [nome] of novas) notificar("habilidade", `${nome} disponível.`);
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
