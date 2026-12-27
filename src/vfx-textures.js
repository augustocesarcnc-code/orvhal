// Texturas originais do Orvhal. As superfícies são geradas uma vez e reutilizadas.
const TAU = Math.PI * 2;
export const movimentoReduzido = matchMedia("(prefers-reduced-motion: reduce)");
export const limitar = (n) => Math.max(0, Math.min(1, n));
export const suave = (n) => {
  n = limitar(n);
  return n * n * (3 - 2 * n);
};
export const rgba = (cor, a) => `rgba(${cor},${limitar(a)})`;

export function superficie(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

export function gerador(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function campo(seed) {
  const random = gerador(seed);
  const amostras = Float32Array.from({ length: 256 }, random);
  const valor = (x, y) => amostras[(x + y * 29) & 255];
  return (x, y) => {
    const a = Math.floor(x),
      b = Math.floor(y);
    const u = suave(x - a),
      v = suave(y - b);
    return (
      (valor(a, b) * (1 - u) + valor(a + 1, b) * u) * (1 - v) +
      (valor(a, b + 1) * (1 - u) + valor(a + 1, b + 1) * u) * v
    );
  };
}

const texturas = new Map();
export function plasma(cor, seed = 1) {
  const id = cor.join(",") + ":" + seed;
  if (texturas.has(id)) return texturas.get(id);
  const n = 144;
  const c = superficie(n, n);
  const ctx = c.getContext("2d");
  const imagem = ctx.createImageData(n, n);
  const { data } = imagem;
  const ler = campo(seed);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = ((x + 0.5) / n) * 2 - 1;
      const v = ((y + 0.5) / n) * 2 - 1;
      const r = Math.hypot(u, v);
      if (r > 1) continue;
      const a = Math.atan2(v, u);
      const dobra = ler(u * 3 + 5, v * 3 + 5);
      const fio = Math.pow(
        0.5 + 0.5 * Math.sin(a * 5 - r * 25 + dobra * TAU),
        5,
      );
      const nevoa = ler(u * 6 + dobra * 2 + 9, v * 6 + r * 5 + 7);
      const detalhe = ler(x * 0.31, y * 0.34);
      const luz = limitar(fio * nevoa * 1.25 + detalhe * nevoa * 0.36 - 0.13);
      const d = (y * n + x) * 4;
      for (let canal = 0; canal < 3; canal++)
        data[d + canal] =
          cor[canal] * (0.49 + 0.51 * nevoa) + (255 - cor[canal]) * luz * 0.83;
      data[d + 3] =
        255 *
        limitar((luz + nevoa * 0.28) * (1 - suave((r - 0.43) / 0.57)) * 1.5);
    }
  }
  ctx.putImageData(imagem, 0, 0);
  texturas.set(id, c);
  return c;
}

export function pigmento(ctx, imagem, x, y, w, h, ang = 0, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= limitar(alpha);
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.drawImage(imagem, -w / 2, -h / 2, w, h);
  ctx.restore();
}
