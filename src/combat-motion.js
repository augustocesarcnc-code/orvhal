import { pisoLivre } from "./ambientes.js";
import { runtime } from "./runtime.js";
import { s } from "./save.js";
import { somVFX } from "./audio.js";
import { pontaArsenal } from "./arsenal-art.js";

const perfil = (total, impacto, pose, efeito, som, quadros, empuxo) =>
  Object.freeze({ total, impacto, pose, efeito, som, quadros, empuxo });

export const GOLPES = {
  desarmado: perfil(
    0.42,
    0.205,
    "estocada",
    "punho",
    155,
    [0, 1, 2, 3, 4, 5],
    2,
  ),
  espada: perfil(0.44, 0.23, "slash", "corte", 355, [0, 2, 3, 5, 4, 1], 4),
  montante: perfil(0.67, 0.37, "slash", "corte", 215, [0, 0, 2, 5, 4, 1], 6),
  adaga: perfil(0.34, 0.145, "estocada", "eclipse", 580, [0, 2, 4, 5, 3, 1], 5),
  machado: perfil(0.63, 0.36, "slash", "brasa", 175, [0, 0, 2, 5, 4, 1], 7),
  maça: perfil(0.61, 0.33, "slash", "impacto", 118, [0, 1, 2, 5, 4, 1], 6),
  lança: perfil(0.49, 0.26, "estocada", "estocada", 440, [0, 1, 2, 4, 5, 1], 7),
  arco: perfil(0.55, 0.31, "disparo", "flecha", 650, [0, 0, 1, 4, 5, 1], 1),
  cajado: perfil(0.54, 0.29, "conjuro", "arcano", 720, [0, 1, 2, 4, 5, 1], 1),
};
export const MOVIMENTOS = {
  avanco: perfil(0.36, 0.15, "estocada", "avanco", 450, [0, 1, 4, 5, 3, 1], 6),
  onda: perfil(0.51, 0.27, "slash", "ventania", 320, [0, 2, 3, 5, 4, 1], 5),
  cura: perfil(0.55, 0.29, "conjuro", "cura", 750, [0, 1, 2, 4, 5, 1], 1),
  furia: perfil(0.52, 0.27, "slash", "furia", 180, [0, 2, 3, 5, 4, 1], 3),
  gelo: perfil(0.54, 0.28, "conjuro", "gelo", 1020, [0, 1, 2, 4, 5, 1], 1),
  meteoro: perfil(0.61, 0.32, "conjuro", "meteoro", 460, [0, 1, 2, 4, 5, 1], 1),
  barreira: perfil(0.42, 0.18, "conjuro", "escudo", 475, [0, 1, 3, 4, 5, 1], 1),
  pulso: perfil(0.52, 0.27, "conjuro", "pulso", 295, [0, 1, 2, 4, 5, 1], 2),
  guerreiro: perfil(
    0.72,
    0.4,
    "slash",
    "supGuerreiro",
    110,
    [0, 0, 2, 5, 4, 1],
    8,
  ),
  assassino: perfil(
    0.47,
    0.21,
    "estocada",
    "supAssassino",
    580,
    [0, 2, 4, 5, 3, 1],
    8,
  ),
  guardiao: perfil(
    0.52,
    0.22,
    "conjuro",
    "supGuardiao",
    385,
    [0, 1, 3, 4, 5, 1],
    2,
  ),
  mago: perfil(0.69, 0.36, "conjuro", "supMago", 795, [0, 1, 2, 4, 5, 1], 2),
  arqueiro: perfil(
    0.64,
    0.36,
    "disparo",
    "supArqueiro",
    650,
    [0, 0, 2, 4, 5, 1],
    2,
  ),
  clerigo: perfil(
    0.66,
    0.34,
    "conjuro",
    "supClerigo",
    845,
    [0, 1, 2, 4, 5, 1],
    1,
  ),
};

const GESTOS = {
  slash: [0.21, 0.09],
  estocada: [0.14, 0.19],
  conjuro: [-0.09, 0.07],
  disparo: [-0.06, 0.13],
};
const POSTURAS = {
  guerreiro: [1.18, 1.16, 1.04],
  assassino: [1.32, 1.32, 1.19],
  guardiao: [0.57, 0.68, 0.81],
  mago: [0.74, 1.04, 1.23],
  arqueiro: [0.94, 1.19, 0.93],
  clerigo: [0.66, 0.81, 1.12],
};

export function direcaoSprite(ang = Math.PI / 2) {
  const oito = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
  return {
    lado: oito % 2 ? (oito === 1 || oito === 7 ? 1 : -1) : 0,
    lin: [3, 2, 2, 2, 1, 0, 0, 0][oito],
  };
}

export function gestoCombate(o) {
  const a = o.movimento;
  const { perfil, decorrido } = a;
  const q = decorrido / perfil.total;
  const contato = perfil.impacto / perfil.total;
  const impulso =
    q < contato
      ? -0.42 * Math.sin((q / contato) * Math.PI)
      : Math.sin(Math.PI * (1 - (q - contato) / (1 - contato)) * 0.58);
  const [inclina, compressao] = GESTOS[perfil.pose];
  const [peso, resposta, respiracao] = POSTURAS[a.classe] ?? [1, 1, 1];
  const ang = o.ang ?? Math.PI / 2;
  const { lado, lin } = direcaoSprite(ang);
  const face =
    lin === 1 ? -1 : lin === 3 ? 1 : lado * (lin === 0 ? -0.75 : 0.75);
  const empuxo = (perfil.empuxo ?? 2) * peso * impulso;
  return {
    lado,
    lin,
    col: perfil.quadros[Math.min(5, Math.floor(q * 6))],
    dx: Math.cos(ang) * empuxo,
    dy: Math.sin(ang) * empuxo * 0.62,
    rotacao: impulso * inclina * face * resposta,
    escalaY: 1 + compressao * impulso * respiracao,
  };
}

export function xDiagonal(u, lin, lado) {
  const a = u - 32;
  const d = 4 * lado * (lin === 0 ? -1 : 1);
  return a + d * Math.max(0, 1 - Math.abs(a) / 16);
}

function amostrarRastro(o) {
  const a = o.movimento;
  if (
    !s.cfg.part ||
    a.decorrido < a.perfil.impacto - 0.13 ||
    a.decorrido > a.perfil.impacto + 0.16
  )
    return;
  const { lado, lin, col, dx, dy, rotacao, escalaY } = gestoCombate(o);
  const { x, y, pontaX, pontaY } = pontaArsenal(
    lin,
    col,
    a.perfil.pose,
    a.arma,
    a.refinoArma,
  );
  const e = o.esc || 1;
  const converter = (u, v) => {
    const xx = xDiagonal(u, lin, lado) * e;
    const yy = (v - 61) * e * escalaY;
    return [
      o.x + dx + xx * Math.cos(rotacao) - yy * Math.sin(rotacao),
      o.y + 11 * e + dy + xx * Math.sin(rotacao) + yy * Math.cos(rotacao),
    ];
  };
  const [maoX, maoY] = converter(x, y);
  const [pX, pY] = converter(pontaX, pontaY);
  const trilha = (o.rastroArma ??= []);
  if (trilha.length === 8) trilha.shift();
  trilha.push({ x: pX, y: pY, maoX, maoY, tipo: a.perfil.efeito, t: 0.15 });
}

export function animarCombate(o, tipo, contato, contexto = {}) {
  if (o.golpe > 0) return false;
  o.golpe = tipo.total;
  const suprema = tipo.efeito.startsWith("sup");
  const perfil = suprema ? { ...tipo, suprema: true } : tipo;
  o.movimento = {
    perfil,
    contato,
    decorrido: 0,
    executado: false,
    ...contexto,
  };
  if (suprema)
    o.cinemaCombate = { tipo: tipo.efeito, tempo: 0, dur: tipo.total + 0.64 };
  somVFX(tipo.efeito, tipo.som, "preparacao");
  return true;
}

export function avancarMovimento(o) {
  const m = o.movimento;
  if (!m) return;
  m.decorrido = Math.min(m.perfil.total, m.perfil.total - o.golpe);
  amostrarRastro(o);
  if (!m.executado && m.decorrido >= m.perfil.impacto) {
    m.executado = true;
    somVFX(m.perfil.efeito, m.perfil.som, "impacto");
    m.contato();
    if (m.habilidade && !m.perfil.suprema && m.classe) {
      o.assinaturaCombate = {
        classe: m.classe,
        pose: m.perfil.pose,
        x: o.x,
        y: o.y,
        ang: o.ang,
        tempo: 0,
      };
    }
  }
  if (m.decorrido >= m.perfil.total) o.movimento = null;
}

const LIMITE_EFEITOS = 28;

export function efeitoCombate(tipo, x, y, raio, ang = 0, dur = 0.47) {
  const lista = (runtime.h.arteCombate ??= []);
  if (lista.length >= LIMITE_EFEITOS) lista.shift();
  lista.push({ tipo, x, y, raio, ang, dur, tempo: 0 });
}

export function lancar(tipo, origem, destino, velocidade, impacto) {
  const lista = (runtime.h.projeteis ??= []);
  if (lista.length >= 32) return false;
  const dx = destino.x - origem.x,
    dy = destino.y - origem.y;
  lista.push({
    tipo,
    a: origem,
    b: destino,
    x: origem.x,
    y: origem.y,
    ang: Math.atan2(dy, dx),
    tempo: 0,
    dur: Math.max(0.11, Math.hypot(dx, dy) / velocidade),
    impacto,
  });
  return true;
}
export function avancarArte(o, dt, verificarPiso = true) {
  if (o.assinaturaCombate) {
    o.assinaturaCombate.tempo += dt;
    if (o.assinaturaCombate.tempo >= 0.46) o.assinaturaCombate = null;
  }
  if (o.cinemaCombate) {
    o.cinemaCombate.tempo += dt;
    if (o.cinemaCombate.tempo >= o.cinemaCombate.dur) o.cinemaCombate = null;
  }
  if (o.rastroArma) {
    for (const p of o.rastroArma) p.t -= dt;
    while (o.rastroArma[0]?.t <= 0) o.rastroArma.shift();
  }
  for (const v of o.arteCombate ?? []) v.tempo += dt;
  if (o.arteCombate)
    o.arteCombate = o.arteCombate.filter((v) => v.tempo < v.dur);
  const ativos = o.projeteis ?? [];
  let restantes = 0;
  for (const v of ativos) {
    v.tempo += dt;
    const q = Math.min(1, v.tempo / v.dur);
    v.x = v.a.x + (v.b.x - v.a.x) * q;
    v.y = v.a.y + (v.b.y - v.a.y) * q;
    if (verificarPiso && v.tipo !== "meteoro" && !pisoLivre(v.x, v.y + 7))
      continue;
    if (q === 1) v.impacto(v);
    else ativos[restantes++] = v;
  }
  ativos.length = restantes;
}

export function maoCombate(o) {
  const ang = o.ang ?? Math.PI / 2;
  return { x: o.x + Math.cos(ang) * 13, y: o.y - 6 + Math.sin(ang) * 7 };
}
