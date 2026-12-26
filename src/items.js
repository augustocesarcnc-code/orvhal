import { SLOTS, MAT } from "./catalogs.js";
import { s } from "./save.js";

const val = (i) =>
  Math.round(SLOTS[i.slot][2] * (i.t + 1) * (1 + (i.up || 0) * 0.15));

const nome = (i) =>
  SLOTS[i.slot][0] + " " + MAT[i.t] + (i.up ? " +" + i.up : "");

function ganhar(slot, t) {
  const i = { id: Date.now() + slot + Math.random(), slot, t };
  s.bag.push(i);
  return i;
}

export { val, nome, ganhar };
