import { arteAmbienteAtual } from "./ambientes.js";
import { ctx } from "./canvas.js";
import { s } from "./save.js";
import { runtime } from "./runtime.js";
import { sfx, somVFX } from "./audio.js";
import {
  amostraPortal,
  comporPortal,
  naturezaPortal,
  portalNaTela,
} from "./portal-art.js";
import { limitar, movimentoReduzido } from "./vfx-textures.js";

const aberturas = new WeakMap();

export function transicaoPortal(entrando, rank = 0, tipo = "comum") {
  runtime.passagemVisual = { entrando, rank, tipo, personagem: runtime.h };
  somVFX(entrando ? "travessia" : "fechamento", 190 + rank * 19, "impacto");
}

export function pintarPortal(
  x,
  base,
  escala,
  rank,
  tempo,
  tipo = "comum",
  abertura,
  fundoEstudio,
) {
  const p = naturezaPortal(rank, tipo);
  const m = ctx.getTransform();
  const alcance = 125 * escala * m.a;
  const sx = m.e + x * m.a,
    sy = m.f + base * m.d;
  let entrada = aberturas.get(p);
  if (!entrada || tempo - entrada.visto > 600) entrada = { inicio: tempo };
  entrada.visto = tempo;
  aberturas.set(p, entrada);
  if (
    sx + alcance < 0 ||
    sy + alcance < 0 ||
    sx - alcance > ctx.canvas.width ||
    sy - alcance * 1.65 > ctx.canvas.height
  )
    return;
  const detalhes = Boolean(s.cfg.part) && !movimentoReduzido.matches;
  const f =
    abertura ??
    (movimentoReduzido.matches ? 1 : limitar((tempo - entrada.inicio) / 760));
  const y = base - p.h * escala;
  const amostra =
    detalhes &&
    (fundoEstudio
      ? amostraPortal(
          p,
          fundoEstudio,
          x,
          y,
          escala,
          ctx.canvas.width,
          ctx.canvas.height,
        )
      : amostraPortal(p, arteAmbienteAtual(), x, y, escala));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(escala * 1.05, escala);
  comporPortal(ctx, p, tempo / 1000, f, detalhes, amostra);
  ctx.restore();
}

export function pintarTravessia(t, w, h, mundo = false) {
  const e = runtime.passagemVisual;
  if (!e) return;
  e.inicio ??= t;
  const detalhes =
    Boolean(s.cfg.part && s.cfg.tremor) && !movimentoReduzido.matches;
  const q = limitar((t - e.inicio) / (detalhes ? 900 : 520));
  if (mundo) {
    if (
      e.entrando &&
      e.personagem === runtime.h &&
      !movimentoReduzido.matches
    ) {
      e.x ??= runtime.h.x;
      e.y ??= runtime.h.y + 31;
      pintarPortal(
        e.x,
        e.y,
        0.72,
        e.rank,
        t,
        e.tipo,
        q < 0.18 ? q / 0.18 : (1 - q) / 0.82,
      );
    }
    return;
  }
  portalNaTela(
    ctx,
    naturezaPortal(e.rank, e.tipo),
    w,
    h,
    q,
    e.entrando,
    detalhes,
  );
  if (q === 1) runtime.passagemVisual = null;
}

export function tocarAmbiente(dt) {
  if (!runtime.h.anda || !s.cfg.sfx) return;
  runtime.passoSom = (runtime.passoSom ?? 0) + dt;
  if (runtime.passoSom < 0.28) return;
  runtime.passoSom = 0;
  sfx(runtime.local === "expedicao" ? 92 : 125, 0.052, "triangle", 47);
}
