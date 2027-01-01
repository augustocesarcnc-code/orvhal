import { modoOficial, fichaOficial, açãoOficial } from "./aventura-oficial.js";
import { notificar } from "./sistema.js";
import { s } from "./save.js";
import { runtime } from "./runtime.js";
import { SLOTS, GEMAS } from "./catalogs.js";
import { icone, custo } from "./equipment.js";
import { nome, val } from "./items.js";
import { quantidade, alterarMaterial, MATERIAIS } from "./materiais.js";
import { bt, el } from "./dom.js";
import { feito, menu } from "./interface.js";
import { sfx } from "./audio.js";

export const IMBUIMENTOS = {
  brasa: ["Brasa", "+2 dano por acerto"],
  guarda: ["Guarda", "+2 defesa"],
  sede: ["Sede", "+1% de vida por acerto, até 3%"],
};
let selecionado;
let modo = "Aprimorar";
let confirmar = false;

export function planoDeForja(item) {
  const nivel = (item.up ?? 0) + 1;
  const materiais = {};
  if (nivel >= 4) materiais.fragmento = 1 + Math.floor((nivel - 4) / 4);
  if (nivel >= 7) materiais.mana = 1;
  if (nivel >= 10) materiais[Object.keys(GEMAS)[item.t % 4]] = 1;
  if (nivel >= 13) materiais.essencia = 1;
  return {
    nivel,
    cristaisMana: custo(item),
    materiais,
    chance:
      nivel <= 3
        ? 1
        : Math.min(
            1,
            Math.max(0.32, 1 - (nivel - 3) * 0.06) + (item.falhas ?? 0) * 0.18,
          ),
  };
}

const suficiente = (materiais) =>
  Object.entries(materiais).every(([k, q]) => quantidade(k) >= q);
function debitar(materiais) {
  for (const [k, q] of Object.entries(materiais)) alterarMaterial(k, -q);
}
const possui = (item) => s.bag.includes(item);
const protegido = (i) =>
  i.protegido ||
  s.eq[i.slot] === i.id ||
  i.up >= 7 ||
  i.t >= 3 ||
  i.g?.length ||
  i.imbuido;

export function aprimorar(item, aleatorio = Math.random) {
  if (!possui(item) || item.up >= 15) return null;
  const p = planoDeForja(item);
  if (s.cristaisMana < p.cristaisMana || !suficiente(p.materiais)) return null;
  s.cristaisMana -= p.cristaisMana;
  debitar(p.materiais);
  if (p.chance === 1 || aleatorio() < p.chance) {
    item.up = p.nivel;
    item.falhas = 0;
    return true;
  }
  item.falhas = (item.falhas ?? 0) + 1;
  return false;
}

function feedbackForja(texto, sucesso = true) {
  runtime.faixa = { txt: texto, t: 2.8, registrada: true };
  notificar(sucesso ? "forja" : "geral", texto);
  sfx(sucesso ? 450 : 250, 0.29, "triangle", sucesso ? 920 : 95);
  feito();
}

export function telaForja(d) {
  const oficial = modoOficial();
  const nav = el("nav", "", d);
  nav.className = "trilhas-tabs";
  for (const aba of ["Aprimorar", "Imbuir", "Engastar", "Reciclar"]) {
    const b = bt(
      aba,
      () => {
        modo = aba;
        confirmar = false;
        menu();
      },
      nav,
    );
    if (modo === aba) b.classList.add("on");
  }
  if (!s.bag.length) {
    el("p", "Nenhuma peça disponível na mochila.", d);
    return;
  }
  const corpo = el("div", "", d);
  corpo.className = "forja-layout";
  const itens = el("div", "", corpo);
  itens.className = "itens";
  const item = s.bag.find((i) => i.id === selecionado) ?? s.bag[0];
  for (const p of s.bag) {
    const b = bt(
      "",
      () => {
        selecionado = p.id;
        confirmar = false;
        menu();
      },
      itens,
    );
    b.append(icone(p));
    el("strong", nome(p), b);
    if (p === item) b.classList.add("selecionado");
  }
  const ficha = el("section", "", corpo);
  ficha.className = "atlas-info";
  el("h3", nome(item), ficha);
  el("p", `+${val(item)} ${SLOTS[item.slot][1]}`, ficha);
  if (modo === "Aprimorar") {
    if (item.up >= 15) {
      el("p", "Aprimoramento máximo.", ficha);
      return;
    }
    const p = oficial ? fichaOficial().planosForja?.[item.id] : planoDeForja(item);
    if (!p) return;
    el(
      "p",
      `+${item.up ?? 0} → +${p.nivel} · ${val(item)} → ${val({ ...item, up: p.nivel })} ${SLOTS[item.slot][1]}`,
      ficha,
    );
    el(
      "p",
      `${p.cristaisMana} Cristais de Mana · ${Math.round(p.chance * 100)}% de sucesso`,
      ficha,
    );
    for (const [k, q] of Object.entries(p.materiais))
      el("p", `${MATERIAIS[k]} · ${quantidade(k)} / ${q}`, ficha);
    el(
      "small",
      "Em caso de falha, você perde os insumos e mantém a peça e o nível. Cada falha acrescenta 18 pontos percentuais à tentativa seguinte.",
      ficha,
    );
    bt(
      `Melhorar ${nome(item)} por ${p.cristaisMana} Cristais de Mana`,
      () => {
        if (oficial) {
          void açãoOficial("forge", { item: item.id }, () => {
            const sucesso = fichaOficial().ultimaForja?.sucesso;
            feedbackForja(sucesso ? "Equipamento aprimorado" : "A forja falhou · proteção aumentada", sucesso);
          });
          return;
        }
        const r = aprimorar(item);
        if (r !== null)
          feedbackForja(
            r
              ? `${nome(item)} aprimorado`
              : "A forja falhou · proteção aumentada",
            r,
          );
      },
      ficha,
      s.cristaisMana < p.cristaisMana || !suficiente(p.materiais),
    ).className = "primario";
  } else if (modo === "Imbuir") {
    el(
      "p",
      `Propriedade atual: ${IMBUIMENTOS[item.imbuido]?.[0] ?? "Nenhuma"}. Cada peça comporta uma propriedade.`,
      ficha,
    );
    el(
      "small",
      "Custo por troca: 45 Cristais de Mana, 1 núcleo condensado e 1 Pedra de Essência.",
      ficha,
    );
    for (const [k, [rotulo, desc]] of Object.entries(IMBUIMENTOS))
      bt(
        `${rotulo} · ${desc}`,
        () => {
          if (oficial) {
            void açãoOficial("imbue", { item: item.id, property: k },
              () => feedbackForja(`${rotulo} imbuída em ${nome(item)}`));
            return;
          }
          if (
            !possui(item) ||
            s.cristaisMana < 45 ||
            !suficiente({ mana: 1, essencia: 1 })
          )
            return;
          debitar({ mana: 1, essencia: 1 });
          s.cristaisMana -= 45;
          item.imbuido = k;
          feedbackForja(`${rotulo} imbuída em ${nome(item)}`);
        },
        ficha,
        item.imbuido === k ||
          s.cristaisMana < 45 ||
          !suficiente({ mana: 1, essencia: 1 }),
      );
  } else if (modo === "Engastar") {
    el(
      "p",
      `Encaixes: ${item.g?.length ?? 0}/2 · ${(item.g ?? []).map((k) => GEMAS[k]?.[0]).join(", ")}`,
      ficha,
    );
    for (const [k, [rotulo, desc]] of Object.entries(GEMAS))
      bt(
        `${rotulo} · ${desc} · ${quantidade(k)}`,
        () => {
          if (oficial) {
            void açãoOficial("gem", { item: item.id, gem: k },
              () => feedbackForja(`${rotulo} engastada`));
            return;
          }
          if (
            !possui(item) ||
            (item.g?.length ?? 0) >= 2 ||
            !alterarMaterial(k, -1)
          )
            return;
          (item.g ??= []).push(k);
          feedbackForja(`${rotulo} engastada`);
        },
        ficha,
        !quantidade(k) || (item.g?.length ?? 0) >= 2,
      );
  } else {
    const q = 1 + item.t + Math.floor((item.up ?? 0) / 3);
    el(
      "p",
      protegido(item)
        ? "Peça protegida: equipamento em uso, favorito ou peça especial."
        : `Recupera ${q} fragmentos de reforço.`,
      ficha,
    );
    if (confirmar) {
      bt(
        "Confirmar reciclagem",
        () => {
          if (oficial) {
            void açãoOficial("recycle", { item: item.id }, () => {
              confirmar = false;
              selecionado = null;
              feedbackForja(`Reciclagem · ${q} fragmentos recuperados`);
            });
            return;
          }
          if (!possui(item) || protegido(item)) return;
          alterarMaterial("fragmento", q);
          s.bag = s.bag.filter((x) => x !== item);
          confirmar = false;
          selecionado = null;
          feedbackForja(`Reciclagem · ${q} fragmentos recuperados`);
        },
        ficha,
      ).className = "primario";
      bt(
        "Cancelar",
        () => {
          confirmar = false;
          menu();
        },
        ficha,
      );
    } else
      bt(
        "Reciclar equipamento",
        () => {
          confirmar = true;
          menu();
        },
        ficha,
        Boolean(protegido(item)),
      );
  }
}
