import { runtime } from "./runtime.js";
const NPCS = [
  { n: "Nessa", p: "loja", x: 200, y: 310 },
  { n: "Maelis", p: "quests", x: 1000, y: 330 },
  { n: "Kael", p: "portal", x: 600, y: 290 },
  { n: "Rovan", p: "exp", x: 975, y: 620 },
  { n: "Ivar", p: "guilda", x: 225, y: 610 },
].map((o) => ({ ...o, dir: 2, anda: 0, golpe: 0, dor: 0 }));

const perto = () =>
  NPCS.find((n) => Math.hypot(n.x - runtime.h.x, n.y - runtime.h.y) < 42);
export { NPCS, perto };
