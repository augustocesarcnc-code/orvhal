import { ganhar } from "./items.js";
import { el, bt } from "./dom.js";
import { config } from "./configuration.js";
import { $ } from "./canvas.js";
import { s, salvar, avisoSave } from "./save.js";
import { SLOTS, MAT } from "./catalogs.js";
import {
  CLASSES,
  CORES,
  PELES,
  cabelo,
  pele,
  abaClasse,
} from "./characters.js";
import { vidaMax, ataque, defesa, veloc } from "./player.js";
import { runtime } from "./runtime.js";
import { retrato, mochila, abaJoias } from "./inventory.js";
import { RK, TEMAS, entrar, fim, pocao } from "./dungeons.js";
import {
  REQ,
  REQN,
  feitos,
  meuRank,
  aberta,
  CORR,
  PODERES,
  poder,
  pontosH,
  grau,
} from "./progression.js";
import { abaQuests, abaExp } from "./quests.js";
import { abaGuilda } from "./guilds.js";
import { abaForja } from "./economy.js";
import { HAB, habilidade, suprema } from "./skills.js";
import { aliados, ALIADOS, convidar } from "./party.js";
import { atacar } from "./combat.js";
import { tinta } from "./assets.js";
const feito = () => {
  runtime.h.vida = Math.min(runtime.h.vida, vidaMax());
  salvar();
  menu();
};

const TIT = {
  perso: "Personagem",
  inv: "Inventário",
  status: "Status",
  quests: "Missões diárias",
  loja: "Loja da Nessa",
  forja: "Forja",
  guilda: "Guildas",
  exp: "Expedições",
  portal: "Fendas",
  grupo: "Grupo",
  rank: "Despertar",
  poder: "Habilidades",
  joias: "Joias",
  config: "Configurações",
};

function abrir(k) {
  runtime.aba = runtime.aba === k ? "" : k;
  runtime.teclas = {};
  runtime.alvo = null;
  menu();
}

function escolha(d, rot, campo, n, nomes) {
  const l = el("div", "", d);
  el("small", rot + " ", l);
  for (let i = 0; i < n; i++) {
    const e = bt(
      nomes ? nomes[i] : "●",
      () => {
        s[campo] = i;
        feito();
      },
      l,
    );
    if (!nomes)
      e.style.color =
        (campo === "cor" ? CORES : PELES)[i] ||
        (campo === "cor" ? "#e0661f" : "#f2c4a0");
    if ((s[campo] || 0) === i) e.className = "on";
  }
}

function perso(d) {
  if (avisoSave) el("p", avisoSave, d).setAttribute("role", "status");
  const c = el("canvas", "", d);
  c.width = c.height = 64;
  c.style.width = "128px";
  const x = c.getContext("2d"),
    draw = () => {
      x.clearRect(0, 0, 64, 64);
      for (const n of [
        "corpo" + pele(),
        "calca",
        "camisa",
        "cabeca" + pele(),
        cabelo(),
      ]) {
        const g = tinta(n + "_walk");
        if (g && g.width) x.drawImage(g, 0, 128, 64, 64, 0, 0, 64, 64);
      }
    };
  draw();
  const n = el("input", "", d);
  n.value = s.nome || "";
  n.placeholder = "Nome do caçador";
  n.setAttribute("aria-label", "Nome do caçador");
  n.maxLength = 16;
  n.oninput = () => {
    s.nome = n.value;
    salvar();
  };
  escolha(d, "Cabelo", "cab", 5, [
    "Bagunçado",
    "Curto",
    "Solto",
    "Longo",
    "Espetado",
  ]);
  escolha(d, "Cor", "cor", 8);
  escolha(d, "Pele", "pele", 4);
  bt(
    "Começar aventura",
    () => {
      s.nome = s.nome || "Caçador";
      s.criado = 1;
      runtime.aba = "";
      runtime.faixa = { txt: "Bem-vindo, " + s.nome, t: 3 };
      feito();
    },
    d,
  );
}

function menu() {
  const topo = $("topo"),
    barra = $("barra"),
    p = $("painel"),
    y = p.scrollTop;
  topo.innerHTML = barra.innerHTML = p.innerHTML = "";
  runtime.botoes = [];
  const MI = {
    rank: ["Despertar", '<path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>'],
    poder: ["Poderes", '<path d="M13 2L4 14h7l-1 8 10-13h-7z"/>'],
    joias: ["Joias", '<path d="M6 3h12l4 6-10 12L2 9zM2 9h20"/>'],
    inv: ["Mochila", '<path d="M6 8h12l1 13H5zM9 8a3 3 0 016 0M9 13h6"/>'],
    status: [
      "Status",
      '<circle cx="12" cy="7" r="4"/><path d="M4 21c0-5 4-8 8-8s8 3 8 8"/>',
    ],
    quests: ["Missões", '<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h3"/>'],
    forja: [
      "Forja",
      '<path d="M4 10h12l4-3v5h-5l-2 4h3v3H6v-3h3l-2-4c-2 0-3-1-3-2z"/>',
    ],
    guilda: ["Guilda", '<path d="M5 3h14v12l-7 6-7-6zM12 7v8M8 10h8"/>'],
    grupo: [
      "Grupo",
      '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20c0-8 12-8 12 0M14 14c4-2 8 0 8 5"/>',
    ],
    portal: [
      "Fendas",
      '<ellipse cx="12" cy="12" rx="7" ry="10"/><path d="M12 6c4 3 2 9-1 9s-3-4 0-5"/>',
    ],
    config: [
      "Ajustes",
      '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>',
    ],
    sair: ["Fugir", '<path d="M10 4H4v16h6M9 12h12M17 8l4 4-4 4"/>'],
  };
  for (const k of runtime.ativo
    ? ["sair", "config"]
    : [
        "inv",
        "status",
        "rank",
        "poder",
        "joias",
        "quests",
        "forja",
        "guilda",
        "grupo",
        "portal",
        "config",
      ]) {
    const b = bt(
      "",
      () => (k === "sair" ? fim("Você fugiu.") : abrir(k)),
      topo,
    );
    b.innerHTML = svg(MI[k][1]) + MI[k][0];
  }
  el(
    "div",
    `${runtime.aviso} XP ${s.xp}/${s.lv * 60} · ${s.ouro} ouro`,
    barra,
  ).id = "ficha";
  if (avisoSave && s.criado)
    el("small", avisoSave, barra).setAttribute("role", "status");
  const slot = (ic, n, fn, tipo, num) => {
    const b = bt("", fn, barra);
    el("i", num, b);
    el("b", "", b).innerHTML = ic;
    const l = el("span", n, b);
    runtime.botoes.push({ b, l, n, tipo });
    if (n.startsWith("Nv ")) b.style.opacity = 0.4;
    return b;
  };
  slot(
    svg('<path d="M14 3h7v7L9 19l-4-4zM4 14l6 6M3 21l3-3"/>'),
    "Atacar",
    atacar,
    null,
    "1",
  );
  HAB.forEach(([n, , , nv], i) =>
    slot(
      svg(ICO[i]),
      s.lv < nv ? "Nv " + nv : n,
      () => habilidade(i),
      s.lv < nv ? null : i,
      i + 2,
    ),
  );
  slot(
    svg('<path d="M5 6l6 6-6 6M13 6l6 6-6 6"/>'),
    runtime.correr ? "Correndo" : "Correr",
    () => {
      runtime.correr = !runtime.correr;
      menu();
    },
    null,
    "⇧",
  ).className = runtime.correr ? "on" : "";
  if (s.classe)
    slot(
      svg('<path d="M12 2l3 7h7l-6 5 2 8-6-5-6 5 2-8-6-5h7z"/>'),
      CLASSES[s.classe][3],
      suprema,
      7,
      "E",
    ).className = "sup";
  slot(
    svg(
      '<path d="M10 2h4M10 2v6l-5 9a3 3 0 003 4h8a3 3 0 003-4l-5-9V2M7 15h10"/>',
    ),
    `Poção ${s.pocoes}`,
    pocao,
    null,
    "9",
  );
  slot(
    svg('<path d="M20 11a8 8 0 10-2 6M20 4v7h-7"/>'),
    runtime.auto ? "Auto on" : "Auto off",
    () => {
      runtime.auto = !runtime.auto;
      menu();
    },
    null,
    "0",
  ).className = runtime.auto ? "on" : "";
  if (!s.criado) {
    runtime.aba = "perso";
    topo.innerHTML = barra.innerHTML = "";
  }
  p.hidden = !runtime.aba;
  if (!runtime.aba) return;
  const cab = el("h2", TIT[runtime.aba] + " ", p);
  if (runtime.aba !== "perso")
    bt("✕", () => abrir(runtime.aba), cab).style.float = "right";
  const d = el("div", "", p);
  if (runtime.aba === "inv") mochila(d);
  if (runtime.aba === "perso") perso(d);
  if (runtime.aba === "config") config(d);
  if (runtime.aba === "forja") abaForja(d);
  if (runtime.aba === "guilda") abaGuilda(d);
  if (runtime.aba === "rank") abaDespertar(d);
  if (runtime.aba === "poder") abaPoderes(d);
  if (runtime.aba === "joias") abaJoias(d);
  if (runtime.aba === "grupo") {
    el("p", "Leve até 2 companheiros (NPCs) para lutar com você.", d);
    for (const n in ALIADOS)
      bt(
        `${aliados.some((a) => a.n === n) ? "Remover" : "Convidar"} ${n}`,
        () => convidar(n),
        d,
      );
  }
  if (runtime.aba === "quests") abaQuests(d);
  if (runtime.aba === "exp") abaExp(d);
  if (runtime.aba === "status") {
    retrato(d);
    for (const [n, v, m] of [
      ["Vida", runtime.ativo ? runtime.h.vida : vidaMax(), vidaMax()],
      ["Experiência", s.xp, s.lv * 60],
      ["Ataque", ataque(), ataque() + 100],
      ["Defesa", defesa(), defesa() + 60],
    ]) {
      el(
        "small",
        `${n}: ${Math.round(v)}${n === "Vida" || n === "Experiência" ? " / " + m : ""}`,
        d,
      );
      const q = el("div", "", d);
      q.className = "medidor";
      el("div", "", q).style.width = Math.min(100, (v / m) * 100) + "%";
    }
    abaClasse(d);
    el(
      "p",
      `Rank ${RK[meuRank()]}. Velocidade ${veloc()}. Pontos livres: ${s.pts}.`,
      d,
    );
    [
      ["forca", "Força"],
      ["vigor", "Vigor"],
      ["agil", "Agilidade"],
    ].forEach(([k, n]) =>
      bt(
        `${n} ${s[k]} +1`,
        () => {
          s[k]++;
          s.pts--;
          feito();
        },
        d,
        !s.pts,
      ),
    );
  }
  if (runtime.aba === "loja") {
    bt(
      "Poção: 20 de ouro",
      () => {
        s.ouro -= 20;
        s.pocoes++;
        feito();
      },
      d,
      s.ouro < 20,
    );
    for (const k in SLOTS)
      for (const [n, c] of [
        [0, 40],
        [1, 150],
      ])
        bt(
          `${SLOTS[k][0]} ${MAT[n]}: ${c}`,
          () => {
            s.ouro -= c;
            ganhar(k, n);
            feito();
          },
          d,
          s.ouro < c,
        );
  }
  if (runtime.aba === "portal")
    TEMAS.forEach((T, i) =>
      bt(
        `${RK[i]} · ${T[0]}${aberta(i) ? "" : i < 7 ? " (desperte o rank)" : ` (SS e nível ${[75, 85, 95][i - 7]})`}`,
        () => entrar(i),
        d,
        !aberta(i),
      ),
    );
  p.scrollTop = y;
}

function barraViva() {
  for (const o of runtime.botoes)
    if (typeof o.tipo === "number") {
      const r = runtime.rec[o.tipo];
      const label = r > 0 ? Math.ceil(r) + "s" : o.n;
      if (o.l.textContent !== label) o.l.textContent = label;
      o.b.style.opacity = r > 0 || !runtime.ativo ? 0.5 : 1;
    }
}

function abaDespertar(d) {
  const r = meuRank();
  el("p", `Rank atual: ${RK[r]}.`, d).style.color = CORR[r];
  if (r === 6) {
    el("p", "Você chegou ao rank máximo.", d);
    return;
  }
  el("small", `Requisitos para o rank ${RK[r + 1]}`, d);
  feitos(r + 1).forEach((v, j) => {
    const q = REQ[r + 1][j];
    if (!q) return;
    el("small", `${REQN[j]}: ${Math.min(v, q)} / ${q}`, el("div", "", d));
    const m = el("div", "", d);
    m.className = "medidor";
    el("div", "", m).style.width = Math.min(100, (v / q) * 100) + "%";
  });
}

function abaPoderes(d) {
  el(
    "p",
    `Pontos de habilidade: ${pontosH()}. Cada grau dá +15% de dano e recarga 6% menor.`,
    d,
  );
  HAB.forEach(([n, , , nv], i) =>
    bt(
      `${n}: grau ${grau(i)}/5${s.lv < nv ? ` (nível ${nv})` : ""}`,
      () => {
        s.hab = { ...s.hab, [i]: grau(i) + 1 };
        feito();
      },
      el("div", "", d),
      !pontosH() || grau(i) >= 5 || s.lv < nv,
    ),
  );
  el("p", "Poderes passivos", d);
  PODERES.forEach(
    ([n, nv, x], i) =>
      (el(
        "div",
        `${poder(i) ? "✔" : "🔒"} ${n} (nível ${nv}): ${x}`,
        d,
      ).style.opacity = poder(i) ? 1 : 0.5),
  );
}

const ICO = [
  '<path d="M4 20L20 4M14 4h6v6M3 12l5-1M12 21l1-5"/>',
  '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/>',
  '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  '<path d="M12 2c2 6 7 7 6 13a6 6 0 01-12 0c0-4 3-4 3-8 3 2 2 5 3 6 1-2 2-5 0-11z"/>',
  '<path d="M12 2v20M3 7l18 10M3 17L21 7M9 3l3 3 3-3M9 21l3-3 3 3"/>',
  '<circle cx="9" cy="15" r="6"/><path d="M13 11l8-8M15 14l6-5M10 9l5-6"/>',
  '<path d="M12 2l9 4v6c0 6-4 9-9 10-5-1-9-4-9-10V6z"/><path d="M8 12l3 3 5-6"/>',
];

const svg = (p) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="#9fe4ff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
export { feito, abrir, menu, barraViva };
