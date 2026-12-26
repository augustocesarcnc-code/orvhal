import { s } from "./save.js";
import { usa } from "./equipment.js";
import { runtime } from "./runtime.js";

export const TIPOS = ["desarmado", "espada", "adaga", "arco", "cajado", "maça"];
export const armaAtual = () => {
  const arma = usa("arma");
  return arma ? (arma.armaTipo ?? "espada") : "desarmado";
};
export const nivelArma = (tipo = armaAtual()) =>
  Math.min(10, Math.floor((s.proficienciaArmas?.[tipo] ?? 0) / 20));
export function registrarUsoArma() {
  const tipo = armaAtual();
  const valores = (s.proficienciaArmas ??= {});
  valores[tipo] = Math.min(200, (valores[tipo] ?? 0) + 1);
}
export function registrarTreinoArma(sessao) {
  if (sessao.golpes < 8 || !runtime.treino) return;
  const tipo = armaAtual();
  const valores = (s.proficienciaArmas ??= {});
  valores[tipo] = Math.min(200, (valores[tipo] ?? 0) + 5);
}
