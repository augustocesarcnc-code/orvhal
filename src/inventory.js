import { val, nome } from "./items.js";
import { s } from "./save.js";
import { SLOTS, usa, icone, camadas } from "./equipment.js";
import { feito, menu } from "./interface.js";
import { el, bt } from "./dom.js";
import { runtime } from "./runtime.js";
import { ataque, defesa, vidaMax } from "./player.js";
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
  c.style.cssText =
    "width:160px;display:block;margin:auto;image-rendering:pixelated;background:radial-gradient(#2b6fc055,transparent 70%)";
  const x = c.getContext("2d");
  for (const n of camadas()) {
    const g = tinta(n + "_walk");
    if (g && g.width) {
      const q = g.height / 4;
      x.drawImage(g, 0, q * 2, q, q, (64 - q) / 2, (64 - q) / 2, q, q);
    }
  }
}

function mochila(d) {
  retrato(d);
  const slots = el("div", "", d);
  slots.className = "grade";
  for (const k in SLOTS) {
    const i = usa(k),
      e = bt(
        i ? "" : SLOTS[k][0],
        () => {
          runtime.sel = i;
          menu();
        },
        slots,
      );
    if (i) {
      e.append(icone(i));
      e.style.borderColor = RARO[i.t];
    } else e.style.fontSize = "10px";
  }
  el(
    "small",
    `Equipado acima. Ataque ${ataque()}, defesa ${defesa()}, vida ${vidaMax()}. Mochila:`,
    d,
  );
  const g = el("div", "", d);
  g.className = "grade";
  s.bag.forEach((i) => {
    const e = bt(
      "",
      () => {
        runtime.sel = i;
        menu();
      },
      g,
    );
    e.append(icone(i));
    e.title = nome(i);
    e.setAttribute("aria-label", nome(i));
    e.style.borderColor = RARO[i.t];
    if (s.eq[i.slot] === i.id) e.className = "on";
  });
  if (runtime.sel && s.bag.includes(runtime.sel)) {
    const [, a] = SLOTS[runtime.sel.slot],
      on = s.eq[runtime.sel.slot] === runtime.sel.id,
      p = 15 * (runtime.sel.t + 1);
    el("p", `${nome(runtime.sel)}: +${val(runtime.sel)} ${a}`, d);
    bt(
      on ? "Tirar" : "Equipar",
      () => {
        on
          ? delete s.eq[runtime.sel.slot]
          : (s.eq[runtime.sel.slot] = runtime.sel.id);
        feito();
      },
      d,
    );
    if (!on)
      bt(
        `Vender por ${p}`,
        () => {
          s.ouro += p;
          s.bag = s.bag.filter((x) => x !== runtime.sel);
          feito();
        },
        d,
      );
  }
}

export { retrato, mochila, abaJoias };
