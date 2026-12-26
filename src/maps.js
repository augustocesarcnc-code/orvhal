import { ctx, ret, brilho, forma } from "./canvas.js";
import { runtime } from "./runtime.js";
const VW = 720,
  VH = 480,
  W = 1200,
  H = 800,
  tela = () => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    return c;
  },
  fundo = tela();

const cam = () => ({
  x: Math.max(0, Math.min(W - VW, runtime.h.x - VW / 2)),
  y: Math.max(0, Math.min(H - VH, runtime.h.y - VH / 2)),
});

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
  desenharLimiar(f, 600, 135, 1.72, m, 0);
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

const cidade = tela();

{
  const f = cidade.getContext("2d");
  f.scale(2.5, 2.5);
  const al = (a, b) => a + Math.random() * (b - a);
  const tijolos = (x, y, w, a, h, l) => {
    ret(f, x, y, w, a, `hsl(${h},14%,${l - 9}%)`);
    for (let j = 0; j < a; j += 7)
      for (let i = j % 14 ? -6 : 0; i < w; i += 12) {
        const x0 = Math.max(0, i),
          x1 = Math.min(w, i + 11);
        ret(
          f,
          x + x0,
          y + j,
          x1 - x0,
          Math.min(6, a - j),
          `hsl(${h},14%,${al(l - 3, l + 4)}%)`,
        );
      }
  };
  const ceu = f.createLinearGradient(0, 0, 0, 90);
  ceu.addColorStop(0, "#070b1c");
  ceu.addColorStop(1, "#3a2c5c");
  ret(f, 0, 0, 480, 320, ceu);
  for (let i = 0; i < 80; i++) ret(f, al(0, 480), al(0, 45), 1, 1, "#dfe8ff");
  brilho(f, 336, 20, 30, "#cfe0ff66");
  f.fillStyle = "#eef3ff";
  f.beginPath();
  f.arc(336, 20, 9, 0, 7);
  f.fill();
  forma(
    f,
    [
      [0, 70],
      [60, 28],
      [110, 60],
      [170, 22],
      [240, 62],
      [320, 26],
      [390, 58],
      [440, 30],
      [480, 55],
      [480, 90],
      [0, 90],
    ],
    "#1c2040",
  );
  tijolos(0, 56, 480, 40, 235, 27);
  for (let x = 0; x < 480; x += 18) ret(f, x, 50, 10, 7, "#484c6c");
  for (let y = 96; y < 320; y += 13)
    for (let x = y % 26 ? -11 : 0; x < 480; x += 22) {
      f.fillStyle = `hsl(${al(215, 235)},12%,${al(19, 28)}%)`;
      f.beginPath();
      f.roundRect(x + 1, y + 1, 20, 11, 4);
      f.fill();
    }
  forma(
    f,
    [
      [214, 108],
      [266, 108],
      [300, 320],
      [180, 320],
    ],
    "#8d86a022",
  );
  for (const x of [166, 284]) {
    tijolos(x, 6, 30, 104, 230, 38);
    forma(
      f,
      [
        [x - 4, 8],
        [x + 15, -10],
        [x + 34, 8],
      ],
      "#473a78",
    );
    ret(f, x + 11, 30, 8, 18, "#bff4ff");
    brilho(f, x + 15, 39, 20, "#7fe0ff77");
    forma(
      f,
      [
        [x + 7, 56],
        [x + 23, 56],
        [x + 23, 88],
        [x + 15, 80],
        [x + 7, 88],
      ],
      "#6e2740",
    );
    ret(f, x + 13, 62, 4, 10, "#e0bd74");
  }
  tijolos(196, 14, 88, 96, 230, 34);
  f.fillStyle = "#090716";
  f.beginPath();
  f.roundRect(200, 25, 80, 85, [40, 40, 0, 0]);
  f.fill();
  ret(f, 234, 14, 12, 14, "#e0bd74");
  for (const [x, telha, loja] of [
    [8, 0, 1],
    [348, 215, 0],
  ]) {
    ret(f, x + 4, 108, 116, 8, "#0006");
    tijolos(x + 6, 56, 112, 56, 25, 36);
    for (const k of [6, 42, 80, 113]) ret(f, x + k, 56, 5, 56, "#46301f");
    ret(f, x + 6, 56, 112, 5, "#46301f");
    ret(f, x + 92, 8, 13, 30, "#5d5560");
    brilho(f, x + 98, 6, 14, "#c9c4d844");
    forma(
      f,
      [
        [x - 6, 62],
        [x + 30, 14],
        [x + 94, 14],
        [x + 130, 62],
      ],
      `hsl(${telha},45%,28%)`,
    );
    for (let y = 20; y < 62; y += 8) {
      const r = (62 - y) * 0.75;
      for (let i = x - 6 + r; i < x + 128 - r; i += 9) {
        f.fillStyle = `hsl(${telha},45%,${al(30, 40)}%)`;
        f.beginPath();
        f.arc(i + 4, y, 5, 0, Math.PI);
        f.fill();
      }
    }
    ret(f, x + 27, 12, 70, 4, "#e0bd74");
    for (const k of [14, 88]) {
      brilho(f, x + k + 10, 82, 30, "#ffb34766");
      ret(f, x + k - 2, 70, 24, 24, "#2e1e14");
      ret(f, x + k, 72, 20, 20, "#ffd27a");
      ret(f, x + k + 9, 72, 2, 20, "#2e1e14");
      ret(f, x + k, 81, 20, 2, "#2e1e14");
      ret(f, x + k - 3, 94, 26, 4, "#5a3d28");
      for (let i = 0; i < 6; i++)
        ret(f, x + k + i * 4, 92, 3, 3, i % 2 ? "#e0607a" : "#5fae6a");
    }
    f.fillStyle = "#24150d";
    f.beginPath();
    f.roundRect(x + 50, 76, 24, 36, [12, 12, 0, 0]);
    f.fill();
    ret(f, x + 68, 94, 3, 3, "#e0bd74");
    if (loja)
      for (let i = 0; i < 8; i++)
        forma(
          f,
          [
            [x + 32 + i * 8, 64],
            [x + 40 + i * 8, 64],
            [x + 40 + i * 8, 74],
            [x + 36 + i * 8, 78],
            [x + 32 + i * 8, 74],
          ],
          i % 2 ? "#e8dcc0" : "#a83b4b",
        );
  }
  ret(f, 136, 110, 18, 8, "#20222c");
  ret(f, 141, 118, 8, 9, "#14151d");
  ret(f, 151, 111, 9, 4, "#3b3f52");
  const arvore = (x, y) => {
    ret(f, x - 3, y, 6, 20, "#3a2718");
    for (const [a, b, r, c] of [
      [0, -8, 17, "#1f4a38"],
      [-11, 0, 12, "#265a42"],
      [11, 0, 12, "#1b4033"],
      [-3, -16, 9, "#357352"],
    ]) {
      f.fillStyle = c;
      f.beginPath();
      f.arc(x + a, y + b, r, 0, 7);
      f.fill();
    }
  };
  arvore(24, 160);
  arvore(458, 170);
  arvore(30, 292);
  arvore(452, 296);
  f.fillStyle = "#6f748c";
  f.beginPath();
  f.ellipse(240, 238, 42, 24, 0, 0, 7);
  f.fill();
  f.fillStyle = "#3f9fc4";
  f.beginPath();
  f.ellipse(240, 236, 34, 18, 0, 0, 7);
  f.fill();
  brilho(f, 240, 230, 30, "#bff4ff88");
  ret(f, 236, 214, 8, 22, "#8b90a8");
  ret(f, 230, 212, 20, 5, "#a3a8c0");
  for (const [x, y] of [
    [140, 160],
    [340, 160],
    [140, 285],
    [340, 285],
  ]) {
    brilho(f, x, y - 28, 44, "#ffb34766");
    ret(f, x - 6, y + 4, 12, 4, "#14141c");
    ret(f, x - 2, y - 26, 4, 30, "#1b1b26");
    ret(f, x - 6, y - 36, 12, 12, "#1b1b26");
    ret(f, x - 4, y - 34, 8, 8, "#ffd27a");
  }
}

{
  const f = cidade.getContext("2d");
  f.setTransform(1, 0, 0, 1, 0, 0);
  for (const [x, c] of [
    [150, "#a83b4b"],
    [930, "#2f6f9a"],
  ]) {
    ret(f, x + 8, 372, 104, 34, "#4a3524");
    ret(f, x + 10, 330, 5, 50, "#2e2016");
    ret(f, x + 105, 330, 5, 50, "#2e2016");
    for (let i = 0; i < 8; i++)
      forma(
        f,
        [
          [x + i * 15, 318],
          [x + 15 + i * 15, 318],
          [x + 15 + i * 15, 340],
          [x + 7 + i * 15, 350],
          [x + i * 15, 340],
        ],
        i % 2 ? "#e8dcc0" : c,
      );
    for (let i = 0; i < 7; i++) {
      f.fillStyle = ["#e0a040", "#d0506a", "#6fbf5a"][i % 3];
      f.beginPath();
      f.arc(x + 20 + i * 13, 372, 6, 0, 7);
      f.fill();
    }
  }
  for (const [x, y] of [
    [420, 520],
    [780, 520],
    [420, 720],
    [780, 720],
    [120, 560],
    [1080, 560],
  ]) {
    brilho(f, x, y - 50, 70, "#7fd0ff55");
    ret(f, x - 10, y, 20, 8, "#2a2f45");
    ret(f, x - 4, y - 46, 8, 48, "#414a6c");
    forma(
      f,
      [
        [x - 9, y - 50],
        [x, y - 68],
        [x + 9, y - 50],
        [x, y - 40],
      ],
      "#bff4ff",
    );
  }
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * 1200,
      y = 300 + Math.random() * 490;
    ret(f, x, y, 3, 2, Math.random() < 0.5 ? "#ffffff12" : "#00000030");
  }
}

{
  const f = cidade.getContext("2d");
  for (let i = 0; i < 150; i++) {
    const x = i % 2 ? Math.random() * 110 : 1090 + Math.random() * 110,
      y = 300 + Math.random() * 490;
    ret(f, x, y, 8, 8, "#2c6b45");
    ret(
      f,
      x + 2,
      y - 2,
      4,
      4,
      ["#ff7a9a", "#ffe08a", "#9fd8ff", "#c9a6ff"][i % 4],
    );
  }
  f.strokeStyle = "#2a2018";
  f.lineWidth = 2;
  for (const [y] of [[292], [660]]) {
    f.beginPath();
    f.moveTo(150, y);
    f.quadraticCurveTo(600, y + 60, 1050, y);
    f.stroke();
    for (let i = 1; i < 24; i++) {
      const q = i / 24,
        x = 150 + 900 * q,
        yy = y + 120 * q * (1 - q);
      brilho(f, x, yy + 6, 16, "#ffd27a66");
      forma(
        f,
        [
          [x - 5, yy],
          [x + 5, yy],
          [x, yy + 11],
        ],
        ["#e0607a", "#5fb8ff", "#ffd54a"][i % 3],
      );
    }
  }
  for (const [x, y] of [
    [320, 430],
    [880, 430],
    [330, 740],
    [870, 740],
  ]) {
    ret(f, x - 22, y, 44, 20, "#5a3d28");
    ret(f, x - 22, y, 44, 4, "#8a6540");
    ret(f, x - 14, y - 16, 18, 16, "#6b4a2e");
    f.fillStyle = "#7a5434";
    f.beginPath();
    f.ellipse(x + 14, y - 9, 10, 13, 0, 0, 7);
    f.fill();
  }
}

{
  const f = cidade.getContext("2d");
  f.fillStyle = "#08061c55";
  ret(f, 0, 270, 1200, 530, "#08061c55");
  for (const [x, y] of [
    [600, 290],
    [200, 320],
    [1000, 340],
    [225, 610],
    [975, 620],
  ]) {
    for (const [w, c] of [
      [14, "#4a7bff22"],
      [5, "#59c8ff55"],
      [1.5, "#d8f4ff"],
    ]) {
      f.strokeStyle = c;
      f.lineWidth = w;
      f.beginPath();
      f.moveTo(600, 520);
      f.lineTo(600, (520 + y) / 2);
      f.lineTo(x, (520 + y) / 2);
      f.lineTo(x, y + 30);
      f.stroke();
    }
  }
  brilho(f, 600, 520, 190, "#6a4cff55");
  f.strokeStyle = "#9fd8ff";
  for (const [r, w] of [
    [150, 3],
    [132, 1],
    [92, 2],
  ]) {
    f.lineWidth = w;
    f.beginPath();
    f.ellipse(600, 540, r, r * 0.55, 0, 0, 7);
    f.stroke();
  }
  f.fillStyle = "#bfe8ff";
  f.font = "15px serif";
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    f.fillText(
      "ᚠᚱᚦᚨᛉᛟ"[i % 6],
      596 + Math.cos(a) * 141,
      545 + Math.sin(a) * 78,
    );
  }
  for (const [x, y] of [
    [430, 330],
    [770, 330],
    [60, 470],
    [1140, 470],
  ]) {
    brilho(f, x, y - 60, 70, "#8b5cff66");
    forma(
      f,
      [
        [x - 16, y],
        [x, y - 118],
        [x + 16, y],
      ],
      "#24164a",
    );
    forma(
      f,
      [
        [x - 7, y - 20],
        [x, y - 96],
        [x + 7, y - 20],
      ],
      "#a88bff",
    );
    ret(f, x - 24, y, 48, 10, "#151030");
  }
}

// Original rift mark: a fractured aperture inside two suspended stone arcs.
function desenharLimiar(f, x, y, escala, matiz, tempo) {
  f.save();
  f.translate(x, y);
  f.scale(escala, escala);
  brilho(f, 0, 8, 79, `hsla(${matiz},95%,56%,.43)`);
  const contorno = [
    [0, -58],
    [14, -33],
    [24, -16],
    [19, 2],
    [28, 20],
    [12, 41],
    [0, 57],
    [-13, 35],
    [-22, 16],
    [-16, -5],
    [-25, -23],
    [-10, -38],
  ];
  const interior = f.createLinearGradient(-25, 0, 24, 0);
  interior.addColorStop(0, "#09081d");
  interior.addColorStop(0.52, "#35175e");
  interior.addColorStop(1, "#090a1f");
  f.beginPath();
  contorno.forEach(([px, py], i) => (i ? f.lineTo(px, py) : f.moveTo(px, py)));
  f.closePath();
  f.fillStyle = interior;
  f.fill();
  f.strokeStyle = `hsla(${matiz},100%,69%,.53)`;
  f.lineWidth = 5;
  f.stroke();
  f.strokeStyle = `hsl(${matiz},100%,88%)`;
  f.lineWidth = 1.15;
  f.stroke();
  const pulso = Math.sin(tempo / 560) * 2;
  forma(
    f,
    [
      [0, -49],
      [7, -14],
      [2, 7],
      [8, 27],
      [0, 49],
      [-6, 19],
      [-4, -3],
      [-8, -24],
    ],
    `hsla(${matiz},100%,72%,.67)`,
  );
  forma(
    f,
    [
      [0, -38],
      [3, -12],
      [pulso, 8],
      [4, 28],
      [0, 42],
      [-3, 13],
      [-1, -2],
      [-4, -19],
    ],
    "#eff3ff",
  );
  for (const d of [-1, 1]) {
    forma(
      f,
      [
        [d * 30, -41],
        [d * 40, -27],
        [d * 44, 20],
        [d * 32, 45],
        [d * 24, 38],
        [d * 34, 15],
        [d * 32, -24],
      ],
      "#151a35",
    );
    f.strokeStyle = `hsla(${matiz},95%,69%,.78)`;
    f.lineWidth = 1;
    f.beginPath();
    f.moveTo(d * 30, -41);
    f.lineTo(d * 35, -23);
    f.lineTo(d * 38, 17);
    f.lineTo(d * 32, 42);
    f.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = i * 2.399 + tempo / 1800;
    const px = Math.cos(a) * (32 + (i % 4) * 6);
    const py = Math.sin(a) * (44 + (i % 3) * 6);
    ret(
      f,
      px,
      py,
      i % 3 ? 1 : 2,
      i % 3 ? 1 : 2,
      `hsla(${matiz + 17},96%,79%,.8)`,
    );
  }
  f.restore();
}

function portal(t) {
  desenharLimiar(ctx, 240, 66, 0.8, 247, t);
}
export { VW, VH, W, H, fundo, cam, MATIZ, pintaFenda, cidade, portal };
