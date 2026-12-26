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
  (ARMAS[i.armaTipo]?.nome ?? SLOTS[i.slot][0]) +
  " " +
  MAT[i.t] +
  (i.up ? " +" + i.up : "");

export const podeEquipar = (i, classe = s.classe) =>
  !Object.hasOwn(ARMAS, i.armaTipo) ||
  ARMAS[i.armaTipo].classes.includes(classe);

export const RARIDADES = [
  ["Comum", "#c9d2e0"],
  ["Incomum", "#7ce9ac"],
  ["Lendário", "#68bcff"],
  ["Mítico", "#c699ff"],
  ["Primordial", "#ffd275"],
];
export const indiceRaridade = (i) => i.raridade ?? i.t;
export const raridade = (i) => RARIDADES[indiceRaridade(i)] ?? RARIDADES[0];
export const requisitos = (i) => [i.nivelRequerido ?? 1, i.rankRequerido ?? 0];
export const nomeComForja = (i) => (i.up ? nome(i) : nome(i) + " +0");

export function gerarEquipamento(slot, t, armaTipo) {
  const i = {
    id: Date.now() + slot + Math.random(),
    slot,
    t,
    up: 0,
    g: [],
    raridade: t,
    qualidade: "Padrão",
    nivelRequerido: 1,
    rankRequerido: 0,
  };
  if (slot === "arma" && Object.hasOwn(ARMAS, armaTipo)) i.armaTipo = armaTipo;
  return i;
}

function ganhar(slot, t, armaTipo) {
  const i = gerarEquipamento(slot, t, armaTipo);
  s.bag.push(i);
  return i;
}

export { val, nome, ganhar };
