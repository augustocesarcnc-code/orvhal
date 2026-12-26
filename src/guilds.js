import { GUILDAS } from "./catalogs.js";
import { s } from "./save.js";
import { el, bt } from "./dom.js";
import { feito } from "./interface.js";
const nivelG = () => 1 + Math.floor((s.doado?.[s.guilda] || 0) / 300),
  bonusG = (k) => (s.guilda === k ? Math.min(0.4, 0.05 + nivelG() * 0.05) : 0);

function abaGuilda(d) {
  el(
    "p",
    s.guilda
      ? `Sua guilda: ${GUILDAS[s.guilda][0]}, nível ${nivelG()}, +${Math.round(bonusG(s.guilda) * 100)}% de ${GUILDAS[s.guilda][1]}.`
      : "Mestre Ivar: escolha uma guilda.",
    d,
  );
  for (const k in GUILDAS) {
    const [n, x] = GUILDAS[k];
    bt(
      `${n}: bônus de ${x}`,
      () => {
        s.guilda = k;
        feito();
      },
      d,
      s.guilda === k,
    );
  }
  if (s.guilda)
    bt(
      "Doar 100 de ouro à guilda",
      () => {
        s.ouro -= 100;
        s.doado = { ...s.doado, [s.guilda]: (s.doado?.[s.guilda] || 0) + 100 };
        feito();
      },
      d,
      s.ouro < 100,
    );
}
export { bonusG, abaGuilda };
