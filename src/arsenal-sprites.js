import { tinta } from "./assets.js";

const contorno = "#161421";
const forma = (x, pontos, cor, borda = 0) => {
  x.beginPath();
  for (const [i, [a, b]] of pontos.entries()) {
    if (i === 0) x.moveTo(a, b);
    else x.lineTo(a, b);
  }
  x.closePath();
  x.fillStyle = cor;
  x.fill();
  if (borda) {
    x.lineWidth = borda;
    x.strokeStyle = contorno;
    x.stroke();
  }
};
const linha = (x, pontos, cor, largura = 1) => {
  x.beginPath();
  x.moveTo(...pontos[0]);
  for (const p of pontos.slice(1)) x.lineTo(...p);
  x.strokeStyle = cor;
  x.lineWidth = largura;
  x.stroke();
};
const pixel = (x, a, b, w, h, cor) => {
  x.fillStyle = cor;
  x.fillRect(a, b, w, h);
};

function joia(x, a, b, largura, altura, metal) {
  const ponta = [a, b - altura], fundo = [a, b + altura];
  forma(x, [ponta, [a + largura, b], fundo, [a - largura, b]], metal[4], 1);
  forma(x, [ponta, [a, b + 1], [a - largura, b]], metal[3]);
  forma(x, [[a + largura, b], [a, b + 1], fundo], metal[2]);
}

function placa(x, pontos, metal) {
  const [sombra, meio, face, luz, vinco] = metal;
  const topo = Math.min(...pontos.map((p) => p[1]));
  const base = Math.max(...pontos.map((p) => p[1]));
  forma(x, pontos, sombra, 1.5);
  x.save();
  x.clip();
  // Faixas de valor como no LPC de aço, com facetas duras em vez de brilho difuso.
  forma(x, [[-35, topo], [14, topo], [8, base], [-29, base]], meio);
  forma(x, [[-22, topo], [-1, topo], [-5, base], [-27, base]], face);
  forma(x, [[-13, topo], [-8, topo], [-12, base], [-17, base]], luz + "70");
  forma(x, [[8, topo], [16, topo], [19, base], [13, base]], meio);
  linha(x, pontos.filter(([, b]) => b <= topo + (base - topo) * 0.35), luz, 0.8);
  for (let b = topo + 4; b < base; b += 5) {
    pixel(x, -13 + ((b * 7) % 9), b, 1, 1, luz + "85");
    pixel(x, 8 - ((b * 3) % 8), b + 1, 2, 1, vinco + "66");
  }
  x.restore();
}

const elmos = [
  [[-10,4],[-12,-3],[-10,-11],[-4,-15],[4,-15],[10,-11],[12,-3],[10,4],[5,8],[-5,8]],
  [[-12,7],[-12,-8],[-8,-14],[0,-17],[8,-14],[12,-8],[12,7],[5,10],[-5,10]],
  [[-12,7],[-13,-2],[-9,-12],[-3,-18],[4,-16],[10,-11],[13,0],[11,8],[5,10],[-5,10]],
  [[-11,6],[-11,-10],[-7,-14],[-3,-11],[0,-19],[3,-11],[7,-14],[11,-10],[11,6],[3,10],[-3,10]],
  [[-12,5],[-12,-9],[-16,-17],[-8,-15],[-3,-10],[3,-10],[8,-15],[16,-17],[12,-9],[12,5],[4,10],[-4,10]],
  [[-11,6],[-12,-8],[-7,-13],[-5,-21],[3,-17],[8,-13],[12,-7],[11,6],[3,10],[-4,10]],
  [[-10,8],[-12,-7],[-17,-12],[-13,-17],[-6,-14],[0,-17],[6,-14],[13,-17],[17,-12],[12,-7],[10,8],[0,12]],
  [[-10,6],[-12,-5],[-9,-13],[-3,-15],[3,-15],[9,-13],[12,-5],[10,6],[0,12]],
];
const ombreiras = [
  [[5,-7],[8,-11],[13,-11],[16,-7],[12,-2],[7,-3]],
  [[5,-7],[8,-9],[11,-8],[14,-5],[12,0],[7,-2]],
  [[4,-6],[7,-13],[15,-13],[19,-10],[18,-4],[11,0],[6,-3]],
  [[4,-5],[8,-10],[13,-14],[18,-13],[17,-7],[13,-2],[8,1]],
  [[5,-7],[9,-12],[14,-13],[20,-17],[19,-8],[16,-2],[11,1],[8,-2]],
  [[4,-6],[7,-12],[12,-15],[17,-16],[16,-10],[21,-10],[19,-5],[14,-1],[9,0]],
  [[4,-7],[7,-13],[12,-12],[17,-18],[18,-12],[23,-13],[20,-7],[17,-1],[10,2],[7,-2]],
];
const capas = [
  [[-9,-9],[9,-9],[11,10],[10,20],[-10,20],[-11,10]],
  [[-8,-9],[8,-9],[11,7],[14,14],[1,12],[-11,16],[-10,4]],
  [[-8,-9],[8,-9],[13,12],[9,22],[3,16],[0,22],[-4,16],[-10,22],[-13,12]],
  [[-8,-9],[7,-9],[10,7],[17,19],[9,17],[4,23],[0,18],[-8,21],[-12,14]],
  [[-8,-9],[8,-9],[11,11],[11,22],[5,26],[0,23],[-5,26],[-11,22],[-11,11]],
  [[-9,-9],[9,-9],[15,4],[20,12],[16,22],[10,16],[7,24],[0,19],[-7,24],[-10,16],[-16,22],[-20,12],[-15,4]],
];
const emblemas = [
  [[-4,0],[0,-3],[4,0],[0,3],[-4,0]],
  [[-4,-3],[-4,0],[0,3],[4,0],[4,-3]],
  [[-4,1],[-2,-3],[0,0],[2,-3],[4,1]],
  [[4,-3],[-2,-3],[-4,0],[-2,2],[3,2]],
  [[-4,1],[0,-3],[4,1],[0,1],[0,4]],
  [[-5,-1],[-2,2],[0,-3],[2,2],[5,-1]],
];

function timbre(x, y, colecao) {
  const { metal, corte, t } = colecao;
  x.save();
  x.translate(0, y);
  linha(x, emblemas[corte[3]], metal[4], 1.2);
  if (colecao.contraface) {
    linha(x, [[-4,-2],[-5,1],[-2,4]], metal[3], .9);
    linha(x, [[4,-2],[5,1],[2,4]], metal[2], .9);
  }
  if (t >= 3) joia(x, 0, 0, 1.7, 2.4, metal);
  x.restore();
}

const couracas = [
  [[-9,-7],[-6,-9],[0,-6],[6,-9],[9,-7],[7,5],[0,7],[-7,5]],
  [[-8,-7],[-2,-9],[4,-8],[9,-5],[8,4],[3,7],[-7,5]],
  [[-9,-6],[-6,-9],[-3,-9],[0,-5],[3,-9],[6,-9],[9,-6],[8,1],[4,6],[-4,6],[-8,1]],
  [[-10,-7],[-6,-9],[-1,-7],[2,-8],[8,-9],[10,-6],[8,3],[1,8],[-7,5]],
  [[-8,-7],[-5,-10],[0,-8],[5,-10],[8,-7],[10,-2],[7,5],[0,8],[-7,5],[-10,-2]],
  [[-9,-7],[-6,-9],[-2,-7],[0,-4],[2,-7],[6,-9],[9,-7],[8,2],[4,7],[0,6],[-4,7],[-8,2]],
];

function acabamentoTorso(x, d, costas) {
  const [sombra, meio, face, luz, ornamento, tecido] = d.metal;
  const corte = d.corte[2];
  const calcaLeve = ["arqueiro", "assassino", "clerigo", "mago"].includes(d.classe);
  if (calcaLeve) {
    const couro = d.classe === "arqueiro" || d.classe === "assassino";
    forma(x, couracas[corte], tecido, .95);
    linha(x, [[-7,-5],[-5,0],[-6,4]], face, .8);
    linha(x, [[3,-7],[5,-3],[5,2],[3,6]], sombra, 1.5);
    if (couro) {
      linha(x, [[-6,-2],[-2,-.5],[4,-1],[7,-3]], face, .7);
      linha(x, [[-6,2],[-1,3],[4,2],[7,0]], meio, 1.15);
      for (const a of [-5,-2,1,4]) pixel(x,a,3-Math.abs(a)*.35,.75,.75,ornamento);
    } else {
      linha(x, [[-6,-6],[-3,-4],[-3,4],[-5,6]], ornamento + "a8", .9);
      linha(x, [[4,-6],[2,-3],[3,4],[5,6]], face, .8);
    }
    return;
  }
  placa(x, couracas[corte], d.metal);
  if (costas) {
    linha(x, [[0,-6],[-1,0],[1,6]], sombra, 1.45);
    linha(x, [[-6,-2],[-4,1],[-4,4]], luz, .65);
    return;
  }
  for (let i = 0; i <= (corte > 1 ? 2 : 1); i++) {
    const b = -3+i*3;
    linha(x, [[-7+i,b-1],[-3,b+1],[0,b+1.5],[3,b+.6],[7-i,b-1.3]], sombra, 1.2);
    linha(x, [[-6+i,b-1.5],[-2,b],[0,b+.5],[5-i,b-1]], i === 0 ? luz : face, .65);
  }
  if (d.t >= 2) for (const a of [-6,5]) pixel(x,a,1,.8,.9,ornamento);
}

export function vestirColecao(x, slot, d, direcao, balanço = 0) {
  const { metal, corte, classe, t } = d;
  const [sombra, meio, face, luz, ornamento, tecido] = metal;
  const perfil = direcao % 2 !== 0;
  const costas = direcao === 0;
  x.save();
  if (direcao === 1) x.scale(-1, 1);
  if (slot === "elmo") {
    const contornoElmo = elmos[corte[0]].map(([a, b]) => [Math.max(-11, Math.min(11, a)) * (perfil ? 0.9 : 1), Math.max(-14,b)]);
    const capuz = ["arqueiro", "mago", "clerigo"].includes(classe) || classe === "assassino" && [2,3].includes(corte[0]);
    const aberto = capuz && !costas;
    const abertura = perfil ? [[1,-2],[8,-4],[13,-1],[13,6],[7,8],[2,6]]
      : [[-7,-1],[-4,-4],[4,-4],[8,-1],[8,5],[5,8],[-5,8],[-8,5]];
    if (aberto) {
      x.save();
      x.beginPath();
      x.rect(-22, -27, 44, 43);
      x.moveTo(...abertura[0]);
      for (const ponto of abertura.slice(1)) x.lineTo(...ponto);
      x.closePath();
      x.clip("evenodd");
    }
    placa(x, contornoElmo, capuz ? [sombra, tecido, meio, face, ornamento] : metal);
    linha(x, [[-7,-9],[-4,-12],[0,-13],[4,-12]], capuz ? face : luz);
    linha(x, [[4,-11],[8,-7],[9,2],[5,6]], face);
    if (aberto) {
      x.restore();
      linha(x, abertura.slice(0, -1), ornamento + "cf", 1.15);
      if (classe === "assassino" || classe === "arqueiro") {
        forma(x, [[-8,6],[0,7],[8,5],[7,8],[0,11],[-6,9]], tecido, 1);
        linha(x, [[-6,7],[0,8],[5,7]], face, 0.9);
      }
      if (classe === "clerigo")
        linha(x, [[-9,-2],[-7,-8],[0,-11],[7,-8],[9,-2]], luz, 1.3);
    } else if (costas) {
      linha(x, [[0,-12],[0,4],[-3,7]], luz + "9a", 1.3);
      pixel(x, -7, 4, 2, 1, ornamento);
    } else {
      const frente = perfil ? 4 : 0;
      forma(x, [[frente-8,-3],[frente+6,-4],[frente+7,0],[frente+3,3],[frente-6,2]], contorno);
      linha(x, [[frente-7,0],[frente-2,1],[frente+4,-1]], ornamento, 1.25);
      if (corte[0] !== 2) {
        linha(x, [[frente-6,3],[frente,6],[frente+5,3]], luz);
        pixel(x, frente - 1, 2, 2, 4, meio);
      }
    }
    if (t >= 2) timbre(x, -8, d);
  } else if (slot === "capa") {
    if (perfil) x.transform(0.61, 0, -0.38, 1, -5, 0);
    else x.transform(1, 0, balanço * 0.055, 1, 0, 0);
    placa(x, capas[corte[2]], [sombra, tecido, meio, face, ornamento]);
    const hem = capas[corte[2]].slice(2);
    for (const [a,b] of [[-5,2],[-4,7],[-6,12],[4,3],[5,9],[3,14]])
      pixel(x, a, b, .75, 1.8, face + "72");
    linha(x, hem.map(([a,b]) => [a * 0.87,b - 1]), ornamento + "c0", 1);
    linha(x, [[-7,-3],[-4,7],[-6,15]], face + "90");
    linha(x, [[5,-4],[3,7],[5,17]], sombra, 2);
    if (costas) timbre(x, 8, d);
  } else {
    if (perfil) x.scale(0.82, 1);
    const tecidoLeve = ["arqueiro", "assassino", "mago", "clerigo"].includes(classe);
    const saia = corte[2] === 4 ? 13 : tecidoLeve ? 9 : 7;
    forma(x, [[-10,-8],[-12,1],[-9,saia],[0,saia+2],[9,saia],[12,1],[10,-8]], tecido, 1.4);
    acabamentoTorso(x, d, costas);
    if (corte[2] > 1) {
      linha(x, [[-8,5],[-7,saia],[0,saia-2],[7,saia],[8,5]], ornamento);
    }
    if (classe === "arqueiro" || classe === "assassino") {
      const diagonal = classe === "arqueiro" ? 1 : -1;
      linha(x, [[-8*diagonal,-7],[8*diagonal,7]], sombra, 3.4);
      linha(x, [[-7*diagonal,-7],[7*diagonal,6]], ornamento, 1.2);
    }
    if (classe === "clerigo" || classe === "mago") {
      forma(x, [[-3,-7],[3,-7],[4,saia+3],[0,saia+6],[-4,saia+3]], tecido, 1.05);
      linha(x, [[-2,-6],[-2,saia+2],[0,saia+4],[2,saia+2],[2,-6]], ornamento, 1);
    }
    const lados = perfil ? [-1] : [-1, 1];
    for (const lado of lados) {
      if (classe === "arqueiro" && !perfil && lado === (costas ? 1 : -1) && t < 3) continue;
      x.save();
      x.scale(lado * (tecidoLeve ? 0.82 : 1), 1);
      x.translate(7, -4);
      x.scale(.58, .67);
      x.translate(-7, 4);
      placa(x, ombreiras[corte[1]], metal);
      const ponta = ombreiras[corte[1]].reduce((p, atual) => atual[0] > p[0] ? atual : p);
      linha(x, [[8,-6],[12,-6],[ponta[0]-2,ponta[1]+1]], luz);
      pixel(x, 10, -5, 1 + (t >= 2), 1, ornamento);
      x.restore();
    }
    if (d.t >= 1 || costas) timbre(x, 1, d);
  }
  x.restore();
}

export const proporcaoForja = (d) =>
  d.tipo === "arco" ? [.85, .77] : d.tipo === "adaga" ? [.84, .89] : [.72, .82];

export function forjarArma(x, d, puxada = 0) {
  x.save();
  x.scale(...proporcaoForja(d));
  const [sombra, meio, face, luz, ornamento, tecido] = d.metal;
  const topo = Math.min(...d.pontos.map(([, b]) => b));
  const arco = d.tipo === "arco";
  if (arco) {
    const cima = d.pontos[0], baixo = d.pontos[d.pontos.findIndex(([, b]) => b === Math.max(...d.pontos.map((p) => p[1])))];
    const corda = (cima[0]+baixo[0])/2 - puxada*10;
    linha(x, [cima, [corda, 0], baixo], luz, 0.8);
    if (puxada > 0) {
      linha(x, [[corda,0],[15,0]], ornamento, 1);
      forma(x, [[12,-2],[18,0],[12,2]], luz);
    }
  }
  placa(x, d.pontos, d.metal);
  x.save();
  forma(x, d.pontos, sombra + "00");
  x.clip();
  if (arco) {
    linha(x, d.pontos.slice(0, d.pontos.indexOf(d.pontos.reduce((a, b) => b[1] > a[1] ? b : a)) + 1), luz, 1.35);
    for (const y of [-15, -9, 8, 14]) linha(x, [[-5,y],[5,y+3]], ornamento, 1.15);
  } else {
    linha(x, [[0,topo+3],[-1,topo+10],[1,-8],[0,-5]], luz, 1.4);
    linha(x, [[3,topo+8],[4,topo+14],[3,-7]], sombra, 1.2);
  }
  if (d.miolo === "rebite" || d.miolo === "fio") {
    for (const [px, py] of [[-7,topo+10],[1,topo+7],[6,topo+12],[-3,-8]]) {
      pixel(x, px, py, 2, 2, ornamento);
      pixel(x, px, py, 1, 1, luz);
    }
  } else if (d.miolo === "veio") {
    linha(x, [[-5,topo+8],[3,topo+13],[-1,topo+18],[3,topo+23]], ornamento, 1.65);
    linha(x, [[0,topo+14],[-6,topo+17],[-7,topo+22]], ornamento);
  } else if (!arco) {
    const centro = topo + (d.tipo === "adaga" ? 12 : 14);
    if (d.miolo === "vazio") {
      forma(x, [[0,centro-7],[6,centro],[0,centro+7],[-6,centro]], contorno, 1);
      linha(x, [[-6,centro],[0,centro-7],[6,centro]], ornamento, 1.5);
      joia(x, 0, centro, 1.7, 3, d.metal);
    } else {
      joia(x, 0, centro, 4.5, 6.5, d.metal);
      if (d.miolo === "espiral")
        linha(x, [[-9,centro+5],[-10,centro-4],[-6,centro-9],[2,centro-9],[8,centro-3],[5,centro+5]], ornamento, 1.5);
    }
  }
  x.restore();
  pixel(x, -2, arco ? -4 : -3, 4, arco ? 8 : 11, tecido);
  for (const y of arco ? [-3, 0, 3] : [-2, 2, 6]) {
    const largura = d.tipo === "adaga" ? 1.6 : 2.1;
    linha(x, [[-largura,y+1.6],[largura,y]], face, .88);
    pixel(x, -largura, y + 1, .8, .85, sombra);
  }
  if (!arco) {
    linha(x, [[-3,-4],[0,-5],[3,-4]], ornamento, 1.25);
    const fundo = Math.max(...d.pontos.map(([, b]) => b));
    pixel(x, -2, fundo - 4, 4, 2, meio);
    pixel(x, -2, fundo - 3, 3, 1, luz);
  }
  x.restore();
}

const recortes = new Map();
export function recorteMembroLPC(slot, pose, lin, col) {
  const base = pose === "walk" ? "walk" : "slash";
  const fonte = tinta((slot === "luvas" ? "corpo" : slot) + "_" + base);
  const id = [slot, base, lin, col].join(":");
  if (!recortes.has(id)) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(fonte, col*64, lin*64, 64, 64, 0, 0, 64, 64);
    recortes.set(id, { c, dados: slot === "luvas" ? null : x.getImageData(0, 0, 64, 64).data });
  }
  return recortes.get(id);
}

export function vestirMembros(x, slot, d, pose, lin, col, mãos = []) {
  const { c, dados } = recorteMembroLPC(slot, pose, lin, col);
  const [sombra, meio, face, luz, ornamento, tecido] = d.metal;
  const perfil = d.corte[4];
  if (slot === "luvas") {
    const luva = document.createElement("canvas");
    luva.width = luva.height = 64;
    const g = luva.getContext("2d");
    for (const [a,b] of mãos) {
      const punho = perfil === 3 || perfil === 4 ? 7 : 5;
      forma(g, [[a-3,b-1],[a-3,b-punho],[a,b-punho-1],[a+3,b-punho],[a+3,b+2],[a,b+3],[a-3,b+2]], sombra, 1);
      linha(g, [[a-2,b-punho+1],[a+2,b-punho+1],[a+1,b]], face, 1.6);
      pixel(g, a - 2, b - 1, 2, 1, luz);
      if (perfil > 0) pixel(g, a, b - 3, 2, 1, ornamento);
    }
    g.globalCompositeOperation = "destination-in";
    g.drawImage(c, 0, 0);
    x.drawImage(luva, 0, 0);
    return;
  }
  // Cada faixa e faceta acompanha as ilhas de pixels da bota/perneira LPC.
  let topo = 64, base = 0;
  for (let b = 38; b < 64; b++)
    for (let a = 12; a < 53; a++)
      if (dados[(b*64+a)*4+3]) {
        topo = Math.min(topo, b);
        base = Math.max(base, b);
      }
  for (let b = topo; b <= base; b++) {
    const ativo = (a) => dados[(b*64+a)*4+3] > 0;
    for (let a = 12; a < 53; a++) {
      if (!ativo(a)) continue;
      let fim = a;
      while (fim < 53 && ativo(fim + 1)) fim++;
      const altura = (b - topo) / Math.max(1, base - topo);
      if (fim - a >= 3 && perfil >= 2 && altura > 0.18 && altura < 0.6) {
        const lado = lin === 1 ? -1 : 1;
        pixel(x, (lado < 0 ? a : fim) + lado, b, 1, 1, contorno);
      }
      for (let px = a; px <= fim; px++) {
        const borda = px === a || px === fim;
        const nível = dados[(b*64+px)*4];
        const faixa = perfil === 0 ? b === topo + 2
          : perfil === 1 ? (b + px) % 5 === 0
            : perfil === 2 ? altura > 0.5 && (b - a) % 3 === 0
              : perfil === 3 ? altura < 0.57 && Math.abs(px-(a+fim)/2) < 1
                : altura < 0.86 && (b + Math.abs(px-(a+fim)/2)*2) % 4 === 0;
        const cor = borda || b === base ? sombra : faixa ? ornamento
          : nível < 65 ? tecido : nível < 125 ? meio : nível < 180 ? face : luz;
        pixel(x, px, b, 1, 1, cor);
      }
      a = fim;
    }
  }
}
