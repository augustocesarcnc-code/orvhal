import { guiaCripta } from "./roteiro.js";
import { s } from "./save.js";
import { vidaMax, direcao } from "./player.js";
import { runtime } from "./runtime.js";
import { pocao } from "./dungeons.js";
import { HAB, habilidade, energiaSuficiente } from "./skills.js";
import { atacar, alcanceGolpe, tipoGolpe } from "./combat.js";
function piloto() {
  let alvoB = null,
    menor = 1e9;
  for (const m of runtime.ms) {
    const d = Math.hypot(m.x - runtime.h.x, m.y - runtime.h.y);
    if (m.nasce <= 0 && d < menor) {
      menor = d;
      alvoB = m;
    }
  }
  const perigo = runtime.ms
    .flatMap((m) => m.areas || [])
    .find((a) => Math.hypot(a.x - runtime.h.x, a.y - runtime.h.y) < a.r + 14);
  if (perigo) {
    const a = perigo;
    let dx = runtime.h.x - a.x || 1,
      dy = runtime.h.y - a.y;
    if (runtime.h.x < 100 || runtime.h.x > 1100) dx = 600 - runtime.h.x;
    if (runtime.h.y < 170 || runtime.h.y > 730) dy = 450 - runtime.h.y;
    return [dx, dy];
  }
  if (s.pocoes && runtime.h.vida < vidaMax() * 0.4) pocao();
  if (!alvoB) {
    const d = runtime.criptaNova
      ? (guiaCripta() ?? runtime.drops[0])
      : runtime.drops[0];
    return d ? [d.x - runtime.h.x, d.y - runtime.h.y] : [0, 0];
  }
  const dx = alvoB.x - runtime.h.x,
    dy = alvoB.y - runtime.h.y,
    alc = ["arco", "cajado"].includes(tipoGolpe())
      ? alcanceGolpe() * 0.8
      : Math.min(alcanceGolpe() * 0.75, 43) * alvoB.esc;
  if (menor < alc) {
    runtime.h.ang = Math.atan2(dy, dx);
    runtime.h.dir = direcao(dx, dy);
    const q = [5, 3, 1, 4, 0].find(
      (i) => runtime.rec[i] <= 0 && s.lv >= HAB[i][3] && energiaSuficiente(i),
    );
    if (runtime.h.vida < vidaMax() * 0.6 && runtime.rec[2] <= 0 && s.lv >= 3)
      habilidade(2, true);
    if (q !== undefined && q !== 0) habilidade(q, true);
    atacar();
    return [0, 0];
  }
  return [dx, dy];
}
export { piloto };
