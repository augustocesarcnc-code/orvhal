import { modoOficial, açãoOficial } from "./aventura-oficial.js";
import { PECAS_VEYR } from "./colecao-veyr.js";
import { PECAS } from "./arsenal.js";
import { runtime } from "./runtime.js";
import { s } from "./save.js";
import { SLOTS, ARMAS, CLASSES } from "./catalogs.js";
import { el, bt } from "./dom.js";
import { menu, feito } from "./interface.js";
import { icone, usa } from "./equipment.js";
import { ganhar, nome, raridade, val } from "./items.js";
import { MATERIAIS, alterarMaterial, quantidade, iconeMaterial } from "./materiais.js";

const CATEGORIAS = [
  { id: "armas", titulo: "Armeiro", slots: ["arma", "escudo"] },
  {
    id: "armaduras",
    titulo: "Armaduras",
    slots: [
      "elmo",
      "peito",
      "botas",
      "pernas",
      "capa",
      "luvas",
      "cinto",
      "anel",
      "amuleto",
      "brinco",
    ],
  },
  { id: "veyr", titulo: "Coleção de Veyr" },
  { id: "alquimia", titulo: "Alquimista" },
  { id: "materiais", titulo: "Materiais" },
];
const PRODUTOS = [
  ...Object.entries(PECAS)
    .filter(([, p]) => p.preco)
    .map(([modelo, p]) => ({
      id: modelo,
      modelo,
      cat: Object.hasOwn(PECAS_VEYR, modelo) ? "veyr" : ["arma", "escudo"].includes(p.slot) ? "armas" : "armaduras",
      slot: p.slot,
      t: p.t,
      armaTipo: p.tipo,
      preco: p.preco,
      estoque: 2,
      nivel: p.nivel ?? 1,
      classes: p.nivel || Object.hasOwn(PECAS_VEYR, modelo) ? p.classes : null,
      descricao: p.historia,
      local: p.local ?? (modelo.endsWith("-kaelthor") ? "kaelthor" : modelo.endsWith("-aetheris") ? "aetheris" : modelo.endsWith("-valdrak") ? "valdrak" : null),
    })),
  ...CATEGORIAS.flatMap((c) =>
    (c.slots ?? []).flatMap((slot) =>
      [0, 1].map((t) => ({
        id: slot + t,
        cat: c.id,
        slot,
        t,
        preco: t ? 150 : 40,
        estoque: t ? 2 : 4,
        nivel: t ? 3 : 1,
      })),
    ),
  ),
  ...Object.entries(ARMAS).map(([armaTipo, a]) => ({
    id: armaTipo,
    cat: "armas",
    slot: "arma",
    armaTipo,
    t: 1,
    preco: 135,
    estoque: 2,
    nivel: 3,
    descricao: a.detalhe,
  })),
  {
    id: "pocao",
    cat: "alquimia",
    titulo: "Poção de cura",
    preco: 20,
    estoque: 12,
    nivel: 1,
  },
  { id: "retorno", cat: "alquimia", titulo: MATERIAIS.retorno, preco: 55, estoque: 3, nivel: 6 },
  ...[
    "fragmento",
    "mana",
    "essencia",
    "rubi",
    "safira",
    "esmeralda",
    "topazio",
  ].map((id, i) => ({
    id,
    cat: "materiais",
    titulo: MATERIAIS[id],
    preco: [12, 32, 58, 38, 38, 38, 38][i],
    estoque: i < 3 ? 6 : 3,
    nivel: 1,
  })),
];
let categoria = "armas",
  selecao = null,
  pesquisa = "",
  soDisponivel = false,
  confirmacao = null;
const vendavel = (i) => !i.protegido && s.eq[i.slot] !== i.id;
const titulo = (p) => p.titulo ?? nome(p);
const valorVenda = (i) => modoOficial() ? 25+i.tier*12+i.up*3 : 15 * (i.t + 1) + 2 * (i.up || 0);
const dia = () => new Date().toLocaleDateString("sv-SE");

function estoque(p) {
  if (modoOficial()) return p.estoque;
  return (
    p.estoque - (s.comercio?.dia === dia() ? (s.comercio.itens[p.id] ?? 0) : 0)
  );
}
const vendidaAqui = (p) => !p.local || p.local === runtime.local;
function podeComprar(p) {
  return vendidaAqui(p) && (p.cat !== "veyr" || p.classes.includes(s.classe)) && s.cristaisMana >= p.preco && s.lv >= p.nivel && estoque(p) > 0;
}
function negociar() {
  if (modoOficial()) {
    const vender = selecao.tipo === "venda";
    void açãoOficial(vender ? "sell" : "purchase",vender ? {item:selecao.id} : {product:selecao.id},()=>{
      selecao = confirmacao = null;
    });
    return;
  }
  if (selecao.tipo === "venda") {
    const i = s.bag.find((i) => i.id === selecao.id);
    if (!i || !vendavel(i)) return;
    s.bag = s.bag.filter((x) => x !== i);
    s.cristaisMana += valorVenda(i);
  } else {
    const p = PRODUTOS.find((p) => p.id === selecao.id);
    if (!p || !podeComprar(p)) return;
    if (s.comercio?.dia !== dia()) s.comercio = { dia: dia(), itens: {} };
    s.comercio.itens[p.id] = (s.comercio.itens[p.id] ?? 0) + 1;
    s.cristaisMana -= p.preco;
    if (p.slot) ganhar(p.slot, p.t, p.armaTipo, p.modelo);
    else if (p.id === "pocao") s.pocoes++;
    else alterarMaterial(p.id, 1);
  }
  confirmacao = null;
  feito();
}

function imagem(p, pai) {
  if (p.slot) pai.append(icone(p));
  else if (p.id === "pocao" || Object.hasOwn(MATERIAIS, p.id)) pai.append(iconeMaterial(p.id));
  else {
    const i = el(
      "span",
      p.id === "pocao" ? "✚" : p.id === "fragmento" ? "⬙" : "◆",
      pai,
    );
    i.className = "insignia-produto";
    i.setAttribute("aria-hidden", "true");
  }
}
export function telaLoja(d) {
  d.classList.add("mercado");
  if (runtime.categoriaLoja) {
    categoria = runtime.categoriaLoja;
    runtime.categoriaLoja = null;
    selecao = null;
    confirmacao = null;
  }
  const oficial = modoOficial();
  const guiasOficiais = ["veyr","alquimia","materiais","venda"];
  if (oficial && !guiasOficiais.includes(categoria)) categoria = "veyr";
  const guias = el("nav", "", d);
  guias.className = "trilhas-tabs";
  for (const c of [...CATEGORIAS, { id: "venda", titulo: "Venda" }]) {
    if (oficial && !guiasOficiais.includes(c.id)) continue;
    const b = bt(
      c.titulo,
      () => {
        categoria = c.id;
        selecao = null;
        pesquisa = "";
        confirmacao = null;
        menu();
      },
      guias,
    );
    if (categoria === c.id) b.classList.add("on");
  }
  const filtros = el("div", "", d);
  filtros.className = "filtros";
  const busca = el("input", "", filtros);
  busca.type = "search";
  busca.placeholder = "Buscar no catálogo";
  busca.setAttribute("aria-label", busca.placeholder);
  busca.value = pesquisa;
  const filtro = bt(
    "",
    () => {
      soDisponivel = !soDisponivel;
      pintarGrade();
    },
    filtros,
  );
  el("strong", s.cristaisMana + " Cristais de Mana", filtros);
  if (categoria === "venda" && !runtime.ativo) {
    const recompra = el("div", "", d);
    recompra.className = "filtros";
    for (const [chave, preco] of [["fragmento", 4], ["mana", 10], ["essencia", 22]]) {
      bt(`Vender 1 ${MATERIAIS[chave]} · ${oficial && chave === "essencia" ? 19 : preco} Cristais`, () => {
        if (oficial) {
          void açãoOficial("sellMaterial",{material:chave});
          return;
        }
        if (!alterarMaterial(chave, -1)) return;
        s.cristaisMana += preco;
        feito();
      }, recompra, quantidade(chave) === 0);
    }
  }
  const corpo = el("div", "", d);
  corpo.className = "balcao";
  const grade = el("div", "", corpo);
  grade.className = "itens";
  const ficha = el("section", "", corpo);
  ficha.className = "atlas-info";
  function pintarGrade() {
    grade.replaceChildren();
    filtro.textContent = soDisponivel
      ? "Somente disponíveis"
      : "Todo o catálogo";
    const vender = categoria === "venda";
    const lista = vender ? s.bag : PRODUTOS.filter((p) => p.cat === categoria && (!oficial || p.id !== "retorno") && vendidaAqui(p) && (!p.classes || p.classes.includes(s.classe)));
    for (const item of lista) {
      const disponivel = vender ? vendavel(item) : podeComprar(item);
      if (
        (soDisponivel && !disponivel) ||
        !titulo(item)
          .toLocaleLowerCase("pt-BR")
          .includes(pesquisa.trim().toLocaleLowerCase("pt-BR"))
      )
        continue;
      const card = bt(
        "",
        () => {
          selecao = { id: item.id, tipo: vender ? "venda" : "compra" };
          confirmacao = null;
          pintarFicha();
        },
        grade,
      );
      imagem(item, card);
      el("strong", titulo(item), card);
      el("small", (vender ? valorVenda(item) : item.preco) + " Cristais de Mana", card);
      el(
        "small",
        vender
          ? disponivel
            ? "Disponível para venda"
            : "Protegido ou equipado"
          : (oficial ? "Estoque permanente" : `${estoque(item)} disponíveis`),
        card,
      );
    }
    if (!grade.children.length) el("p", "Nenhuma peça encontrada.", grade);
  }
  function pintarFicha() {
    ficha.replaceChildren();
    const vender = selecao?.tipo === "venda";
    const item = (vender ? s.bag : PRODUTOS).find((p) => p.id === selecao?.id);
    if (!item) {
      el("p", "Selecione um produto para examinar a peça.", ficha);
      return;
    }
    imagem(item, ficha);
    el("h3", titulo(item), ficha);
    if (item.slot) {
      el(
        "small",
        raridade(item)[0],
        ficha,
      );
      el("p", `+${val(item)} ${SLOTS[item.slot][1]}`, ficha);
      if (item.armaTipo || PECAS[item.modelo]?.classes) {
        el(
          "small",
          (PECAS[item.modelo]?.classes ?? ARMAS[item.armaTipo].classes)
            .map((c) => CLASSES[c][0])
            .join(" · "),
          ficha,
        );
        el(
          "p",
          item.descricao ??
            ARMAS[item.armaTipo]?.detalhe ??
            PECAS[item.modelo]?.historia,
          ficha,
        );
      }
      const atual = usa(item.slot);
      if (atual && atual !== item)
        el(
          "p",
          `${val(item) - val(atual) >= 0 ? "+" : ""}${val(item) - val(atual)} em relação à peça equipada`,
          ficha,
        );
    } else
      el(
        "p",
        item.id === "retorno"
          ? "Permite retornar a Veyr de uma Fenda comum pelo menu Esc. O selo rubro bloqueia o uso."
          : item.id === "pocao"
          ? "Restaura até 60 de vida numa incursão."
          : "Insumo utilizado na Forja de Veyr.",
        ficha,
      );
    if (!vender)
      el("p", `Requer nível ${item.nivel} · Estoque: ${estoque(item)}`, ficha);
    const etiqueta = vender
      ? `Vender por ${valorVenda(item)}`
      : `Comprar por ${item.preco}`;
    const acao = bt(
      etiqueta,
      () => {
        confirmacao = item.id;
        pintarFicha();
      },
      ficha,
      vender ? !vendavel(item) : !podeComprar(item),
    );
    acao.className = "primario";
    if (confirmacao === item.id) {
      acao.hidden = true;
      el(
        "p",
        `Confirmar ${vender ? "venda" : "compra"} de ${titulo(item)}?`,
        ficha,
      );
      bt(
        vender ? "Confirmar venda" : "Confirmar compra",
        negociar,
        ficha,
      ).className = "primario";
      bt(
        "Cancelar",
        () => {
          confirmacao = null;
          pintarFicha();
        },
        ficha,
      );
    }
  }
  busca.oninput = () => {
    pesquisa = busca.value;
    pintarGrade();
  };
  pintarGrade();
  pintarFicha();
}
