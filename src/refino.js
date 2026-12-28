import { $, ctx } from "./canvas.js";
import { spritesProntos, tinta } from "./assets.js";
import { boneco } from "./animation.js";
import { COLECOES } from "./arsenal-expansao.js";
import { PILOTOS_LPC, refinarCamada, armaRefino } from "./arsenal-refino.js";
import { arma } from "./arsenal-art.js";
import { PECAS } from "./arsenal.js";
import { CLASSES } from "./catalogs.js";
import { GOLPES, MOVIMENTOS } from "./combat-motion.js";
import { camadasCom } from "./equipment.js";
import { RARIDADES } from "./items.js";

await spritesProntos;
ctx.imageSmoothingEnabled = false;
const elmo = $("elmo-aco").getContext("2d");
elmo.imageSmoothingEnabled = false;
elmo.drawImage(tinta("elmo_walk"),18,128+10,28,29,5,2,54,56);

const direções = ["Leste","Sudeste","Sul (frente)","Sudoeste","Oeste","Noroeste","Norte (costas)","Nordeste"];
$("direcao").replaceChildren(...direções.map((nome, i) => new Option(nome,i)));
$("direcao").value = "2";

let atual, tocando = false, tempo = 0, anterior = null;
const quadros = { repouso: 1, caminhada: 28, corrida: 20, ataque: 26, habilidade: 32 };
function moldura() {
  const y = 202;
  ctx.strokeStyle = "#8e77594f";
  ctx.beginPath();
  ctx.moveTo(64,y);
  ctx.lineTo(320,y);
  ctx.stroke();
  for (const a of [96,144,192,240,288]) {
    ctx.fillStyle = "#8e77594f";
    ctx.fillRect(a,y-3,1,7);
  }
}

function pose(ação, quadro) {
  const esc = Number($("escala").value), ang = Number($("direcao").value) * Math.PI/4;
  const personagem = { x: 192, y: 200-esc*11, ang, esc, golpe: 0, anda: 0 };
  if (ação === "ataque" || ação === "habilidade") {
    const perfil = ação === "ataque" ? GOLPES[atual.coleção.tipo] : MOVIMENTOS[atual.coleção.classe];
    const decorrido = quadro / quadros[ação] * perfil.total;
    personagem.golpe = perfil.total - decorrido;
    personagem.movimento = { perfil, decorrido };
  } else if (ação !== "repouso") {
    personagem.anda = quadro / quadros[ação] * 8 / 11 + 0.001;
  }
  return personagem;
}
function pintar(quadro = Number($("quadro").value)) {
  const ação = $("acao").value;
  const personagem = pose(ação,quadro);
  for (const lado of ["antes","depois"]) {
    ctx.clearRect(0,0,384,258);
    moldura();
    boneco(personagem,atual[lado]);
    const imagem = $(lado).getContext("2d");
    imagem.clearRect(0,0,384,258);
    imagem.drawImage(ctx.canvas,0,0);
  }
  $("quadro").value = quadro;
  $("quadro-atual").textContent = `${quadro+1} / ${quadros[ação]}`;
}

function mostrarArmas() {
  const anterior = $("arma-antes").getContext("2d");
  const depois = $("arma-depois").getContext("2d");
  for (const x of [anterior, depois]) {
    x.clearRect(0,0,384,140);
    x.save();
    x.translate(192,99);
    x.rotate(.44);
    x.scale(1.66,1.66);
  }
  anterior.scale(1.14,1.14);
  arma(anterior,atual.coleção.modelos.at(-1));
  armaRefino(depois,atual.piloto);
  anterior.restore();
  depois.restore();
}

function selecionar(classe) {
  const piloto = PILOTOS_LPC[classe];
  const coleção = COLECOES[classe].find((kit) => kit.id === piloto.id);
  const itens = Object.fromEntries(coleção.modelos.map((modelo) => {
    const p = PECAS[modelo];
    return [p.slot,{ ...p, modelo, armaTipo: p.tipo }];
  }));
  const antes = camadasCom((slot) => itens[slot],"cabelo","");
  atual = { piloto, coleção, antes, depois: antes.map(refinarCamada) };
  $("conjunto").textContent = coleção.nome;
  $("materiais").textContent = piloto.materiais;
  $("raridade").textContent = RARIDADES[coleção.t][0];
  $("arma-nome").textContent = coleção.arma;
  for (const item of $("classes").children) item.setAttribute("aria-pressed", String(item.dataset.classe === classe));
  mostrarArmas();
  pintar();
}

for (const classe of Object.keys(PILOTOS_LPC)) {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.dataset.classe = classe;
  botao.textContent = CLASSES[classe][0];
  botao.onclick = () => selecionar(classe);
  $("classes").append(botao);
}
function pausar() {
  tocando = false;
  anterior = null;
  $("reproduzir").textContent = "Reproduzir";
}
$("acao").onchange = () => {
  const ação = $("acao").value;
  if (ação === "repouso") pausar();
  $("quadro").max = quadros[ação] - 1;
  tempo = 0;
  pintar(0);
};
$("direcao").onchange = $("escala").onchange = () => pintar();
$("quadro").oninput = () => {
  pausar();
  tempo = Number($("quadro").value);
  pintar();
};
function reproduzir(t) {
  if (!tocando) return;
  if (anterior !== null) tempo += (t-anterior) / (1000/30) * Number($("velocidade").value);
  anterior = t;
  const quadro = Math.floor(tempo) % quadros[$("acao").value];
  if (quadro !== Number($("quadro").value)) pintar(quadro);
  requestAnimationFrame(reproduzir);
}
$("reproduzir").onclick = () => {
  if (tocando) return pausar();
  if ($("acao").value === "repouso") {
    $("acao").value = "caminhada";
    $("acao").onchange();
  }
  tocando = true;
  $("reproduzir").textContent = "Pausar";
  requestAnimationFrame(reproduzir);
};
selecionar("guerreiro");
$("comparacao").setAttribute("aria-busy","false");
