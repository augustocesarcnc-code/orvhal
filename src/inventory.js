import { val, nome } from "./items.js";
import { s } from "./save.js";
import { SLOTS, usa, icone, camadas } from "./equipment.js";
import { feito, menu } from "./interface.js";
import { el, bt } from "./dom.js";
import { runtime } from "./runtime.js";
import { somInterface } from "./audio.js";
import { tinta } from "./assets.js";
import { GEMAS } from "./progression.js";
const RARO = ["#8a93a8", "#5fd08a", "#ffc93c", "#b47cff", "#6fe8ff"];

function abaJoias(d) {
  el(
    "p",
    "Joias: " +
      Object.keys(GEMAS)
        .map((k) => `${GEMAS[k][0]} ${s.gemas[k]}`)
        .join(" · "),
    d,
  );
  el("small", "Cada item aceita 2 joias. Os chefes deixam joias.", d);
  for (const i of s.bag.filter((x) => s.eq[x.slot] === x.id)) {
    const l = el("div", "", d);
    el(
      "span",
      `${nome(i)} [${(i.g || []).map((g) => GEMAS[g][0]).join(", ") || "vazio"}] `,
      l,
    );
    if ((i.g || []).length < 2)
      for (const k in GEMAS)
        if (s.gemas[k])
          bt(
            "+ " + GEMAS[k][0],
            () => {
              s.gemas[k]--;
              i.g = [...(i.g || []), k];
              feito();
            },
            l,
          ).style.color = GEMAS[k][2];
  }
}
function retrato(d) {
  const c = el("canvas", "", d);
  c.width = c.height = 64;
  c.className = "retrato";
  const x = c.getContext("2d");
  for (const n of camadas()) {
    const g = tinta(n + "_walk");
    if (g && g.width) {
      const q = g.height / 4;
      x.drawImage(g, 0, q * 2, q, q, (64 - q) / 2, (64 - q) / 2, q, q);
    }
  }
}

let busca = "";
let ordenar = false;

function mochila(d) {
  d.classList.add("inventario");
  const vitrine = el("section", "", d);
  vitrine.className = "vitrine equipada";
  el("h3", "Equipamento", vitrine);
  retrato(vitrine);
  const slots = el("div", "", vitrine);
  slots.className = "equip-slots";
  for (const [k, [rotulo]] of Object.entries(SLOTS)) {
    const item = usa(k);
    const e = bt(
      "",
      () => {
        runtime.sel = item;
        menu();
      },
      slots,
      !item,
    );
    if (item) e.append(icone(item));
    el("span", rotulo, e);
    e.setAttribute(
      "aria-label",
      item ? rotulo + " equipado" : rotulo + " vazio",
    );
  }
  const bolsa = el("section", "", d);
  bolsa.className = "bolsa";
  const cab = el("div", "", bolsa);
  cab.className = "bolsa-cab";
  el("h3", "Mochila", cab);
  el("small", `${s.bag.length} ${s.bag.length === 1 ? "peça" : "peças"}`, cab);
  const filtros = el("div", "", bolsa);
  filtros.className = "filtros";
  const campo = el("input", "", filtros);
  campo.type = "search";
  campo.value = busca;
  campo.placeholder = "Buscar equipamento";
  campo.setAttribute("aria-label", "Buscar equipamento");
  const ordem = bt(
    "",
    () => {
      ordenar = !ordenar;
      atualizar();
    },
    filtros,
  );
  const lista = el("div", "", bolsa);
  lista.className = "itens";
  function atualizar() {
    ordem.textContent = ordenar ? "Maior poder" : "Ordem de coleta";
    lista.replaceChildren();
    const itens = s.bag.filter((i) =>
      nome(i)
        .toLocaleLowerCase("pt-BR")
        .includes(busca.trim().toLocaleLowerCase("pt-BR")),
    );
    if (ordenar) itens.sort((a, b) => b.t - a.t || val(b) - val(a));
    if (!itens.length)
      el(
        "p",
        busca.trim()
          ? "Nenhum equipamento encontrado."
          : "A mochila está vazia.",
        lista,
      );
    for (const i of itens) {
      const e = bt(
        "",
        () => {
          runtime.sel = i;
          menu();
        },
        lista,
      );
      e.append(icone(i));
      el("span", nome(i), e);
      e.title = nome(i);
      e.style.setProperty("--raridade", RARO[i.t]);
      if (i === runtime.sel) e.classList.add("selecionado");
      if (s.eq[i.slot] === i.id) el("small", "Equipado", e);
    }
  }
  campo.oninput = () => {
    busca = campo.value;
    atualizar();
  };
  atualizar();
  const detalhe = el("section", "", bolsa);
  detalhe.className = "detalhe-item";
  const i = runtime.sel;
  if (!i || !s.bag.includes(i)) {
    el("p", "Selecione uma peça para comparar ou equipar.", detalhe);
    return;
  }
  const equipado = usa(i.slot);
  const on = equipado === i;
  const [, atributo] = SLOTS[i.slot];
  const preco = 15 * (i.t + 1);
  detalhe.append(icone(i));
  const info = el("div", "", detalhe);
  el("h3", nome(i), info).style.color = RARO[i.t];
  el("p", `+${val(i)} ${atributo}`, info);
  if (equipado && !on) {
    const delta = val(i) - val(equipado);
    el(
      "small",
      `${delta >= 0 ? "+" : ""}${delta} ${atributo} em relação ao equipado`,
      info,
    );
  }
  const acoes = el("div", "", detalhe);
  acoes.className = "acoes-item";
  bt(
    on ? "Tirar" : "Equipar",
    () => {
      if (on) delete s.eq[i.slot];
      else s.eq[i.slot] = i.id;
      somInterface("equipar");
      feito();
    },
    acoes,
  ).className = "primario";
  if (!on) {
    const venda = bt(
      `Vender por ${preco}`,
      () => {
        venda.hidden = true;
        confirmar.hidden = false;
        cancelar.hidden = false;
        cancelar.focus();
      },
      acoes,
    );
    const confirmar = bt(
      "Confirmar venda",
      () => {
        s.ouro += preco;
        s.bag = s.bag.filter((x) => x !== i);
        runtime.sel = null;
        feito();
      },
      acoes,
    );
    const cancelar = bt(
      "Cancelar",
      () => {
        confirmar.hidden = cancelar.hidden = true;
        venda.hidden = false;
        venda.focus();
      },
      acoes,
    );
    confirmar.hidden = cancelar.hidden = true;
  }
}

export { retrato, mochila, abaJoias };
