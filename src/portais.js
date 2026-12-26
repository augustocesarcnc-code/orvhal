import { ctx, brilho } from "./canvas.js";
import { s } from "./save.js";
import { runtime } from "./runtime.js";
import { sfx } from "./audio.js";

const naturezas = [
  { cor: [70, 185, 255], forma: "véu", faixas: 19 },
  { cor: [176, 128, 255], forma: "fratura", faixas: 26 },
  { cor: [247, 89, 154], forma: "raízes", faixas: 25 },
  { cor: [255, 191, 108], forma: "órbitas", faixas: 31 },
];
const rgba = (rgb, a) => `rgba(${rgb.join(",")},${a})`;

// Uma cor por rank: E, D, C, B, A, S, SS, SSS, X e Z.
const CORES_RANK = [
  [170, 185, 215],
  [80, 220, 130],
  [60, 215, 235],
  [80, 130, 255],
  [190, 100, 255],
  [255, 200, 60],
  [255, 65, 80],
  [255, 90, 200],
  [240, 245, 255],
  [255, 130, 40],
];
export function naturezaPortal(rank) {
  const i = Math.max(0, Math.min(rank, CORES_RANK.length - 1));
  return {
    ...naturezas[i < 2 ? 0 : i < 4 ? 1 : i < 7 ? 2 : 3],
    cor: CORES_RANK[i],
  };
}

export function transicaoPortal(entrando) {
  const tela = document.getElementById("jogo");
  tela.classList.remove("atravessa-fenda", "fecha-fenda");
  void tela.offsetWidth;
  tela.classList.add(entrando ? "atravessa-fenda" : "fecha-fenda");
  sfx(entrando ? 80 : 310, 0.52, "sine", entrando ? 460 : 59);
  sfx(entrando ? 150 : 620, 0.34, "triangle", entrando ? 380 : 100);
}

export function pintarPortal(x, base, escala, rank, tempo, intervalar = false) {
  const { cor, forma, faixas } = intervalar
    ? { cor: [158, 132, 255], forma: "fratura", faixas: 28 }
    : naturezaPortal(rank);
  const t = tempo / 1000;
  ctx.save();
  ctx.translate(x, base);
  ctx.scale(escala, escala);
  ctx.globalCompositeOperation = "screen";
  ctx.save();
  ctx.scale(1, 0.36);
  brilho(ctx, 0, 7, 90, rgba(cor, 0.53));
  ctx.restore();
  brilho(ctx, 0, -62, 82, rgba(cor, 0.27));
  ctx.globalCompositeOperation = "source-over";
  ctx.beginPath();
  ctx.moveTo(-37, 0);
  ctx.bezierCurveTo(-50, -48, -45, -119, 0, -133);
  ctx.bezierCurveTo(45, -119, 50, -48, 37, 0);
  ctx.closePath();
  ctx.clip();
  const fundo = ctx.createLinearGradient(0, -125, 0, 0);
  fundo.addColorStop(0, rgba(cor, 0.13));
  fundo.addColorStop(0.42, "rgba(10,7,25,.88)");
  fundo.addColorStop(1, rgba(cor, 0.31));
  ctx.fillStyle = fundo;
  ctx.fillRect(-55, -140, 110, 145);
  ctx.globalCompositeOperation = "screen";
  // vórtice em espiral e núcleo da fenda
  for (let braco = 0; braco < 5; braco++) {
    ctx.strokeStyle = rgba(cor, 0.55);
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let p = 0; p <= 26; p++) {
      const a = braco * 1.2566 + p * 0.22 + t * 1.6;
      ctx.lineTo(Math.cos(a) * p * 1.6, -66 + Math.sin(a) * p * 2.4);
    }
    ctx.stroke();
  }
  brilho(ctx, 0, -66, 24 + Math.sin(t * 3) * 4, rgba([255, 255, 255], 0.85));
  for (let i = 0; i < faixas; i++) {
    const fase = i * 2.39996;
    const w = 11 + (i % 8) * 4.3;
    const vibra = Math.sin(t * (1 + (i % 3) * 0.22) + fase);
    ctx.strokeStyle = rgba(cor, 0.12 + (i % 4) * 0.09);
    ctx.lineWidth = i % 6 === 0 ? 2.6 : 0.7;
    ctx.beginPath();
    if (forma === "fratura") {
      const centro = Math.sin(fase) * w;
      ctx.moveTo(centro, -133);
      for (let p = 1; p <= 6; p++)
        ctx.lineTo(
          centro + Math.sin(fase + p * 2 + t) * w * 0.65,
          -133 + p * 23,
        );
    } else if (forma === "raízes") {
      const d = i % 2 ? -1 : 1;
      ctx.moveTo(d * 48, -126 + i * 4);
      ctx.bezierCurveTo(
        d * 12,
        -126 + i * 4,
        -d * w,
        -68 + vibra * 20,
        d * (i % 6) * 5,
        -3,
      );
    } else if (forma === "órbitas") {
      ctx.ellipse(
        vibra * 6,
        -68,
        7 + (i % 10) * 4,
        24 + (i % 8) * 6,
        fase + t * 0.5,
        0,
        Math.PI * 1.7,
      );
    } else {
      const b = Math.sin(fase) * w;
      ctx.moveTo(b, -129);
      ctx.bezierCurveTo(
        -b + vibra * 32,
        -103,
        b - vibra * 21,
        -48,
        b * 0.65,
        4,
      );
    }
    ctx.stroke();
  }
  if (s.cfg.part) {
    for (let i = 0; i < 28; i++) {
      const p = (i * 0.231 + t * (0.18 + (i % 3) * 0.05)) % 1;
      ctx.fillStyle = rgba(
        i % 5 ? cor : [235, 244, 255],
        Math.sin(p * Math.PI) * 0.9,
      );
      ctx.fillRect(
        Math.sin(i * 2.4 + t + p * 5) * (24 + (i % 8)),
        -2 - p * 118,
        i % 3 ? 1 : 2,
        i % 3 ? 2 : 3,
      );
    }
  }
  ctx.restore();
  ctx.save();
  ctx.translate(x, base);
  ctx.scale(escala, escala);
  ctx.font = "9px serif";
  ctx.textAlign = "center";
  // borda viva e relâmpagos
  ctx.shadowColor = rgba(cor, 1);
  ctx.shadowBlur = 14;
  ctx.strokeStyle = rgba(cor, 0.95);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-37, 0);
  ctx.bezierCurveTo(-50, -48, -45, -119, 0, -133);
  ctx.bezierCurveTo(45, -119, 50, -48, 37, 0);
  ctx.stroke();
  ctx.lineWidth = 1;
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + Math.floor(t * 8 + i) * 0.37;
    ctx.beginPath();
    for (let p = 0; p < 4; p++) {
      const r = 1 + p * 0.13 + Math.sin(a * 7 + p * 5) * 0.06;
      ctx.lineTo(
        Math.cos(a + p * 0.09) * 42 * r,
        -66 + Math.sin(a + p * 0.09) * 68 * r,
      );
    }
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  const runas = ["ᚱ", "ᛟ", "ᚾ", "ᚨ", "ᛇ", "ᛉ", "ᛞ"];
  runas.forEach((r, i) => {
    const a = Math.PI + ((i + 1) * Math.PI) / 8;
    const luz = 0.32 + 0.57 * (0.5 + 0.5 * Math.sin(t * 2 - i * 0.6));
    ctx.fillStyle = rgba(cor, luz);
    ctx.fillText(r, Math.cos(a) * 46, -68 + Math.sin(a) * 69);
  });
  ctx.restore();
}

export function tocarAmbiente(dt) {
  if (!runtime.h.anda || !s.cfg.sfx) return;
  runtime.passoSom = (runtime.passoSom ?? 0) + dt;
  if (runtime.passoSom < 0.28) return;
  runtime.passoSom = 0;
  sfx(runtime.local === "expedicao" ? 92 : 125, 0.052, "triangle", 47);
}
