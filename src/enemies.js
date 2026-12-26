import { moverNoPiso } from "./ambientes.js";
import { runtime } from "./runtime.js";
import { defesa, direcao } from "./player.js";
import { texto } from "./effects.js";

export function atualizarInimigos(dt) {
  for (const m of runtime.ms) {
    if (m.vida <= 0 || m.treino) continue;
    m.dor -= dt;
    if (m.nasce > 0) {
      m.nasce -= dt;
      continue;
    }
    if (m.gelo > 0) {
      m.gelo -= dt;
      m.anda = 0;
      continue;
    }
    const a = runtime.h.x - m.x,
      b = runtime.h.y - m.y,
      d = Math.hypot(a, b) || 1,
      alc = 26 * m.esc;
    m.espera -= dt;
    if (m.golpe > 0) {
      m.golpe -= dt;
      if (m.golpe < 0.25 && !m.acertou) {
        m.acertou = true;
        if (d < alc + 12 && runtime.barreira <= 0) {
          runtime.h.vida -= Math.max(1, m.dano - defesa());
          runtime.h.dor = 0.2;
          texto(
            runtime.h.x,
            runtime.h.y - 40,
            Math.round(Math.max(1, m.dano - defesa())),
            "#ff8d8d",
          );
        }
      }
    } else {
      m.dir = direcao(a, b);
      m.ang = Math.atan2(b, a);
      if (d > alc) {
        const v = m.chefe ? 48 : 55;
        moverNoPiso(m, (a / d) * v * dt, (b / d) * v * dt);
        m.anda += dt;
      } else {
        m.anda = 0;
        if (m.espera <= 0) {
          m.golpe = 0.6;
          m.acertou = false;
          m.espera = 1.4;
        }
      }
    }
  }
}
