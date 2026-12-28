import { efeitoCombate } from "./combat-motion.js";
import { somVFX } from "./audio.js";
import { avisar } from "./sistema.js";
import { pisoLivre } from "./ambientes.js";
import { golpearPrimordial } from "./primordiais.js";
import { runtime } from "./runtime.js";
import { defesa } from "./player.js";
import { fenda, criatura } from "./dungeons.js";

function padraoDoGuardiao(m, area) {
  const h = runtime.h;
  if (m.contraface) {
    const fase = m.faseContraface ?? 0;
    const perto = Math.hypot(h.x - m.x, h.y - m.y) < 94;
    const r = 40 + m.contraface * 3;
    const foco = perto ? area(m.x, m.y, 76) : area(h.x, h.y, r);
    if (fase === 0) return [foco];
    const ang = Math.atan2(h.y - m.y, h.x - m.x);
    const pontos = [foco, area(h.x - Math.sin(ang) * 71, h.y + Math.cos(ang) * 71, r - 9)];
    if (fase === 2) pontos.push(area(h.x + Math.sin(ang) * 71, h.y - Math.cos(ang) * 71, r - 9));
    return pontos;
  }
  const setores = {
    guerreiro: [[m.x,m.y,85]],
    guardiao: [[m.x,m.y,64],[h.x,h.y,37]],
    assassino: [[h.x,h.y,37],[h.x-65,h.y+28,34]],
    mago: [[h.x,h.y,52],[h.x+60,h.y-30,40]],
    arqueiro: [[h.x,h.y,33],[h.x-78,h.y,33],[h.x+78,h.y,33]],
    clerigo: [[m.x,m.y,57],[h.x,h.y-64,52]],
  }[m.desafio];
  return setores?.map(([x, y, r]) => area(x, y, r));
}

export function atualizarChefes(dt) {
  for (const m of runtime.ms)
    if (m.chefe && m.vida > 0 && m.nasce <= 0) {
      if (m.primordial) { golpearPrimordial(m, dt); continue; }
      if (m.rubro && !m.faseRubra && m.vida <= m.max * .5) {
        m.faseRubra = true;
        m.esc = 2.05;
        avisar("mundo", "Varkel rompe a carapaça · fragmentos despertam.");
        for (const dx of [-52, 52]) {
          const x = m.x + dx, y = m.y + 24;
          if (pisoLivre(x, y)) runtime.ms.push(criatura(x, y, 65, 11, false, ["orc", "#ac5260"]));
        }
      }
      if (m.contraface) {
        const nova = m.vida < m.max * .29 ? 2 : m.vida < m.max * .66 ? 1 : 0;
        if (nova > (m.faseContraface ?? 0)) {
          m.faseContraface = nova;
          m.esp = .8;
          efeitoCombate("pulso", m.x, m.y - 14, 110, 0, .93);
          somVFX("pulso", nova === 1 ? 205 : 148, "preparacao");
          avisar("mundo", nova === 1
            ? "Neral · Seu passo deixou uma dobra. Vou cortá-la."
            : "Neral · Agora cada saída terá um preço.");
        }
      }
      m.esp = (m.esp ?? 4) - dt;
      if (m.esp <= 0) {
        m.esp = m.contraface ? 5 - (m.faseContraface ?? 0) * .7 - m.contraface * .28 : m.faseRubra ? 3.1 : 5;
        const p = fenda % 3,
          A = (x, y, r) => ({ x, y, r, t: 1.1, trama: Boolean(m.contraface) });
        m.areas = padraoDoGuardiao(m, A) ?? (
          m.faseRubra
            ? [A(m.x, m.y, 80), A(runtime.h.x, runtime.h.y, 48),
                ...(m.reincidente ? [A(runtime.h.x + Math.cos(runtime.h.ang) * 86, runtime.h.y + Math.sin(runtime.h.ang) * 86, 41)] : [])]
            : m.rubro
              ? [A(runtime.h.x, runtime.h.y, 58)]
              : p === 0
            ? [A(runtime.h.x, runtime.h.y, 52)]
            : p === 1
              ? [
                  A(runtime.h.x, runtime.h.y, 42),
                  A(runtime.h.x - 95, runtime.h.y, 42),
                  A(runtime.h.x + 95, runtime.h.y, 42),
                ]
              : [A(m.x, m.y, 105)]);
        if (m.contraface) somVFX("pulso", 135, "preparacao");
      }
      for (const a of m.areas || [])
        if ((a.t -= dt) <= 0) {
          if (Math.hypot(runtime.h.x - a.x, runtime.h.y - a.y) < a.r) {
            if (runtime.barreira <= 0)
              runtime.h.vida -= Math.max(5, m.dano * 1.6 - defesa());
            runtime.h.dor = 0.3;
          }
          runtime.efeitos.push({ onda: [a.x, a.y], t: 0.45, c: m.contraface ? "#77ecce" : "#ff4d6d" });
          runtime.tremor = 0.3;
        }
      m.areas = (m.areas || []).filter((a) => a.t > 0);
    }
}
