// Ícones próprios, desenhados em uma grade 48×48 e gerados em 96×96.
// Luz sempre do alto à esquerda, contorno escuro e fundo transparente.
const M = {
  ferro: ["#b9bec6", "#6d727c", "#33363d"],
  aco: ["#eef6ff", "#93a9c4", "#3d4c66"],
  ouro: ["#fff0b0", "#d9a12f", "#6e4510"],
  mitico: ["#ecd2ff", "#9256d8", "#35145e"],
  celeste: ["#ffffff", "#7fe4f5", "#22648f"],
  couro: ["#c08a5c", "#7a4a2c", "#37200f"],
  rubi: ["#ffc2cc", "#e8274a", "#63001a"],
  safira: ["#cbe4ff", "#2f7be8", "#0b2466"],
  esmeralda: ["#c8ffe0", "#1fc06c", "#05502c"],
  topazio: ["#fff3b8", "#f2a51c", "#7a3f00"],
  vidro: ["#ffffffee", "#bfdcf088", "#5c7fa0aa"],
  sombra: ["#6b5b8a", "#33264f", "#120a22"],
};
const NIVEL = ["ferro", "aco", "ouro", "mitico", "celeste"];
const JOIA_DO_NIVEL = ["ferro", "safira", "rubi", "esmeralda", "topazio"];

function peca(x, d, material, contorno = true) {
  const p = new Path2D(d);
  const [claro, meio, escuro] = M[material];
  const g = x.createLinearGradient(8, 4, 40, 44);
  g.addColorStop(0, claro);
  g.addColorStop(0.45, meio);
  g.addColorStop(1, escuro);
  x.fillStyle = g;
  x.fill(p, "evenodd");
  if (contorno) {
    x.lineWidth = 1.2;
    x.strokeStyle = "#0c0814";
    x.stroke(p);
  }
}
const risco = (x, d, cor = "#ffffffaa", largura = 0.9) => {
  x.strokeStyle = cor;
  x.lineWidth = largura;
  x.stroke(new Path2D(d));
};
const gema = (x, cx, cy, r, material) => {
  peca(x, `M${cx} ${cy - r}L${cx + r} ${cy}L${cx} ${cy + r}L${cx - r} ${cy}Z`, material);
  risco(x, `M${cx - r * 0.5} ${cy}L${cx} ${cy - r * 0.6}`);
};
const aro = (cx, cy, fora, dentro) =>
  `M${cx - fora} ${cy}a${fora} ${fora} 0 1 0 ${fora * 2} 0a${fora} ${fora} 0 1 0 ${-fora * 2} 0Z` +
  `M${cx - dentro} ${cy}a${dentro} ${dentro} 0 1 0 ${dentro * 2} 0a${dentro} ${dentro} 0 1 0 ${-dentro * 2} 0Z`;

// Cada nível tem silhueta própria, não só outra cor.
const ACESSORIOS = {
  anel: (x, m, j, t) => {
    peca(x, aro(24, 29, [13, 14, 15, 14, 15][t], [10, 9.5, 9, 9, 10][t]), m);
    if (t === 1) peca(x, "M18 12H30L28 19H20Z", m);
    if (t === 2) peca(x, "M15 10L20 15L24 7L28 15L33 10L31 21H17Z", m);
    if (t === 3) peca(x, "M13 8Q17 14 19 18H29Q31 14 35 8Q37 20 28 23H20Q11 20 13 8Z", m);
    if (t === 4) {
      peca(x, aro(24, 13, 11, 9), "ouro");
      peca(x, "M14 21Q3 17 3 7Q9 14 17 15ZM34 21Q45 17 45 7Q39 14 31 15Z", m);
    }
    if (t) gema(x, 24, 14, [0, 4, 4, 6, 6][t], j);
    else risco(x, "M15 24Q18 18 24 17");
  },
  amuleto: (x, m, j, t) => {
    risco(x, "M8 4Q10 18 24 22Q38 18 40 4", M[m][1], t > 2 ? 2.4 : 1.6);
    const forma = [
      "M24 21L31 30L28 40H20L17 30Z",
      "M24 20A11 11 0 1 1 23.9 20Z",
      "M24 19L36 24L33 38L24 45L15 38L12 24Z",
      "M24 18Q31 24 39 22Q35 30 37 37Q28 35 24 46Q20 35 11 37Q13 30 9 22Q17 24 24 18Z",
      "M24 16L29 26L42 24L33 33L38 44L24 38L10 44L15 33L6 24L19 26Z",
    ][t];
    peca(x, forma, m);
    gema(x, 24, 31, [3, 5, 6, 7, 7][t], j);
  },
  brinco: (x, m, j, t) => {
    peca(x, aro(24, 9, 6, 4), m);
    const forma = [
      "M22 15H26L27 34H21Z",
      "M24 15Q34 29 24 39Q14 29 24 15Z",
      "M24 15L28 22H36L30 28L33 40L24 33L15 40L18 28L12 22H20Z",
      "M24 15Q40 20 36 41Q33 30 27 29L24 45L21 29Q15 30 12 41Q8 20 24 15Z",
      "M24 14Q29 24 44 19Q38 30 28 31L24 46L20 31Q10 30 4 19Q19 24 24 14Z",
    ][t];
    peca(x, forma, m);
    if (t) gema(x, 24, 27, 4 + t / 2, j);
  },
  cinto: (x, m, j, t) => {
    peca(x, "M2 18Q24 23 46 18V30Q24 35 2 30Z", t > 2 ? "sombra" : "couro");
    risco(x, "M4 20Q24 25 44 20M4 28Q24 33 44 28", "#00000066");
    const fivela = [
      "M17 17H31V33H17Z",
      "M15 18L24 13L33 18V32L24 37L15 32Z",
      "M24 11A13 13 0 1 1 23.9 11Z",
      "M12 14L20 17L24 9L28 17L36 14L33 28L24 40L15 28Z",
      "M24 8L30 18L42 15L35 25L42 35L30 32L24 42L18 32L6 35L13 25L6 15L18 18Z",
    ][t];
    peca(x, fivela, m);
    if (t) gema(x, 24, 25, 3 + t, j);
    else risco(x, "M24 19V31", "#1b1c20", 2);
    if (t > 1) peca(x, "M5 22h5v6H5zM38 22h5v6h-5z", m);
  },
  luvas: (x, m, j, t) => {
    peca(x, "M13 30L10 18L14 15L17 23V8H22V21H23V5H28V21H29V7H34V22H35V12H39V30L34 36H18Z", t ? m : "couro");
    peca(x, ["M17 35H35V44H17Z", "M16 34H36L38 45H14Z", "M15 33H37L41 46L26 42L11 46Z", "M14 32H38L46 40L36 40L38 47L26 41L14 47L16 40L6 40Z", "M14 32H38L47 26L42 46L26 39L10 46L5 26Z"][t], m);
    risco(x, "M18 25H34M19 30H33", "#00000088");
    if (t > 1) peca(x, "M17 23l2-4 3 4 2-4 3 4 2-4 3 4 2-3 1 4H17Z", m);
    if (t) gema(x, 26, 31, 2 + t * 0.8, j);
  },
  capa: (x, m, j, t) => {
    const pano = t > 2 ? "sombra" : ["couro", "safira", "rubi"][t];
    peca(x, [
      "M17 7H31L37 41H11Z",
      "M15 7H33L40 43Q32 38 24 43Q16 38 8 43Z",
      "M14 8Q24 13 34 8L44 44L34 40L24 46L14 40L4 44Z",
      "M13 9L7 2L20 8H28L41 2L35 9L45 46L36 38L31 47L24 39L17 47L12 38L3 46Z",
      "M16 8H32Q48 14 46 45Q38 30 34 45Q30 34 24 46Q18 34 14 45Q10 30 2 45Q0 14 16 8Z",
    ][t], pano);
    risco(x, "M20 12L17 36M28 12L31 36", "#00000077", 1.4);
    peca(x, "M15 6H33L30 12H18Z", m);
    if (t) gema(x, 24, 10, 2.5 + t * 0.6, j);
    if (t > 2) risco(x, "M9 40Q13 25 17 14M39 40Q35 25 31 14", M[m][0], 1);
  },
};

const MATERIAIS_ARTE = {
  fragmento: (x) => {
    peca(x, "M7 31L18 12L27 17L24 36L12 40Z", "ferro");
    peca(x, "M27 9L40 16L37 30L28 27Z", "aco");
    peca(x, "M26 34L41 34L38 43L28 42Z", "ferro");
    risco(x, "M10 30L19 15M29 12L38 17");
  },
  mana: (x) => {
    peca(x, "M6 42L13 37H36L43 42L24 46Z", "sombra");
    peca(x, "M20 40L17 14L24 3L31 14L28 40Z", "safira");
    peca(x, "M9 40L6 23L12 17L19 39Z", "celeste");
    peca(x, "M29 40L37 19L43 25L39 40Z", "celeste");
    risco(x, "M24 6V37M20 15L24 6");
  },
  essencia: (x) => {
    peca(x, aro(24, 24, 20, 17), "sombra");
    peca(x, "M24 7C39 10 40 30 28 34C35 25 30 18 23 19C16 20 15 29 22 32C8 33 5 10 24 7Z", "mitico");
    peca(x, "M24 41C13 40 9 31 12 25C13 37 32 40 37 26C40 36 33 42 24 41Z", "mitico");
    gema(x, 24, 26, 5, "celeste");
  },
  rubi: (x) => {
    peca(x, "M12 10H36L45 21L24 44L3 21Z", "rubi");
    risco(x, "M3 21H45M12 10L18 21L24 44L30 21L36 10M18 21L24 10L30 21", "#ffd7de99");
  },
  safira: (x) => {
    peca(x, "M24 3C34 11 41 20 41 29C41 39 33 45 24 45C15 45 7 39 7 29C7 20 14 11 24 3Z", "safira");
    risco(x, "M24 5L15 27L24 43L33 27ZM8 28H15M33 27H40", "#d8ebff99");
  },
  esmeralda: (x) => {
    peca(x, "M15 4H33L40 12V36L33 44H15L8 36V12Z", "esmeralda");
    risco(x, "M18 10H30L34 15V33L30 38H18L14 33V15ZM15 4L18 10M33 4L30 10M40 36L34 33M8 36L14 33", "#e2fff099");
  },
  topazio: (x) => {
    peca(x, "M24 3L38 10L45 24L38 38L24 45L10 38L3 24L10 10Z", "topazio");
    risco(x, "M24 13L33 17L35 24L33 31L24 35L15 31L13 24L15 17ZM24 3V13M45 24H35M24 45V35M3 24H13", "#fff6cc99");
  },
  pocao: (x) => {
    peca(x, "M19 14H29V19C37 22 41 28 40 35C39 42 33 45 24 45C15 45 9 42 8 35C7 28 11 22 19 19Z", "vidro");
    peca(x, "M11 30Q18 27 24 30T37 30C38 40 33 42 24 42C15 42 10 39 11 30Z", "rubi", false);
    peca(x, "M17 9H31V15H17Z", "ouro");
    peca(x, "M20 3H28V9H20Z", "couro");
    risco(x, "M13 33Q13 26 19 23", "#ffffffdd", 2);
  },

};

const cache = new Map();
function tela(chave, desenhar) {
  if (!cache.has(chave)) {
    const c = document.createElement("canvas");
    c.width = c.height = 96;
    const x = c.getContext("2d");
    x.scale(2, 2);
    x.lineJoin = x.lineCap = "round";
    desenhar(x);
    cache.set(chave, c);
  }
  // devolve uma cópia, porque o mesmo canvas não pode estar em dois lugares
  const copia = document.createElement("canvas");
  copia.width = copia.height = 96;
  copia.getContext("2d").drawImage(cache.get(chave), 0, 0);
  copia.setAttribute("aria-hidden", "true");
  copia.style.cssText = "width:48px;height:48px;border:0;display:inline-block;vertical-align:middle;margin-right:8px";
  return copia;
}

export const temAcessorio = (slot) => Object.hasOwn(ACESSORIOS, slot);
export const temMaterial = (id) => Object.hasOwn(MATERIAIS_ARTE, id);
export function iconeAcessorio(i) {
  const nível = Math.max(0, Math.min(4, i.t || 0));
  return tela(i.slot + nível, (x) => ACESSORIOS[i.slot](x, NIVEL[nível], JOIA_DO_NIVEL[nível], nível));
}
export const iconeMaterial = (id) => tela(id, MATERIAIS_ARTE[id]);
