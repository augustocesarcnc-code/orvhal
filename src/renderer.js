import { aparênciaMundo } from "./mundo-certificado.js";
import { pintarDecoraçãoSede } from "./sedes-guildas.js";
import { ENTIDADES } from "./entidades-catalogo.js";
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
import { $, ctx, brilho, forma } from "./canvas.js";
import { s } from "./save.js";
import { SLOTS, corBrilho, usa, camadas } from "./equipment.js";
import { corClasse } from "./player.js";
import { runtime } from "./runtime.js";
import { npcsDaArea, areaCivil, trajeNpc, perfilNpc, perto } from "./npcs.js";
import { RK, TEMAS, fenda } from "./dungeons.js";
import { meuRank, CORR } from "./progression.js";
import { aliados } from "./party.js";
import { VW, VH, W, H, fundo, cam, MATIZ, enquadrar } from "./maps.js";
import { boneco } from "./animation.js";
import { movimentoReduzido } from "./vfx-textures.js";

let limiteRaster = 2;
let quadrosMedidos = 0;
let intervaloTotal = 0;
let larguraTela = 0;
let alturaTela = 0;

function rasterizar() {
  const teto = Math.sqrt(2_100_000 / (VW * VH));
  const densidade = larguraTela / VW * Math.min(devicePixelRatio, 2);
  const escala = Math.min(limiteRaster, teto, Math.max(1, densidade));
  ctx.canvas.width = Math.round(VW * escala);
  ctx.canvas.height = Math.round(VH * escala);
}

const observarTela = new ResizeObserver(([{ contentRect }]) => {
  const { width, height } = contentRect;
  if (!width || !height || (width === larguraTela && height === alturaTela)) return;
  larguraTela = width;
  alturaTela = height;
  enquadrar(width, height);
  rasterizar();
});
observarTela.observe(ctx.canvas);

export function ajustarResolucao(intervalo) {
  if (limiteRaster <= 1 || intervalo <= 0 || intervalo > 250 || document.hidden)
    return;
  quadrosMedidos++;
  intervaloTotal += intervalo;
  if (quadrosMedidos < 45) return;
  if (intervaloTotal / quadrosMedidos > 28) {
    limiteRaster -= 0.5;
    rasterizar();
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
    ...(o.vestes ?? []).filter(id => id.startsWith("@capa-")),
    b,
    ...(esq ? [] : ["calca"]),
    ...(o.chefe && !o.vestes ? ["peito" + Math.min(4, fenda >> 1)] : []),
    ...(o.vestes ?? []).filter(id => id.startsWith("@peito-")),
    ...(o.primordial === "nharok" ? ["@peito-colosso"] : []),
    c,
    ...(o.vestes ?? []).filter(id => id.startsWith("@elmo-")),
    ...(o.primordial === "vortharys" ? ["@elmo-coroa"] : []),
  ];
}

function pintarAsas(o, t) {
  ctx.save();
  ctx.translate(o.x, o.y - 33 * o.esc);
  const costas = Math.sin(o.ang) < -.3;
  const abertura = .8 + .14 * Math.cos(t / 230) + (o.faseGuardião ?? 0) * .055;
  for (const lado of [-1, 1]) {
    ctx.save();
    ctx.scale(lado * o.esc * abertura, o.esc);
    ctx.beginPath();
    ctx.moveTo(4, 4);
    ctx.bezierCurveTo(11,-15, 27,-24, 42,-14);
    ctx.quadraticCurveTo(33,-12,30,5);
    ctx.quadraticCurveTo(24,-4,22,12);
    ctx.quadraticCurveTo(16,5,13,15);
    ctx.closePath();
    ctx.fillStyle = costas ? "#39365b" : "#2a2546";
    ctx.fill();
    ctx.strokeStyle = "#948dcc";
    ctx.lineWidth = .75;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6,6);
    ctx.quadraticCurveTo(19,-10,36,-15);
    ctx.moveTo(15,3);
    ctx.quadraticCurveTo(23,-5,27,-8);
    ctx.moveTo(19,6);
    ctx.lineTo(21,11);
    ctx.strokeStyle = "#597d9f";
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function pintarTrama(a, tempo) {
  const { x, y, r } = a;
  const peso = Math.max(0, 1 - a.t / 1.1);
  const halo = ctx.createRadialGradient(x, y, r * .12, x, y, r);
  halo.addColorStop(0, "#377e6b09");
  halo.addColorStop(.82, "#729f8028");
  halo.addColorStop(1, a.cor ? a.cor + "47" : "#8fe7be4a");
  ctx.save();
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.clip();
  ctx.fill();
  ctx.strokeStyle = a.cor ? a.cor + (peso > .72 ? "b3" : "70") : `rgba(157,238,200,${.34 + peso * .35})`;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const direcao = i * Math.PI / 3 + tempo * .00041;
    const sx = Math.cos(direcao), sy = Math.sin(direcao);
    const v = .83 + .11 * Math.sin(tempo * .004 + i * 1.7);
    ctx.beginPath();
    ctx.moveTo(x + sx * r, y + sy * r);
    ctx.quadraticCurveTo(
      x + (sx * .56 - sy * .42) * r, y + (sy * .56 + sx * .42) * r,
      x + sx * r * (1 - v), y + sy * r * (1 - v),
    );
    ctx.lineWidth = .9;
    ctx.stroke();
  }
  ctx.restore();
}

function desenhar(t) {
  const C = cam();
  ctx.setTransform(ctx.canvas.width / VW, 0, 0, ctx.canvas.height / VH, 0, 0);
  ctx.fillStyle = "#090e1a";
  ctx.fillRect(0, 0, VW, VH);
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  ctx.scale(C.zoom, C.zoom);
  ctx.translate(-C.x, -C.y);
  if (runtime.tremor > 0 && s.cfg.tremor && !movimentoReduzido.matches)
    ctx.translate(Math.random() * 6 - 3, Math.random() * 6 - 3);
  const arte = pintarAmbiente();
  if (runtime.local === "sede") pintarDecoraçãoSede(ctx, runtime.sedeGuilda,s.guildaFundada,runtime.salaSede);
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
    ...(runtime.armadilhas ?? []),
    ...(runtime.treino?.impacto ? [runtime.treino.impacto] : []),
    ...runtime.meteoros.map((q) => ({ ...q, r: 100 })),
  ]) {
    if (a.trama) { pintarTrama(a, t); continue; }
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
      const desenho = desenhoItem(i);
      if (desenho) {
        runtime.brilhos[camadaArsenal(desenho)] = u;
        if (i.armaTipo === "adaga" || desenho === "adaga" || desenho === "ferrao")
          runtime.brilhos[camadaArsenal(desenho, "esq")] = u;
      } else runtime.brilhos[k + i.t] = u;
    }
  }
  if (!areaCivil()) for (const d of runtime.drops) desenharDrop(d, t);
  if (runtime.ativo) pintarPreparacao(ctx, runtime.h, true);
  if (runtime.mundo?.hazard) {
    const {x,y,active} = runtime.mundo.hazard;
    brilho(ctx,x,y,45,active ? "#e58b57c0" : "#b9784729");
  }
  for (const passagem of runtime.mundo?.passages ?? []) {
    if (passagem.action==="relic") brilho(ctx,passagem.x,passagem.y,26,"#e3c898b0");
    else if (passagem.action==="gather") brilho(ctx,passagem.x,passagem.y,22,"#7ed8ac90");
    else pintarPortal(passagem.x,passagem.y,.67,runtime.mundo.rank,t,"oculta");
  }
  if (runtime.mundo?.seal) {
    const {x,y} = runtime.mundo.seal;
    brilho(ctx,x,y,34,"#b799f08a");
  }
  const heroi = runtime.mundo ? aparênciaMundo() : camadas(),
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
      : [...runtime.ms, ...(runtime.mundo ? runtime.grupoMundo : runtime.treino ? [] : companhia), ...runtime.invocacoes, runtime.h];
  if (s.cfg.part)
    for (const e of runtime.efeitos) {
      if (!e.fantasma) continue;
      const { x, y } = e.fantasma;
      boneco(
        { x, y, ang: runtime.h.ang, golpe: 0, opacidade: e.t * 1.15 },
        heroi,
      );
    }
  if (!areaCivil()) for (const e of runtime.efeitos) {
    if (e.queda) lista.push({ ...e.queda, quedaAnimada: Math.max(0, 1 - e.t / .56), opacidade: Math.min(.9, e.t * 1.6), esc: e.queda.esc * (.83 + e.t * .23) });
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
      if ((o.asas || ENTIDADES[o.entidade]?.asas) && !o.quedaAnimada) pintarAsas(o, t);
      if (o.cena > 0 || o.categoria || o.comandante)
        brilho(ctx, o.x, o.y - 11, o.cena > 0 ? 74 * o.cena : 32, (o.cor ?? (o.categoria === "Raro" ? "#f5ca79" : "#c496e8")) + "63");
      boneco(
        o,
        o === runtime.h ? heroi : o.entidade
          ? inimigo(ENTIDADES[o.entidade])
          : o.aliado || o.p ? o.traje ?? trajeNpc(o.n) : inimigo(o),
        o === runtime.h
          ? null
          : (o.utensilio ?? (o.aliado ? perfilNpc(o.n)?.utensilio : null)),
      );
    });
  ctx.textAlign = "center";
  ctx.font = "12px Georgia";
  if (!s.cfg.hudOculto) {
    ctx.fillStyle = "#fff";
    ctx.fillText(s.nome || "", runtime.h.x, runtime.h.y - 40);
    if (!areaCivil() && !runtime.treino) {
      ctx.fillStyle = "#d9a6ff";
      for (const a of runtime.mundo ? runtime.grupoMundo : aliados) {
        ctx.fillText(a.n,a.x,a.y-40);
        if (runtime.mundo && a.max) {
          ctx.fillStyle = "#243149";
          ctx.fillRect(a.x-19,a.y-34,38,3);
          ctx.fillStyle = "#8fc7e1";
          ctx.fillRect(a.x-19,a.y-34,38*a.vida/a.max,3);
          ctx.fillStyle = "#d9a6ff";
        }
      }
      for (const a of runtime.invocacoes) {
        ctx.fillStyle = ENTIDADES[a.entidade].cor;
        ctx.fillText(a.n, a.x, a.y - 37);
      }
    }
    if (areaCivil()) pintarNomesCivis();
  }
  if (!areaCivil()) {
    for (const o of runtime.ms) {
      if (!s.cfg.hudOculto) {
        if (o.treino) {
          ctx.fillStyle = "#c7daeb";
          ctx.fillText(o.nome, o.x, o.y - 48);
        } else {
          if (o.categoria) {
            ctx.fillStyle = o.categoria === "Raro" ? "#ffe1a6" : "#e1cdff";
            ctx.fillText(o.categoria + " · " + o.nome, o.x, o.y - 49 * o.esc);
          }
          barra(o.x - 16 * o.esc, o.y - 44 * o.esc, 32 * o.esc, o.vida / o.max, "#f0616b");
        }
      }
      if (o.gelo > 0) brilho(ctx, o.x, o.y - 8, 26 * o.esc, "#bff4ffaa");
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
  for (const { tecelagem: fios, t: restante } of runtime.efeitos) {
    if (!fios) continue;
    const [x, y, cor, dispersa] = fios;
    ctx.save();
    ctx.globalAlpha = Math.min(1, restante * 1.7);
    ctx.strokeStyle = cor;
    ctx.lineWidth = 1.35;
    for (let ramo = 0; ramo < 8; ramo++) {
      const giro = ramo * Math.PI / 4 + t * .002;
      const raio = dispersa ? Math.max(6, (1 - restante) * 69) : Math.max(8, restante * 65);
      const a = Math.cos(giro), b = Math.sin(giro);
      ctx.beginPath();
      ctx.moveTo(x + a * raio, y + b * raio * .68);
      ctx.quadraticCurveTo(x + b * 32, y - a * 29, x + b * 3, y - a * 8);
      ctx.stroke();
    }
    ctx.restore();
  }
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
  atualizarMinimapa(t);
  ctx.textAlign = "start";
}

const minimapa = $("minimapa").getContext("2d");
let ultimoMapa = -Infinity;
function atualizarMinimapa(t) {
  if (!s.criado || s.cfg.hudOculto || t - ultimoMapa < 50) return;
  ultimoMapa = t;
  const m = 120, mx = 0, my = 0;
  minimapa.setTransform(2, 0, 0, 2, 0, 0);
  minimapa.clearRect(0, 0, m, m * H / W);
  pintarPlanta(0, 0, m / W, minimapa);
  pintarNevoa(0, 0, m / W, minimapa);
  const rotaMar = pontoMar();
  if (rotaMar) {
    const [x, y] = rotaMar;
    minimapa.fillStyle = "#ffd77e";
    minimapa.fillRect(mx + x * m / W - 2, my + y * m / W - 2, 4, 4);
  }

  for (const ponto of pontosCripta()) {
    const px = mx + (ponto.x * m) / W;
    const py = my + (ponto.y * m) / W;
    minimapa.fillStyle = runtime.provaAtiva ? "#c0a1ff" : ponto.cor;
    minimapa.beginPath();
    minimapa.moveTo(px, py - 4);
    minimapa.lineTo(px + 4, py);
    minimapa.lineTo(px, py + 4);
    minimapa.lineTo(px - 4, py);
    minimapa.closePath();
    minimapa.fill();
  }
  for (const o of areaCivil()
    ? npcsDaArea()
    : runtime.exploracao
      ? []
      : runtime.ms) {
    minimapa.fillStyle = o.p ? "#9fe4ff" : "#ff5a6a";
    minimapa.fillRect(mx + (o.x * m) / W - 2, my + (o.y * m) / W - 2, 4, 4);
  }
  minimapa.save();
  minimapa.translate(mx + (runtime.h.x * m) / W, my + (runtime.h.y * m) / W);
  minimapa.rotate(runtime.h.ang);
  minimapa.fillStyle = "#ffe08a";
  minimapa.beginPath();
  minimapa.moveTo(5, 0);
  minimapa.lineTo(-3, 3);
  minimapa.lineTo(-2, 0);
  minimapa.lineTo(-3, -3);
  minimapa.closePath();
  minimapa.fill();
  minimapa.restore();
}

const larguraDeNome = new Map();
function pintarNomesCivis() {
  const areas = runtime.local === "cidade" ? [[221, 236, 329, 256]] : [];
  const foco = perto();
  const npcs = [...npcsDaArea()].sort((a, b) => Number(b === foco) - Number(a === foco));
  for (const n of npcs) {
    const nome = n.n + (Number.isInteger(n.rank) ? " · " + RK[n.rank] : "");
    if (!larguraDeNome.has(nome)) larguraDeNome.set(nome, Math.ceil(ctx.measureText(nome).width) + 6);
    const w = larguraDeNome.get(nome), x = n.x - w / 2;
    const y = [0, 15, 30].map((delta) => n.y - 40 - delta).find((py) =>
      areas.every(([a,b,c,d]) => x >= c || x + w <= a || py - 10 >= d || py + 4 <= b)
    );
    if (y === undefined) continue;
    areas.push([x,y-10,x+w,y+4]);
    ctx.fillStyle = n === foco ? "#e7efff" : "#9fe4ff";
    ctx.fillText(nome,n.x,y);
  }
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
    } else if (!s.cfg.hudOculto) {
      ctx.fillStyle = e.c;
      ctx.font = "bold 13px Georgia";
      ctx.fillText(e.v, e.x, e.y - (0.7 - e.t) * 30);
    }
  }
}
export { desenhar };
