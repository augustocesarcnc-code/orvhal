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

function ganhar(slot, t, armaTipo) {
  const i = { id: Date.now() + slot + Math.random(), slot, t };
  if (slot === "arma" && Object.hasOwn(ARMAS, armaTipo)) i.armaTipo = armaTipo;
  s.bag.push(i);
  return i;
}

export { val, nome, ganhar };
