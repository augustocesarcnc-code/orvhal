const $ = (i) => document.getElementById(i),
  ctx = $("c").getContext("2d", { alpha: !$("jogo") });
export { $, ctx };
function ret(f, x, y, w, a, c) {
  f.fillStyle = c;
  f.fillRect(x, y, w, a);
}

function brilho(f, x, y, r, c) {
  const g = f.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, c);
  g.addColorStop(1, "transparent");
  f.fillStyle = g;
  f.fillRect(x - r, y - r, r * 2, r * 2);
}

function forma(f, p, c) {
  f.fillStyle = c;
  f.beginPath();
  p.forEach((q, i) => (i ? f.lineTo(...q) : f.moveTo(...q)));
  f.fill();
}

export { ret, brilho, forma };
