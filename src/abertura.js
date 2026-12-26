// Tela inicial e seleção de personagem. O login entra com as contas da 0.3.3A.
import { TOTAL, chaveDoSlot, escolherSlot } from "./slots.js";
import { CLASSES } from "./catalogs.js";

const tela = document.querySelector("#abertura");
const jogo = document.querySelector("#orvhal");
const arte = tela.querySelector(".arte");
const menu = tela.querySelector(".menu");
const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;

jogo.inert = true;
if (!reduzido)
  tela.addEventListener("pointermove", (e) => {
    arte.style.setProperty("--x", `${(0.5 - e.clientX / innerWidth) * 18}px`);
    arte.style.setProperty("--y", `${(0.5 - e.clientY / innerHeight) * 10}px`);
  });

function criar(tag, texto, pai) {
  const e = document.createElement(tag);
  e.textContent = texto;
  pai.append(e);
  return e;
}

function ler(n) {
  try {
    const bruto = localStorage.getItem(chaveDoSlot(n));
    return bruto ? { dados: JSON.parse(bruto) } : {};
  } catch {
    return { erro: true };
  }
}

function selecao() {
  menu.querySelector("[data-entrar]")?.remove();
  menu.querySelector(".personagens")?.remove();
  const lista = criar("div", "", menu);
  lista.className = "personagens";
  criar("small", "Personagens salvos neste dispositivo", lista);
  for (let n = 0; n < TOTAL; n++) {
    const { dados, erro } = ler(n);
    const linha = criar("div", "", lista);
    const rank = ["E", "D", "C", "B", "A", "S", "SS"][dados?.visto] || "E";
    const classe = CLASSES[dados?.classe]?.[0] || "Sem classe";
    const texto = erro
      ? "Registro ilegível (preservado)"
      : dados
        ? `${dados.nome || "Caçador"} · Nv ${dados.lv || 1} · Rank ${rank} · ${classe}`
        : "Criar novo caçador";
    criar("button", texto, linha).addEventListener("click", () => entrar(n));
    if (!dados) continue;
    const apagar = criar("button", "Excluir", linha);
    apagar.className = "excluir";
    apagar.addEventListener("click", () => {
      if (!apagar.dataset.certeza) {
        apagar.dataset.certeza = "1";
        apagar.textContent = "Confirmar exclusão";
        return;
      }
      try {
        localStorage.removeItem(chaveDoSlot(n));
      } catch {
        return;
      }
      selecao();
    });
  }
  lista.querySelector("button").focus();
}

async function entrar(n) {
  if (!escolherSlot(n) && n) {
    criar("p", "Este navegador não permite salvar outro personagem.", menu);
    return;
  }
  menu.inert = true;
  // O jogo só carrega depois da escolha, já com o salvamento certo.
  await import("./core.js");
  jogo.inert = false;
  menu.dispatchEvent(new Event("orvhal-jogar"));
  document.querySelector("#conta")?.remove();
  tela.classList.add("saindo");
  setTimeout(() => tela.remove(), reduzido ? 0 : 700);
}

const iniciar = menu.querySelector("button");
iniciar.dataset.entrar = "";
iniciar.addEventListener("click", selecao);
import { instalarConta } from "./conta.js";
instalarConta(menu);
