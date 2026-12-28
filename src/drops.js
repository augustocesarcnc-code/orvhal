// Desenho do que cai no chão: cada recompensa aparece como o que ela é.
import { ctx, brilho } from "./canvas.js";
import { icone } from "./equipment.js";
import { GEMAS } from "./catalogs.js";
import { raridade, indiceRaridade } from "./items.js";

const icones = new Map();
const forma = (pontos, cor) => {
  ctx.fillStyle = cor;
  ctx.beginPath();
  pontos.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
};
const elipse = (x, y, rx, ry, cor) => {
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, 7);
  ctx.fill();
  ctx.stroke();
};
export function desenharDrop(d, t) {
  const x = d.x,
    y = d.y + Math.sin(t / 220 + d.x) * 2;
  ctx.save();
  const largura = d.tipo === "item" ? 12 : 8;
  ctx.fillStyle = "#02051188";
  ctx.beginPath();
  ctx.ellipse(x, d.y + 8, largura, 2.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#140d18";
  if (d.tipo === "cristaisMana") {
    brilho(ctx, x, y, 21, "#58d5ff67");
    for (const [dx, dy, h, w] of [[-5, 2, 9, 4], [5, 2, 12, 3.5], [0, 0, 15, 4.5]]) {
      const a = x + dx, b = y + dy;
      forma([[a, b-h], [a+w,b-h*.55], [a+w*.6,b+4], [a-w*.6,b+4], [a-w,b-h*.55]], "#2478bd");
      ctx.fillStyle = "#a3edff";
      ctx.beginPath();
      ctx.moveTo(a,b-h);
      ctx.lineTo(a-1,b+2);
      ctx.lineTo(a-w,b-h*.55);
      ctx.closePath();
      ctx.fill();
    }
  } else if (d.tipo === "pocao") {
    brilho(ctx, x, y, 16, "#ff5a7877");
    elipse(x, y + 2, 7, 7, "#d9304f");
    forma(
      [
        [x - 2.5, y - 9],
        [x + 2.5, y - 9],
        [x + 2.5, y - 4],
        [x - 2.5, y - 4],
      ],
      "#bfe6ff",
    );
    forma(
      [
        [x - 3, y - 12],
        [x + 3, y - 12],
        [x + 3, y - 9],
        [x - 3, y - 9],
      ],
      "#8a5a30",
    );
    ctx.fillStyle = "#ffffffaa";
    ctx.fillRect(x - 4, y - 1, 2, 4);
  } else if (d.tipo === "joia" || d.tipo === "material") {
    const cor =
      d.tipo === "joia"
        ? GEMAS[d.v][2]
        : d.v === "essencia"
          ? "#b47cff"
          : "#59c8ff";
    brilho(ctx, x, y, 18, cor + "88");
    if (d.tipo === "joia") {
      forma(
        [
          [x - 8, y - 3],
          [x - 4, y - 8],
          [x + 4, y - 8],
          [x + 8, y - 3],
          [x, y + 8],
        ],
        cor,
      );
      forma(
        [
          [x - 4, y - 3],
          [x, y - 8],
          [x + 4, y - 3],
          [x, y + 3],
        ],
        "#ffffff88",
      );
    } else
      for (const [dx, a] of [
        [-5, 8],
        [4, 10],
        [0, 14],
      ])
        forma(
          [
            [x + dx - 3, y + 6],
            [x + dx, y + 6 - a],
            [x + dx + 3, y + 6],
          ],
          cor,
        );
  } else {
    const chave = [d.v.slot, d.v.t, d.v.armaTipo, d.v.modelo].join(":");
    if (!icones.has(chave)) icones.set(chave, icone(d.v));
    const [, cor] = raridade(d.v);
    if (indiceRaridade(d.v) >= 2) {
      const feixe = ctx.createLinearGradient(x, y - 63, x, y);
      feixe.addColorStop(0, cor + "00");
      feixe.addColorStop(1, cor + "80");
      ctx.fillStyle = feixe;
      ctx.beginPath();
      ctx.moveTo(x - 10, y - 63);
      ctx.lineTo(x + 10, y - 63);
      ctx.lineTo(x + 3, y);
      ctx.lineTo(x - 3, y);
      ctx.fill();
    }
    brilho(ctx, x, y, 24, cor + "77");
    ctx.drawImage(icones.get(chave), x - 17, y - 20, 34, 34);
  }
  ctx.restore();
}
