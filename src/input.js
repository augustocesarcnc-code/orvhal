import { ordemBarra } from "./barra.js";
import { guardarTreino } from "./treinamento.js";
import { acaoCripta } from "./roteiro.js";
import { acaoExpedicao } from "./expedicoes.js";
import { $ } from "./canvas.js";
import { s } from "./save.js";
import { runtime } from "./runtime.js";
import { abrir, menu } from "./interface.js";
import { pocao } from "./dungeons.js";
import { habilidade, suprema } from "./skills.js";
import { chatUI } from "./party.js";
import { atacar } from "./combat.js";
import { VW, VH, cam } from "./maps.js";
import { perto } from "./npcs.js";
function lidarTecla(e) {
  const k = e.key.toLowerCase();
  if (k === "escape" && s.criado && !e.repeat) {
    if (
      !runtime.aba &&
      e.target.closest("input, textarea, select, [contenteditable=true]")
    ) {
      e.target.blur();
      return;
    }
    e.preventDefault();
    abrir(runtime.aba || "menuJogo");
    return;
  }
  if (
    runtime.aba ||
    !s.criado ||
    e.target.closest("input, textarea, select, [contenteditable=true]")
  )
    return;
  if (e.repeat && ["0", "b", "m"].includes(k)) return;
  runtime.teclas[k] = true;
  if (k.startsWith("arrow") || (k === " " && runtime.ativo)) e.preventDefault();
  if (k === "enter" && e.target.tagName !== "BUTTON") {
    e.preventDefault();
    runtime.fechado = false;
    chatUI();
    $("chat").querySelector("input").focus();
    return;
  }
  if (runtime.treino && k === "h") guardarTreino();
  if (runtime.treino && k === "u") {
    abrir("treino");
    return;
  }
  if (k === "e" && runtime.ativo) {
    const acao = acaoCripta() ?? acaoExpedicao();
    if (acao) {
      if (!e.repeat) acao.executar();
      return;
    }
    suprema();
  }
  const num = "1234567890".indexOf(e.code.startsWith("Digit") ? e.code[5] : k);
  if (num === 0) atacar();
  else if (num > 0 && num < 8) habilidade(ordemBarra()[num - 1]);
  else if (num === 8) pocao();
  else if (num === 9) {
    runtime.auto = !runtime.auto;
    menu();
  }
  if (k === "r") habilidade(4);
  if (k === "t") habilidade(5);
  if (k === "g") habilidade(6);
  if (k === "m") abrir("inv");
  if (k === "v") habilidade(2);
  if (k === "f") habilidade(3);
  if (k === " ") atacar();
  if (k === "b") {
    runtime.auto = !runtime.auto;
    menu();
  }
  if (k === "z") habilidade(0);
  if (k === "x") habilidade(1);
  if (k === "q") pocao();
  if (!runtime.ativo) {
    const p =
      { i: "inv", c: "status", j: "quests" }[k] || (k === "e" && perto()?.p);
    if (p) {
      if (p === "loja" && k === "e") runtime.categoriaLoja = perto()?.categoria;
      abrir(p);
    }
  }
}

function limparEntrada() {
  runtime.teclas = {};
  runtime.alvo = null;
}

const c = $("c"),
  pos = (e) => {
    const b = c.getBoundingClientRect();
    const C = cam();
    return {
      x: ((e.clientX - b.left) * VW) / (b.width * C.zoom) + C.x,
      y: ((e.clientY - b.top) * VH) / (b.height * C.zoom) + C.y,
    };
  };

window.addEventListener("keydown", lidarTecla);
window.addEventListener(
  "keyup",
  (e) => delete runtime.teclas[e.key.toLowerCase()],
);
window.addEventListener("blur", limparEntrada);
document.addEventListener("focusin", (e) => {
  if (e.target.closest("input, textarea, select, [contenteditable=true]"))
    limparEntrada();
});

c.onpointerdown = (e) => {
  if (!s.criado || runtime.aba || !e.isPrimary || e.button !== 0) return;
  c.setPointerCapture(e.pointerId);
  runtime.alvo = pos(e);
};

c.onpointermove = (e) => {
  if (e.isPrimary && runtime.alvo) runtime.alvo = pos(e);
};

c.onpointerup =
  c.onpointercancel =
  c.onlostpointercapture =
    (event) => {
      if (event.isPrimary) runtime.alvo = null;
    };
