import { pisoLivre } from "./ambientes.js";
import { runtime } from "./runtime.js";
import { s } from "./save.js";
import { sfx } from "./audio.js";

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
  avanco: perfil(
    0.36,
    0.15,
    "estocada",
    "estocada",
    450,
    [0, 1, 4, 5, 3, 1],
    6,
  ),
  onda: perfil(0.51, 0.27, "slash", "ventania", 320, [0, 2, 3, 5, 4, 1], 5),
  cura: perfil(0.55, 0.29, "conjuro", "cura", 750, [0, 1, 2, 4, 5, 1], 1),
  furia: perfil(0.52, 0.27, "slash", "brasa", 180, [0, 2, 3, 5, 4, 1], 3),
  gelo: perfil(0.54, 0.28, "conjuro", "gelo", 1020, [0, 1, 2, 4, 5, 1], 1),
  meteoro: perfil(0.61, 0.32, "conjuro", "meteoro", 460, [0, 1, 2, 4, 5, 1], 1),
  barreira: perfil(0.42, 0.18, "conjuro", "escudo", 475, [0, 1, 3, 4, 5, 1], 1),
  pulso: perfil(0.52, 0.27, "conjuro", "pulso", 295, [0, 1, 2, 4, 5, 1], 2),
  guerreiro: perfil(0.72, 0.4, "slash", "impacto", 110, [0, 0, 2, 5, 4, 1], 8),
  assassino: perfil(
    0.47,
    0.21,
    "estocada",
    "eclipse",
    580,
    [0, 2, 4, 5, 3, 1],
    8,
  ),
  guardiao: perfil(0.52, 0.22, "conjuro", "escudo", 385, [0, 1, 3, 4, 5, 1], 2),
  mago: perfil(0.69, 0.36, "conjuro", "raio", 795, [0, 1, 2, 4, 5, 1], 2),
  arqueiro: perfil(0.64, 0.36, "disparo", "flecha", 650, [0, 0, 2, 4, 5, 1], 2),
  clerigo: perfil(
    0.66,
    0.34,
    "conjuro",
    "purifica",
    845,
    [0, 1, 2, 4, 5, 1],
    1,
  ),
};

export function animarCombate(o, tipo, contato) {
  if (o.golpe > 0) return false;
  o.golpe = tipo.total;
  o.movimento = { perfil: tipo, contato, decorrido: 0, executado: false };
  sfx(tipo.som * 0.7, 0.12, "triangle", tipo.som);
  return true;
}

export function avancarMovimento(o) {
  const m = o.movimento;
  if (!m) return;
  m.decorrido = Math.min(m.perfil.total, m.perfil.total - o.golpe);
  if (!m.executado && m.decorrido >= m.perfil.impacto) {
    m.executado = true;
    sfx(
      m.perfil.som,
      0.19,
      m.perfil.som < 220 ? "triangle" : "sine",
      m.perfil.som * 0.62,
    );
    m.contato();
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

export const arteBrilho = () => s.cfg.part;
