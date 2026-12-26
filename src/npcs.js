import { runtime } from "./runtime.js";
const NPCS = [
  { n: "Nessa", p: "loja", setor: "Mercado", x: 174, y: 432 },
  {
    n: "Maelis",
    p: "quests",
    setor: "Associação dos Caçadores",
    x: 273,
    y: 291,
  },
  { n: "Kael", p: "portal", setor: "Santuário das Fendas", x: 600, y: 284 },
  { n: "Rovan", p: "exp", setor: "Central de Expedições", x: 928, y: 587 },
  { n: "Ivar", p: "guilda", setor: "Sede das Guildas", x: 234, y: 623 },
  { n: "Tarek", p: "forja", setor: "Forja de Veyr", x: 1014, y: 287 },
  { n: "Élia", p: "rank", setor: "Salão de Avaliação", x: 350, y: 282 },
  { n: "Ulric", p: "poder", setor: "Pátio de Treinamento", x: 845, y: 722 },
].map((o) => ({ ...o, dir: 2, anda: 0, golpe: 0, dor: 0 }));

const perto = () =>
  NPCS.find((n) => Math.hypot(n.x - runtime.h.x, n.y - runtime.h.y) < 42);
export { NPCS, perto };
