import { ret, brilho, forma } from "./canvas.js";
import { runtime } from "./runtime.js";
let VW = 720;
const VH = 480,
  W = 1200,
  H = 800,
  tela = () => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    return c;
  },
  fundo = tela();

export function enquadrar(largura, altura) {
  if (largura > 0 && altura > 0) VW = VH * largura / altura;
}

const cam = () => {
  const sedeOficial = runtime.local === "sede" && runtime.arteCampo?.startsWith("sede-");
  const zoomArea = sedeOficial ? 0.68 : runtime.viagem ? 1.04 : ["cidade", "associacao", "presidencia", "kaelthor", "aetheris", "valdrak"].includes(runtime.local)
    ? 0.74
    : runtime.criptaNova || runtime.local === "expedicao"
      ? 0.83
      : 1;
  const zoom = Math.max(zoomArea, VW / W, VH / H);
  const largura = VW / zoom;
  const altura = VH / zoom;
  return {
    zoom,
    x: Math.max(0, Math.min(W - largura, runtime.h.x - largura / 2)),
    y: Math.max(0, Math.min(H - altura, runtime.h.y - altura / 2)),
  };
};

const MATIZ = [190, 110, 80, 25, 150, 35, 200, 345, 10, 270];

function pintaFenda(r) {
  const f = fundo.getContext("2d"),
    m = MATIZ[r],
    al = (a, b) => a + Math.random() * (b - a);
  ret(f, 0, 0, 1200, 800, `hsl(${m},30%,7%)`);
  for (let y = 40; y < 800; y += 24)
    for (let x = y % 48 ? -16 : 0; x < 1200; x += 32) {
      f.fillStyle = `hsl(${m},${al(10, 18)}%,${al(11, 17)}%)`;
      f.beginPath();
      f.roundRect(x + 1, y + 1, 30, 22, 4);
      f.fill();
    }
  for (let i = 0; i < 28; i++) {
    let x = al(30, 1170),
      y = al(130, 770);
    const p = [[x, y]];
    for (let j = 0; j < 5; j++)
      p.push([(x += al(-22, 22)), (y += al(-10, 14))]);
    for (const [w, c] of [
      [6, `hsla(${m},100%,55%,.18)`],
      [1.5, `hsl(${m},100%,72%)`],
    ]) {
      f.strokeStyle = c;
      f.lineWidth = w;
      f.beginPath();
      p.forEach((q, k) => (k ? f.lineTo(...q) : f.moveTo(...q)));
      f.stroke();
    }
  }
  f.strokeStyle = `hsla(${m},90%,65%,.4)`;
  f.lineWidth = 2;
  for (const k of [50, 86, 94]) {
    f.beginPath();
    f.ellipse(600, 440, k * 1.8, k * 1.1, 0, 0, 7);
    f.stroke();
  }
  for (let x = 0; x < 1200; x += 40) {
    forma(
      f,
      [
        [x, 0],
        [x + 44, 0],
        [x + 40, al(34, 56)],
        [x + 20, al(26, 44)],
        [x, al(34, 56)],
      ],
      `hsl(${m},22%,${al(9, 16)}%)`,
    );
  }
  for (const [x, y] of [
    [30, 140],
    [1170, 150],
    [40, 420],
    [1160, 430],
    [40, 720],
    [1150, 730],
    [300, 96],
    [520, 96],
    [760, 96],
    [950, 96],
  ]) {
    brilho(f, x, y, 46, `hsla(${m},100%,60%,.35)`);
    for (const d of [-9, 0, 9])
      forma(
        f,
        [
          [x + d - 5, y + 12],
          [x + d, y - 14 - (d ? 0 : 14)],
          [x + d + 5, y + 12],
        ],
        `hsl(${m},90%,${d ? 52 : 72}%)`,
      );
  }
  for (let i = 0; i < 34; i++) {
    const x = al(40, 1160),
      y = al(150, 760),
      k = r % 4;
    if (k === 1) {
      brilho(f, x, y, 34, `hsla(${m},90%,50%,.5)`);
      f.fillStyle = `hsl(${m},80%,35%)`;
      f.beginPath();
      f.ellipse(x, y, al(14, 28), al(7, 13), 0, 0, 7);
      f.fill();
    } else if (k === 2) {
      for (let j = 0; j < 4; j++)
        ret(f, x + al(-10, 10), y + al(-6, 6), al(5, 11), 2, "#cfc6ae");
    } else if (k === 3) {
      ret(f, x - 8, y - 26, 16, 30, `hsl(${m},12%,28%)`);
      ret(f, x - 11, y - 30, 22, 6, `hsl(${m},12%,40%)`);
      ret(f, x - 11, y + 2, 22, 5, `hsl(${m},12%,22%)`);
    }
  }
  for (let i = 0; i < 900; i++)
    ret(
      f,
      al(0, 1200),
      al(60, 800),
      al(1, 3),
      al(1, 3),
      Math.random() < 0.5 ? "#ffffff18" : "#0006",
    );
  for (const x of [0, 1166]) {
    ret(f, x, 0, 34, 800, `hsl(${m},20%,9%)`);
    for (let y = 20; y < 800; y += 44) {
      ret(f, x + 4, y, 26, 38, `hsl(${m},18%,16%)`);
      ret(f, x + 4, y, 26, 3, `hsl(${m},30%,30%)`);
    }
  }
  for (let y = 200; y < 800; y += 190)
    for (const x of [46, 1154]) {
      brilho(f, x, y, 90, "#ff9a3c55");
      ret(f, x - 4, y, 8, 22, "#2a1c14");
      forma(
        f,
        [
          [x - 7, y],
          [x, y - 20],
          [x + 7, y],
        ],
        "#ffb347",
      );
    }
  brilho(f, 600, 244, 180, `hsla(${m},92%,53%,.24)`);
  for (const [x, d] of [
    [470, 1],
    [730, -1],
  ])
    for (let i = 0; i < 12; i++) {
      f.strokeStyle = "#6a6f80";
      f.lineWidth = 3;
      f.beginPath();
      f.ellipse(
        x + d * i * 4,
        20 + i * 15,
        i % 2 ? 4 : 8,
        i % 2 ? 9 : 6,
        0,
        0,
        7,
      );
      f.stroke();
    }
  const g = f.createRadialGradient(600, 420, 350, 600, 420, 820);
  g.addColorStop(0, "transparent");
  g.addColorStop(1, "#000c");
  ret(f, 0, 0, 1200, 800, g);
}

export { VW, VH, W, H, fundo, cam, MATIZ, pintaFenda };
