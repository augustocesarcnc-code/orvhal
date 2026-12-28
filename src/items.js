import { PECAS } from "./arsenal.js";
import { SLOTS, MAT, ARMAS } from "./catalogs.js";
import { s } from "./save.js";

const val = (i) =>
  Math.round(
    SLOTS[i.slot][2] *
      (i.t + 1) *
      (1 +
        Math.min(10, i.up || 0) * 0.15 +
        Math.max(0, (i.up || 0) - 10) * 0.09),
  );

const nome = (i) =>
  (PECAS[i.modelo]?.nome ??
    (ARMAS[i.armaTipo]?.nome ?? SLOTS[i.slot][0]) + " " + MAT[i.t]) +
  (i.up ? " +" + i.up : "");

export const podeEquipar = (i, classe = s.classe) => {
  const p = PECAS[i.modelo];
  const classes = p?.classes ?? ARMAS[i.armaTipo]?.classes;
  const [nivel, rank] = requisitos(i);
  return s.lv >= nivel && (s.rankOficial ?? 0) >= rank && (!classes || classes.includes(classe));
};

export const RARIDADES = [
  ["Comum", "#c9d2e0"],
  ["Incomum", "#7ce9ac"],
  ["Lendário", "#68bcff"],
  ["Mítico", "#c699ff"],
  ["Primordial", "#ffd275"],
];
export const indiceRaridade = (i) => i.raridade ?? i.t;
export const raridade = (i) => RARIDADES[indiceRaridade(i)] ?? RARIDADES[0];
export const requisitos = (i) => {
  const p = PECAS[i.modelo];
  return [p?.nivel ?? i.nivelRequerido ?? 1, p?.rank ?? i.rankRequerido ?? 0];
};
export const nomeComForja = (i) => (i.up ? nome(i) : nome(i) + " +0");

export function gerarEquipamento(slot, t, armaTipo, modelo) {
  const p =
    Object.hasOwn(PECAS, modelo) && PECAS[modelo].slot === slot
      ? PECAS[modelo]
      : null;
  const categoria = p?.t ?? t;
  const i = {
    id: Date.now() + slot + Math.random(),
    slot,
    t: categoria,
    up: 0,
    g: [],
    raridade: categoria,
    qualidade: "Padrão",
    nivelRequerido: 1,
    rankRequerido: 0,
  };
  if (p) {
    i.modelo = modelo;
    if (p.exclusivoNaval) {
      i.nivelRequerido = p.t === 4 ? 29 : 8;
      i.rankRequerido = p.t === 4 ? 4 : 1;
    }
    if (p.nivel) [i.nivelRequerido, i.rankRequerido] = requisitos(i);
    armaTipo = p.tipo ?? armaTipo;
  }
  if (slot === "arma" && Object.hasOwn(ARMAS, armaTipo)) i.armaTipo = armaTipo;
  return i;
}

function ganhar(slot, t, armaTipo, modelo) {
  const i = gerarEquipamento(slot, t, armaTipo, modelo);
  s.bag.push(i);
  return i;
}

export function ganharExclusivo(modelo, aleatorio = Math.random) {
  const p = PECAS[modelo];
  if (!p?.chance || aleatorio() >= p.chance) return null;
  return ganhar(p.slot, p.t, p.tipo, modelo);
}
export { val, nome, ganhar };
