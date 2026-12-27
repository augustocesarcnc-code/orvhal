import { bonusTitulo } from "./system-journey.js";
import { s } from "./save.js";
import { CLASSES } from "./characters.js";
import {
  bonus,
  joias,
  imbuicoes,
  bonusConjunto,
  passivoArma,
} from "./equipment.js";
import { runtime } from "./runtime.js";
import { poder } from "./progression.js";
const cls = (k) => s.classe === k,
  corClasse = () => (s.classe ? CLASSES[s.classe][2] : "#ffffff");

const vidaMax = () =>
    Math.round(
      (1 + joias("esmeralda") * 0.04) *
        (100 +
          (s.lv - 1) * 8 +
          s.vigor * 15 +
          bonus("amuleto") +
          bonus("cinto") +
          (passivoArma("vigor") ? 18 : 0)) *
        (cls("guardiao")
          ? 1.3
          : cls("berserker")
            ? 0.85
            : cls("clerigo")
              ? 1.1
              : 1),
    ),
  ataque = () =>
    Math.round(
      (1 + joias("rubi") * 0.04) *
        (12 +
          bonusTitulo("ataque") +
          bonusConjunto("ataque") +
          2 * Math.min(3, imbuicoes("brasa")) +
          s.forca * 3 +
          bonus("arma") +
          bonus("anel") +
          bonus("luvas")) *
        (cls("guerreiro") ? 1.2 : cls("berserker") ? 1.3 : 1),
    ),
  defesa0 = () =>
    bonusTitulo("defesa") +
    bonusConjunto("defesa") +
    2 * Math.min(3, imbuicoes("guarda")) +
    bonus("elmo") +
    bonus("peito") +
    bonus("pernas") +
    bonus("escudo") +
    bonus("brinco") +
    (cls("guardiao") ? 6 : 0),
  defesa = () => Math.round(defesa0() * (1 + joias("safira") * 0.05)),
  veloc0 = () =>
    105 +
    s.agil * 4 +
    bonus("botas") +
    bonus("capa") +
    (cls("assassino") ? 20 : 0),
  veloc = () =>
    Math.round(
      veloc0() * (1 + joias("topazio") * 0.03 + (poder(0) ? 0.12 : 0)),
    );

const novo = () => {
  runtime.h = {
    usou: 0,
    x: 600,
    y: 390,
    dir: 2,
    ang: Math.PI / 2,
    anda: 0,
    golpe: 0,
    acertou: true,
    vida: vidaMax(),
    dor: 0,
  };
};

const direcao = (dx, dy) =>
  Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 3) : dy < 0 ? 0 : 2;
export { cls, corClasse, vidaMax, ataque, defesa, veloc, novo, direcao };
