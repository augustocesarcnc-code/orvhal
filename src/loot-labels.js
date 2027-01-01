import { $ } from "./canvas.js";
import { cam, VW, VH } from "./maps.js";
import { s } from "./save.js";
import { runtime } from "./runtime.js";
import { alcancavel, descricaoDrop, recolherDrop } from "./economy.js";

const botoes = new Map();
const visível = d => d.oficial || alcancavel(d);
const camada = document.createElement("div");
camada.className = "rotulos-saque";
$("jogo").append(camada);

export function tratarTabSaque(e) {
  if (
    !s.criado ||
    !runtime.ativo ||
    runtime.aba ||
    e.shiftKey ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    e.target.closest("button, a, input, select, textarea, [contenteditable]")
  )
    return false;
  if (!runtime.lootVisivel && !runtime.drops.some(visível)) return false;
  e.preventDefault();
  if (!e.repeat)
    runtime.lootVisivel =
      s.cfg.lootTab === "alternar" ? !runtime.lootVisivel : true;
  return true;
}

export function atualizarRotulos() {
  const ativos = new Set();
  if (runtime.ativo && !runtime.aba && !s.cfg.hudOculto && runtime.lootVisivel) {
    const C = cam();
    const largura = camada.clientWidth;
    const altura = camada.clientHeight;
    const caixas = [];
    for (const d of runtime.drops.filter(visível).slice(0, 16)) {
      const x = ((d.x - C.x) * C.zoom * largura) / VW;
      const y = ((d.y - C.y) * C.zoom * altura) / VH;
      if (x < 0 || x > largura || y < 0 || y > altura) continue;
      let botao = botoes.get(d);
      if (!botao) {
        const [nome, cor, quantidade] = descricaoDrop(d);
        botao = document.createElement("button");
        botao.type = "button";
        botao.textContent = nome + " ×" + quantidade;
        botao.style.setProperty("--saque", cor);
        if (d.oficial) botao.textContent += " · recebido";
        else botao.onclick = () => recolherDrop(d);
        botoes.set(d, botao);
        camada.append(botao);
      }
      botao.hidden = false;
      const w = botao.offsetWidth;
      const esquerda = Math.max(4, Math.min(largura - w - 4, x - w / 2));
      const ancora = Math.max(4, y - 38);
      const topo = [0, -29, 29, -58, 58, -87, 87, -116, 116]
        .map((delta) => ancora + delta)
        .find(
          (pos) =>
            pos >= 4 &&
            pos <= altura - 28 &&
            caixas.every(
              ([a, b, c]) =>
                esquerda >= b + 3 ||
                esquerda + w <= a - 3 ||
                Math.abs(pos - c) >= 29,
            ),
        );
      if (topo === undefined) {
        botao.hidden = true;
      } else {
        botao.hidden = false;
        botao.style.transform = `translate(${esquerda}px, ${topo}px)`;
        caixas.push([esquerda, esquerda + w, topo]);
      }
      ativos.add(d);
    }
  }
  for (const [drop, botao] of botoes) {
    if (ativos.has(drop)) continue;
    botao.remove();
    botoes.delete(drop);
  }
}
