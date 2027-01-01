import ENTIDADES from "./entidades-catalogo.json" with { type: "json" };
export { ENTIDADES };

export function normalizarEntidades(fonte) {
  return Object.fromEntries(Object.keys(ENTIDADES).flatMap(id => {
    const dado = fonte?.[id];
    if (!dado || typeof dado !== "object") return [];
    const nome = typeof dado.nome === "string" ? dado.nome.trim().slice(0, 24) : "";
    const grau = Number.isSafeInteger(dado.grau) ? Math.min(3, Math.max(0, dado.grau)) : 0;
    return [[id, { nome, grau }]];
  }));
}
