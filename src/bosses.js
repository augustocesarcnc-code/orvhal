import { avisar } from "./sistema.js";
import { pisoLivre } from "./ambientes.js";
import { golpearPrimordial } from "./primordiais.js";
import { runtime } from "./runtime.js";
import { defesa } from "./player.js";
import { fenda, criatura } from "./dungeons.js";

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
      m.esp = (m.esp ?? 4) - dt;
      if (m.esp <= 0) {
        m.esp = m.faseRubra ? 3.1 : 5;
        const p = fenda % 3,
          A = (x, y, r) => ({ x, y, r, t: 1.1 });
        m.areas =
          m.faseRubra
            ? [A(m.x, m.y, 80), A(runtime.h.x, runtime.h.y, 48)]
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
              : [A(m.x, m.y, 105)];
      }
      for (const a of m.areas || [])
        if ((a.t -= dt) <= 0) {
          if (Math.hypot(runtime.h.x - a.x, runtime.h.y - a.y) < a.r) {
            if (runtime.barreira <= 0)
              runtime.h.vida -= Math.max(5, m.dano * 1.6 - defesa());
            runtime.h.dor = 0.3;
          }
          runtime.efeitos.push({ onda: [a.x, a.y], t: 0.45, c: "#ff4d6d" });
          runtime.tremor = 0.3;
        }
      m.areas = (m.areas || []).filter((a) => a.t > 0);
    }
}
