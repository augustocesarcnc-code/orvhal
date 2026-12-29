import { moverNoPiso } from "./ambientes.js";
import { runtime } from "./runtime.js";
import { defesa, direcao } from "./player.js";
import { texto } from "./effects.js";
import { efeitoCombate } from "./combat-motion.js";
import { PATRULHAS } from "./bestiario.js";

const patrulhaBase = { velocidade: 55, alcance: 26, preparação: .6, recarga: 1.4 };

function perseguir(m, dx, dy, velocidade, dt) {
  const distância = Math.hypot(dx, dy);
  if (distância < 1) { m.anda = 0; return; }
  const passo = Math.min(distância, velocidade * dt);
  const x = m.x, y = m.y;
  moverNoPiso(m, dx / distância * passo, dy / distância * passo);
  m.anda = Math.hypot(m.x - x, m.y - y) > .01 ? m.anda + dt * (velocidade > 70 ? 1.35 : 1) : 0;
}

function acertarJogador(m, alcance) {
  const h = runtime.h, mira = m.mira;
  if (m.tática === "cuspe" && mira) efeitoCombate("impacto", mira.x, mira.y, 37, 0, .37);
  if (m.tática === "carga" && mira) {
    const dx = mira.x - m.x, dy = mira.y - m.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    perseguir(m, dx, dy, Math.min(d, 98), 1);
    efeitoCombate("impacto", m.x, m.y, 37, m.ang, .38);
  }
  const alvo = m.tática === "cuspe" && mira ? mira : m;
  const raio = m.tática === "cuspe" ? 31 : m.tática === "carga" ? 41 : alcance + 11;
  if (runtime.barreira > 0 || Math.hypot(h.x - alvo.x, h.y - alvo.y) >= raio) return;
  const dano = Math.max(1, m.dano - defesa());
  h.vida -= dano;
  h.dor = .22;
  texto(h.x, h.y - 40, Math.round(dano), "#ff8d8d");
}

export function atualizarInimigos(dt) {
  const h = runtime.h;
  const líder = runtime.ms.find(m => m.vida > 0 && (m.comandante || m.chefe));
  for (const m of runtime.ms) {
    if (m.vida <= 0 || m.treino) continue;
    m.dor -= dt;
    if (m.nasce > 0) { m.nasce -= dt; continue; }
    if (m.gelo > 0) { m.gelo -= dt; m.anda = 0; continue; }
    const dx = h.x - m.x, dy = h.y - m.y;
    const d = Math.hypot(dx, dy);
    const perfil = PATRULHAS[m.tática] ?? patrulhaBase;
    const alcance = perfil.alcance * m.esc;
    m.espera -= dt;
    if (m.golpe > 0) {
      m.golpe -= dt;
      if (m.golpe <= perfil.preparação * .42 && !m.acertou) {
        m.acertou = true;
        acertarJogador(m, alcance);
      }
      continue;
    }

    m.dir = direcao(dx, dy);
    m.ang = Math.atan2(dy, dx);
    if (m.tática === "emboscada" && !m.revelado) {
      m.revelado = d < 152 || m.vida < m.max;
      m.opacidade = m.revelado ? 1 : .24;
      if (!m.revelado) continue;
      efeitoCombate("pulso", m.x, m.y - 9, 40, m.ang, .53);
    }
    if (m.tática === "recuo" && d < 41 && m.espera > 0) {
      perseguir(m, -dx, -dy, 73, dt);
      continue;
    }
    if (m.tática === "guarda" && líder && líder !== m && d > 75) {
      const ang = Math.atan2(h.y - líder.y, h.x - líder.x) + (m.flanco ?? 1) * .66;
      perseguir(m, líder.x + 49 * Math.cos(ang) - m.x, líder.y + 49 * Math.sin(ang) - m.y, 64, dt);
      continue;
    }
    if (d > alcance) {
      const contorno = m.tática === "flanco" && d < 155 ? (m.flanco ?? 1) * .68 : 0;
      perseguir(m, dx - dy * contorno, dy + dx * contorno, m.chefe ? 48 : perfil.velocidade, dt);
      continue;
    }
    m.anda = 0;
    if (m.espera > 0) continue;
    m.golpe = perfil.preparação;
    m.cdGolpe = perfil.preparação;
    m.acertou = false;
    m.espera = perfil.recarga;
    m.mira = { x: h.x, y: h.y };
    if (m.tática === "cuspe" || m.tática === "carga")
      efeitoCombate("pulso", m.mira.x, m.mira.y, 32, m.ang, perfil.preparação * .61);
  }
}
