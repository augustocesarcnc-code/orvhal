// Ordem editável das habilidades nas teclas 2 a 8.
import { s } from "./save.js";

const PADRAO = [0, 1, 2, 3, 4, 5, 6];
export function ordemBarra() {
  const o = s.barra;
  return Array.isArray(o) && o.length === 7 && PADRAO.every((i) => o.includes(i))
    ? o
    : PADRAO;
}
export function trocarBarra(a, b) {
  const o = [...ordemBarra()];
  if (!(a in o) || !(b in o)) return;
  [o[a], o[b]] = [o[b], o[a]];
  s.barra = o;
}
