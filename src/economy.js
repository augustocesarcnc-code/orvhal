import { selecionarSaqueArsenal } from "./arsenal-expansao.js";
import { PECAS, TROFÉUS_POR_FENDA } from "./arsenal.js";
import { alterarMaterial, MATERIAIS } from "./materiais.js";
import {
  gerarEquipamento,
  nomeComForja,
  raridade,
  indiceRaridade,
} from "./items.js";
import { s, salvar } from "./save.js";
import { SLOTS } from "./equipment.js";
import { bonusG } from "./guilds.js";
import { pisoLivre } from "./ambientes.js";
import { runtime } from "./runtime.js";
import { MULT, fenda } from "./dungeons.js";
import { GEMAS } from "./progression.js";
import { sfx } from "./audio.js";
import { texto, faiscas } from "./effects.js";
import { chat } from "./party.js";
function soltar(m) {
  const add = (tipo, v) => {
    const x = Math.max(30, Math.min(1170, m.x + Math.random() * 50 - 25));
    const y = Math.max(130, Math.min(775, m.y + Math.random() * 30 - 15));
    const pos = pisoLivre(x, y) ? { x, y } : { x: m.x, y: m.y };
    runtime.drops.push({ ...pos, tipo, v, t: 0 });
  };
  add(
    "cristaisMana",
    Math.round((m.chefe ? 40 : 4) * MULT[fenda] * (1 + bonusG("laminas"))),
  );
  if (Math.random() < 0.08) add("pocao");
  if (Math.random() < (m.chefe ? 1 : 0.025))
    add("joia", Object.keys(GEMAS)[Math.floor(Math.random() * 4)]);
  if (m.chefe) add("material", fenda >= 3 ? "essencia" : "mana");
  else if (m.categoria || Math.random() < 0.22) add("material", "fragmento");
  if (m.chefe || Math.random() < 0.04) {
    const k = Object.keys(SLOTS);
    add(
      "item",
      gerarEquipamento(
        k[Math.floor(Math.random() * k.length)],
        Math.min(4, Math.floor(fenda / 2)),
      ),
    );
  }
  if (m.categoria) add("material", m.categoria === "Raro" ? "runa" : "essencia");
  if (m.chefe && !m.subchefe) {
    const modelo = selecionarSaqueArsenal(s.classe, fenda);
    const parte = PECAS[modelo];
    if (parte) add("item", gerarEquipamento(parte.slot, parte.t, parte.tipo, modelo));

    const anterior = fenda === 0 ? "juramento" : fenda >= 6 ? "abissal" : null;
    const novo = m.guardião ? TROFÉUS_POR_FENDA[fenda] : null;
    for (const exclusivo of new Set([anterior, novo])) {
      const p = PECAS[exclusivo];
      if (p && Math.random() < p.chance)
        add("item", gerarEquipamento(p.slot, p.t, p.tipo, exclusivo));
    }
  }
}

export function descricaoDrop(d) {
  if (d.tipo === "cristaisMana") return ["Cristais de Mana", "#92edff", d.v];
  if (d.tipo === "pocao") return ["Poção de cura", "#ffa2b7", 1];
  if (d.tipo === "joia") return [GEMAS[d.v][0], GEMAS[d.v][2], 1];
  if (d.tipo === "material") return [MATERIAIS[d.v], "#86dcff", 1];
  return [nomeComForja(d.v), raridade(d.v)[1], 1];
}
export function alcancavel(d) {
  const dx = d.x - runtime.h.x,
    dy = d.y - runtime.h.y;
  const distancia = Math.hypot(dx, dy);
  if (distancia > 170 || !pisoLivre(d.x, d.y)) return false;
  for (let p = 12; p < distancia; p += 12) {
    if (
      !pisoLivre(
        runtime.h.x + (dx * p) / distancia,
        runtime.h.y + (dy * p) / distancia,
      )
    )
      return false;
  }
  return true;
}
export function recolherDrop(d, automatico = false) {
  const index = runtime.drops.indexOf(d);
  if (index === -1 || (!automatico && !alcancavel(d))) return false;
  runtime.drops.splice(index, 1);
  if (d.tipo === "joia") {
    s.gemas[d.v]++;
    texto(runtime.h.x, runtime.h.y - 55, GEMAS[d.v][0], GEMAS[d.v][2]);
    chat("sis", "Drop", "Joia: " + GEMAS[d.v][0]);
  } else if (d.tipo === "material") {
    alterarMaterial(d.v, 1);
    chat("sis", "Drop", MATERIAIS[d.v]);
  } else if (d.tipo === "cristaisMana") {
    s.cristaisMana += d.v;
    texto(runtime.h.x, runtime.h.y - 48, "+" + d.v + " Cristais de Mana", "#92edff");
    chat("sis", "Drop", d.v + " Cristais de Mana");
  } else if (d.tipo === "pocao") {
    s.pocoes++;
    texto(runtime.h.x, runtime.h.y - 48, "+1 poção", "#8dffb0");
    chat("sis", "Drop", "Poção de cura");
  } else {
    const i = d.v;
    s.bag.push(i);
    texto(runtime.h.x, runtime.h.y - 60, nomeComForja(i), raridade(i)[1]);
    chat("sis", "Drop", nomeComForja(i));
  }
  faiscas(d.x, d.y, "#fff3b0", 10, 70);
  if (d.tipo === "item" && indiceRaridade(d.v) >= 2) {
    const nivel = indiceRaridade(d.v);
    sfx(400 + nivel * 105, 0.18 + nivel * 0.04, "triangle", 1080 + nivel * 250);
  } else sfx(880, 0.12, "sine", 1400);
  salvar();
  return true;
}
function coletar(dt) {
  for (const d of [...runtime.drops]) {
    d.t += dt;
    if (
      d.t >= 15 ||
      (d.t >= 0.4 && Math.hypot(d.x - runtime.h.x, d.y - runtime.h.y) <= 22)
    )
      recolherDrop(d, true);
  }
}
export function recolherSaqueFinal() {
  for (const d of [...runtime.drops]) recolherDrop(d, true);
}
export { soltar, coletar };
