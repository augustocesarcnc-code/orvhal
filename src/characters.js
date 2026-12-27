import { CLASSES, CAB, CORES, PELES } from "./catalogs.js";
import { s } from "./save.js";
const cabelo = () => CAB[s.cab || 0] + (s.cor ? "|" + CORES[s.cor] : ""),
  pele = () => (s.pele ? "|" + PELES[s.pele] : "");
export { CLASSES, CORES, PELES, cabelo, pele };
