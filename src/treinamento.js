import { modoOficial, fichaOficial } from "./aventura-oficial.js";
import { abrirMundo } from "./mundo-certificado.js";
import { notificar } from "./sistema.js";
import { registrarTreinoArma } from "./proficiencia.js";
import { ctx } from "./canvas.js";
import { s, salvar } from "./save.js";
import { runtime } from "./runtime.js";
import { ativarAmbiente, carregarArte } from "./ambientes.js";
import { criatura, fim } from "./dungeons.js";
import { novo } from "./player.js";
import { bt, el } from "./dom.js";
import { menu } from "./interface.js";
import { transicaoPortal } from "./portais.js";

const TEMPO = 30;
let desenhoAlvo;
const ALVOS = [
  [483, 446, "Boneco de combate"],
  [732, 439, "Alvo de arco"],
  [596, 328, "Foco mágico"],
];
const hoje = () => new Date().toLocaleDateString("sv-SE");
const registro = () =>
  (s.treinamento ??= { historico: [], proficiencia: {}, premio: null });

export function telaTreino(pai) {
  const t = runtime.treino;
  el(
    "p",
    "Mestre Ulric orienta exercícios de precisão, combos e reação. Cada sessão dura 30 segundos.",
    pai,
  );
  el(
    "p",
    "Ataque os alvos, use suas habilidades e pratique bloquear com H ou esquivar com Avanço quando o chão sinalizar o impacto.",
    pai,
  );
  if (!t)
    bt("Entrar no Salão de Treinamento", entrarTreino, pai).className =
      "primario";
  else {
    el(
      "p",
      t.restante > 0
        ? `Sessão em curso · ${Math.ceil(t.restante)}s`
        : "A sessão terminou.",
      pai,
    );
    if (!t.restante)
      bt(
        "Iniciar nova sessão",
        () => {
          novaSessao();
          runtime.aba = "";
          menu();
        },
        pai,
      ).className = "primario";
    bt("Voltar para Veyr", () => fim("Treino encerrado."), pai);
  }
  if (modoOficial()) {
    const ficha = fichaOficial();
    const combate = ficha.combate;
    el("p", `Proficiência da arma · grau ${combate.weaponMastery}/10 · ${ficha.proficienciaArmas?.[combate.discipline] ?? 0}/200 acertos de prática`,pai);
    el("small",ficha.treinoPremio===Math.floor(Date.now()/86400000)
      ? "Exercício diário já premiado."
      : "Exercício diário · 8 acertos e 2 defesas ou esquivas. Recompensa de 25 Cristais de Mana.",pai);
    for (const h of ficha.historico.filter(h=>h.resultado==="treino").slice(0,5))
      el("p", `${Math.floor(h.dano / 30)} DPS · ${h.golpes} acertos · ${h.reacoes ?? 0} reações`,pai);
    return;
  }
  const dados = registro();
  el("h3", "Histórico de exercícios", pai);
  if (!dados.historico.length) el("p", "Nenhuma sessão registrada.", pai);
  for (const h of dados.historico.slice(-5).reverse())
    el(
      "p",
      `${h.dia} · ${h.dps} DPS · ${h.golpes} acertos · ${h.reacoes} reações`,
      pai,
    );
  el(
    "p",
    `Proficiência da classe: ${dados.proficiencia[s.classe ?? "inicial"] ?? 0}`,
    pai,
  );
  el(
    "small",
    dados.premio === hoje()
      ? "Exercício diário já premiado."
      : "Exercício diário: 8 acertos e duas esquivas ou defesas. Recompensa única de 25 Cristais de Mana.",
    pai,
  );
}

function novaSessao() {
  runtime.treino = {
    restante: TEMPO,
    dano: 0,
    golpes: 0,
    reacoes: 0,
    proximo: 4,
    guarda: 0.0,
  };
  runtime.ms = ALVOS.map(([x, y, nome], i) => ({
    ...criatura(x, y, 999999, 0),
    treino: true,
    nome,
    alvoTipo: i,
    tema: [i === 1 ? "esq" : "corpo", i === 1 ? "esq" : "#b49c80"],
    nasce: 0,
    esc: 1.08,
  }));
  runtime.faixa = {
    txt: "Treinamento · sessão de 30 segundos",
    t: 2.7,
    registrada: s.sistema.manifesto,
  };
  if (s.sistema.manifesto)
    notificar(
      "missao",
      "Exercício recebido · oito acertos e duas defesas ou esquivas.",
    );
}

async function entrarTreino() {
  if (modoOficial()) return abrirMundo(0,"treino");
  if (runtime.carregando) return;
  runtime.carregando = true;
  try {
    [desenhoAlvo] = await Promise.all([
      carregarArte("boneco"),
      ativarAmbiente("treino"),
    ]);
  } catch {
    runtime.faixa = { txt: "O salão ainda não pôde ser carregado.", t: 3 };
    return;
  } finally {
    runtime.carregando = false;
  }
  novo();
  runtime.h.y = 692;
  Object.assign(runtime, {
    ativo: true,
    local: "treino",
    arteCampo: "treino",
    criptaNova: false,
    exploracao: null,
    aba: "",
    auto: false,
    teclas: {},
    alvo: null,
    rec: Array(9).fill(0),
    barreira: 0,
    furia: 0,
    meteoros: [],
    efeitos: [],
    drops: [],
  });
  novaSessao();
  runtime.portalAtual = { rank: 0, tipo: "treino" };
  transicaoPortal(true, 0, "treino");
  menu();
}

export function guardarTreino() {
  const t = runtime.treino;
  if (!t?.restante || t.guarda > 0) return;
  t.guarda = 0.6;
  runtime.faixa = { txt: "Guarda erguida", t: 0.85 };
}

export function registrarGolpeTreino(dano) {
  const t = runtime.treino;
  if (!t?.restante) return;
  t.dano += dano;
  t.golpes++;
}

export function avancarTreino(dt) {
  const t = runtime.treino;
  if (!t?.restante) return;
  t.restante = Math.max(0, t.restante - dt);
  t.guarda = Math.max(0, t.guarda - dt);
  t.proximo -= dt;
  if (t.proximo <= 0 && !t.impacto) {
    t.proximo = 5;
    t.impacto = { x: runtime.h.x, y: runtime.h.y, r: 46, t: 1.12 };
  }
  if (t.impacto && (t.impacto.t -= dt) <= 0) {
    if (
      t.guarda > 0 ||
      Math.hypot(runtime.h.x - t.impacto.x, runtime.h.y - t.impacto.y) >
        t.impacto.r
    )
      t.reacoes++;
    t.impacto = null;
  }
  if (t.restante) return;
  const dados = registro();
  const dps = Math.round(t.dano / TEMPO);
  dados.historico.push({
    dia: hoje(),
    dps,
    golpes: t.golpes,
    reacoes: t.reacoes,
  });
  dados.historico = dados.historico.slice(-20);
  if (t.golpes >= 8 && t.reacoes >= 2 && dados.premio !== hoje()) {
    dados.premio = hoje();
    registrarTreinoArma(t);
    s.cristaisMana += 25;
    if (s.sistema.manifesto)
      notificar("recompensa", "Exercício registrado · 25 Cristais de Mana e proficiência.");
    const k = s.classe ?? "inicial";
    dados.proficiencia[k] = Math.min(100, (dados.proficiencia[k] ?? 0) + 1);
  }
  salvar();
  runtime.faixa = { txt: `Sessão registrada · ${dps} DPS`, t: 3 };
}

export function pintarAlvo(o) {
  if (!desenhoAlvo) return;
  const h = 60,
    w = (h * desenhoAlvo.width) / desenhoAlvo.height;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.fillStyle = "#0008";
  ctx.beginPath();
  ctx.ellipse(o.x, o.y + 3, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (o.dor > 0) {
    ctx.shadowColor = "#ff9267";
    ctx.shadowBlur = 11;
  } else if (o.alvoTipo === 2) {
    ctx.shadowColor = "#7663fe";
    ctx.shadowBlur = 12;
  }
  ctx.drawImage(desenhoAlvo, o.x - w / 2 + (o.dor > 0 ? 3 : 0), o.y - h, w, h);
  ctx.restore();
}
