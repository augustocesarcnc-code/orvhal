import {
  camadaNaMao,
  folhaArsenal,
  camadaEscudo,
  maoDeApoio,
  maoDoPasso,
  ordemDasMaos,
} from "./arsenal-art.js";
import { direcaoSprite, gestoCombate, xDiagonal } from "./combat-motion.js";
import { ctx } from "./canvas.js";
import { s } from "./save.js";
import { runtime } from "./runtime.js";
import { tinta } from "./assets.js";
const DIAG = new Map();

function diagonal(nome, i, col, lin, lado, x, y, tamanho) {
  const chave = nome + col + lin + lado;
  let c = DIAG.get(chave);
  if (c) DIAG.delete(chave);
  else {
    const resolução = Number(i.dataset.resolucao || 1);
    const t = i.height / 4, meio = t / 2, R = 16 * resolução;
    const desvio = 4 * resolução * lado * (lin === 0 ? -1 : 1);
    const origemX = col * t, origemY = lin * t;
    const esquerda = meio - R, direita = meio + R;
    c = document.createElement("canvas");
    c.width = c.height = t;
    const quadro = c.getContext("2d");
    quadro.imageSmoothingEnabled = false;
    // Deformar em duas faixas preserva a oclusão e o brilho do quadro inteiro.
    quadro.drawImage(i, origemX, origemY, esquerda, t, 0, 0, esquerda, t);
    quadro.drawImage(i, origemX + direita, origemY, esquerda, t, direita, 0, esquerda, t);
    quadro.drawImage(i, origemX + esquerda, origemY, R, t, esquerda, 0, R + desvio, t);
    quadro.drawImage(i, origemX + meio, origemY, R, t, meio + desvio, 0, R - desvio, t);
    if (DIAG.size >= 1050) DIAG.delete(DIAG.keys().next().value);
  }
  DIAG.set(chave, c);
  ctx.drawImage(c, x, y, tamanho, tamanho);
}

function quadro(nome, col, lin, x, y, esc, lado) {
  const i = tinta(nome);
  if (!i || !i.width || i.complete === false) return;
  const t = i.height / 4, d = t * esc;
  const a = x - d / 2, b = y - d / 2 - 18 * esc;
  if (lado) diagonal(nome, i, col, lin, lado, a, b, d);
  else ctx.drawImage(i, col * t, lin * t, t, t, a, b, d, d);
}

function boneco(o, partes, utensilio) {
  const acao = o.movimento;
  const bate = o.golpe > 0,
    dur = acao?.perfil.total ?? o.cdGolpe ?? (o === runtime.h ? 0.42 : 0.6),
    col = bate
      ? Math.max(0, Math.min(5, Math.floor((1 - o.golpe / dur) * 6)))
      : o.anda
        ? 1 + (Math.floor(o.anda * 11) % 8)
        : 0,
    e = o.esc || 1;
  const alpha = o.opacidade ?? 1;
  const sombra = alpha * (o.nasce > 0 ? 1 - o.nasce / 0.8 : 1);
  ctx.save();
  ctx.globalAlpha = sombra;
  for (const [dx, dy, rx, ry, cor] of [
    [3, 14, 17, 5.5, "#01091853"],
    [0, 11.5, 9.5, 3, "#0009"],
  ]) {
    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.ellipse(o.x + dx * e, o.y + dy * e, rx * e, ry * e, 0, 0, 7);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha =
    alpha * (o.nasce > 0 ? 1 - o.nasce / 0.8 : o.dor > 0 ? 0.5 : 1);
  const { lado, lin } = direcaoSprite(o.ang);
  const gesto = bate && acao ? gestoCombate(o) : null;
  const resp =
    o.anda || bate ? 0 : Math.sin(performance.now() / 350 + o.x) * 0.8;
  const etapa = gesto?.col ?? col;
  const pose = bate ? (acao?.perfil.pose ?? "slash") : "walk";
  ctx.save();
  if (o.quedaAnimada) {
    const pe = o.y + 9 * e;
    ctx.translate(o.x, pe);
    ctx.rotate((Math.cos(o.ang) < 0 ? -1 : 1) * o.quedaAnimada * 1.13);
    ctx.translate(-o.x, -pe);
  }
  if (gesto) {
    const pe = o.y + 11 * e;
    ctx.translate(o.x + gesto.dx, pe + gesto.dy);
    ctx.rotate(gesto.rotacao);
    ctx.scale(1, gesto.escalaY);
    ctx.translate(-o.x, -pe);
  }
  const camadas = ordemDasMaos(partes, lin, !bate);
  const noCorpo = !bate ? camadas.findIndex((p) => p.startsWith("corpo")) : -1;
  const corpo = camadas[noCorpo];
  const luvas = camadas.find((p) => p.startsWith("@luvas-"));
  const pintarArsenal = (nome) => {
    const atlas = folhaArsenal(nome, pose);
    if (!atlas) return;
    const t = atlas.height / 4, d = t * e / Number(atlas.dataset.resolucao || 1);
    const x = o.x - d / 2, y = o.y - d / 2 - 18 * e + resp;
    if (lado) diagonal(nome + pose, atlas, etapa, lin, lado, x, y, d);
    else ctx.drawImage(atlas, etapa * t, lin * t, t, t, x, y, d, d);
  };
  for (const [ordem, p] of camadas.entries()) {
    const u = o === runtime.h && (runtime.brilhos[p] ?? runtime.brilhos[p.replace(":refino", "")]);
    ctx.shadowColor = u && s.cfg.brilho ? u[0] : "transparent";
    ctx.shadowBlur = u
      ? u[1] * (1 + 0.35 * Math.sin(performance.now() / 200))
      : 0;
    if (p.startsWith("@")) pintarArsenal(p);
    else
      quadro(
        p + (bate ? "_slash" : "_walk"),
        etapa,
        lin,
        o.x,
        o.y + resp,
        e,
        lado,
      );
    // Redesenha o punho sobre o cabo, respeitando a projeção em diagonal.
    if (corpo && ordem > noCorpo && camadaNaMao(p) && !camadaEscudo(p)) {
      const [mx, my] = maoDoPasso(lin, etapa, maoDeApoio(p));
      ctx.save();
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(
        o.x + xDiagonal(mx, lin, lado) * e,
        o.y + resp + (my - 50) * e,
        2.6 * e,
        0,
        Math.PI * 2,
      );
      ctx.clip();
      quadro(corpo + "_walk", etapa, lin, o.x, o.y + resp, e, lado);
      if (luvas) pintarArsenal(luvas);
      ctx.restore();
    }
    if (u?.[2] === 15 && s.cfg.part && (/fg/.test(p) || p.startsWith("@"))) {
      ctx.save();
      ctx.shadowBlur = 3;
      ctx.shadowColor = "#ff4450";
      const t = performance.now() / 135;
      const ladoArma = lin === 1 ? -1 : 1;
      ctx.fillStyle = "#ffac85";
      for (let j = 0; j < 4; j++) {
        const f = (t * 0.17 + j * 0.25) % 1;
        ctx.globalAlpha = (1 - f) * 0.8;
        ctx.fillRect(
          o.x + ladoArma * (10 + Math.sin(j + t) * 6) * e,
          o.y - (8 + f * 21) * e,
          2,
          2,
        );
      }
      ctx.restore();
    }
  }
  ctx.restore();
  if (utensilio) {
    ctx.save();
    const mao = [-8, 9, 9, 11][lin];
    const fase = bate ? 1 - o.golpe / dur : 0;
    const arco = bate
      ? Math.sin(fase * Math.PI) * (utensilio === "arco" ? 0.24 : 0.8)
      : 0;
    ctx.translate(
      o.x + (mao + arco * 4) * e,
      o.y - (lin === 0 ? 18 : 14) * e + resp,
    );
    ctx.scale(e, e);
    ctx.rotate((mao < 0 ? -1 : 1) * (arco - 0.18));
    ctx.strokeStyle = utensilio === "martelo" ? "#866247" : "#c29358";
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (utensilio === "arco") {
      ctx.moveTo(0, -11);
      ctx.quadraticCurveTo(12, 0, 0, 11);
      ctx.stroke();
      ctx.strokeStyle = "#cdd8d5";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(0, 11);
      ctx.stroke();
    } else {
      ctx.moveTo(0, 11);
      ctx.lineTo(0, -11);
      ctx.stroke();
      ctx.fillStyle = utensilio === "martelo" ? "#9ba9bd" : "#979bff";
      ctx.fillRect(-3, -13, 7, 5);
    }
    ctx.restore();
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
}
export { boneco };
