import { ESPECIALIZACOES } from "./especializacoes.js";
import { desenhoItem, pilotoDoDesenho } from "./arsenal-art.js";
import { somVFX } from "./audio.js";
import { avisar } from "./sistema.js";
import { menu } from "./interface.js";
import { grauPratica, registrarPratica } from "./system-journey.js";
import { moverNoPiso } from "./ambientes.js";
import { s, salvar } from "./save.js";
import { CLASSES } from "./characters.js";
import {
  cls,
  vidaMax,
  ataque,
  bonusArcano,
  bonusCura,
  bonusArco,
  fatorRecargaEnergia,
} from "./player.js";
import { runtime } from "./runtime.js";
import { grau } from "./progression.js";
import { ferir } from "./combat.js";
import { passivoArma, usa } from "./equipment.js";
import {
  MOVIMENTOS,
  animarCombate,
  efeitoCombate,
  lancar,
  maoCombate,
} from "./combat-motion.js";

const HAB = [
  ["Avanço", "z", 4, 1],
  ["Onda", "x", 8, 1],
  ["Cura", "v", 14, 3],
  ["Fúria", "f", 20, 5],
  ["Gelo", "r", 12, 8],
  ["Meteoro", "t", 10, 12],
  ["Barreira", "g", 18, 16],
];
export const CHAVES_HABILIDADES = [
  "avanco",
  "onda",
  "cura",
  "furia",
  "gelo",
  "meteoro",
  "barreira",
];

const CUSTOS = [12, 16, 22, 18, 24, 32, 20, 40, 26];
const BASE_RECARGA_ESPECIAL = { 7: 30, 8: 22 };
const DESCRICOES = [
  "Investida de até 140 unidades que causa dano no trajeto.",
  "Dano de área em 110 unidades.",
  "Restaura uma fração da vida máxima. O Curandeiro cura mais.",
  "+50% de dano por 8 segundos.",
  "Dano e congelamento em 140 unidades.",
  "Meteoro no alvo mais próximo. Impacto em 100 unidades.",
  "Bloqueia dano por 5 segundos ou por 7 segundos como Tanque.",
  "Suprema da classe.",
  "Dano e lentidão em 115 unidades.",
];

export const grauTalento = () => s.sistema.talentos[s.classe] ?? 0;
export const custoTalento = () => [3, 6, 9][grauTalento()];
export function podeAprenderTalento() {
  const grau = grauTalento(), especialidade = ESPECIALIZACOES[s.classe];
  return Boolean(especialidade && !runtime.ativo && s.sistema.evolucoes.includes(s.classe) &&
    grau < 3 && grauPratica(especialidade.pratica) >= grau + 1 && s.sistema.sigilos >= custoTalento());
}
export function aprenderTalento() {
  if (!podeAprenderTalento()) return false;
  s.sistema.sigilos -= custoTalento();
  s.sistema.talentos[s.classe]++;
  salvar();
  return true;
}
const supremaAscendente = () => grauTalento() >= 3;
export const custoHabilidade = (n) => CUSTOS[n];
export const energiaSuficiente = (n) => runtime.h.energia >= custoHabilidade(n);
export function recargaHabilidade(n) {
  const base = HAB[n]?.[2] ?? BASE_RECARGA_ESPECIAL[n];
  const dominio = HAB[n] ? 1 - 0.06 * grau(n) - 0.025 * grauPratica(n) : 1;
  return base * dominio * fatorRecargaEnergia() * (n === 6 && cls("guardiao") && grauTalento() ? .9 : 1);
}
const MULTIPLICADORES = { 0: 2, 1: 2.6, 4: 1.2, 5: 4, 8: 1.4 };
const SUPREMAS = {
  guerreiro: 4,
  assassino: 1.4,
  mago: 5.5,
  arqueiro: 3.1,
  clerigo: 3,
};
const curaBase = (fracao) =>
  vidaMax() * fracao * (1 + bonusCura()) * (passivoArma("cura") ? 1.12 : 1) *
  (cls("clerigo") && grauTalento() ? 1.10 : 1);
const fracaoCura = () => (cls("clerigo") ? 0.5 : 0.35);

export function danoHabilidade(n) {
  if (n === 7) {
    const arcano = cls("mago")
      ? (1 + bonusArcano()) * (passivoArma("magia") ? 1.08 : 1)
      : 1;
    const arco = cls("arqueiro") ? 1 + bonusArco() : 1;
    return ataque() * (SUPREMAS[s.classe] ?? 0) * arcano * arco * (supremaAscendente() ? 1.12 : 1);
  }
  const potencia =
    n === 8
      ? 1
      : (cls("mago") ? 1.6 : 1) *
        (1 + 0.15 * grau(n) + 0.04 * grauPratica(n)) *
        (passivoArma("magia") ? 1.08 : 1) *
        (grauTalento() && ESPECIALIZACOES[s.classe]?.pratica === n ? 1.10 : 1);
  return ataque() * (MULTIPLICADORES[n] ?? 0) * potencia * (1 + bonusArcano());
}
export function descreverHabilidade(n) {
  if (n === 2) return `Cura até ${Math.round(curaBase(fracaoCura()))} de vida.`;
  if (n === 7 && cls("guardiao"))
    return `Restaura toda a vida e bloqueia dano por ${supremaAscendente() ? 12 : 10} s.`;
  const dano = danoHabilidade(n);
  if (!dano) return DESCRICOES[n];
  const valor = Math.round(dano).toLocaleString("pt-BR");
  if (n === 7 && cls("assassino"))
    return `4 acertos de ${valor} de dano base por alvo.`;
  if (n === 7 && cls("clerigo"))
    return `${valor} de dano base por alvo e restaura toda a vida.`;
  if (n === 7) return `${valor} de dano base por alvo.`;
  return `${valor} de dano base por alvo. ${DESCRICOES[n]}`;
}

function gastarEnergia(n, silencioso = false) {
  if (!energiaSuficiente(n)) {
    if (!silencioso)
      avisar(
        "pessoal",
        `Energia insuficiente · precisa de ${custoHabilidade(n)}.`,
      );
    return false;
  }
  runtime.h.energia -= custoHabilidade(n);
  return true;
}

const contexto = () => ({
  classe: s.classe,
  arma: desenhoItem(usa("arma")),
  refinoArma: Boolean(pilotoDoDesenho(desenhoItem(usa("arma")))),
  habilidade: true,
});

const vivos = () => runtime.ms.filter((m) => m.nasce <= 0 && m.vida > 0);
const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const aoRedor = (o, raio) => vivos().filter((m) => distancia(o, m) < raio);

function restaurar(fracao, visual = "cura") {
  const h = runtime.h;
  h.vida = Math.min(vidaMax(), h.vida + curaBase(fracao));
  efeitoCombate(visual, h.x, h.y - 12, 39, 0, 0.73);
}

function executar(n, h, v, alvo) {
  switch (n) {
    case 0: {
      const x = h.x,
        y = h.y;
      moverNoPiso(h, Math.cos(h.ang) * 140, Math.sin(h.ang) * 140);
      if (cls("assassino")) {
        runtime.efeitos.push({ fantasma: { x, y }, t: 0.33 });
        runtime.efeitos.push({
          fantasma: { x: (x + h.x) / 2, y: (y + h.y) / 2 },
          t: 0.26,
        });
      }
      const dx = h.x - x,
        dy = h.y - y;
      efeitoCombate(
        cls("assassino") ? "avancoSombra" : "avanco",
        x + dx * 0.5,
        y + dy * 0.5 - 9,
        Math.max(28, Math.hypot(dx, dy) * 0.68),
        h.ang,
        0.38,
      );
      for (const m of vivos()) {
        const k = Math.max(
          0,
          Math.min(
            1,
            ((m.x - x) * dx + (m.y - y) * dy) / (dx * dx + dy * dy || 1),
          ),
        );
        if (Math.hypot(m.x - x - dx * k, m.y - y - dy * k) < 28 * m.esc)
          ferir(m, v);
      }
      break;
    }
    case 1:
      efeitoCombate("ventania", h.x, h.y - 9, 110, h.ang, 0.51);
      efeitoCombate("ventania", h.x, h.y - 9, 110, h.ang + Math.PI, 0.47);
      runtime.tremor = 0.25;
      for (const m of aoRedor(h, 110)) ferir(m, v);
      break;
    case 2:
      if (runtime.viagem) runtime.viagem.raizes = 0;
      restaurar(fracaoCura());
      break;
    case 3:
      runtime.furia = 8;
      efeitoCombate("furia", h.x, h.y - 11, 61, 0, 0.74);
      break;
    case 4:
      efeitoCombate("gelo", h.x, h.y - 7, 140, 0, 0.68);
      for (const m of aoRedor(h, 140)) {
        m.gelo = m.chefe ? 1 : 3;
        ferir(m, v);
      }
      break;
    case 5: {
      const ponto = { x: alvo.x, y: alvo.y };
      lancar(
        "meteoro",
        { x: ponto.x - 135, y: ponto.y - 305 },
        ponto,
        620,
        () => {
          efeitoCombate("meteoro", ponto.x, ponto.y, 100, 0, 0.81);
          somVFX("meteoro", 118, "impacto");
          runtime.tremor = 0.35;
          for (const m of aoRedor(ponto, 100)) ferir(m, v);
        },
      );
      break;
    }
    case 6:
      runtime.barreira = cls("guardiao") ? 7 : 5;
      efeitoCombate("escudo", h.x, h.y - 10, 44, 0, 0.67);
      break;
  }
}

function habilidade(n, silencioso = false) {
  const h = runtime.h;
  if (
    !HAB[n] ||
    !runtime.ativo ||
    runtime.rec[n] > 0 ||
    s.lv < HAB[n][3] ||
    h.golpe > 0
  )
    return;
  const alvo =
    n === 5
      ? vivos().sort((a, b) => distancia(a, h) - distancia(b, h))[0]
      : null;
  if (n === 5 && !alvo) return;
  if (!gastarEnergia(n, silencioso)) return;
  const praticou =
    Boolean(alvo) ||
    aoRedor(h, [170, 110, 200, 170, 140, 0, 200][n]).length > 0;
  if (praticou && (n !== 2 || h.vida < vidaMax())) {
    const aprendido = s.sistema.marcas.ressonancia;
    registrarPratica(n);
    if (!aprendido && s.sistema.marcas.ressonancia) menu();
  }
  runtime.rec[n] = recargaHabilidade(n);
  const dano = danoHabilidade(n);
  animarCombate(
    h,
    MOVIMENTOS[CHAVES_HABILIDADES[n]],
    () => {
      executar(n, h, dano, alvo);
      const dominio = grauPratica(n);
      const perfil = ESPECIALIZACOES[s.classe];
      if (dominio >= 3 && perfil) {
        efeitoCombate(CHAVES_HABILIDADES[n], h.x, h.y - 9, 25 + dominio * 6, h.ang, .48);
        if (dominio === 5) somVFX(perfil.efeito, 290, "impacto");
      }
    },
    contexto(),
  );
}

const contatoSupremo = {
  guerreiro(h, v) {
    efeitoCombate("supGuerreiro", h.x, h.y, 143, h.ang, 0.9);
    for (const m of vivos()) {
      efeitoCombate("impacto", m.x, m.y, 30, 0, 0.48);
      ferir(m, v);
      m.gelo = 1;
    }
  },
  assassino(h, v) {
    efeitoCombate("supAssassino", h.x, h.y - 14, 113, h.ang, 0.71);
    for (const m of vivos()) {
      efeitoCombate(
        "supAssassino",
        m.x,
        m.y - 9,
        51,
        Math.atan2(m.y - h.y, m.x - h.x),
        0.66,
      );
      for (let i = 0; i < 4; i++) ferir(m, v);
    }
  },
  mago(h, v) {
    efeitoCombate("supMago", h.x, h.y - 24, 121, 0, 0.87);
    for (const m of vivos()) {
      efeitoCombate("raio", m.x, m.y - 14, 51, 0, 0.67);
      ferir(m, v);
    }
  },
  guardiao(h) {
    runtime.barreira = supremaAscendente() ? 12 : 10;
    h.vida = vidaMax();
    efeitoCombate("supGuardiao", h.x, h.y - 16, 103, 0, 1.02);
  },
  arqueiro(h, v) {
    runtime.furia = 0;
    efeitoCombate("supArqueiro", h.x, h.y - 11, 143, h.ang, 0.75);
    for (const m of aoRedor(h, 240)) {
      lancar("flecha", maoCombate(h), { x: m.x, y: m.y - 9 }, 495, (p) => {
        efeitoCombate("flecha", p.x, p.y, 37, p.ang, 0.37);
        somVFX("flecha", 360, "impacto");
        if (
          runtime.ms.includes(m) &&
          Math.hypot(m.x - p.x, m.y - 9 - p.y) < 30 * m.esc
        )
          ferir(m, v);
      });
    }
  },
  clerigo(h, v) {
    restaurar(1, "supClerigo");
    efeitoCombate("supClerigo", h.x, h.y - 9, 113, 0, 0.96);
    for (const m of vivos()) {
      efeitoCombate("purifica", m.x, m.y - 5, 33, 0, 0.61);
      ferir(m, v);
      m.gelo = 2;
    }
  },
};

function suprema() {
  const h = runtime.h,
    c = s.classe;
  if (
    !runtime.ativo ||
    !Object.hasOwn(contatoSupremo, c) ||
    runtime.rec[7] > 0 ||
    h.golpe > 0
  )
    return;
  if (!gastarEnergia(7)) return;
  runtime.rec[7] = recargaHabilidade(7);
  runtime.faixa = { txt: CLASSES[c][3] + "!", t: 1.6 };
  const v = danoHabilidade(7);
  animarCombate(
    h,
    MOVIMENTOS[c],
    () => {
      runtime.tremor = 0.5;
      contatoSupremo[c](h, v);
      if (supremaAscendente()) {
        efeitoCombate("pulso", h.x, h.y - 8, 133, h.ang, .88);
        somVFX(ESPECIALIZACOES[c].efeito, 156, "impacto");
      }
    },
    contexto(),
  );
}

export function tecnicaSecreta() {
  const h = runtime.h, classe = s.classe, perfil = ESPECIALIZACOES[classe];
  if (!perfil || grauTalento() < 2 || !runtime.ativo || h.golpe > 0 ||
      h.energia < 28 || (h.tecnicaEm ?? 0) > performance.now()) return;
  const dano = ataque() * 2.25 * (classe === "mago" ? 1 + bonusArcano() : 1);
  const candidatos = aoRedor(h, perfil.raio).sort((a, b) => classe === "assassino"
    ? a.vida / a.max - b.vida / b.max : distancia(a, h) - distancia(b, h));
  if (!candidatos.length && !["guardiao", "clerigo"].includes(classe)) return;
  h.energia -= 28;
  h.tecnicaEm = performance.now() + 19_000;
  animarCombate(h, MOVIMENTOS[classe], () => {
    efeitoCombate(perfil.efeito, h.x, h.y - 10, Math.min(120, perfil.raio), h.ang, .82);
    if (classe === "guardiao") runtime.barreira = Math.max(runtime.barreira, 5);
    if (classe === "clerigo") restaurar(.30);
    const total = classe === "assassino" ? 1 : classe === "arqueiro" ? 3 : candidatos.length;
    for (const m of candidatos.slice(0, total)) {
      if (!runtime.ms.includes(m) || m.vida <= 0) continue;
      if (classe === "arqueiro") {
        lancar("flecha", maoCombate(h), { x: m.x, y: m.y - 9 }, 500, p => {
          if (runtime.ms.includes(m) && Math.hypot(p.x - m.x, p.y - (m.y - 9)) < 31 * m.esc) {
            ferir(m, dano);
            efeitoCombate("flecha", p.x, p.y, 27, p.ang, .35);
          }
        });
      } else {
        ferir(m, dano * (classe === "assassino" && m.vida < m.max * .4 ? 1.55 : 1));
        if (classe !== "assassino") m.gelo = Math.max(m.gelo ?? 0, m.chefe ? .4 : 1.3);
      }
    }
  }, contexto());
  return true;
}

export function pulsoIntervalar() {
  const h = runtime.h;
  if (
    !s.sistema.marcas.ressonancia ||
    !runtime.ativo ||
    runtime.rec[8] > 0 ||
    h.golpe > 0
  )
    return;
  if (!gastarEnergia(8)) return;
  runtime.rec[8] = recargaHabilidade(8);
  animarCombate(
    h,
    MOVIMENTOS.pulso,
    () => {
      efeitoCombate("pulso", h.x, h.y - 7, 115, 0, 0.62);
      for (const m of aoRedor(h, 115)) {
        m.gelo = Math.max(m.gelo ?? 0, m.chefe ? 0.6 : s.sistema.camaraNivel ? 2.7 : 1.8);
        ferir(m, danoHabilidade(8));
      }
    },
    contexto(),
  );
}
export { HAB, habilidade, suprema };
