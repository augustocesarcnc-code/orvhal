import { PERFIS_CLASSE, PERFIL_BASE } from "./combat-balance.js";
import { bonusTitulo } from "./system-journey.js";
import { s } from "./save.js";
import { CLASSES } from "./characters.js";
import {
  bonus,
  joias,
  imbuicoes,
  bonusConjunto,
  passivoArma,
  usa,
} from "./equipment.js";
import { runtime } from "./runtime.js";
import { poder } from "./progression.js";
const cls = (k) => s.classe === k,
  corClasse = () => (s.classe ? CLASSES[s.classe][2] : "#ffffff");

export const perfilClasse = (classe = s.classe) =>
  PERFIS_CLASSE[classe] ?? PERFIL_BASE;

const especializado = (classe) =>
  cls(classe) && s.sistema.evolucoes.includes(classe);

export function energiaMax() {
  const arma = usa("arma");
  const foco = arma?.armaTipo === "cajado" ? 6 + 4 * arma.t : 0;
  return perfilClasse().reserva + s.energia * 4 + foco + (s.segundoDespertar ? 12 : 0) + (especializado("mago") || especializado("clerigo") ? 8 : 0);
}

export const regeneracaoEnergia = () =>
  perfilClasse().regeneracao + s.energia * 0.06;
export const fatorRecargaEnergia = () => 1 - Math.min(20, s.energia) / 100;
export const bonusArcano = () =>
  cls("mago") ? Math.min(0.45, s.energia * 0.015) : 0;
export const bonusCura = () =>
  cls("clerigo") ? Math.min(0.3, s.energia * 0.01) : 0;
export const bonusArco = () =>
  cls("arqueiro") ? Math.min(0.3, s.agil * 0.012) : 0;
export const chanceCritica = () =>
  (cls("assassino") ? 0.25 : 0) + (poder(1) ? 0.15 : 0) + (especializado("assassino") ? 0.03 : 0);
export const fatorCadencia = (tipo) =>
  1 +
  Math.min(
    0.4,
    s.agil *
      (cls("arqueiro") && tipo === "arco" ? 0.01 : perfilClasse().cadencia),
  );

export function recuperarEnergia(dt) {
  const h = runtime.h;
  const max = energiaMax();
  h.energia = runtime.ativo
    ? Math.min(max, h.energia + regeneracaoEnergia() * dt)
    : max;
}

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
        (perfilClasse().ataque +
          (especializado("guerreiro") || especializado("arqueiro") ? 3 : 0) +
          bonusTitulo("ataque") +
          bonusConjunto("ataque") +
          2 * Math.min(3, imbuicoes("brasa")) +
          s.forca * 3 +
          bonus("arma") +
          bonus("anel") +
          bonus("luvas")) *
        perfilClasse().multiplicadorAtaque,
    ),
  defesa0 = () =>
    (especializado("guardiao") ? 4 : 0) +
    bonusTitulo("defesa") +
    bonusConjunto("defesa") +
    2 * Math.min(3, imbuicoes("guarda")) +
    bonus("elmo") +
    bonus("peito") +
    bonus("pernas") +
    bonus("escudo") +
    bonus("brinco") +
    (cls("guardiao") ? 6 + Math.floor(s.vigor / 3) : 0),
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
  runtime.armadilhas = [];
  runtime.camaraOculta = null;
  runtime.invocacoes = [];
  runtime.ecosCaptura = Object.create(null);
  runtime.recInvocacoes = Object.create(null);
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
    energia: energiaMax(),
    dor: 0,
  };
};

const direcao = (dx, dy) =>
  Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 3) : dy < 0 ? 0 : 2;
export { cls, corClasse, vidaMax, ataque, defesa, veloc, novo, direcao };
