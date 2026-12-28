import { $, ctx } from "./canvas.js";
import { spritesProntos } from "./assets.js";
import { boneco } from "./animation.js";
import { PECAS } from "./arsenal.js";
import { COLECOES } from "./arsenal-expansao.js";
import { CLASSES } from "./catalogs.js";
import { RK } from "./dungeons.js";
import { camadasCom, icone } from "./equipment.js";
import { RARIDADES } from "./items.js";

await spritesProntos;
ctx.imageSmoothingEnabled = false;
function elemento(tag, pai, texto, classe) {
  const no = document.createElement(tag);
  if (texto) no.textContent = texto;
  if (classe) no.className = classe;
  pai.append(no);
  return no;
}
for (const [classe, colecoes] of Object.entries(COLECOES)) {
  elemento("a", $("classes"), CLASSES[classe][0]).href = "#" + classe;
  const secao = elemento("section", $("colecoes"));
  secao.id = classe;
  elemento("h2", secao, CLASSES[classe][0]);
  const grade = elemento("div", secao, "", "grade");
  for (const kit of colecoes) {
    const [raridade, cor] = RARIDADES[kit.t];
    const card = elemento("article", grade, "", "peca");
    card.style.setProperty("--raridade", cor);
    const figura = elemento("div", card, "", "figura");
    const tela = elemento("canvas", figura);
    tela.width = tela.height = 144;
    tela.setAttribute("aria-label", kit.nome + " vestido");
    tela.setAttribute("role", "img");
    const itens = Object.fromEntries(kit.modelos.map((modelo) => {
      const p = PECAS[modelo];
      return [p.slot, { ...p, modelo, armaTipo: p.tipo }];
    }));
    const camadas = camadasCom((k) => itens[k], "cabelo", "");
    ctx.clearRect(0, 0, 144, 144);
    boneco({ x: 73, y: 114, ang: Math.PI/2, esc: 2.12 }, camadas);
    tela.getContext("2d").drawImage(ctx.canvas, 0, 0);
    const arma = icone(itens.arma);
    arma.removeAttribute("style");
    arma.className = "arma";
    arma.setAttribute("role", "img");
    arma.setAttribute("aria-label", kit.arma);
    figura.append(arma);
    const ficha = elemento("div", card, "", "ficha");
    elemento("span", ficha, raridade, "raridade");
    elemento("h3", ficha, kit.nome);
    elemento("p", ficha, kit.arma);
    elemento("p", ficha, PECAS[kit.modelos.at(-1)].origem);
    elemento("p", ficha, `Nível ${kit.nivel} · Rank ${RK[kit.rank]}`);
    elemento("a", ficha, "Inspecionar conjunto").href =
      "./estudio.html?" + new URLSearchParams({ classe, colecao: kit.id });
  }
}
$("colecoes").setAttribute("aria-busy", "false");
