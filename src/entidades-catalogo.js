export const ENTIDADES = {
  varkel: {
    nome: "Vestígio de Varkel", rank: "C", funcao: "Tanque", tema: ["minotaur", "#ba8fff"],
    cor: "#bf94ff", mana: 25, dano: .23, texto: "Protege o caçador quando inimigos se aproximam.",
  },
  brasa: {
    nome: "Sentinela de Brasa", rank: "C", funcao: "Guerreiro", tema: ["orc", "#ef9383"],
    cor: "#ffac91", mana: 20, dano: .21, texto: "Persegue o alvo e ataca de perto.",
  },
  ossario: {
    nome: "Arauto Ossário", rank: "D", funcao: "Mago", tema: ["caveira", "#99bde1"],
    cor: "#a8d8ff", mana: 20, dano: .20, texto: "Ataca à distância com estilhaços.",
  },
  raiz: {
    nome: "Ocultador das Raízes", rank: "D", funcao: "Assassino", tema: ["wolf", "#a5cb9b"],
    cor: "#bbdf9f", mana: 22, dano: .22, texto: "Aproxima-se depressa e encerra caçadas contra alvos enfraquecidos.",
  },
  neral: {
    nome: "Neral do Fio Partido", rank: "B", funcao: "Mago", tema: ["vampire", "#7ad7cb"],
    cor: "#9ff5de", mana: 34, dano: .28, raro: true, texto: "A cada terceiro ataque, retarda e atinge inimigos próximos do alvo.",
  },
};

export function normalizarEntidades(fonte) {
  return Object.fromEntries(Object.keys(ENTIDADES).flatMap(id => {
    const dado = fonte?.[id];
    if (!dado || typeof dado !== "object") return [];
    const nome = typeof dado.nome === "string" ? dado.nome.trim().slice(0, 24) : "";
    const grau = Number.isSafeInteger(dado.grau) ? Math.min(3, Math.max(0, dado.grau)) : 0;
    return [[id, { nome, grau }]];
  }));
}
