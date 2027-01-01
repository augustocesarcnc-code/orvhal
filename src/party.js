import COMPANHEIROS from "./companheiros-veyr.json" with { type: "json" };
import DADOS_GUILDA from "./guildas-dados.json" with { type: "json" };
import { CLASSES } from "./catalogs.js";
import { PECAS } from "./arsenal.js";
import { dissiparEntidade } from "./reliquias.js";
import { ENTIDADES } from "./entidades-catalogo.js";
import { moverNoPiso } from "./ambientes.js";
import { $ } from "./canvas.js";
import { s, salvar } from "./save.js";
import { ataque, direcao, vidaMax } from "./player.js";
import { runtime } from "./runtime.js";
import { el, bt } from "./dom.js";
import { menu } from "./interface.js";
import { ferir } from "./combat.js";
const CANAIS = {
    sis: ["Sistema", "#9fe4ff"],
    mundo: ["Mundo (NPC)", "#ffe08a"],
    guilda: ["Guilda (NPC)", "#8dffb0"],
    grupo: ["Grupo", "#d9a6ff"],
  },
  LOG = { sis: [], mundo: [], guilda: [], grupo: [] };

let canal = "sis";

const aliados = [];

const padrão = Object.entries(COMPANHEIROS).slice(0,4);
const ALIADOS = Object.fromEntries(padrão.map(([n,perfil])=>[n,perfil.clothes]));
export const EQUIPE_NPC = Object.fromEntries(padrão.map(([n,perfil])=>[n,perfil.role]));

const sorte = (l) => l[Math.floor(Math.random() * l.length)];

function chat(k, quem, txt) {
  LOG[k].push([quem, txt]);
  if (LOG[k].length > 40) LOG[k].shift();
  if (k === canal) chatUI();
}

export function ajustarChat(minimizado) {
  if (s.cfg.chatMinimizado !== minimizado) {
    s.cfg.chatMinimizado = minimizado;
    salvar();
  }
  chatUI();
}

function chatUI() {
  const c = $("chat"),
    n = c.querySelector("nav"),
    m = c.querySelector(".msgs"),
    minimizado = s.cfg.chatMinimizado;
  c.classList.toggle("minimizado", minimizado);
  n.replaceChildren();
  if (!minimizado) {
    for (const k in CANAIS) {
      const b = bt(CANAIS[k][0].replace(" (NPC)", ""), () => {
        canal = k;
        chatUI();
      }, n);
      b.className = k === canal ? "on" : "";
      b.title = CANAIS[k][0];
      b.setAttribute("aria-label", b.title);
    }
  }
  const alternar = bt(minimizado ? "Chat" : "−", () => ajustarChat(!minimizado), n);
  alternar.className = "alternar-chat";
  alternar.setAttribute("aria-label", minimizado ? "Expandir chat" : "Minimizar chat");
  alternar.setAttribute("aria-expanded", !minimizado);
  alternar.title = minimizado ? "Expandir chat · Enter" : "Minimizar chat";
  m.hidden = c.querySelector("input").hidden = minimizado;
  if (minimizado) return;
  m.replaceChildren();
  for (const [q, x] of LOG[canal]) {
    const d = el("div", "", m);
    el("b", q + ": ", d).style.color = CANAIS[canal][1];
    d.append(x);
  }
  m.scrollTop = m.scrollHeight;
}

const FALAS = {
  mundo: [
    ["Nessa (NPC)", "Ferro novo na forja. Passem na loja!"],
    ["Kael (NPC)", "As fendas altas estão instáveis hoje."],
    ["Ivar (NPC)", "Doar para a guilda fortalece todos."],
    ["Rovan (NPC)", "Expedições esperando um caçador."],
  ],
  guilda: [
    ["Ivar (NPC)", "Não esqueça das missões diárias."],
    ["Maelis (NPC)", "Forje a arma antes de uma fenda nova."],
  ],
};

setInterval(() => {
  if (!s.criado) return;
  const k = Math.random() < 0.6 ? "mundo" : "guilda";
  if (k === "guilda" && !s.guilda) return;
  chat(k, ...sorte(FALAS[k]));
}, 14000);

$("chat").querySelector("input").onkeydown = (e) => {
  const i = e.target;
  if (e.key === "Escape") i.blur();
  if (e.key !== "Enter") return;
  const v = i.value.trim();
  i.value = "";
  i.blur();
  if (!v) return;
  const k = canal === "sis" ? "mundo" : canal;
  canal = k;
  chat(k, s.nome || "Caçador", v);
  if (k === "grupo" && aliados.length)
    setTimeout(
      () =>
        chat(
          k,
          sorte(aliados).n + " (NPC)",
          sorte([
            "Entendido!",
            "Estou com você.",
            "Vamos!",
            "Cubro suas costas.",
          ]),
        ),
      700,
    );
};

function convidar(n, perfil = null) {
  const i = aliados.findIndex((a) => a.n === n);
  if (i >= 0) {
    aliados.splice(i, 1);
    chat("grupo", "Grupo", n + " saiu.");
  } else if (aliados.length < 4) {
    aliados.push({
      n,
      funcao: perfil ? CLASSES[perfil.classe][0] : EQUIPE_NPC[n],
      traje: perfil ? trajeContratado(n,perfil) : null,
      assist: 5,
      x: runtime.h.x + 40,
      y: runtime.h.y + 30,
      ang: 1.57,
      dir: 2,
      anda: 0,
      golpe: 0,
      dor: 0,
      cd: 0,
    });
    chat("grupo", n + " (NPC)", "Pode contar comigo.");
  }
  menu();
}

function trajeContratado(nome,perfil) {
  const grau = s.guildaFundada?.carreira?.[nome]?.kit ?? 0;
  const cor = { clerigo:"#ccc6a8",mago:"#5e6baa",guardiao:"#444f62",
    arqueiro:"#59745f",assassino:"#72526d",guerreiro:"#874a4a" }[perfil.classe];
  const arma = PECAS[perfil.arma]?.desenho;
  return ["corpo","calca","botas"+grau,grau ? "@peito-"+perfil.classe : "camisa|"+cor,
    "cabeca",grau>=2 ? "@elmo-"+perfil.classe : "cab2|#725c51",arma ? "@"+arma : null].filter(Boolean);
}

export function acompanharEquipeGuilda(nomes) {
  if (runtime.ativo) return false;
  const guilda = s.guildaFundada;
  const ocupados = new Set((guilda?.ativos ?? []).flatMap(op => op.equipe));
  const disponíveis = nomes.filter(n => DADOS_GUILDA.candidatos[n] && guilda?.membros[n] &&
    !ocupados.has(n) && (guilda.carreira?.[n]?.indisponivel ?? 0) <= Date.now()/1000);
  if (!disponíveis.length) return false;
  aliados.splice(0);
  for (const nome of disponíveis.slice(0,4)) convidar(nome,DADOS_GUILDA.candidatos[nome]);
  return true;
}

function grupo(dt) {
  if (runtime.invocacoes.length)
    runtime.invocacoes = runtime.invocacoes.filter(a => {
      a.duracao -= dt;
      if (a.duracao > 0) return true;
      dissiparEntidade(a);
      return false;
    });
  const comando = runtime.invocacoes.find(a => a.comandante);
  const grupoAtivo = runtime.invocacoes.length ? [...aliados, ...runtime.invocacoes] : aliados;
  grupoAtivo.forEach((a, i) => {
    if (a.funcao) {
      a.assist = Math.max(0, (a.assist ?? 0) - dt);
      if (a.assist === 0) {
        if (
          a.funcao === "Curandeiro" &&
          (runtime.h.vida < vidaMax() * 0.72 || runtime.viagem?.raizes > 0)
        ) {
          runtime.h.vida = Math.min(
            vidaMax(),
            runtime.h.vida + vidaMax() * 0.16,
          );
          runtime.efeitos.push({ aura: 1, t: 0.6 });
          if (runtime.viagem) runtime.viagem.raizes = 0;
          a.assist = a.entidade === "varn" ? 7 : 10;
        } else if (
          a.funcao === "Tanque" &&
          runtime.ms.some(
            (m) => Math.hypot(m.x - runtime.h.x, m.y - runtime.h.y) < 56,
          )
        ) {
          runtime.barreira = Math.max(runtime.barreira, a.entidade === "gorum" ? 2.1 : 1.4);
          a.assist = 12;
        }
      }
    }
    let alvoA = null,
      d = 300;
    for (const m of runtime.ms) {
      const v = Math.hypot(m.x - a.x, m.y - a.y);
      if (m.vida > 0 && m.nasce <= 0 && v < d) {
        d = v;
        alvoA = m;
      }
    }
    const dest = alvoA || {
        x: runtime.h.x + ([-50, 50, -65, 65][i] ?? (i % 2 ? 82 : -82)),
        y: runtime.h.y + 30 + Math.floor(i / 3) * 12,
      },
      dx = dest.x - a.x,
      dy = dest.y - a.y,
      l = Math.hypot(dx, dy),
      alc = alvoA
        ? (["Arqueiro", "Curandeiro", "Mago"].includes(a.funcao) ? 92 : 34) *
          alvoA.esc
        : 12;
    a.golpe -= dt;
    a.cd -= dt;
    if (l > alc) {
      const v = Math.min(l, (a.entidade === "raiz" ? 164 : 135) * dt);
      moverNoPiso(a, (dx / l) * v, (dy / l) * v);
      a.anda += dt;
    } else {
      a.anda = 0;
      if (alvoA && a.cd <= 0) {
        a.cd = 1;
        a.golpe = 0.42;
        const dano = ataque() * (a.entidade ? (ENTIDADES[a.entidade].dano + a.grau * .05) * (comando && comando !== a ? 1.14 : 1) :
          runtime.viagem?.formacao === "raid" ? 0.22 : 0.35);
        if (a.funcao === "Arqueiro" || a.funcao === "Mago")
          runtime.efeitos.push({
            linha: [a.x, a.y - 12, alvoA.x, alvoA.y - 12],
            t: 0.3,
          });
        const técnica = ENTIDADES[a.entidade]?.técnica;
        if (técnica === "cristal" || técnica === "tormenta") {
          a.ataques = (a.ataques ?? 0) + 1;
          if (a.ataques % 3 === 0) {
            for (const m of runtime.ms) {
              if (m.vida <= 0 || m.nasce > 0 || Math.hypot(m.x - alvoA.x, m.y - alvoA.y) > 56) continue;
              if (técnica === "cristal") m.gelo = Math.max(m.gelo ?? 0, m.chefe ? .6 : 1.7);
              ferir(m, dano * (técnica === "tormenta" ? .85 : .6));
            }
            runtime.efeitos.push({ onda: [alvoA.x, alvoA.y], t: .53, c: ENTIDADES[a.entidade].cor });
          }
        }
        if ((runtime.viagem || a.entidade === "raiz" || técnica === "execução") && a.funcao === "Assassino" && alvoA.vida < alvoA.max * 0.4) {
          ferir(alvoA, dano * 1.66);
        } else ferir(alvoA, dano);
      }
    }
    if (l > 2) {
      a.ang = Math.atan2(dy, dx);
      a.dir = direcao(dx, dy);
    }
    if (Math.hypot(a.x - runtime.h.x, a.y - runtime.h.y) > 600) {
      a.x = runtime.h.x;
      a.y = runtime.h.y;
    }
  });
}
export { aliados, ALIADOS, chat, chatUI, convidar, grupo };
