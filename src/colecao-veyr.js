// Armas e pares de armadura da Coleção de Veyr. Os números identificam
// as artes do pacote e não são os IDs das coleções anteriores.
import modelos from "./colecao-veyr-dados.json" with { type: "json" };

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
