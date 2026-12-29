// Vida e dano das dez rotas. As primeiras faixas preservam o ritmo de introdução.
export const RISCOS = [1, 1.48, 2.03, 2.68, 3.45, 4.45, 5.65, 7.05, 8.8, 11];

export const FAUNA = [
  { nome: "Vigia do Ossuário", tema: ["caveira", "esq"], tática: "guarda" },
  { nome: "Enguia de Lodo", tema: ["zombie", "#7caa8c"], tática: "cuspe" },
  { nome: "Estilhaçador", tema: ["goblin", "#83ada1"], tática: "recuo" },
  { nome: "Batedor da Legião", tema: ["orc", "#a49179"], tática: "guarda" },
  { nome: "Lobo do Umbro", tema: ["wolf", "#938791"], tática: "flanco" },
  { nome: "Ferrão do Casulo", tema: ["orc", "#968c58"], tática: "emboscada" },
  { nome: "Quebra-Gelo", tema: ["troll", "#80a4ba"], tática: "carga" },
  { nome: "Devoto da Voz Quebrada", tema: ["vampire", "#b492b9"], tática: "cuspe" },
  { nome: "Escória Ambulante", tema: ["minotaur", "#c06f53"], tática: "carga" },
  { nome: "Espreitador Abissal", tema: ["vampire", "#827cc1"], tática: "emboscada" },
];

export const GUARDIOES = [
  { nome: "Rei Ossário", título: "O cavaleiro que velou o próprio trono", cor: "#a6b6de", tema: ["caveira", "esq"], vestes: ["@peito-legiao", "@elmo-guerreiro"], padrão: "corte", essencia: "ossario" },
  { nome: "O Afogado", título: "Sob as águas, a dívida ainda respira", cor: "#86c5ad", tema: ["zombie", "#88ab9a"], vestes: ["@capa-raizes"], padrão: "poço" },
  { nome: "Chefe Rikk", título: "O último mineiro a ouvir o cristal", cor: "#a4e2d3", tema: ["goblin", "#88b6a0"], vestes: ["@elmo-mago"], padrão: "estilhaço", essencia: "rikk" },
  { nome: "Gorum", título: "Marechal da Muralha Caída", cor: "#d8a884", tema: ["orc", "#af7f69"], vestes: ["@peito-legiao", "@elmo-cicatriz"], padrão: "cerco", essencia: "gorum" },
  { nome: "Alfa Cinzento", título: "A matilha conhece a sua sombra", cor: "#bba6e3", tema: ["wolf", "#9b90b6"], vestes: ["@peito-assassino"], padrão: "caçada" },
  { nome: "Astério, Soberano do Casulo", título: "O ninho ainda guarda seu primeiro juramento", cor: "#d8cb87", tema: ["minotaur", "#a39b68"], vestes: ["@peito-cicatriz", "@elmo-contraface"], padrão: "enxame", essencia: "asterio" },
  { nome: "Gigante do Passo Branco", título: "A montanha abriu os olhos", cor: "#b0ddf5", tema: ["troll", "#91b4cc"], vestes: ["@peito-colosso"], padrão: "avalanche" },
  { nome: "Conde Varn, Divindade Partida", título: "Os fiéis esqueceram o preço da luz", cor: "#f5c4e3", tema: ["vampire", "#c897b1"], vestes: ["@capa-lanterna", "@elmo-clerigo"], padrão: "voto", essencia: "varn" },
  { nome: "Senhor das Brasas", título: "Guardião infernal da última forja", cor: "#ffb176", tema: ["minotaur", "#c37359"], vestes: ["@peito-cicatriz", "@capa-raizes"], padrão: "brasa" },
  { nome: "O Primordial Abissal", título: "A asa que dobrou o horizonte", cor: "#b5baff", tema: ["vampire", "#8c87bb"], vestes: ["@capa-lanterna", "@peito-colosso", "@elmo-coroa"], padrão: "eclipse", asas: true, essencia: "abissal" },
];

export const TÁTICAS_POR_ESPÉCIE = {
  caveira: "guarda",
  zombie: "cuspe",
  goblin: "recuo",
  orc: "guarda",
  wolf: "flanco",
  minotaur: "carga",
  troll: "carga",
  vampire: "emboscada",
};

export const PATRULHAS = {
  guarda: { velocidade: 54, alcance: 31, preparação: .64, recarga: 1.5 },
  cuspe: { velocidade: 43, alcance: 137, preparação: 1.02, recarga: 2.8 },
  recuo: { velocidade: 65, alcance: 64, preparação: .68, recarga: 1.9 },
  flanco: { velocidade: 74, alcance: 32, preparação: .55, recarga: 1.8 },
  emboscada: { velocidade: 63, alcance: 37, preparação: .7, recarga: 2.1 },
  carga: { velocidade: 46, alcance: 104, preparação: .9, recarga: 2.7 },
};
