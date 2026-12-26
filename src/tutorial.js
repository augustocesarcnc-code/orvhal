// Tutorial do iniciante: cada passo avança quando o jogador o executa.
import { s, salvar } from "./save.js";
import { runtime } from "./runtime.js";

const PASSOS = [
  ["Ande com WASD, as setas ou arrastando o dedo. Segure Shift para correr.", () => runtime.h.anda > 0.6],
  ["Abra a Mochila no menu (tecla M) para ver seus itens.", () => runtime.aba === "inv"],
  ["Feche a janela e abra Fendas.", () => runtime.aba === "portal"],
  ["Entre na Fenda E, a Cripta.", () => runtime.ativo],
  ["Ataque com 1 ou Espaço. Passe por cima do que cair para pegar.", () => runtime.ativo && runtime.h.golpe > 0],
];

let caixa, texto;
export function atualizarTutorial() {
  if (!s.criado) return;
  s.tutorial ??= s.lv > 1 ? PASSOS.length : 0;
  if (s.tutorial >= PASSOS.length) return caixa?.remove();
  if (!caixa) {
    caixa = document.createElement("aside");
    caixa.id = "tutorial";
    caixa.setAttribute("role", "status");
    texto = document.createElement("span");
    const pular = document.createElement("button");
    pular.type = "button";
    pular.textContent = "Pular";
    pular.addEventListener("click", () => {
      s.tutorial = PASSOS.length;
      salvar();
      atualizarTutorial();
    });
    caixa.append(texto, pular);
    document.getElementById("jogo").append(caixa);
  }
  if (PASSOS[s.tutorial][1]()) {
    s.tutorial++;
    salvar();
    return atualizarTutorial();
  }
  const frase = `Tutorial ${s.tutorial + 1}/${PASSOS.length}: ${PASSOS[s.tutorial][0]}`;
  if (texto.textContent !== frase) texto.textContent = frase;
}
