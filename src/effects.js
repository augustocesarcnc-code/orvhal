import { s } from "./save.js";
import { runtime } from "./runtime.js";
const texto = (x, y, v, c) =>
  s.cfg.num && runtime.efeitos.push({ x, y, v, c, t: 0.7 });

function faiscas(x, y, c, n, f) {
  if (!s.cfg.part) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 7,
      v = f * (0.3 + Math.random());
    runtime.efeitos.push({
      p: 1,
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      c,
      t: 0.2 + Math.random() * 0.4,
    });
  }
}
export { texto, faiscas };
