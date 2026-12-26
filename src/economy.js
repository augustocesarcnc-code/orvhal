import { alterarMaterial, MATERIAIS } from "./materiais.js";
import { nome, ganhar } from "./items.js";
import { s, salvar } from "./save.js";
import { SLOTS } from "./equipment.js";
import { bonusG } from "./guilds.js";
import { runtime } from "./runtime.js";
import { MULT, fenda } from "./dungeons.js";
import { GEMAS } from "./progression.js";
import { sfx } from "./audio.js";
import { texto, faiscas } from "./effects.js";
import { chat } from "./party.js";
function soltar(m) {
  const add = (tipo, v) =>
    runtime.drops.push({
      x: Math.max(30, Math.min(1170, m.x + Math.random() * 50 - 25)),
      y: Math.max(130, Math.min(775, m.y + Math.random() * 30 - 15)),
      tipo,
      v,
      t: 0,
    });
  add(
    "ouro",
    Math.round((m.chefe ? 40 : 4) * MULT[fenda] * (1 + bonusG("laminas"))),
  );
  if (Math.random() < 0.08) add("pocao");
  if (Math.random() < (m.chefe ? 1 : 0.025))
    add("joia", Object.keys(GEMAS)[Math.floor(Math.random() * 4)]);
  if (m.chefe) add("material", fenda >= 3 ? "essencia" : "mana");
  else if (Math.random() < 0.22) add("material", "fragmento");
  if (m.chefe || Math.random() < 0.04) {
    const k = Object.keys(SLOTS);
    add("item", {
      slot: k[Math.floor(Math.random() * k.length)],
      t: Math.min(4, Math.floor(fenda / 2)),
    });
  }
}

function coletar(dt) {
  runtime.drops = runtime.drops.filter((d) => {
    d.t += dt;
    if (
      d.t < 0.4 ||
      (Math.hypot(d.x - runtime.h.x, d.y - runtime.h.y) > 22 && d.t < 15)
    )
      return true;
    if (d.tipo === "joia") {
      s.gemas[d.v]++;
      texto(runtime.h.x, runtime.h.y - 55, GEMAS[d.v][0], GEMAS[d.v][2]);
      chat("sis", "Drop", "Joia: " + GEMAS[d.v][0]);
    } else if (d.tipo === "material") {
      alterarMaterial(d.v, 1);
      chat("sis", "Drop", MATERIAIS[d.v]);
    } else if (d.tipo === "ouro") {
      s.ouro += d.v;
      texto(runtime.h.x, runtime.h.y - 48, "+" + d.v + " ouro", "#ffd54a");
      chat("sis", "Drop", d.v + " de ouro");
    } else if (d.tipo === "pocao") {
      s.pocoes++;
      texto(runtime.h.x, runtime.h.y - 48, "+1 poção", "#8dffb0");
      chat("sis", "Drop", "Poção de cura");
    } else {
      const i = ganhar(d.v.slot, d.v.t);
      texto(runtime.h.x, runtime.h.y - 60, nome(i), "#9be8ff");
      chat("sis", "Drop", nome(i));
    }
    faiscas(d.x, d.y, "#fff3b0", 10, 70);
    sfx(880, 0.12, "sine", 1400);
    salvar();
    return false;
  });
}
export { soltar, coletar };
