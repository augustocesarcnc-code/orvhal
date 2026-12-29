import { passoArmadilhas } from "./roteiro.js";
import { observarEssencia } from "./reliquias.js";
import { avancarMar, encerrarMar } from "./primordiais.js";
import { desenhoItem, pilotoDoDesenho } from "./arsenal-art.js";
import { somVFX } from "./audio.js";
import {
  GOLPES,
  animarCombate,
  avancarMovimento,
  avancarArte,
  efeitoCombate,
  lancar,
  maoCombate,
} from "./combat-motion.js";
import {
  atualizarOcorrencia,
  registrarContencao,
  atualizarDiariaSistema,
} from "./system-missions.js";
import { observarDerrota } from "./system-journey.js";
import { passoProva } from "./system-trials.js";
import { registrarUsoArma, armaAtual, nivelArma } from "./proficiencia.js";
import { concluirRuptura } from "./incursoes.js";
import { avancarTreino, registrarGolpeTreino } from "./treinamento.js";
import { imbuicoes, usa, passivoArma } from "./equipment.js";
import { avancarCripta } from "./roteiro.js";
import { avancarExpedicao, derrotaExpedicao } from "./expedicoes.js";
import { moverNoPiso, pisoLivre } from "./ambientes.js";
import { s, salvar } from "./save.js";
import {
  cls,
  corClasse,
  vidaMax,
  ataque,
  veloc,
  direcao,
  chanceCritica,
  fatorCadencia,
  bonusArco,
  recuperarEnergia,
} from "./player.js";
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
  const crit = Math.random() < chanceCritica();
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

export function tipoGolpe() {
  return cls("arqueiro") && armaAtual() === "desarmado" ? "arco" : armaAtual();
}

export function alcanceGolpe(tipo = tipoGolpe()) {
  const alcance = {
    arco: 174,
    cajado: 145,
    lança: 69,
    montante: 61,
    adaga: 45,
    machado: 55,
    maça: 52,
  };
  return (alcance[tipo] ?? 48) * (passivoArma("alcance") ? 1.12 : 1);
}

function pisoAte(a, b) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 8);
  for (let j = 1; j <= n; j++) {
    if (!pisoLivre(a.x + ((b.x - a.x) * j) / n, a.y + ((b.y - a.y) * j) / n))
      return false;
  }
  return true;
}

export const golpesPorSegundo = (tipo = tipoGolpe()) =>
  fatorCadencia(tipo) / GOLPES[tipo].total;
export const danoBasico = (tipo = tipoGolpe()) =>
  ataque() *
  (1 + nivelArma() * 0.008) *
  (tipo === "arco" ? 1 + bonusArco() : 1);

function contatoBasico(h, tipo) {
  const raio = alcanceGolpe(tipo);
  const dano = danoBasico(tipo);
  const alvos = runtime.ms.filter((m) => {
    const dx = m.x - h.x,
      dy = m.y - h.y,
      d = Math.hypot(dx, dy);
    return (
      m.vida > 0 &&
      m.nasce <= 0 &&
      d < raio * (tipo === "arco" || tipo === "cajado" ? 1 : m.esc) &&
      (d < 18 || dx * Math.cos(h.ang) + dy * Math.sin(h.ang) > 0) &&
      pisoAte(h, m)
    );
  });
  if (tipo === "arco" || tipo === "cajado") {
    const m = alvos.sort(
      (a, b) =>
        Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y),
    )[0];
    const alvo = m ?? {
      x: h.x + Math.cos(h.ang) * raio,
      y: h.y + Math.sin(h.ang) * raio,
    };
    lancar(
      GOLPES[tipo].efeito,
      maoCombate(h),
      { x: alvo.x, y: alvo.y - 7 },
      tipo === "arco" ? 490 : 310,
      (p) => {
        efeitoCombate(
          tipo === "arco" ? "estocada" : "arcano",
          p.x,
          p.y,
          18,
          p.ang,
          0.25,
        );
        if (
          !m ||
          !runtime.ms.includes(m) ||
          m.vida <= 0 ||
          Math.hypot(m.x - p.x, m.y - 7 - p.y) > 24 * m.esc
        )
          return;
        somVFX(GOLPES[tipo].efeito, tipo === "arco" ? 382 : 510, "impacto");
        ferir(m, dano);
        if (!runtime.treino) registrarUsoArma();
      },
    );
    return;
  }
  const defesaAtiva = tipo === "desarmado" && usa("escudo");
  const ang = h.ang;
  efeitoCombate(
    defesaAtiva ? "impacto" : GOLPES[tipo].efeito,
    h.x + Math.cos(ang) * 10,
    h.y - 7 + Math.sin(ang) * 10,
    raio,
    ang,
    0.3,
  );
  for (const m of alvos) {
    ferir(m, dano);
    if (!m.chefe) {
      const dx = m.x - h.x,
        dy = m.y - h.y,
        d = Math.hypot(dx, dy) || 1;
      moverNoPiso(
        m,
        (dx / d) * (tipo === "machado" || tipo === "maça" ? 17 : 12),
        (dy / d) * (tipo === "machado" || tipo === "maça" ? 17 : 12),
      );
    }
  }
  if (alvos.length && !runtime.treino) registrarUsoArma();
}

function atacar() {
  if (!runtime.ativo || runtime.h.golpe > 0) return;
  const h = runtime.h,
    tipo = tipoGolpe();
  const { total, impacto, ...pose } = GOLPES[tipo];
  const ritmo = fatorCadencia(tipo);
  animarCombate(
    h,
    { ...pose, total: total / ritmo, impacto: impacto / ritmo },
    () => contatoBasico(h, tipo),
    { classe: s.classe, arma: desenhoItem(usa("arma")), refinoArma: Boolean(pilotoDoDesenho(desenhoItem(usa("arma")))) },
  );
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
  recuperarEnergia(dt);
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
  runtime.furia -= dt;
  runtime.tremor -= dt;
  if (runtime.auto && runtime.ativo && !dx && !dy) [dx, dy] = piloto();
  if (runtime.viagem?.raizes > 0) runtime.viagem.raizes -= dt;
  const l = Math.hypot(dx, dy);
  if (l && runtime.h.golpe <= 0) {
    const distancia =
      veloc() *
      (runtime.teclas.shift || runtime.correr ? 1.8 : 1) *
      (runtime.viagem?.raizes > 0 ? 0.55 : 1) *
      dt;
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
  avancarArte(runtime.h, dt);
  avancarMovimento(runtime.h);
  if (runtime.treino) {
    avancarTreino(dt);
    return;
  }
  atualizarOcorrencia(dt);
  atualizarInimigos(dt);
  atualizarChefes(dt);
  passoArmadilhas(dt);
  if (runtime.h.vida <= 0 && poder(4) && !runtime.h.usou) {
    runtime.h.usou = 1;
    runtime.h.vida = vidaMax() * 0.5;
    runtime.barreira = 3;
    runtime.faixa = { txt: "Segunda chance!", t: 2 };
    faiscas(runtime.h.x, runtime.h.y, "#fff2a8", 60, 180);
  }
  if (runtime.h.vida <= 0) return runtime.viagem ? encerrarMar("derrota") : fim("Você caiu na fenda.", "cidade", "derrota");
  const derrotados = runtime.ms.filter((m) => m.vida <= 0);
  const nivelAnterior = s.lv;
  const rankAnterior = meuRank();
  for (const m of derrotados) {
    observarEssencia(m);
    if (s.cfg.part) runtime.efeitos.push({ queda: { ...m, golpe: 0, anda: 0, nasce: 0, dor: 0 }, t: .56 });
    if (s.fendaRubra) {
      if (m.rubro) runtime.guardiaoDerrotado = true;
      continue;
    }
    registrarContencao(m);
    if (runtime.defesaRuptura || runtime.viagem) continue;
    if (runtime.exploracao) {
      derrotaExpedicao(m);
      continue;
    }
    if (m.chefe && !m.subchefe) runtime.guardiaoDerrotado = true;
    observarDerrota(m, fenda, meuRank(), m.nome ?? TEMAS[fenda][1]);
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
  if (runtime.viagem) avancarMar();
  else if (runtime.defesaRuptura) {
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
