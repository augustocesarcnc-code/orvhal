import { pintarMar, pontoMar } from "./primordiais.js";
import { pintarArteCombate, pintarClimax, pintarPreparacao, pintarProtecao } from "./combat-art.js";
import { desenhoItem, camadaArsenal } from "./arsenal-art.js";
import { desenharDrop } from "./drops.js";
import { pintarAlvo } from "./treinamento.js";
import {
  pintarAmbiente,
  pintarBau,
  camadasFrente,
  pintarPlanta,
  luzesDoMapa,
} from "./ambientes.js";
import { pintarPortal, pintarTravessia } from "./portais.js";
import { eventoAtual } from "./incursoes.js";
import { pintarExploracao, pintarNevoa } from "./expedicoes.js";
import { pontosCripta, bauAtual, saidaAtual } from "./roteiro.js";
import { ctx, brilho, forma } from "./canvas.js";
import { s } from "./save.js";
import { SLOTS, corBrilho, usa, camadas } from "./equipment.js";
import { corClasse } from "./player.js";
import { runtime } from "./runtime.js";
import { npcsDaArea, areaCivil, trajeNpc, perfilNpc } from "./npcs.js";
import { RK, TEMAS, fenda } from "./dungeons.js";
import { meuRank, CORR } from "./progression.js";
import { aliados } from "./party.js";
import { VW, VH, W, H, fundo, cam, MATIZ } from "./maps.js";
import { boneco } from "./animation.js";
import { movimentoReduzido } from "./vfx-textures.js";

let escalaRaster = 2;
let quadrosMedidos = 0;
let intervaloTotal = 0;

export function ajustarResolucao(intervalo) {
  if (escalaRaster <= 1 || intervalo <= 0 || intervalo > 250 || document.hidden)
    return;
  quadrosMedidos++;
  intervaloTotal += intervalo;
  if (quadrosMedidos < 45) return;
  if (intervaloTotal / quadrosMedidos > 28) {
    // A câmera e os comandos continuam no mesmo espaço lógico de 720 × 480.
    escalaRaster -= 0.5;
    ctx.canvas.width = VW * escalaRaster;
    ctx.canvas.height = VH * escalaRaster;
  }
  quadrosMedidos = 0;
  intervaloTotal = 0;
}
function barra(x, y, w, f, c) {
  ctx.fillStyle = "#000c";
  ctx.fillRect(x - 1, y - 1, w + 2, 6);
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w * Math.max(0, f), 4);
}

function inimigo(o) {
  const T = o.tema ? [null, null, ...o.tema] : TEMAS[fenda],
    esq = T[3] === "esq",
    b = esq ? "esq1" : "corpo|" + T[3],
    c = esq ? "caveira1" : T[2] + "|" + T[3];
  return [
    b,
    ...(esq ? [] : ["calca"]),
    ...(o.chefe ? ["peito" + Math.min(4, fenda >> 1)] : []),
    ...(o.primordial === "nharok" ? ["@peito-colosso"] : []),
    c,
    ...(o.primordial === "vortharys" ? ["@elmo-coroa"] : []),
  ];
}

function desenhar(t) {
  const C = cam();
  ctx.setTransform(escalaRaster, 0, 0, escalaRaster, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  ctx.scale(C.zoom, C.zoom);
  ctx.translate(-Math.round(C.x), -Math.round(C.y));
  if (runtime.tremor > 0 && s.cfg.tremor && !movimentoReduzido.matches)
    ctx.translate(Math.random() * 6 - 3, Math.random() * 6 - 3);
  const arte = pintarAmbiente();
  if (!arte) {
    if (runtime.local === "cripta" && !runtime.criptaNova) {
      ctx.drawImage(fundo, 0, 0);
      pintarPortal(600, 201, 1.33, fenda, t);
    } else {
      ctx.fillStyle = "#090e1a";
      ctx.fillRect(C.x, C.y, VW / C.zoom, VH / C.zoom);
    }
  }
  if (arte) {
    for (const [x, y, raio = 45, cor = "#f4a35429"] of luzesDoMapa())
      brilho(ctx, x, y, raio + Math.sin(t / 240 + x) * 3, cor);
    if (runtime.local === "cidade") {
      const sinal = eventoAtual();
      const fase = sinal?.fase;
      const tipo = ["detectada", "avaliacao"].includes(fase) ? "desconhecida"
        : fase === "instavel" ? "instavel" : fase === "ruptura" ? "ruptura" : "cidade";
      pintarPortal(600, 248, 1.42, tipo === "cidade" ? meuRank() : sinal.indice, t, tipo);
    }
    if (runtime.defesaRuptura) pintarPortal(825, 568, 1.38, runtime.portalAtual?.rank, t, "ruptura");
    if (runtime.criptaNova && runtime.saidaCripta)
      pintarPortal(
        saidaAtual().x,
        saidaAtual().y,
        0.75,
        fenda + 1,
        t,
        runtime.portalAtual?.tipo === "comum" ? "retorno" : runtime.portalAtual?.tipo ?? "retorno",
      );
  }
  if (runtime.local === "cidade") {
    ctx.fillStyle = "#0b1324ed";
    ctx.fillRect(222, 238, 106, 18);
    ctx.strokeStyle = "#b5935c";
    ctx.strokeRect(222, 238, 106, 18);
    ctx.fillStyle = "#f0d6a1";
    ctx.textAlign = "center";
    ctx.font = "10px Georgia";
    ctx.fillText("ASSOCIAÇÃO", 275, 250);
  }
  if (runtime.exploracao) pintarExploracao(t);
  pintarMar();
  pintarTravessia(t, VW, VH, true);
  if (runtime.criptaNova && runtime.onda >= 3 && !runtime.bauCripta)
    pintarBau(bauAtual().x, bauAtual().y, t);
  for (const ponto of pontosCripta())
    brilho(ctx, ponto.x, ponto.y, 22, ponto.cor + "4d");
  for (const a of [
    ...runtime.ms.flatMap((m) => m.areas || []),
    ...(runtime.treino?.impacto ? [runtime.treino.impacto] : []),
    ...runtime.meteoros.map((q) => ({ ...q, r: 100 })),
  ]) {
    ctx.fillStyle = "#ff2d5544";
    ctx.strokeStyle = "#ff6b85";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(a.x, a.y, a.r, 0, 7);
    ctx.fill();
    ctx.stroke();
  }
  for (const q of runtime.meteoros) {
    brilho(ctx, q.x + q.t * 200, q.y - q.t * 500, 34, "#ffb347");
  }
  runtime.brilhos = {};
  for (const k in SLOTS) {
    const i = usa(k);
    if (s.cfg.brilho && i?.up >= 7) {
      const u = [corBrilho(i.up), 5 + (i.up - 7) * 1.2, i.up];
      const desenho =
        i.modelo || k === "arma" || k === "escudo" ? desenhoItem(i) : null;
      if (desenho) {
        runtime.brilhos[camadaArsenal(desenho)] = u;
        if (desenho === "adaga")
          runtime.brilhos[camadaArsenal(desenho, "esq")] = u;
      } else runtime.brilhos[k + i.t] = u;
    }
  }
  if (!areaCivil()) for (const d of runtime.drops) desenharDrop(d, t);
  if (runtime.ativo) pintarPreparacao(ctx, runtime.h, true);
  const heroi = camadas(),
    companhia = aliados.map((a) => Object.assign(a, { aliado: 1 })),
    lista = areaCivil()
      ? [
          ...npcsDaArea().map((n) =>
            Object.assign(n, {
              ang:
                n.rota && n.anda
                  ? n.ang
                  : Math.hypot(n.x - runtime.h.x, n.y - runtime.h.y) < 90
                    ? Math.atan2(runtime.h.y - n.y, runtime.h.x - n.x)
                    : Math.PI / 2,
            }),
          ),
          runtime.h,
        ]
      : [...runtime.ms, ...(runtime.treino ? [] : companhia), runtime.h];
  if (s.cfg.part)
    for (const e of runtime.efeitos) {
      if (!e.fantasma) continue;
      const { x, y } = e.fantasma;
      boneco(
        { x, y, ang: runtime.h.ang, golpe: 0, opacidade: e.t * 1.15 },
        heroi,
      );
    }
  if (arte) lista.push(...camadasFrente(lista));
  lista
    .sort((a, b) => a.y - b.y)
    .forEach((o) => {
      if (o.treino) {
        pintarAlvo(o);
        return;
      }
      if (o.pintar) {
        o.pintar();
        return;
      }
      if (o === runtime.h || Number.isInteger(o.rank))
        pintarAura(o, o === runtime.h ? meuRank() : o.rank, t);
      boneco(
        o,
        o === runtime.h ? heroi : o.aliado || o.p ? trajeNpc(o.n) : inimigo(o),
        o === runtime.h
          ? null
          : (o.utensilio ?? (o.aliado ? perfilNpc(o.n)?.utensilio : null)),
      );
    });
  ctx.textAlign = "center";
  ctx.font = "12px Georgia";
  ctx.fillStyle = "#fff";
  ctx.fillText(s.nome || "", runtime.h.x, runtime.h.y - 40);
  if (!areaCivil()) {
    ctx.fillStyle = "#d9a6ff";
    if (!runtime.treino)
      for (const a of aliados) ctx.fillText(a.n, a.x, a.y - 40);
  }
  if (areaCivil())
    for (const n of npcsDaArea()) {
      if (runtime.local === "associacao") {
        ctx.fillStyle = "#0a1325d9";
        const largura = ctx.measureText(n.setor).width + 16;
        ctx.fillRect(n.x - largura / 2, n.y - 66, largura, 17);
        ctx.fillStyle = "#ebdbaa";
        ctx.fillText(n.setor, n.x, n.y - 54);
      }
      ctx.fillStyle = "#9fe4ff";
      ctx.fillText(
        n.n + (Number.isInteger(n.rank) ? " · " + RK[n.rank] : ""),
        n.x,
        n.y - 40,
      );
    }
  else {
    for (const o of runtime.ms) {
      if (o.treino) {
        ctx.fillStyle = "#c7daeb";
        ctx.fillText(o.nome, o.x, o.y - 48);
        continue;
      }
      barra(
        o.x - 16 * o.esc,
        o.y - 44 * o.esc,
        32 * o.esc,
        o.vida / o.max,
        "#f0616b",
      );
      if (o.gelo > 0) {
        brilho(ctx, o.x, o.y - 8, 26 * o.esc, "#bff4ffaa");
      }
    }
    pintarProtecao(ctx, runtime.h, t, runtime.barreira, runtime.furia, s.classe);
    pintarPreparacao(ctx, runtime.h);
  }
  pintarArteCombate(
    ctx,
    runtime.h,
    (x, y, r) =>
      x + r >= C.x &&
      y + r >= C.y &&
      x - r <= C.x + VW / C.zoom &&
      y - r <= C.y + VH / C.zoom,
  );
  efeitosDesenhar();
  if (runtime.exploracao) pintarNevoa();
  ctx.restore();
  {
    const px = (runtime.h.x - C.x) * C.zoom,
      py = (runtime.h.y - C.y) * C.zoom,
      cid = areaCivil(),
      g = ctx.createRadialGradient(
        px,
        py,
        cid ? 170 : 190,
        px,
        py,
        cid ? 560 : 620,
      );
    g.addColorStop(0, "transparent");
    g.addColorStop(1, cid ? "#05061acc" : "#02010aa8");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VW, VH);
    for (let i = 0; s.cfg.part && i < 5; i++) {
      const x = ((i * 190 + t / (40 + i * 7)) % (VW + 300)) - 150,
        y = 60 + ((i * 137) % VH);
      brilho(
        ctx,
        x,
        y,
        120,
        cid ? "#4a6cff14" : `hsla(${MATIZ[fenda]},90%,60%,.09)`,
      );
    }
    if ((runtime.teclas.shift || runtime.correr) && runtime.h.anda) {
      ctx.strokeStyle = "#ffffff30";
      ctx.lineWidth = 1;
      for (let i = 0; i < 14; i++) {
        const a = i * 0.449 + t / 90,
          r = 250 + ((i * 37 + t / 3) % 120);
        ctx.beginPath();
        ctx.moveTo(px + Math.cos(a) * r, py + Math.sin(a) * r * 0.7);
        ctx.lineTo(
          px + Math.cos(a) * (r + 70),
          py + Math.sin(a) * (r + 70) * 0.7,
        );
        ctx.stroke();
      }
    }
  }
  for (let i = 0; s.cfg.part && i < 24; i++) {
    ctx.fillStyle = areaCivil()
      ? "#9fd8ff88"
      : `hsla(${MATIZ[fenda]},100%,75%,.6)`;
    ctx.fillRect(
      (i * 97 + Math.sin(t / 900 + i) * 20) % VW,
      VH - ((t / 40 + i * 53) % VH),
      2,
      2,
    );
  }
  pintarTravessia(t, VW, VH);
  pintarClimax(ctx, runtime.h, VW, VH);
  const janela = (x, y, w, a) => {
    ctx.fillStyle = "#080e21ed";
    ctx.fillRect(x, y, w, a);
    ctx.strokeStyle = "#5367b3";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, a - 1);
  };
  const m = 104,
    mx = VW - m - 8,
    my = VH - (m * H) / W - 8;
  janela(mx, my, m, (m * H) / W);
  pintarPlanta(mx, my, m / W);
  pintarNevoa(mx, my, m / W);
  const rotaMar = pontoMar();
  if (rotaMar) {
    const [x, y] = rotaMar;
    ctx.fillStyle = "#ffd77e";
    ctx.fillRect(mx + x * m / W - 2, my + y * m / W - 2, 4, 4);
  }

  for (const ponto of pontosCripta()) {
    const px = mx + (ponto.x * m) / W;
    const py = my + (ponto.y * m) / W;
    ctx.fillStyle = runtime.provaAtiva ? "#c0a1ff" : ponto.cor;
    ctx.beginPath();
    ctx.moveTo(px, py - 4);
    ctx.lineTo(px + 4, py);
    ctx.lineTo(px, py + 4);
    ctx.lineTo(px - 4, py);
    ctx.closePath();
    ctx.fill();
  }
  for (const o of areaCivil()
    ? npcsDaArea()
    : runtime.exploracao
      ? []
      : runtime.ms) {
    ctx.fillStyle = o.p ? "#9fe4ff" : "#ff5a6a";
    ctx.fillRect(mx + (o.x * m) / W - 2, my + (o.y * m) / W - 2, 4, 4);
  }
  ctx.save();
  ctx.translate(mx + (runtime.h.x * m) / W, my + (runtime.h.y * m) / W);
  ctx.rotate(runtime.h.ang);
  ctx.fillStyle = "#ffe08a";
  ctx.beginPath();
  ctx.moveTo(5, 0);
  ctx.lineTo(-3, 3);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-3, -3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.textAlign = "start";
}

function pintarAura(o, rank, t) {
  if (!s.cfg.aura || !s.cfg.part) return;
  const intensidade = 6 + rank * 2;
  const altura = 15 + rank * 5;
  ctx.save();
  if (rank >= 3) {
    ctx.strokeStyle = CORR[rank];
    ctx.globalAlpha = 0.2 + 0.08 * Math.sin(t / 340 + rank);
    ctx.beginPath();
    ctx.ellipse(
      o.x,
      o.y + 10,
      17 + rank * 1.5,
      6 + rank * 0.45,
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
  }
  ctx.fillStyle = CORR[rank];
  for (let i = 0; i < intensidade; i++) {
    const p = (t / (720 - rank * 38) + i / intensidade) % 1;
    const x = o.x + Math.sin(i * 1.92 + t / 930) * (14 + rank);
    ctx.globalAlpha = (1 - p) * (0.3 + rank * 0.055);
    ctx.fillRect(x, o.y + 9 - p * altura, rank > 3 ? 2 : 1, rank > 4 ? 3 : 2);
  }
  ctx.restore();
}

function efeitosDesenhar() {
  for (const e of runtime.efeitos) {
    if (e.fantasma) continue;
    if (e.p) {
      ctx.fillStyle = e.c;
      ctx.fillRect(e.x, e.y, 3, 3);
    } else if (e.aura) {
      const g = ctx.createLinearGradient(
        0,
        runtime.h.y - 90,
        0,
        runtime.h.y + 14,
      );
      g.addColorStop(0, "transparent");
      g.addColorStop(1, "#ffe08a");
      ctx.globalAlpha = e.t * 0.8;
      ctx.fillStyle = g;
      ctx.fillRect(runtime.h.x - 18, runtime.h.y - 90, 36, 104);
      ctx.globalAlpha = 1;
    } else if (e.linha) {
      const [a, b, c, d] = e.linha;
      ctx.strokeStyle = corClasse();
      ctx.lineWidth = (14 * e.t) / 0.3;
      ctx.beginPath();
      ctx.moveTo(a, b);
      ctx.lineTo(c, d);
      ctx.stroke();
    } else if (e.onda) {
      ctx.strokeStyle = e.c || corClasse();
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(...e.onda, 110 * (1 - e.t / 0.45) + 6, 0, 7);
      ctx.stroke();
    } else {
      ctx.fillStyle = e.c;
      ctx.font = "bold 13px Georgia";
      ctx.fillText(e.v, e.x, e.y - (0.7 - e.t) * 30);
    }
  }
}
export { desenhar };
