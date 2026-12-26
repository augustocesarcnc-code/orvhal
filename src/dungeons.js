import { s, salvar } from "./save.js";
import { vidaMax, novo } from "./player.js";
import { runtime } from "./runtime.js";
import { menu } from "./interface.js";
import { aliados, chat } from "./party.js";
import { pintaFenda } from "./maps.js";
function chamar() {
  runtime.onda++;
  const chefe = runtime.onda === 4,
    f = MULT[fenda];
  runtime.ms = Array.from({ length: chefe ? 1 : runtime.onda + 4 }, () => {
    const v = (chefe ? 300 : 26) * f;
    return {
      x: chefe ? 600 : 260 + Math.random() * 680,
      y: chefe ? 220 : 180 + Math.random() * 130,
      dir: 2,
      anda: 0,
      golpe: 0,
      acertou: true,
      vida: v,
      max: v,
      dano: (chefe ? 16 : 5) * f,
      esc: chefe ? 1.8 : 1,
      chefe,
      espera: 1,
      dor: 0,
      nasce: 0.8,
    };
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

function entrar(r) {
  fenda = r;
  novo();
  runtime.teclas = {};
  runtime.alvo = null;
  runtime.onda = 0;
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
  pintaFenda(r);
  aliados.forEach((a, i) => {
    a.x = runtime.h.x + (i ? -50 : 50);
    a.y = runtime.h.y + 30;
  });
  chat("sis", "Sistema", `Você entrou: ${TEMAS[r][0]} ${RK[r]}.`);
  chamar();
  menu();
}

function fim(t) {
  chat("sis", "Sistema", t);
  runtime.ativo = false;
  runtime.local = "cidade";
  runtime.ms = [];
  runtime.aviso = t;
  runtime.faixa = { txt: t, t: 3 };
  runtime.teclas = {};
  runtime.alvo = null;
  novo();
  salvar();
  menu();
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
