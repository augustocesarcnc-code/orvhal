import {
  atualizarOcorrencia,
  registrarContencao,
  atualizarDiariaSistema,
} from "./system-missions.js";
import { observarDerrota } from "./system-journey.js";
import { passoProva } from "./system-trials.js";
import { registrarUsoArma, nivelArma } from "./proficiencia.js";
import { concluirRuptura } from "./incursoes.js";
import { avancarTreino, registrarGolpeTreino } from "./treinamento.js";
import { imbuicoes } from "./equipment.js";
import { avancarCripta } from "./roteiro.js";
import { avancarExpedicao, derrotaExpedicao } from "./expedicoes.js";
import { moverNoPiso } from "./ambientes.js";
import { s, salvar } from "./save.js";
import { cls, corClasse, vidaMax, ataque, veloc, direcao } from "./player.js";
import { bonusG } from "./guilds.js";
import { runtime } from "./runtime.js";
import { chamar, MULT, TEMAS, fenda, fim, concluirFenda } from "./dungeons.js";
import { menu } from "./interface.js";
import {
  meuRank,
  ganharXP,
  corRank,
  checarRank,
  poder,
  subiuNivel,
} from "./progression.js";
import { dia } from "./quests.js";
import { sfx } from "./audio.js";
import { texto, faiscas } from "./effects.js";
import { soltar, coletar } from "./economy.js";
import { piloto } from "./ai.js";
import { grupo } from "./party.js";
import { atualizarInimigos } from "./enemies.js";
import { atualizarChefes } from "./bosses.js";

function ferir(m, v) {
  if (m.vida <= 0 || m.nasce > 0) return;
  if (runtime.furia > 0) v *= 1.5;
  sfx(160 + Math.random() * 60, 0.08, "square", 60);
  const crit =
    Math.random() < (cls("assassino") ? 0.25 : 0) + (poder(1) ? 0.15 : 0);
  if (poder(2) && runtime.h.vida > 0)
    runtime.h.vida = Math.min(vidaMax(), runtime.h.vida + vidaMax() * 0.006);
  const roubo = Math.min(3, imbuicoes("sede"));
  if (roubo && runtime.h.vida > 0)
    runtime.h.vida = Math.min(vidaMax(), runtime.h.vida + (v * roubo) / 100);
  if (crit) {
    v *= 2;
    runtime.tremor = 0.12;
  }
  if (m.treino) registrarGolpeTreino(v);
  else m.vida -= v;
  m.dor = 0.15;
  texto(
    m.x,
    m.y - 34 * m.esc,
    Math.round(v) + (crit ? "!" : ""),
    crit ? "#ff7bd5" : "#ffe08a",
  );
  faiscas(m.x, m.y - 12, corClasse(), crit ? 18 : 8, 110);
}

function atacar() {
  if (runtime.ativo && runtime.h.golpe <= 0) {
    runtime.h.golpe = 0.42;
    runtime.h.acertou = false;
  }
}

function passo(dt) {
  let dx =
      (runtime.teclas.d || runtime.teclas.arrowright ? 1 : 0) -
      (runtime.teclas.a || runtime.teclas.arrowleft ? 1 : 0),
    dy =
      (runtime.teclas.s || runtime.teclas.arrowdown ? 1 : 0) -
      (runtime.teclas.w || runtime.teclas.arrowup ? 1 : 0);
  if (
    runtime.alvo &&
    Math.hypot(runtime.alvo.x - runtime.h.x, runtime.alvo.y - runtime.h.y) > 6
  ) {
    dx = runtime.alvo.x - runtime.h.x;
    dy = runtime.alvo.y - runtime.h.y;
  }
  runtime.h.golpe -= dt;
  runtime.h.dor -= dt;
  for (let i = 0; i < runtime.rec.length; i++)
    runtime.rec[i] = Math.max(0, runtime.rec[i] - dt);
  if (runtime.ativo && !runtime.treino) grupo(dt);
  if (poder(3) && !runtime.treino)
    for (const m of runtime.ms)
      if (m.nasce <= 0 && Math.hypot(m.x - runtime.h.x, m.y - runtime.h.y) < 75)
        m.vida -= ataque() * 0.35 * dt;
  if (cls("clerigo"))
    runtime.h.vida = Math.min(
      vidaMax(),
      runtime.h.vida + vidaMax() * 0.012 * dt,
    );
  runtime.barreira -= dt;
  for (const q of runtime.meteoros)
    if ((q.t -= dt) <= 0) {
      runtime.tremor = 0.35;
      runtime.efeitos.push({ onda: [q.x, q.y], t: 0.45, c: "#ff9a3c" });
      faiscas(q.x, q.y, "#ffb347", 50, 180);
      for (const m of runtime.ms)
        if (Math.hypot(m.x - q.x, m.y - q.y) < 100)
          ferir(m, ataque() * 4 * q.pm);
    }
  runtime.meteoros = runtime.meteoros.filter((q) => q.t > 0);
  runtime.furia -= dt;
  runtime.tremor -= dt;
  if (runtime.auto && runtime.ativo && !dx && !dy) [dx, dy] = piloto();
  const l = Math.hypot(dx, dy);
  if (l && runtime.h.golpe <= 0) {
    const distancia =
      veloc() * (runtime.teclas.shift || runtime.correr ? 1.8 : 1) * dt;
    moverNoPiso(runtime.h, (dx / l) * distancia, (dy / l) * distancia);
    runtime.h.dir = direcao(dx, dy);
    runtime.h.ang =
      (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI) / 4;
    runtime.h.anda += dt * (runtime.teclas.shift || runtime.correr ? 1.6 : 1);
    if ((runtime.teclas.shift || runtime.correr) && Math.random() < 0.5)
      faiscas(runtime.h.x, runtime.h.y + 10, corRank(), 1, 30);
  } else runtime.h.anda = 0;
  if (!runtime.ativo) return;
  coletar(dt);
  if (runtime.h.golpe > 0 && runtime.h.golpe < 0.22 && !runtime.h.acertou) {
    runtime.h.acertou = true;
    let atingiu = false;
    for (const m of runtime.ms) {
      const a = m.x - runtime.h.x,
        b = m.y - runtime.h.y,
        d = Math.hypot(a, b),
        frente = a * Math.cos(runtime.h.ang) + b * Math.sin(runtime.h.ang);
      if (
        m.nasce <= 0 &&
        d < (cls("arqueiro") ? 142 : 48) * m.esc &&
        (frente > 0 || d < 18)
      ) {
        if (cls("arqueiro"))
          runtime.efeitos.push({
            linha: [runtime.h.x, runtime.h.y - 10, m.x, m.y - 15],
            t: 0.3,
          });
        atingiu = true;
        ferir(m, ataque() * (1 + nivelArma() * 0.008));
        if (!m.chefe) {
          moverNoPiso(m, (a / (d || 1)) * 12, (b / (d || 1)) * 12);
        }
      }
    }
    if (atingiu && !runtime.treino) registrarUsoArma();
  }
  if (runtime.treino) {
    avancarTreino(dt);
    return;
  }
  atualizarOcorrencia(dt);
  atualizarInimigos(dt);
  atualizarChefes(dt);
  if (runtime.h.vida <= 0 && poder(4) && !runtime.h.usou) {
    runtime.h.usou = 1;
    runtime.h.vida = vidaMax() * 0.5;
    runtime.barreira = 3;
    runtime.faixa = { txt: "Segunda chance!", t: 2 };
    faiscas(runtime.h.x, runtime.h.y, "#fff2a8", 60, 180);
  }
  if (runtime.h.vida <= 0) return fim("Você caiu na fenda.");
  const derrotados = runtime.ms.filter((m) => m.vida <= 0);
  const nivelAnterior = s.lv;
  const rankAnterior = meuRank();
  for (const m of derrotados) {
    registrarContencao(m);
    if (runtime.defesaRuptura) continue;
    if (runtime.exploracao) {
      derrotaExpedicao(m);
      continue;
    }
    if (m.chefe) runtime.guardiaoDerrotado = true;
    observarDerrota(m, fenda, meuRank(), TEMAS[fenda][1]);
    dia().mortes++;
    s.tot.k++;
    soltar(m);
    faiscas(m.x, m.y - 12, "#e8e2d0", m.chefe ? 60 : 18, m.chefe ? 160 : 90);
    ganharXP(
      Math.round((m.chefe ? 80 : 12) * MULT[fenda] * (1 + bonusG("vigias"))),
    );
  }
  if (derrotados.length) {
    runtime.ms = runtime.ms.filter((m) => m.vida > 0);
    if (s.lv > nivelAnterior) {
      subiuNivel(rankAnterior);
      menu();
    }
    atualizarDiariaSistema();
    checarRank();
    salvar();
  }
  if (runtime.defesaRuptura) {
    if (!runtime.ms.length) concluirRuptura();
  } else if (runtime.exploracao) avancarExpedicao();
  else if (runtime.criptaNova) {
    if (runtime.provaAtiva) passoProva(dt);
    if (runtime.ativo && runtime.provaAtiva?.tipo !== "vigilia")
      avancarCripta();
    else if (runtime.saidaCripta && runtime.auto) avancarCripta();
  } else if (!runtime.ms.length) {
    if (runtime.onda < 4) chamar();
    else if (!runtime.drops.length) concluirFenda();
  }
}
export { ferir, atacar, passo };
