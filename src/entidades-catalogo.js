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
  rikk: {
    nome: "Rikk, Eco dos Veios", rank: "C", funcao: "Arqueiro", tema: ["goblin", "#82b8bd"],
    cor: "#9ce9e6", mana: 24, dano: .22, texto: "Dispara cristal de longe e congela em cadência, sem abandonar o caçador.",
    técnica: "cristal",
  },
  gorum: {
    nome: "Gorum, Escudo da Legião", rank: "B", funcao: "Tanque", tema: ["orc", "#ae847a"],
    cor: "#ebb887", mana: 31, dano: .25, raro: true, comando: true, técnica: "guarda",
    vestes: ["@peito-legiao", "@elmo-cicatriz"], texto: "Reforça a barreira quando o caçador é cercado. No grau 3, fortalece outras entidades.",
  },
  asterio: {
    nome: "Astério do Casulo", rank: "A", funcao: "Assassino", tema: ["minotaur", "#b4a36c"],
    cor: "#e6d08a", mana: 34, dano: .31, raro: true, comando: true, técnica: "execução",
    vestes: ["@peito-cicatriz", "@elmo-contraface"], texto: "Agravamento de feridas em alvos enfraquecidos. No grau 3, fortalece outras entidades.",
  },
  varn: {
    nome: "Varn, Voz Dividida", rank: "SS", funcao: "Curandeiro", tema: ["vampire", "#caa3be"],
    cor: "#f4bbdc", mana: 38, dano: .24, raro: true, comando: true, técnica: "cura",
    vestes: ["@capa-lanterna", "@elmo-clerigo"], texto: "Recupera a vitalidade sob pressão. No grau 3, fortalece outras entidades.",
  },
  abissal: {
    nome: "Asa Abissal", rank: "Z", funcao: "Mago", tema: ["vampire", "#9c99d0"],
    cor: "#b8c5ff", mana: 43, dano: .33, raro: true, comando: true, técnica: "tormenta", asas: true,
    vestes: ["@capa-lanterna", "@elmo-coroa"], texto: "Espalha uma tormenta sobre os inimigos agrupados. No grau 3, fortalece outras entidades.",
  },
  neral: {
    nome: "Neral do Fio Partido", rank: "B", funcao: "Mago", tema: ["vampire", "#7ad7cb"],
    cor: "#9ff5de", mana: 34, dano: .28, raro: true, técnica: "cristal", texto: "A cada terceiro ataque, retarda e atinge inimigos próximos do alvo.",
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
