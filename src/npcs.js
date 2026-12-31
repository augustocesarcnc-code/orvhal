import { equipeSede } from "./sedes-guildas.js";
import { s } from "./save.js";
import { NPCS_NOVOS } from "./primordiais-mapas.js";
import { runtime } from "./runtime.js";
import { moverNoPiso } from "./ambientes.js";

const NPCS = [
  {
    n: "Devan",
    p: "loja",
    setor: "Armeiro",
    categoria: "armas",
    x: 951,
    y: 326,
    roupa: "camisa|#536783",
    cabelo: "cab1|#4b2633",
    arma: "ironfg",
  },
  {
    n: "Tília",
    p: "loja",
    setor: "Armaduras",
    categoria: "armaduras",
    x: 997,
    y: 400,
    roupa: "peito1",
    cabelo: "cab3|#af9b7e",
  },
  {
    n: "Aster",
    p: "loja",
    setor: "Alquimista",
    categoria: "alquimia",
    x: 206,
    y: 486,
    roupa: "camisa|#7e408e",
    cabelo: "cab2|#c7bed6",
    utensilio: "cajado",
  },
  {
    n: "Oren",
    p: "loja",
    setor: "Mercador de Materiais",
    categoria: "materiais",
    x: 182,
    y: 523,
    roupa: "camisa|#526d61",
    cabelo: "cab1|#7e6059",
  },

  {
    n: "Nessa",
    p: "loja",
    setor: "Mercado de Veyr",
    x: 174,
    y: 432,
    roupa: "camisa|#b77d45",
    cabelo: "cab1|#4b2633",
  },
  {
    n: "Maelis",
    p: "associacao",
    setor: "Entrar na Associação",
    x: 350,
    y: 282,
    roupa: "camisa|#51488e",
    cabelo: "cab2|#b8c4e7",
    utensilio: "cajado",
    rank: 3,
  },
  {
    n: "Kael",
    p: "portal",
    setor: "Santuário das Fendas",
    x: 600,
    y: 284,
    roupa: "peito1",
    cabelo: "elmo1",
    arma: "steelfg",
    escudo: "escudo1",
    rank: 2,
  },
  {
    n: "Rovan",
    p: "exp",
    setor: "Central de Expedições",
    x: 928,
    y: 587,
    roupa: "camisa|#4f7148",
    cabelo: "cab3|#483527",
    utensilio: "arco",
    rank: 1,
  },
  {
    n: "Ivar",
    p: "guilda",
    setor: "Sede das Guildas",
    x: 234,
    y: 623,
    roupa: "peito2",
    cabelo: "cab0|#76675b",
    rank: 4,
  },
  {
    n: "Tarek",
    p: "forja",
    setor: "Forja de Veyr",
    x: 1014,
    y: 287,
    roupa: "camisa|#66463d",
    cabelo: "cab0|#2a2429",
    utensilio: "martelo",
  },
  {
    n: "Ulric",
    p: "treino",
    setor: "Salão de Treinamento",
    x: 845,
    y: 722,
    roupa: "peito0",
    cabelo: "cab0|#534a42",
    arma: "ironfg",
    rank: 3,
  },
  {
    n: "Sira",
    p: "grupo",
    setor: "Sira · Batedora NPC",
    x: 759,
    y: 626,
    roupa: "camisa|#2d716c",
    cabelo: "cab3|#392d42",
    utensilio: "arco",
    rank: 1,
    rota: [
      [759, 626],
      [907, 605],
      [920, 370],
      [733, 353],
      [845, 625],
    ],
  },
  {
    n: "Neral",
    p: "grupo",
    setor: "Neral · Guarda NPC",
    x: 437,
    y: 644,
    roupa: "peito1",
    cabelo: "elmo0",
    arma: "ironfg",
    escudo: "escudo0",
    rank: 2,
    rota: [
      [437, 644],
      [260, 600],
      [214, 469],
      [410, 404],
      [454, 625],
    ],
  },
].map((o) => ({
  ...o,
  dir: 2,
  anda: 0,
  golpe: 0,
  dor: 0,
  parada: 2,
  indice: 0,
  ang: Math.PI / 2,
}));

const PERFIS_ASSOCIACAO = {
  Seren: { cabelo: "cab3|#653333", tom: "#b07850" },
  Auren: { cabelo: "cab2|#d6c5da", utensilio: "cajado" },
  Iria: { cabelo: "cab1|#221b43", tom: "#7a4c34", roupa: "peito3" },
  Thane: { cabelo: "cab0|#594039", roupa: "peito2" },
  Mira: { cabelo: "cab3|#a96e4e", roupa: "peito1" },
  Selys: { cabelo: "cab2|#b7bbd8", tom: "#b07850" },
  Edrin: { cabelo: "cab1|#534737" },
  Neris: { cabelo: "cab3|#e4c899", tom: "#b07850", utensilio: "arco" },
  Lucan: { cabelo: "cab0|#6b5747", roupa: "peito0" },
};

const FUNCIONARIOS = [
  ["Seren", "licenca", "Recepção e registro", 342, 307, "#405882"],
  ["Auren", "avaliacao", "Avaliação de energia", 600, 335, "#634879"],
  ["Iria", "guilda", "Departamento de guildas", 821, 242, "#685346", 5],
  ["Thane", "portal", "Central de incursões", 835, 391, "#476270", 3],
  ["Mira", "patrulha", "Comando de operações", 819, 530, "#455873", 2],
  ["Selys", "inteligencia", "Arquivo e inteligência", 357, 410, "#684573"],
  ["Edrin", "contratos", "Registro de contratos", 354, 568, "#5b644c"],
  ["Neris", "grupo", "Sala de estratégia", 708, 266, "#345c70", 1],
  ["Vessa", "entradaPresidencia", "Salão da Presidência", 758, 374, "#4e5072", 4],
  ["Lucan", "sairAssociacao", "Voltar a Veyr", 598, 652, "#405882"],
].map(([n, p, setor, x, y, cor, rank]) => ({
  n,
  p,
  setor,
  x,
  y,
  rank,
  roupa: "camisa|" + cor,
  cabelo: "cab2|#c1ac95",
  arma: rank && !PERFIS_ASSOCIACAO[n]?.utensilio ? "ironfg" : undefined,
  ...PERFIS_ASSOCIACAO[n],
  ang: Math.PI / 2,
  anda: 0,
  golpe: 0,
  dor: 0,
}));

let sedeNPC;
export const npcsDaArea = () => {
  if (runtime.local === "sede") {
    if (sedeNPC?.chave !== runtime.sedeGuilda || sedeNPC?.sala !== runtime.salaSede || sedeNPC?.nível !== s.guildaFundada?.infraestrutura) sedeNPC = {
      chave:runtime.sedeGuilda,sala:runtime.salaSede,nível:s.guildaFundada?.infraestrutura, pessoas:equipeSede(runtime.sedeGuilda,s.guildaFundada,runtime.salaSede),
    };
    return sedeNPC.pessoas;
  }
  return NPCS_NOVOS[runtime.local] ?? (runtime.local === "associacao" ? FUNCIONARIOS : NPCS);
};
export const areaCivil = () => ["cidade", "associacao", "sede"].includes(runtime.local) || Object.hasOwn(NPCS_NOVOS, runtime.local);
const PERFIS = new Map([...NPCS, ...FUNCIONARIOS, ...Object.values(NPCS_NOVOS).flat()].map(n => [n.n, n]));
PERFIS.set("Élia", { roupa: "camisa|#cae0d4", cabelo: "cab2|#9890cf", utensilio: "cajado" });
export const perfilNpc = (nome) => (runtime.local === "sede" ? npcsDaArea().find(n => n.n === nome) : null) ?? PERFIS.get(nome);

export function trajeNpc(nome) {
  const n = perfilNpc(nome);
  if (!n) return ["corpo", "calca", "camisa", "cabeca", "cabelo"];
  return [
    n.tom ? "corpo|" + n.tom : "corpo",
    "calca",
    "botas0",
    n.capa,
    n.roupa,
    n.tom ? "cabeca|" + n.tom : "cabeca",
    n.cabelo,
    n.escudo,
    n.arma,
  ].filter(Boolean);
}

export function circularVeyr(dt) {
  if (!["cidade", "sede"].includes(runtime.local)) return;
  for (const n of npcsDaArea()) {
    if (!n.rota) continue;
    if ((n.parada -= dt) > 0) {
      n.anda = 0;
      continue;
    }
    const [x, y] = n.rota[n.indice];
    const dx = x - n.x,
      dy = y - n.y,
      d = Math.hypot(dx, dy);
    if (d < 4) {
      n.indice = (n.indice + 1) % n.rota.length;
      n.parada = 2.2;
      n.anda = 0;
      continue;
    }
    n.ang = Math.atan2(dy, dx);
    n.anda += dt;
    const passo = Math.min(d, 48 * dt) / d;
    moverNoPiso(n, dx * passo, dy * passo);
  }
}

function perto() {
  let maisPerto = null;
  let distancia = 42;
  for (const n of npcsDaArea()) {
    const atual = Math.hypot(n.x - runtime.h.x, n.y - runtime.h.y);
    if (atual < distancia) {
      maisPerto = n;
      distancia = atual;
    }
  }
  return maisPerto;
}
export { NPCS, perto };
