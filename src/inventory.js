import { modoOficial, açãoOficial } from "./aventura-oficial.js";
import { imagemVeyr } from "./colecao-veyr.js";
import { folhaArsenal, MEDIDA_PECA, ordemDasMaos } from "./arsenal-art.js";
import { PECAS, CONJUNTOS } from "./arsenal.js";
import {
  val,
  nome,
  podeEquipar,
  nomeComForja,
  raridade,
  requisitos,
} from "./items.js";
import { RK } from "./dungeons.js";
import { ARMAS } from "./catalogs.js";
import { s } from "./save.js";
import { SLOTS, usa, icone, camadas } from "./equipment.js";
import { feito, menu } from "./interface.js";
import { el, bt } from "./dom.js";
import { runtime } from "./runtime.js";
import { somInterface } from "./audio.js";
import { tinta } from "./assets.js";
import { MATERIAIS, quantidade, iconeMaterial } from "./materiais.js";

let mostrarMateriais = false;
function retrato(d) {
  const c = el("canvas", "", d);
  c.width = c.height = 64;
  c.className = "retrato";
  const x = c.getContext("2d");
  x.imageSmoothingEnabled = false;
  const partes = ordemDasMaos(camadas(), 2, true);
  const pintar = () => {
    x.resetTransform();
    x.clearRect(0, 0, 64, 64);
    if (partes.some((p) => p.startsWith("@arma-") &&
        (folhaArsenal(p, "walk")?.height ?? 0) / 4 > MEDIDA_PECA))
      x.setTransform(0.76, 0, 0, 0.76, 10, 10);
    for (const n of partes) {
      const g = n.startsWith("@") ? folhaArsenal(n, "walk") : tinta(n + "_walk");
      if (!g?.width) continue;
      const q = g.height / 4;
      const t = q / Number(g.dataset.resolucao || 1);
      x.drawImage(g, 0, q * 2, q, q, (64 - t) / 2, (64 - t) / 2, t, t);
    }
  };
  pintar();
  const pendentes = partes.filter(p => p.startsWith("@"))
    .map(p => imagemVeyr(p.slice(1).split(":")[0]))
    .filter(fonte => fonte && !fonte.imagem.naturalWidth);
  if (pendentes.length) void Promise.all(pendentes.map(fonte => fonte.pronta)).then(pintar);

}

let busca = "";
let ordenar = false;

function mochila(d) {
  d.classList.add("inventario");
  const galeria = el("a", "Galeria do Arsenal", d);
  galeria.href = "./src/galeria.html";
  galeria.target = "_blank";
  galeria.rel = "noopener";
  const vitrine = el("section", "", d);
  vitrine.className = "vitrine equipada";
  el("h3", "Equipamento", vitrine);
  retrato(vitrine);
  const slots = el("div", "", vitrine);
  slots.className = "equip-slots";
  for (const [k, [base]] of Object.entries(SLOTS)) {
    const item = usa(k);
    const rotulo = k === "arma" ? ARMAS[item?.armaTipo]?.nome ?? base : base;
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
  el("h3", mostrarMateriais ? "Materiais de aprimoramento" : "Mochila", cab);
  el("small", `${s.cristaisMana} Cristais de Mana`, cab);
  bt(
    mostrarMateriais ? "Equipamentos" : "Materiais",
    () => {
      mostrarMateriais = !mostrarMateriais;
      menu();
    },
    cab,
  );
  if (mostrarMateriais) {
    const lista = el("div", "", bolsa);
    lista.className = "itens";
    for (const [k, n] of Object.entries(MATERIAIS)) {
      const card = el("article", "", lista);
      card.append(iconeMaterial(k));
      el("strong", n, card);
      el("p", quantidade(k), card);
    }
    return;
  }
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
      e.style.setProperty("--raridade", raridade(i)[1]);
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
  const on = s.eq[i.slot] === i.id;
  const compativel = podeEquipar(i);
  const [, atributo] = SLOTS[i.slot];
  const oficial = modoOficial();
  const preco = oficial ? 25+i.tier*12+i.up*3 : 15 * (i.t + 1);
  detalhe.append(icone(i));
  const info = el("div", "", detalhe);
  el("h3", nomeComForja(i), info).style.color = raridade(i)[1];
  const p = PECAS[i.modelo];
  if (p) {
    el("p", p.historia, info);
    el("small", "Origem · " + p.origem, info);
    if (p.passivo)
      el(
        "small",
        {
          alcance: "Passivo · +12% de alcance",
          magia: "Passivo · +8% de potência mágica",
          cura: "Passivo · +12% de cura",
          vigor: "Passivo · +18 de vida máxima",
        }[p.passivo],
        info,
      );
    if (p.conjunto) {
      const c = CONJUNTOS[p.conjunto];
      el(
        "p",
        `Conjunto ${c.nome} · ${p.nivel ? "seis peças" : "elmo e torso"} · +${c.ataque} ataque, +${c.defesa} defesa quando completo`,
        info,
      );
    }
  }
  el("p", `+${val(i)} ${atributo}`, info);
  el(
    "small",
    `Raridade: ${raridade(i)[0]} · Qualidade: ${i.qualidade ?? "Padrão"} · Forja: +${i.up ?? 0}/+15`,
    info,
  );
  const [nivel, rank] = requisitos(i);
  const podeUsar = s.lv >= nivel && (s.rankOficial ?? 0) >= rank;
  el("p", `Nível mínimo ${nivel} · Rank mínimo ${RK[rank]}`, info);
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
    on ? "Tirar" : !podeUsar ? "Requisitos pendentes" : compativel ? "Equipar" : "Classe incompatível",
    () => {
      if (oficial) {
        void açãoOficial(on ? "unequip" : "equip",{item:i.id,slot:i.slot});
        return;
      }
      if (on) delete s.eq[i.slot];
      else s.eq[i.slot] = i.id;
      somInterface("equipar");
      feito();
    },
    acoes,
    !on && !compativel,
  ).className = "primario";
  bt(
    i.protegido ? "Retirar proteção" : "Proteger peça",
    () => {
      if (oficial) {
        void açãoOficial("protect", { item: i.id, enabled: !i.protegido });
        return;
      }
      i.protegido = !i.protegido;
      feito();
    },
    acoes,
  );
  if (!on && !i.protegido) {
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
        if (oficial) {
          void açãoOficial("sell",{item:i.id});
          return;
        }
        s.cristaisMana += preco;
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

export { retrato, mochila };
