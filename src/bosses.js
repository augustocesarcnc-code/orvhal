import { golpearPrimordial } from "./primordiais.js";
import { runtime } from "./runtime.js";
import { defesa } from "./player.js";
import { fenda } from "./dungeons.js";

export function atualizarChefes(dt) {
  for (const m of runtime.ms)
    if (m.chefe && m.vida > 0 && m.nasce <= 0) {
      if (m.primordial) { golpearPrimordial(m, dt); continue; }
      m.esp = (m.esp ?? 4) - dt;
      if (m.esp <= 0) {
        m.esp = 5;
        const p = fenda % 3,
          A = (x, y, r) => ({ x, y, r, t: 1.1 });
        m.areas =
          p === 0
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
