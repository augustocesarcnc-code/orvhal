import { COLECOES } from "./arsenal-expansao.js";
import { $, ctx } from "./canvas.js";
import { spritesProntos } from "./assets.js";
import { boneco } from "./animation.js";
import { aplicarRefino, camadasCom, corBrilho } from "./equipment.js";
import { desenhoItem, camadaArsenal } from "./arsenal-art.js";
import { PECAS, AMOSTRAS } from "./arsenal.js";
import { CLASSES } from "./catalogs.js";
import { runtime } from "./runtime.js";
import {
  GOLPES,
  MOVIMENTOS,
  animarCombate,
  avancarArte,
  avancarMovimento,
  efeitoCombate,
  lancar,
  maoCombate,
} from "./combat-motion.js";
import {
  pintarArteCombate,
  pintarClimax,
  pintarPreparacao,
  prepararArteCombate,
} from "./combat-art.js";
import { pintarPortal } from "./portais.js";
import { naturezaPortal, portalNaTela } from "./portal-art.js";
import { RK } from "./dungeons.js";
import { limitar } from "./vfx-textures.js";

const campos = [
  "modo",
  "rank",
  "tipo",
  "classe",
  "colecao",
  "arma",
  "torso",
  "elmo",
  "escudo",
  "direcao",
  "acao",
  "forja",
  "velocidade",
  "carga",
];
const valores = Object.fromEntries(campos.map((id) => [id, $(id)]));
const acoes = {
  repouso: "Repouso",
  caminhada: "Caminhada",
  corrida: "Corrida",
  basico: "Ataque básico",
  suprema: "Suprema da classe",
  avanco: "Avanço",
  onda: "Onda",
  cura: "Cura",
  furia: "Fúria",
  gelo: "Gelo",
  meteoro: "Meteoro",
  barreira: "Barreira",
  pulso: "Pulso do Intervalo",
};
function opcoes(campo, itens) {
  campo.replaceChildren(...itens.map(([id, nome]) => new Option(nome, id)));
}
opcoes(
  valores.rank,
  RK.map((nome, rank) => [rank, nome]),
);
opcoes(
  valores.tipo,
  Object.entries({
    comum: "Fenda de rank",
    cidade: "Portal de Veyr",
    retorno: "Retorno",
    oculta: "Fenda oculta",
    dupla: "Fenda dupla",
    vermelha: "Fenda Vermelha",
    individual: "Câmara da Contraface",
    evolucao: "Provação do Pulso Duplo",
    penalidade: "Câmara de Compensação",
    classe: "Prova individual",
    vigilia: "Sobrevivência",
    guilda: "Incursão de guilda",
    instavel: "Instável",
    ruptura: "Ruptura",
    desconhecida: "Assinatura desconhecida",
    expedicao: "Expedição",
    treino: "Treinamento",
    nharok: "Passagem de Nharok",
    vortharys: "Passagem de Vortharys",
  }),
);
opcoes(
  valores.classe,
  Object.entries(CLASSES).map(([id, [nome]]) => [id, nome]),
);
for (const [controle, slot] of [
  ["arma", "arma"],
  ["torso", "peito"],
  ["elmo", "elmo"],
  ["escudo", "escudo"],
]) {
  opcoes(valores[controle], [
    ["", "Sem peça"],
    ...Object.entries(PECAS)
      .filter(([, i]) => i.slot === slot)
      .map(([id, i]) => [id, i.nome]),
  ]);
}
opcoes(
  valores.direcao,
  [
    "Leste",
    "Sudeste",
    "Sul",
    "Sudoeste",
    "Oeste",
    "Noroeste",
    "Norte",
    "Nordeste",
  ].map((n, i) => [i, n]),
);
opcoes(valores.acao, Object.entries(acoes));
opcoes(
  valores.forja,
  [0, 7, 10, 13, 15].map((n) => [n, `+${n}`]),
);

function amostra(classe) {
  opcoes(valores.colecao, [["", "Equipamento avulso"], ...COLECOES[classe].map((kit) => [kit.id, kit.nome])]);
  valores.arma.value = AMOSTRAS[classe];
  valores.torso.value = "peito-" + classe;
  valores.elmo.value = "elmo-" + classe;
  valores.escudo.value = classe === "guardiao" ? "parapeito" : "";
}
function selecionarColecao() {
  const kit = COLECOES[valores.classe.value].find((c) => c.id === valores.colecao.value);
  if (!kit) return;
  for (const [controle, slot] of [["arma", "arma"], ["torso", "peito"], ["elmo", "elmo"]]) {
    valores[controle].value = kit.modelos.find((modelo) => PECAS[modelo].slot === slot);
  }
}
const consulta = new URLSearchParams(location.search);
const classeInicial = consulta.get("classe");
if (Object.hasOwn(CLASSES, classeInicial)) valores.classe.value = classeInicial;
amostra(valores.classe.value);
valores.colecao.value = consulta.get("colecao") ?? "";
selecionarColecao();
valores.acao.value = valores.colecao.value ? "repouso" : "basico";
valores.direcao.value = valores.colecao.value ? "2" : "1";
const palco = new Image();
palco.src = new URL("../assets/mundo/cripta.webp", import.meta.url).href;
await spritesProntos;
prepararArteCombate();

let heroi,
  perfil,
  partes,
  pose,
  equipado,
  meta,
  frame,
  tocando,
  limite,
  anterior;
let amostras = [];
const mostruario = Object.entries(AMOSTRAS).map(([classe, arma]) => {
  const kit = {
    arma,
    peito: "peito-" + classe,
    elmo: "elmo-" + classe,
    escudo: classe === "guardiao" ? "parapeito" : null,
  };
  return {
    partes: camadasCom((slot) =>
      kit[slot] ? { ...PECAS[kit[slot]], modelo: kit[slot] } : null,
    ),
    perfil: MOVIMENTOS[classe],
  };
});
const monstros = [
  "orc",
  "goblin",
  "wolf",
  "troll",
  "zombie",
  "minotaur",
  "vampire",
  "caveira",
];

function desenhar() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#121b28";
  ctx.fillRect(0, 0, 960, 560);
  if (palco.complete && palco.naturalWidth) {
    ctx.drawImage(palco, 0, 0, 960, 560);
    ctx.fillStyle = "#09111d6e";
    ctx.fillRect(0, 0, 960, 560);
  }
  if (valores.modo.value === "portais") {
    const t = frame / 60;
    const rank = Number(valores.rank.value),
      tipo = valores.tipo.value;
    const abertura =
      t < 0.72 ? t / 0.72 : t < 2.12 ? 1 : 1 - limitar((t - 2.12) / 0.66);
    pintarPortal(480, 437, 2.27, rank, t * 1000, tipo, abertura, palco);
    if (t > 1.28 && t < 2.12)
      portalNaTela(
        ctx,
        naturezaPortal(rank, tipo),
        960,
        560,
        (t - 1.28) / 0.84,
        true,
        true,
      );
    if (t > 2.12)
      portalNaTela(
        ctx,
        naturezaPortal(rank, tipo),
        960,
        560,
        limitar((t - 2.12) / 0.66),
        false,
        true,
      );
    $("estado").textContent =
      `${t < 0.72 ? "Abertura" : t < 1.28 ? "Estável" : t < 2.12 ? "Travessia" : "Fechamento"} · ${t.toFixed(2)} s`;
    return;
  }
  ctx.save();
  ctx.scale(2, 2);
  ctx.imageSmoothingEnabled = false;
  if (valores.carga.checked) {
    for (let i = 0; i < 16; i++) {
      const x = 38 + (i % 8) * 57,
        y = 75 + Math.floor(i / 8) * 132;
      const modelo = mostruario[i % mostruario.length];
      const o = { ...heroi, x, y, esc: 1.2, ang: (i * Math.PI) / 4 };
      if (i >= 8) {
        boneco({ ...o, movimento: null }, [monstros[i - 8], "calca"]);
        continue;
      }
      const emCauda = ((anterior ?? 0) / 1000 + i * 0.14) % modelo.perfil.total;
      const movimento = {
        ...o,
        golpe: modelo.perfil.total - emCauda,
        movimento: { perfil: modelo.perfil, decorrido: emCauda },
      };
      boneco(movimento, modelo.partes);
      pintarArteCombate(ctx, {
        arteCombate: [
          {
            tipo: modelo.perfil.efeito,
            x,
            y: y - 12,
            raio: 31,
            ang: o.ang,
            dur: 1,
            tempo: emCauda,
          },
        ],
        projeteis:
          i % 3 === 0
            ? [
                {
                  tipo: "flecha",
                  x: x + 25 + emCauda * 32,
                  y: y + 25,
                  ang: 0.8,
                },
              ]
            : [],
      });
    }
  } else {
    boneco(
      {
        x: meta.x,
        y: meta.y,
        ang: heroi.ang + Math.PI,
        esc: 1.2,
        golpe: 0,
        dor: 0,
      },
      ["orc", "calca", "peito0", "caveira2"],
    );
    pintarPreparacao(ctx, heroi, true);
    boneco(heroi, partes);
    pintarPreparacao(ctx, heroi);
    pintarArteCombate(ctx, heroi);
    pintarClimax(ctx, heroi, 480, 280);
  }
  ctx.restore();
  if (!perfil) {
    $("estado").textContent = `${acoes[pose]} · quadro ${frame}`;
    return;
  }
  const tempo = frame / 60;
  const etapa =
    tempo < perfil.impacto
      ? "Preparação"
      : tempo < perfil.impacto + 0.15
        ? "Impacto"
        : "Recuperação";
  $("estado").textContent =
    `${etapa} · ${tempo.toFixed(2)} s · quadro ${frame}`;
}

function preparar() {
  const portal = valores.modo.value === "portais";
  $("controles-portal").hidden = !portal;
  $("controles-combate").hidden = portal;
  if (portal) {
    $("dados").textContent = "";
    frame = 0;
    limite = 170;
    return;
  }

  const item = (modelo) =>
    PECAS[modelo] ? { ...PECAS[modelo], modelo } : null;
  equipado = {
    arma: item(valores.arma.value),
    peito: item(valores.torso.value),
    elmo: item(valores.elmo.value),
    escudo: item(valores.escudo.value),
  };
  const kit = COLECOES[valores.classe.value].find((c) => c.id === valores.colecao.value);
  for (const modelo of kit?.modelos ?? []) {
    const slot = PECAS[modelo].slot;
    if (!(slot in equipado)) equipado[slot] = item(modelo);
  }
  if (equipado.arma) equipado.arma.armaTipo = equipado.arma.tipo;
  const up = Number(valores.forja.value);
  partes = aplicarRefino(camadasCom((slot) => equipado[slot]));
  const ang = (Number(valores.direcao.value) * Math.PI) / 4;
  heroi = runtime.h = {
    x: 236,
    y: 149,
    ang,
    esc: 2.05,
    golpe: 0,
    dor: 0,
    anda: 0,
  };
  meta = { x: heroi.x + Math.cos(ang) * 108, y: heroi.y + Math.sin(ang) * 84 };
  runtime.brilhos = {};
  if (up >= 7)
    for (const dado of Object.values(equipado))
      if (dado) {
        const p = camadaArsenal(desenhoItem(dado));
        runtime.brilhos[p] = [corBrilho(up), 6, up];
      }
  pose = valores.acao.value;
  frame = 0;
  if (["repouso", "caminhada", "corrida"].includes(pose)) {
    perfil = null;
    limite = pose === "repouso" ? 1 : 85;
    return;
  }
  perfil =
    pose === "basico"
      ? (GOLPES[equipado.arma?.tipo] ?? GOLPES.desarmado)
      : MOVIMENTOS[pose === "suprema" ? valores.classe.value : pose];
  limite = Math.ceil((perfil.total + 0.82) * 60);
  frame = 0;
  animarCombate(
    heroi,
    perfil,
    () => {
      const e = perfil.efeito;
      if (["flecha", "arcano", "meteoro", "supArqueiro"].includes(e)) {
        if (e === "supArqueiro")
          efeitoCombate(e, heroi.x, heroi.y - 11, 106, ang, 0.75);
        const projetil = e === "supArqueiro" ? "flecha" : e;
        const origem =
          e === "meteoro"
            ? { x: meta.x - 50, y: meta.y - 115 }
            : maoCombate(heroi);
        lancar(
          projetil,
          origem,
          { x: meta.x, y: meta.y - 9 },
          e === "meteoro" ? 460 : 330,
          () =>
            efeitoCombate(
              projetil === "flecha" ? "estocada" : projetil,
              meta.x,
              meta.y - 9,
              36,
              ang,
              0.48,
            ),
        );
      } else {
        const emSi = [
          "escudo",
          "cura",
          "purifica",
          "pulso",
          "brasa",
          "furia",
          "supGuardiao",
          "supClerigo",
          "supGuerreiro",
          "supMago",
          "gelo",
          "ventania",
          "impacto",
        ].includes(e);
        efeitoCombate(
          e,
          emSi ? heroi.x : meta.x,
          emSi ? heroi.y - 10 : meta.y - 9,
          e.startsWith("sup") ? 106 : emSi ? 61 : 52,
          ang,
          0.67,
        );
      }
    },
    {
      classe: valores.classe.value,
      arma: desenhoItem(equipado.arma),
      habilidade: pose !== "basico",
    },
  );
}

function avancar() {
  if (frame >= limite) {
    tocando = false;
    return;
  }
  frame++;
  if (valores.modo.value === "portais") return;
  if (!perfil) {
    if (pose !== "repouso") heroi.anda = frame * (pose === "corrida" ? 1.55 : 0.82) / 60;
    return;
  }
  heroi.golpe -= 1 / 60;
  avancarArte(heroi, 1 / 60, false);
  avancarMovimento(heroi);
}
function ir(n) {
  preparar();
  for (let i = 0; i < n; i++) avancar();
  desenhar();
}
$("repetir").onclick = () => {
  preparar();
  tocando = true;
};
$("pausa").onclick = () => {
  tocando = false;
};
$("quadro").onclick = () => {
  tocando = false;
  avancar();
  desenhar();
};
$("anterior").onclick = () => {
  tocando = false;
  ir(Math.max(0, frame - 1));
};
for (const id of campos.filter((nome) => nome !== "velocidade")) {
  valores[id].onchange = () => {
    if (id === "classe") amostra(valores.classe.value);
    if (id === "colecao") selecionarColecao();
    amostras = [];
    preparar();
    tocando = true;
  };
}
let saldo = 0;
function ciclo(t) {
  if (tocando) {
    saldo +=
      Math.min((t - (anterior ?? t)) / 1000, 0.05) *
      Number(valores.velocidade.value);
    while (saldo >= 1 / 60) {
      avancar();
      saldo -= 1 / 60;
    }
  }
  if (tocando || valores.carga.checked) {
    const inicio = performance.now();
    desenhar();
    if (valores.modo.value === "combate" && valores.carga.checked) {
      amostras.push(performance.now() - inicio);
      if (amostras.length === 120) {
        amostras.sort((a, b) => a - b);
        $("dados").textContent =
          `8 caçadores e 8 monstros · desenho p50 ${amostras[60].toFixed(2)} ms · p95 ${amostras[113].toFixed(2)} ms (120 amostras).`;
        amostras = [];
      }
    }
  }
  anterior = t;
  requestAnimationFrame(ciclo);
}
preparar();
desenhar();
tocando = true;
requestAnimationFrame(ciclo);
