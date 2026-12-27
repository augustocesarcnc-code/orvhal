import { notificar } from "./sistema.js";
import { CLASSES, CAB, CORES, PELES } from "./catalogs.js";
import { s } from "./save.js";
import { el, bt } from "./dom.js";
import { feito } from "./interface.js";
const cabelo = () => CAB[s.cab || 0] + (s.cor ? "|" + CORES[s.cor] : ""),
  pele = () => (s.pele ? "|" + PELES[s.pele] : "");

function abaClasse(d) {
  el("p", "Classe (a primeira é grátis, trocar custa 100 de ouro):", d);
  for (const k in CLASSES) {
    const [n, x] = CLASSES[k],
      p = s.classe ? 100 : 0;
    bt(
      `${n}: ${x}`,
      () => {
        s.ouro -= p;
        s.classe = k;
        notificar("classe", `Classe definida · ${n}.`, {
          nivel: p ? "cinema" : "comum",
        });
        feito();
      },
      el("div", "", d),
      s.classe === k || s.ouro < p,
    ).className = s.classe === k ? "on" : "";
  }
}
export { CLASSES, CORES, PELES, cabelo, pele, abaClasse };
