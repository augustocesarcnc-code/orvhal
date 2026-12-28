// Coordenadas em pixels LPC. As linhas de meio pixel são rasterizadas nativamente a 2×.
const aço = ["#252633", "#4f5365", "#777e8e", "#b6bfc1", "#edf0db"];
const ferro = ["#202229", "#373e43", "#555e63", "#818c8d", "#bac4b9"];
const ouro = ["#362a27", "#674832", "#987149", "#d2ab62", "#f8e3a4"];
const osso = ["#302a2c", "#6e6157", "#a6957a", "#d2c19c", "#eee1bc"];
const couro = ["#241c1b", "#392724", "#624234", "#795443", "#a27657"];
const freixo = ["#291f1b", "#583a2c", "#825538", "#b18156", "#d5ad79"];
const tecido = {
  violeta: ["#211d29", "#332b40", "#51435e", "#776487", "#aa96ae"],
  cinza: ["#221f25", "#322e33", "#48424a", "#645b60", "#918380"],
  musgo: ["#1c251f", "#2b3b2d", "#45543d", "#697556", "#a4a27c"],
  brasa: ["#261827", "#402430", "#652f3c", "#8c4954", "#b77674"],
  sal: ["#322a2e", "#615458", "#96857f", "#c4b29c", "#e3d1b5"],
};
const cristal = {
  verde: ["#182c2b", "#2a5246", "#447b6a", "#78b7a1", "#d1ebc6"],
  rubi: ["#311d27", "#6b293b", "#a44851", "#e48874", "#ffdb9e"],
  pérola: ["#302b32", "#596366", "#90a3a1", "#bfd5bf", "#f9ead0"],
};

export const PILOTOS_LPC = {
  guerreiro: {
    id: "guerreiro-4", materiais: "Aço polido, rebites de ouro velho e lã ameixa",
    metal: aço, adorno: ouro, pano: tecido.violeta, cabeça: "elmo", peito: "brigandina",
    elmo: "M-10 4 L-10 -4 Q-9 -12 0 -12.5 Q8 -12 10 -5 L10 4 L6 8 L-6 8Z",
    corpo: "M-8 -7 L-5 -9 L0 -6 L5 -9 L8 -7 L8 1 L6 7 L-6 7 L-8 1Z",
    ombro: "M6 -7 Q10 -10 13 -7 L14 -4 L11 -2 L7 -3Z",
    capa: "M-7 -7 L7 -7 L9 14 L8 17 L-8 17 L-9 12Z",
    arma: "M0 -31 L3 -24 L4 -9 L2 -5 L-2 -5 L-4 -9 L-3 -24Z",
    ponta: [0,-31], pomo: 10,
  },
  assassino: {
    id: "assassino-3", materiais: "Osso gravado, couro encerado e aço escurecido",
    metal: osso, adorno: ferro, pano: tecido.cinza, cabeça: "máscara", peito: "couro",
    elmo: "M-10 6 L-10 -4 Q-9 -11 -2 -12 L5 -11 L9 -7 L10 5 L6 9 L-5 8Z",
    corpo: "M-8 -7 L-3 -9 L3 -7 L8 -8 L9 -2 L5 7 L-6 8 L-9 2Z",
    ombro: "M7 -7 L11 -8 L13 -5 L11 -3 L7 -3Z",
    capa: "M-7 -7 L7 -7 L7 11 L9 15 L0 13 L-7 16 L-9 11Z",
    arma: "M4 -20 Q8 -14 4 -8 L2 -4 L-2 -4 L-3 -7 L0 -12Z",
    ponta: [4,-20], pomo: 7.5,
  },
  guardiao: {
    id: "guardiao-4", materiais: "Ferro fosco, pedra verde lapidada e forro de lã",
    metal: ferro, adorno: cristal.verde, pano: tecido.musgo, cabeça: "elmo", peito: "placa",
    elmo: "M-10 5 L-11 -4 L-8 -10 L-4 -12 L4 -12 L8 -10 L11 -4 L10 5 L6 9 L-6 9Z",
    corpo: "M-9 -7 L-5 -9 L5 -9 L9 -7 L9 0 L6 7 L0 8 L-6 7 L-9 0Z",
    ombro: "M6 -8 L10 -9 L13 -7 L14 -5 L13 -3 L9 -2 L7 -4Z",
    capa: "M-8 -7 L8 -7 L9 13 L8 16 L1 16 L0 14 L-1 16 L-8 16Z",
    arma: "M-4 -26 L4 -26 L6 -23 L6 -17 L3 -14 L-3 -14 L-6 -17 L-6 -23Z",
    ponta: [0,-26], pomo: 11,
  },
  mago: {
    id: "mago-5", materiais: "Veludo vinho, ferro brunido e cristal de brasa",
    metal: ferro, adorno: cristal.rubi, pano: tecido.brasa, cabeça: "capuz", peito: "veste",
    elmo: "M-10 7 L-10 -4 L-8 -10 Q-3 -12 1 -13 L7 -10 L9 -6 L10 7 L7 9 L-7 9Z",
    corpo: "M-8 -7 L-4 -9 L0 -6 L4 -9 L8 -7 L7 0 L6 7 L0 10 L-6 7 L-7 0Z",
    ombro: "M6 -7 L10 -8 L12 -6 L12 -4 L7 -3Z",
    capa: "M-7 -7 L7 -7 L7 8 L10 18 L4 18 L0 16 L-5 18 L-10 16Z",
    arma: "M-5 -27 L-7 -32 L-5 -30 L-2 -27 L-1 -21 L1 -21 L3 -28 L6 -32 L7 -30 L5 -24 L2 -19 L-2 -19Z",
    ponta: [0,-34], pomo: 14,
  },
  arqueiro: {
    id: "arqueiro-3", materiais: "Couro curtido, sarja verde e arco de freixo laminado",
    metal: couro, adorno: ouro, pano: tecido.musgo, cabeça: "capuz", peito: "couro",
    elmo: "M-10 6 L-10 -5 Q-9 -10 -3 -12 L5 -11 L9 -8 L10 -1 L9 7 L5 8 L-6 8Z",
    corpo: "M-9 -6 L-4 -9 L0 -7 L7 -8 L9 -4 L7 1 L5 6 L-4 8 L-8 5Z",
    ombro: "M6 -7 L11 -8 L13 -6 L12 -4 L8 -3Z",
    capa: "M-7 -7 L6 -7 L6 9 L8 13 L2 14 L-1 12 L-8 15 L-8 8Z",
    arma: "M-8 -22 L-4 -21 L0 -16 L2 -11 L1 -6 L0 0 L1 6 L2 11 L0 16 L-4 21 L-8 22 L-5 19 L-3 14 L-2 7 L-2 -7 L-3 -14 L-5 -19Z",
    ponta: [-8,-22], pomo: 0,
  },
  clerigo: {
    id: "clerigo-3", materiais: "Linho cru, filigrana dourada e cristal leitoso",
    metal: ouro, adorno: cristal.pérola, pano: tecido.sal, cabeça: "venda", peito: "veste",
    elmo: "M-10 7 L-10 -4 L-7 -10 Q0 -13 7 -10 L10 -4 L10 7 L7 9 L-7 9Z",
    corpo: "M-8 -7 L-4 -9 L0 -7 L4 -9 L8 -7 L7 1 L6 7 L0 11 L-6 7 L-7 1Z",
    ombro: "M6 -7 L10 -8 L12 -6 L12 -4 L7 -3Z",
    capa: "M-7 -7 L7 -7 L8 8 L9 18 L4 18 L0 16 L-4 18 L-9 18Z",
    arma: "M0 -32 L4 -30 L6 -25 L4 -21 L1 -18 L-1 -18 L-4 -21 L-6 -25 L-4 -30Z",
    ponta: [0,-32], pomo: 13,
  },
};

export const RESOLUCAO_REFINO = 2;
export const refinarCamada = (camada) => camada.startsWith("@")
  ? camada.replace(/^(@[^:]+)/, "$1:refino")
  : camada;

const caminhos = new Map();
function caminho(d) {
  if (!caminhos.has(d)) caminhos.set(d, new Path2D(d));
  return caminhos.get(d);
}

function forma(x, desenho, cor) {
  x.fillStyle = cor;
  x.fill(caminho(desenho));
}
function linha(x, desenho, cor, espessura = 0.65) {
  x.strokeStyle = cor;
  x.lineWidth = espessura;
  x.lineJoin = "round";
  x.lineCap = "round";
  x.stroke(caminho(desenho));
}
function pixel(x, a, b, w, h, cor) {
  x.fillStyle = cor;
  x.fillRect(a, b, w, h);
}

function superfície(x, desenho, tons, centro, topo, material) {
  const [sombra, escuro, médio, luz, reflexo] = tons;
  forma(x, desenho, escuro);
  x.save();
  x.clip(caminho(desenho));
  if (material === "metal") {
    // Uma face iluminada e uma estreita coluna especular, como no elmo base.
    forma(x, `M${centro-20} ${topo-1} L${centro+4} ${topo-1} l-4 13 l-5 4 h-16Z`, médio);
    forma(x, `M${centro-20} ${topo-1} L${centro-1} ${topo-1} l-5 10 l-4 2 h-11Z`, luz);
    linha(x, `M${centro-2} ${topo+1} l-3 2 l-2 4`, reflexo, 1);
    pixel(x, centro-5.5, topo+3, 1, 0.5, reflexo);
  } else if (material === "osso") {
    forma(x, `M${centro-20} ${topo} h26 l-5 20 h-22Z`, médio);
    linha(x, `M${centro-5} ${topo+3} l2 3 l-1 4 l2 3`, luz, 1.2);
    for (const [a,b] of [[-6,4],[-2,9],[2,7],[5,3],[3,13]])
      pixel(x, centro+a, topo+b, 0.5, 0.5, sombra);
  } else {
    forma(x, `M${centro-15} ${topo} L${centro-2} ${topo} l-2 5 l2 10 l-3 8 h-8Z`, médio);
    linha(x, `M${centro-4} ${topo+1} l-1 5 l1 6 l-2 5`, luz, 0.65);
    const passo = material === "couro" ? 3 : 2;
    for (let b = topo+3; b < topo+25; b += passo)
      for (let a = centro-10; a <= centro+9; a += 3)
        pixel(x, a+((b+18)%2)*0.5, b, material === "couro" ? 0.5 : 1, 0.5, sombra + "80");
  }
  x.restore();
  linha(x, desenho, sombra, 1);
}

function costura(x, desenho, cor) {
  x.save();
  x.setLineDash([0.5, 1.45]);
  linha(x, desenho, cor, 0.55);
  x.restore();
}

function pedra(x, a, b, largura, altura, tons) {
  x.save();
  x.translate(a,b);
  x.scale(largura,altura);
  forma(x, "M0 -1 L1 0 L0 1 L-1 0Z", tons[1]);
  forma(x, "M0 -1 L0 .25 L-1 0Z", tons[4]);
  forma(x, "M0 -1 L1 0 L0 .25Z", tons[3]);
  forma(x, "M0 .25 L1 0 L0 1Z", tons[2]);
  x.restore();
}

export function vestirRefino(x, slot, p, lin, balanço) {
  const perfil = lin % 2 === 1, costas = lin === 0;
  const [escuro, , acabamento, luz, brilho] = p.metal;
  x.save();
  if (lin === 1) x.scale(-1,1);
  if (slot === "elmo") {
    const aberto = !costas && ["capuz","venda"].includes(p.cabeça);
    if (aberto) {
      x.save();
      const rosto = caminho(perfil
        ? "M-17 -18 H17 V16 H-17Z M1 -2 L6 -5 L13 -4 V7 L5 8 L2 5Z"
        : "M-17 -18 H17 V16 H-17Z M-7 0 L-4 -4 L4 -4 L7 0 L7 5 L4 8 L-4 8 L-7 5Z");
      x.clip(rosto,"evenodd");
    }
    const casca = p.cabeça === "elmo" || p.cabeça === "máscara";
    superfície(x, p.elmo, casca ? p.metal : p.pano, perfil ? -2 : 0, -12,
      p.cabeça === "máscara" ? "osso" : casca ? "metal" : "tecido");
    if (aberto) x.restore();
    if (costas) {
      linha(x, "M-1 -10 Q1 -3 0 5", casca ? acabamento : p.pano[3], 0.8);
      linha(x, "M-6 6 Q0 8 6 6", casca ? luz : p.pano[2], 0.55);
    } else if (p.cabeça === "elmo") {
      const f = perfil ? 3 : 0;
      x.translate(f,0);
      forma(x, "M-7 .5 L-3 -.5 L4 -.5 L7 .5 L7 2.5 L-7 2.5Z", escuro);
      linha(x, "M-7 3.75 L0 4.5 L7 3.75", luz, 0.8);
      linha(x, "M-4 -2.4 L-.5 -2.8 L3.5 -2.6", brilho, 0.6);
      for (const a of [-3,0,3]) pixel(x,a,5.5,0.55,1,escuro);
      if (p.peito === "placa") {
        linha(x, "M-6 4 L-5.5 6.5 L-2 7.5 M6 4 L5.5 6.5 L2 7.5", acabamento, 0.75);
        pixel(x,6.5,-1,1,1,p.adorno[3]);
      }
    } else if (p.cabeça === "máscara") {
      const f = perfil ? 2 : 0;
      x.translate(f,0);
      forma(x, "M-7 0 L-2 .75 L-2 2.5 L-6 2Z M7 0 L2 .75 L2 2.5 L6 2Z", escuro);
      linha(x, "M0 -3 L-.5 3 L0 5 L2 6", luz, 0.75);
      linha(x, "M-5 4 L-4 5 L-4 6 M5 4 L4 5 L4 6", escuro, 0.55);
    } else {
      linha(x, perfil ? "M1 -2 L6 -5 L11 -4" : "M-7 0 L-4 -4 L4 -4 L7 0", p.pano[3], 0.9);
      if (p.cabeça === "venda") {
        linha(x, perfil ? "M0 -2 L9 -3" : "M-8 -1 L0 -2.4 L8 -1", ouro[3], 0.85);
        pedra(x,perfil ? 5 : 0,-4.5,1.5,2,p.adorno);
      }
    }
  } else if (slot === "capa") {
    if (perfil) x.transform(0.65, 0, -0.28, 1, -3, 0);
    else x.transform(1,0,balanço*0.045,1,0,0);
    superfície(x,p.capa,p.pano,0,-7,"tecido");
    linha(x,"M-5 -4 L-3 4 L-4 12 M4 -4 L3 4 L5 12",p.pano[2],0.85);
    costura(x,"M-6 -4 L-7 12 M6 -4 L7 12",p.pano[4]);
    if (costas) {
      linha(x,"M-3 1 L0 -1 L3 1 L0 4Z",p.adorno[3],0.65);
      if (p.cabeça === "venda") linha(x,"M0 -3 L0 8 M-2.5 3 L2.5 3",ouro[3],0.65);
    }
  } else {
    if (perfil) x.scale(0.82, 1);
    const placa = p.peito === "placa" || p.peito === "brigandina";
    const leve = p.peito === "veste";
    superfície(x,p.corpo,placa ? p.metal : leve ? p.pano : couro,0,-9,
      placa ? "metal" : leve ? "tecido" : "couro");
    if (!costas) {
      if (p.peito === "brigandina") {
        for (let b = -3; b < 5; b += 2.5)
          for (const a of [-4,0,4]) pixel(x,a,b,0.7,0.7,p.adorno[3]);
      } else if (p.peito === "placa") {
        linha(x,"M-7 -3 L-3 0 L0 1 L3 0 L7 -3 M-6 2 L0 4 L6 2",luz,0.65);
        pedra(x,0,-3,1.35,1.8,p.adorno);
      } else if (p.peito === "couro") {
        linha(x,"M-7 -6 L5 6",couro[0],2.2);
        costura(x,"M-6 -6 L6 5",couro[4]);
        if (p.cabeça === "máscara") {
          linha(x,"M-5 1 L-3 3 L-2 1 M5 1 L3 3 L2 1",luz,0.8);
        }
      } else {
        forma(x,"M-2 -7 L2 -7 L2.5 7 L0 9 L-2.5 7Z",p.pano[1]);
        costura(x,"M-1.5 -6 L-1.5 6 M1.5 -6 L1.5 6",p.cabeça === "venda" ? ouro[3] : p.pano[4]);
        pedra(x,0,-3,1.5,1.8,p.adorno);
        if (p.cabeça === "venda") {
          forma(x,"M-4 -6 L-2 -7 L-2 4 H-3.5Z M4 -6 L2 -7 L2 4 H3.5Z",p.pano[3]);
          linha(x,"M-3 -6 L-3 3 M3 -6 L3 3",ouro[3],0.7);
        } else {
          linha(x,"M-6 -4 L-4 -2 L-5 0 M6 -4 L4 -2 L5 0",p.adorno[2],0.65);
          pixel(x,-5.5,2,0.5,0.5,p.adorno[3]);
          pixel(x,5,2,0.5,0.5,p.adorno[3]);
        }
      }
    }
    linha(x,"M-6 5 L6 5",couro[0],1.6);
    forma(x,"M-1.5 4 H1.5 V6 H-1.5Z",p.adorno[2]);
    pixel(x,-1,4.5,1.5,0.5,p.adorno[4]);
    for (const lado of perfil ? [-1] : [-1,1]) {
      if (p.id === "arqueiro-3" && lado === (costas ? 1 : -1)) continue;
      x.save();
      x.scale(lado,1);
      superfície(x,p.ombro, placa ? p.metal : leve ? p.pano : couro,10,-9,
        placa ? "metal" : leve ? "tecido" : "couro");
      linha(x,"M8 -5 Q10 -6 12 -5",placa ? luz : p.pano[3],0.55);
      x.restore();
    }
  }
  x.restore();
}

function punho(x, inferior, arma) {
  if (arma) {
    forma(x,`M-1.6 -4.5 L1.6 -4.5 L1.25 ${inferior} H-1.25Z`,couro[0]);
    linha(x,`M-.7 -5 L-.7 ${inferior-1}`,couro[3],0.7);
  } else forma(x,"M-1.8 -4 H1.8 L1.35 4 H-1.35Z",couro[0]);
  for (let y = -2.5; y < (arma ? inferior-1 : 4); y += 1.8)
    linha(x,`M-1.1 ${y+0.5} l2.2 -.9`,couro[4],0.5);
}

export function armaRefino(x, p, puxada = 0) {
  if (p.id === "arqueiro-3") {
    const corda = -8-puxada*10;
    linha(x,`M-8 -22 L${corda} 0 L-8 22`,"#d0c4a2",0.55);
    superfície(x,p.arma,freixo,0,-22,"couro");
    linha(x,"M-6 -21 Q2 -13 0 -5 M0 5 Q2 13 -6 21",freixo[4],0.7);
    for (const y of [-15,-12,12,15]) linha(x,`M-2 ${y} l2 -.5`,ouro[3],0.65);
    punho(x,4,false);
    if (puxada) {
      linha(x,`M${corda} 0 H20`,freixo[4],0.75);
      forma(x,"M20 -1.4 L24 0 L20 1.4Z",aço[3]);
    }
    return;
  }

  const guerreiro = p.id.startsWith("guerreiro"), assassino = p.id.startsWith("assassino");
  const guardiao = p.id.startsWith("guardiao"), mago = p.id.startsWith("mago");
  if (!guerreiro && !assassino) {
    linha(x,`M0 ${mago ? -24 : -21} L0 ${p.pomo}`,ferro[0],3);
    linha(x,`M-.65 -21 L-.6 ${p.pomo-2}`,guardiao ? ferro[3] : freixo[3],1);
  }
  superfície(x,p.arma,p.metal,0,p.ponta[1]+(mago ? 3 : 0),assassino ? "osso" : "metal");
  if (guerreiro) {
    forma(x,"M0 -30 L3 -23 L3.5 -10 L2 -6 L.5 -14Z",aço[2]);
    linha(x,"M0 -29 L-2.4 -23 L-3.3 -10 L-2 -6",aço[4],0.85);
    linha(x,"M.4 -24 L.4 -8",aço[0],0.6);
    linha(x,"M-6 -6 L-3 -4 L3 -4 L6 -6",ouro[3],1.25);
  } else if (assassino) {
    linha(x,"M4 -19 Q7 -14 3 -8 L1.5 -4.5",osso[4],0.8);
    linha(x,"M3.5 -15 L2 -10 L2.7 -8 L.5 -6",osso[1],0.65);
    linha(x,"M-4 -4 L0 -3 L4 -4.5",ferro[3],1.1);
  } else if (guardiao) {
    linha(x,"M-4 -24 L-3 -17 M4 -24 L3 -17",ferro[3],1);
    linha(x,"M-5 -21 H5",ferro[0],0.7);
    pedra(x,0,-21,2.6,3,p.adorno);
  } else if (mago) {
    pedra(x,0,-29,3.3,5,p.adorno);
    linha(x,"M-5 -29 L-3 -23 L-1 -21 M5 -29 L4 -25 L2 -21",ferro[3],0.9);
    linha(x,"M-1.4 -30 L.4 -32 L.1 -27 L1.4 -28",p.adorno[4],0.55);
  } else {
    forma(x,"M0 -30 L4 -27 L3.5 -23 L0 -20 L-3.5 -23 L-4 -27Z",ouro[0]);
    pedra(x,0,-25,2.2,4,p.adorno);
    linha(x,"M-5 -25 H-3 M3 -25 H5",ouro[4],0.8);
    for (const y of [-17,-13]) linha(x,`M-1.7 ${y} H1.7`,ouro[3],0.75);
  }
  punho(x,Math.min(8,p.pomo),true);
  linha(x,`M-1.35 ${p.pomo-0.5} H1.35`,guerreiro || !guardiao && !mago ? ouro[3] : ferro[3],0.85);
}

let bancadaMembro;
export function membrosRefino(x, slot, p, { c, dados }, mãos) {
  if (!bancadaMembro) {
    bancadaMembro = document.createElement("canvas");
    bancadaMembro.width = bancadaMembro.height = 64 * RESOLUCAO_REFINO;
  }
  const g = bancadaMembro.getContext("2d");
  g.setTransform(RESOLUCAO_REFINO, 0, 0, RESOLUCAO_REFINO, 0, 0);
  g.imageSmoothingEnabled = false;
  g.globalCompositeOperation = "source-over";
  g.clearRect(0,0,64,64);
  const placa = p.peito === "placa" || p.peito === "brigandina";
  if (slot === "luvas") {
    for (const [a,b] of mãos) {
      const gola = b - (placa ? 4.5 : 3.75);
      const silhueta = `M${a-2.65} ${gola} h5.3 v${b-gola+1.5} l-2.65 1 l-2.65 -1Z`;
      superfície(g,silhueta,placa ? p.metal : couro,a,gola,placa ? "metal" : "couro");
      linha(g,`M${a-2.3} ${gola+1} h4.1`,placa ? p.adorno[3] : couro[4],0.6);
      for (const d of [-1.3,0,1.3]) pixel(g,a+d,b,0.5,1.5,couro[0]);
    }
  } else {
    const tons = slot === "botas" ? couro : placa ? p.metal : p.pano;
    const tema = slot === "botas" ? "couro" : placa ? "metal" : "tecido";
    for (let b = 39; b < 64; b++) {
      const ocupado = (a) => dados[(64*b+a)*4+3] !== 0;
      for (let a = 13; a < 52; a++) {
        if (!ocupado(a)) continue;
        let fim = a;
        while (fim < 51 && ocupado(fim+1)) fim++;
        for (let coluna = a; coluna <= fim; coluna++) {
          const nível = dados[(64*b+coluna)*4];
          const cor = nível < 68 ? 0 : nível < 108 ? 1 : nível < 152 ? 2 : 3;
          pixel(g,coluna,b,1,1,tons[cor]);
          if ((coluna+b)%4 === 0 && cor > 0)
            pixel(g,coluna+0.5,b,0.5,0.5,tons[tema === "metal" ? 3 : cor-1]);
        }
        if (fim-a > 3) {
          if (slot === "botas" && b%4 === 0)
            linha(g,`M${a+1} ${b+0.75} H${fim-0.5}`, b%8 ? couro[0] : couro[3],0.55);
          if (slot === "pernas" && placa && b%3 === 1)
            linha(g,`M${a+1} ${b+0.5} H${fim-0.5}`,tons[3],0.6);
        }
        a = fim;
      }
    }
  }
  g.globalCompositeOperation = "destination-in";
  g.drawImage(c,0,0);
  x.drawImage(bancadaMembro,0,0,64,64);
}
