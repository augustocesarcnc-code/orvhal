// Armas e pares de armadura da Coleção de Veyr. Os números identificam
// as artes do pacote e não são os IDs das coleções anteriores.
const modelos = [
  ["guerreiro", 1, "Aurora de Aço", "espada", 0, "Sentinela de Aço", 0],
  ["guerreiro", 2, "Juramento Rubro", "espada", 1, "Legado Carmesim", 1],
  ["guerreiro", 3, "Presa do Leão", "espada", 2, "Leão Dourado", 2],
  ["guerreiro", 4, "Fúria Boreal", "espada", 3, "Jarl do Norte", 2],
  ["guerreiro", 5, "Lâmina do Carrasco", "espada", 3, "Carrasco Obsidiano", 3],
  ["guerreiro", 6, "Alvorada Real", "espada", 4, "Rei do Estandarte", 4],
  ["guardiao", 1, "Punho de Ferro", "maça", 0, "Muralha de Ferro", 0],
  ["guardiao", 2, "Sino de Bronze", "maça", 1, "Bastião de Bronze", 1],
  ["guardiao", 3, "Coroa de Jade", "maça", 2, "Guarda de Jade", 2],
  ["guardiao", 4, "Quebra-Muralhas", "maça", 3, "Colosso Rubro", 3],
  ["guardiao", 5, "Estrela Glacial", "maça", 3, "Égide Glacial", 3],
  ["guardiao", 6, "Meteoro Primordial", "maça", 4, "Titã Primordial", 4],
  ["assassino", 1, "Espinho", "adaga", 0, "Sombra Errante", 0],
  ["assassino", 2, "Presa de Víbora", "adaga", 1, "Víbora de Jade", 1],
  ["assassino", 3, "Garra Rubra", "adaga", 2, "Lâmina Rubra", 2],
  ["assassino", 4, "Eclipse", "adaga", 3, "Eclipse Violeta", 3],
  ["assassino", 5, "Foice Lunar", "adaga", 3, "Ceifador Lunar", 3],
  ["assassino", 6, "Rei das Sombras", "adaga", 4, "Monarca da Noite", 4],
  ["arqueiro", 1, "Arco do Batedor", "arco", 0, "Batedor do Bosque", 0],
  ["arqueiro", 2, "Asa de Jade", "arco", 1, "Falcão de Jade", 1],
  ["arqueiro", 3, "Sol Caçador", "arco", 2, "Caçador Dourado", 2],
  ["arqueiro", 4, "Sopro Glacial", "arco", 3, "Vento Glacial", 3],
  ["arqueiro", 5, "Fênix", "arco", 3, "Fênix Escarlate", 3],
  ["arqueiro", 6, "Constelação", "arco", 4, "Olho Celestial", 4],
  ["mago", 1, "Vara do Prisma", "cajado", 0, "Aprendiz do Prisma", 0],
  ["mago", 2, "Cetro da Geada", "cajado", 1, "Tecelão da Geada", 1],
  ["mago", 3, "Olho Violeta", "cajado", 2, "Arcano Violeta", 2],
  ["mago", 4, "Galho das Brasas", "cajado", 3, "Senhor das Brasas", 3],
  ["mago", 5, "Trono do Vazio", "cajado", 3, "Oráculo do Vazio", 3],
  ["mago", 6, "Órbita Astral", "cajado", 4, "Arquimago Astral", 4],
  ["clerigo", 1, "Bordão da Fonte", "cajado", 0, "Noviço da Fonte", 0],
  ["clerigo", 2, "Luz Branca", "cajado", 1, "Vigília Branca", 1],
  ["clerigo", 3, "Asa da Aurora", "cajado", 2, "Cavaleiro da Aurora", 2],
  ["clerigo", 4, "Maré Sagrada", "cajado", 3, "Guardião da Maré", 2],
  ["clerigo", 5, "Sol do Juiz", "cajado", 3, "Juiz Solar", 3],
  ["clerigo", 6, "Graça Seráfica", "cajado", 4, "Serafim", 4],
];

const preços = [90, 180, 360, 700, 1400];
const origem = "Coleção de Veyr";

export const PECAS_VEYR = {};
const artes = {};
for (const [classe, número, arma, tipo, nívelArma, traje, nívelTraje] of modelos) {
  const família = `${classe}-${número}`;
  const armaID = `arma-veyr-${família}`;
  PECAS_VEYR[armaID] = { nome: arma, slot: "arma", tipo, classes: [classe],
    desenho: armaID, t: nívelArma, preco: preços[nívelArma], origem,
    historia: "Forjada pelos mestres de Veyr." };
  artes[armaID] = { arquivo: `arma-${família}`, arma: true, tipo,
    punho: { arco: 28, cajado: 38, maça: 40 }[tipo] ?? 43 };
  for (const [slot, peça] of [["peito", "Couraça"], ["elmo", "Elmo"]]) {
    const id = `${slot}-veyr-${família}`;
    PECAS_VEYR[id] = { nome: `${peça} · ${traje}`, slot, classes: [classe],
      desenho: id, t: nívelTraje, preco: preços[nívelTraje], origem,
      historia: `Peça do traje ${traje}.` };
    artes[id] = { arquivo: `${slot}-${família}`, arma: false };
  }
}

export const arteVeyr = (id) => Object.hasOwn(artes, id) ? artes[id] : null;

const imagens = new Map();
export function imagemVeyr(id, pose = "walk") {
  const arte = arteVeyr(id);
  if (!arte) return;
  const nome = arte.arma ? arte.arquivo : `${arte.arquivo}_${pose === "walk" ? "walk" : "slash"}`;
  if (!imagens.has(nome)) {
    const imagem = new Image();
    const pronta = new Promise(resolve => {
      imagem.onload = () => resolve(imagem);
      imagem.onerror = () => resolve(null);
    });
    imagem.src = new URL(`../assets/conjuntos/${nome}.png`, import.meta.url).href;
    imagens.set(nome, { imagem, pronta });
  }
  return imagens.get(nome);
}
