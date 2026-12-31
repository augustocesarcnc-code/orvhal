import { arteVeyr } from "./colecao-veyr.js";
import { temAcessorio, iconeAcessorio } from "./icones.js";
import { refinarCamada } from "./arsenal-refino.js";
import { PARTES_DO_CONJUNTO } from "./arsenal-expansao.js";
import { PECAS, CONJUNTOS } from "./arsenal.js";
import {
  camadaArsenal,
  desenhoItem,
  pintarIconeArsenal,
  pilotoDoDesenho,
} from "./arsenal-art.js";
import { val, podeEquipar } from "./items.js";
import { SLOTS } from "./catalogs.js";
import { TOM, esp, tinta } from "./assets.js";
import { s } from "./save.js";
import { bonusG } from "./guilds.js";
import { cabelo, pele } from "./characters.js";
const custo = (i) =>
  Math.round(30 * ((i.up || 0) + 1) * (i.t + 1) * (1 - bonusG("forja")));

const corBrilho = (u) =>
  u >= 15 ? "#ff515d" : u >= 13 ? "#ffd54a" : u >= 10 ? "#c77dff" : "#5fe1ff";

const usa = (k) =>
  s.bag.find((item) => item.id === s.eq[k] && podeEquipar(item));

function bonus(slot) {
  const item = usa(slot);
  return item ? val(item) : 0;
}

const CORTE = {
  arma: [14, 24],
  elmo: [16, 8],
  peito: [16, 26],
  pernas: [16, 34],
  botas: [16, 38],
  escudo: [16, 28],
};

const originais = new Map();
function icone(i) {
  if (!PECAS[i.modelo] && temAcessorio(i.slot)) return iconeAcessorio(i);
  const c = document.createElement("canvas");
  c.width = c.height = 48;
  c.style.cssText =
    "width:48px;border:0;display:inline-block;vertical-align:middle;margin-right:8px";
  const x = c.getContext("2d");
  x.imageSmoothingEnabled = false;
  const desenho = desenhoItem(i);
  if (desenho) {
    if (arteVeyr(desenho)) {
      pintarIconeArsenal(x, desenho);
    } else if (!originais.has(desenho)) {
      pintarIconeArsenal(x, desenho);
      originais.set(desenho, c);
    } else x.drawImage(originais.get(desenho), 0, 0);
    return c;
  }
  if (i.slot === "anel" || i.slot === "amuleto") {
    const anel = i.slot === "anel";
    const aro = new Path2D(anel
      ? "M11 25Q12 17 24 18Q36 18 37 28Q36 38 24 40Q13 38 11 25Z"
      : "M9 8Q10 24 24 30Q38 24 39 8");
    for (const [cor, espessura] of [["#151725",6],[TOM[i.t] || "#d5dbe2",3.6],["#eddcc194",.8]]) {
      x.strokeStyle = cor;
      x.lineWidth = espessura;
      x.stroke(aro);
    }
    x.save();
    x.translate(24, anel ? 16 : 33);
    const berco = new Path2D("M-8 -1L-4 -8L4 -8L8 -1L4 7L-4 7Z");
    x.fillStyle = "#202338";
    x.fill(berco);
    x.fillStyle = ["#af7976","#81a6b7","#d3aa60","#b990e1","#86d8ca"][i.t] ?? "#81a6b7";
    x.fill(new Path2D("M-6 -1L-3 -6L3 -6L6 -1L2 5L-2 5Z"));
    x.fillStyle = "#f3efda";
    x.fill(new Path2D("M-6 -1L-3 -6L0 -2L-2 2Z"));
    x.restore();
    return c;
  }
  const DES = {
    capa: "M8 3h8l4 18-8-3-8 3z",
    luvas: "M7 21v-6L4 9l2-1 3 4V4h2v7V3h2v8V4h2v8V6h2v10l-2 5z",
    cinto: "M2 9h20v6H2zM9 7h6v10H9z",
    brinco: "M12 3a3 3 0 100 6 3 3 0 100-6M12 9l5 7-5 6-5-6z",
  };
  if (DES[i.slot]) {
    x.scale(2, 2);
    x.fillStyle = TOM[i.t] || "#c5ccd8";
    x.strokeStyle = "#000";
    x.lineWidth = 0.8;
    const p = new Path2D(DES[i.slot]);
    x.fill(p);
    x.stroke(p);
    return c;
  }
  const [sx, sy] = CORTE[i.slot],
    m = i.t;
  for (const k of i.slot === "arma"
    ? [esp(m, "bg") + "_walk", esp(m, "fg") + "_walk"]
    : [i.slot + i.t + "_walk"]) {
    const g = tinta(k);
    if (g && g.width) x.drawImage(g, sx, 128 + sy, 32, 32, 0, 0, 48, 48);
  }
  return c;
}

function joias(k) {
  return Object.keys(SLOTS).reduce(
    (a, x) => a + (usa(x)?.g || []).filter((g) => g === k).length,
    0,
  );
}

export function camadasCom(
  equipado,
  cabeloAtual = cabelo(),
  peleAtual = pele(),
) {
  const arma = equipado("arma"),
    escudo = equipado("escudo");
  const peito = equipado("peito"),
    elmo = equipado("elmo"),
    capa = equipado("capa"),
    luvas = equipado("luvas");
  const desenho = desenhoItem(arma);
  const armadura = (i) => {
    const visual = desenhoItem(i);
    return visual ? camadaArsenal(visual) : i ? i.slot + i.t : null;
  };
  const segundoPlano =
    escudo && (["arco", "adaga", "montante"].includes(arma?.armaTipo) ||
      ["arco", "silvestre", "adaga", "montante"].includes(desenho));
  const capaAljava = peito?.modelo === "peito-arqueiro" ? "@aljava" : null;
  return [
    armadura(capa),
    capaAljava,
    segundoPlano ? camadaArsenal(desenhoItem(escudo)) : null,
    (arma?.armaTipo === "adaga" || ["adaga", "ferrao"].includes(desenho)) ? camadaArsenal(desenho, "esq") : null,
    "corpo" + peleAtual,
    "calca",
    armadura(equipado("pernas")),
    armadura(equipado("botas")),
    armadura(peito) ?? "camisa",
    armadura(luvas),
    "cabeca" + peleAtual,
    armadura(elmo) ?? cabeloAtual,
    escudo && !segundoPlano ? camadaArsenal(desenhoItem(escudo)) : null,
    desenho ? camadaArsenal(desenho) : null,
  ].filter(Boolean);
}
export const aplicarRefino = (camadas) => camadas.map(camada =>
  camada.startsWith("@") && pilotoDoDesenho(camada.slice(1).split(":")[0]) ? refinarCamada(camada) : camada);
const camadas = () => aplicarRefino(camadasCom(usa));

export function bonusConjunto(campo) {
  const peito = PECAS[usa("peito")?.modelo];
  if (!peito?.conjunto) return 0;
  const slots = peito.nivel ? Object.keys(PARTES_DO_CONJUNTO) : ["elmo"];
  return slots.every((slot) => slot === "peito" || PECAS[usa(slot)?.modelo]?.conjunto === peito.conjunto)
    ? CONJUNTOS[peito.conjunto][campo]
    : 0;
}
export const passivoArma = (campo) =>
  PECAS[usa("arma")?.modelo]?.passivo === campo;
export const imbuicoes = (k) =>
  Object.keys(SLOTS).filter((slot) => usa(slot)?.imbuido === k).length;
export { SLOTS, custo, corBrilho, usa, bonus, icone, joias, camadas };
