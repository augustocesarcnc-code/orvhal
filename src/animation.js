import { ctx } from "./canvas.js";
import { s } from "./save.js";
import { runtime } from "./runtime.js";
import { tinta } from "./assets.js";
const DIAG = {};

function diagonal(nome, i, col, lin, lado) {
  const k = nome + col + lin + lado;
  if (DIAG[k]) return DIAG[k];
  const t = i.height / 4,
    c = document.createElement("canvas");
  c.width = c.height = t;
  const x = c.getContext("2d"),
    m = t / 2,
    R = 16,
    d = 4 * lado * (lin === 0 ? -1 : 1);
  const o = document.createElement("canvas");
  o.width = o.height = t;
  const q = o.getContext("2d");
  q.drawImage(i, col * t, lin * t, t, t, 0, 0, t, t);
  for (let px = 0; px < t; px++) {
    const u = px + 0.5 - m;
    let de = px;
    if (Math.abs(u) < R) {
      const s = u < d ? -R + ((u + R) * R) / (d + R) : ((u - d) * R) / (R - d);
      de = Math.floor(m + s);
    }
    x.drawImage(o, de, 0, 1, t, px, 0, 1, t);
  }
  return (DIAG[k] = c);
}

function quadro(nome, col, lin, x, y, esc, lado) {
  const i = tinta(nome);
  if (!i || !i.width || i.complete === false) return;
  const t = i.height / 4,
    d = t * esc;
  if (lado)
    ctx.drawImage(
      diagonal(nome, i, col, lin, lado),
      x - d / 2,
      y - d / 2 - 18 * esc,
      d,
      d,
    );
  else
    ctx.drawImage(
      i,
      col * t,
      lin * t,
      t,
      t,
      x - d / 2,
      y - d / 2 - 18 * esc,
      d,
      d,
    );
}

function boneco(o, partes) {
  const bate = o.golpe > 0,
    dur = o === runtime.h ? 0.42 : 0.6,
    col = bate
      ? Math.min(5, Math.floor((1 - o.golpe / dur) * 6))
      : o.anda
        ? 1 + (Math.floor(o.anda * 11) % 8)
        : 0,
    e = o.esc || 1;
  ctx.fillStyle = "#0007";
  ctx.beginPath();
  ctx.ellipse(o.x, o.y + 12 * e, 14 * e, 5 * e, 0, 0, 7);
  ctx.fill();
  ctx.globalAlpha = o.nasce > 0 ? 1 - o.nasce / 0.8 : o.dor > 0 ? 0.5 : 1;
  const oito =
      ((Math.round((o.ang ?? Math.PI / 2) / (Math.PI / 4)) % 8) + 8) % 8,
    lado = oito % 2 ? (oito === 1 || oito === 7 ? 1 : -1) : 0,
    lin = [3, 2, 2, 2, 1, 0, 0, 0][oito];
  const resp =
    o.anda || bate ? 0 : Math.sin(performance.now() / 350 + o.x) * 0.8;
  for (const p of partes) {
    const u = o === runtime.h && runtime.brilhos[p];
    ctx.shadowColor = u && s.cfg.brilho ? u[0] : "transparent";
    ctx.shadowBlur = u
      ? u[1] * (1 + 0.35 * Math.sin(performance.now() / 200))
      : 0;
    quadro(p + (bate ? "_slash" : "_walk"), col, lin, o.x, o.y + resp, e, lado);
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
}
export { boneco };
