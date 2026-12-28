import { GEMAS } from "./catalogs.js";
import { s } from "./save.js";

export const MATERIAIS = {
  fragmento: "Fragmento de reforço",
  mana: "Núcleo de mana condensada",
  essencia: "Pedra de Essência",
  ...Object.fromEntries(Object.entries(GEMAS).map(([k, g]) => [k, g[0]])),
};

export function quantidade(chave) {
  return Object.hasOwn(GEMAS, chave)
    ? (s.gemas[chave] ?? 0)
    : (s.materiais?.[chave] ?? 0);
}

export function alterarMaterial(chave, valor) {
  if (
    !Object.hasOwn(MATERIAIS, chave) ||
    !Number.isSafeInteger(valor) ||
    quantidade(chave) + valor < 0
  )
    return false;
  const bolsa = Object.hasOwn(GEMAS, chave) ? s.gemas : (s.materiais ??= {});
  bolsa[chave] = quantidade(chave) + valor;
  return true;
}
