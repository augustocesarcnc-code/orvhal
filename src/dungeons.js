import { ativarAmbiente, prepararBau } from "./ambientes.js";
import { transicaoPortal } from "./portais.js";
import { criptaSalas } from "./roteiro.js";
import { checarRank } from "./progression.js";
import { dia } from "./quests.js";
import { s, salvar } from "./save.js";
import { vidaMax, novo } from "./player.js";
import { runtime } from "./runtime.js";
import { menu } from "./interface.js";
import { aliados, chat } from "./party.js";
import { pintaFenda } from "./maps.js";
export function criatura(x, y, vida, dano, chefe = false, tema = null) {
  return {
    x,
    y,
    vida,
    max: vida,
    dano,
    chefe,
    tema,
    dir: 2,
    anda: 0,
    golpe: 0,
    acertou: true,
    esc: chefe ? 1.8 : 1,
    espera: 1,
    dor: 0,
    nasce: 0.8,
  };
}
function chamar() {
  runtime.onda++;
  const chefe = runtime.onda === 4;
  const fator = MULT[fenda];
  const sala = runtime.criptaNova ? criptaSalas[runtime.onda - 1] : null;
  runtime.ms = Array.from({ length: chefe ? 1 : runtime.onda + 4 }, (_, i) => {
    const x = sala
      ? sala.x + (chefe ? 0 : ((i % 4) - 1.5) * 27)
      : chefe
        ? 600
        : 260 + Math.random() * 680;
    const y = sala
      ? sala.y -
        (chefe
          ? 3
          : runtime.onda === 1
            ? 32 + Math.floor(i / 4) * 24
            : 2 + Math.floor(i / 4) * 20)
      : chefe
        ? 220
        : 180 + Math.random() * 130;
    return criatura(
      x,
      y,
      (chefe ? 300 : 26) * fator,
      (chefe ? 16 : 5) * fator,
      chefe,
    );
  });
}

const RK = ["E", "D", "C", "B", "A", "S", "SS", "SSS", "X", "Z"],
  MULT = [1, 1.7, 2.6, 3.8, 5.5, 8, 12, 17, 24, 34],
  TEMAS = [
    ["Cripta", "Rei Ossário", "caveira", "esq"],
    ["Pântano podre", "O Afogado", "zombie", "#8fbf7a"],
    ["Toca goblin", "Chefe Rikk", "goblin", "#9ccf5a"],
    ["Forte orc", "Gorum", "orc", "#6f9f5f"],
    ["Floresta uivante", "Alfa Cinzento", "wolf", "#b0a8a0"],
    ["Labirinto", "Astério", "minotaur", "#b07a5a"],
    ["Geleira", "Troll de gelo", "troll", "#9fd8ff"],
    ["Castelo rubro", "Conde Varn", "vampire", "#e0c0d8"],
    ["Forja infernal", "Senhor das brasas", "minotaur", "#ff6a4a"],
    ["Vazio", "O Primordial", "vampire", "#9a6bff"],
  ];

let fenda = 0;

async function entrar(r) {
  if (runtime.carregando) return;
  runtime.carregando = true;
  try {
    if (r === 0) await Promise.all([ativarAmbiente("cripta"), prepararBau()]);
  } catch {
    runtime.faixa = {
      txt: "Não foi possível carregar a Cripta. Tente novamente.",
      t: 3,
    };
    return;
  } finally {
    runtime.carregando = false;
  }
  fenda = r;
  novo();
  runtime.teclas = {};
  runtime.alvo = null;
  runtime.onda = 0;
  runtime.criptaNova = r === 0;
  runtime.exploracao = null;
  runtime.saidaCripta = false;
  runtime.bauCripta = false;
  if (runtime.criptaNova) runtime.h.y = 733;
  runtime.ms = [];
  runtime.ativo = true;
  runtime.local = "cripta";
  runtime.aba = "";
  runtime.aviso = "";
  runtime.rec = [0, 0, 0, 0, 0, 0, 0, 0];
  runtime.meteoros = [];
  runtime.barreira = 0;
  runtime.furia = 0;
  runtime.efeitos = [];
  runtime.tremor = 0;
  runtime.faixa = { txt: `Fenda aberta · ${TEMAS[r][0]}`, t: 2.6 };
  runtime.drops = [];
  if (!runtime.criptaNova) pintaFenda(r);
  aliados.forEach((a, i) => {
    a.x = runtime.h.x + (i ? -50 : 50);
    a.y = runtime.h.y + 30;
  });
  chat("sis", "Sistema", `Você entrou: ${TEMAS[r][0]} ${RK[r]}.`);
  if (!runtime.criptaNova) chamar();
  transicaoPortal(true);
  menu();
}

function fim(t) {
  chat("sis", "Sistema", t);
  runtime.ativo = false;
  runtime.local = "cidade";
  runtime.criptaNova = false;
  runtime.exploracao = null;
  runtime.aba = "";
  void ativarAmbiente("cidade").catch(console.error);
  transicaoPortal(false);
  runtime.ms = [];
  runtime.aviso = t;
  runtime.faixa = { txt: t, t: 3 };
  runtime.teclas = {};
  runtime.alvo = null;
  novo();
  salvar();
  menu();
}

export function concluirFenda() {
  dia().fendas++;
  s.tot.f++;
  s.tot.por[fenda] = (s.tot.por[fenda] || 0) + 1;
  checarRank();
  fim("Fenda fechada! O que caiu está no inventário.");
}

function pocao() {
  if (runtime.ativo && s.pocoes && runtime.h.vida < vidaMax()) {
    s.pocoes--;
    runtime.h.vida = Math.min(vidaMax(), runtime.h.vida + 60);
    salvar();
    menu();
  }
}
export { chamar, RK, MULT, TEMAS, fenda, entrar, fim, pocao };
