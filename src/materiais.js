import { iconeMaterial as arteMaterial, temMaterial } from "./icones.js";
import { GEMAS } from "./catalogs.js";
import { s } from "./save.js";

export const MATERIAIS = {
  fragmento: "Fragmento de reforço",
  mana: "Núcleo de mana condensada",
  essencia: "Pedra de Essência",
  retorno: "Pedra de Retorno",
  runa: "Pedra Rúnica",
  erva: "Erva-de-bruma",
  resina: "Resina de expedição",
  ...Object.fromEntries(Object.entries(GEMAS).map(([k, g]) => [k, g[0]])),
};

export function quantidade(chave) {
  return Object.hasOwn(GEMAS, chave)
    ? (s.gemas[chave] ?? 0)
    : (s.materiais?.[chave] ?? 0);
}

export function alterarMaterial(chave, valor) {
  if (
    !Object.hasOwn(MATERIAIS, chave) ||
    !Number.isSafeInteger(valor) ||
    quantidade(chave) + valor < 0
  )
    return false;
  const bolsa = Object.hasOwn(GEMAS, chave) ? s.gemas : (s.materiais ??= {});
  bolsa[chave] = quantidade(chave) + valor;
  return true;
}

const TONS = {
  fragmento: ["#687985", "#d3d8d2"], mana: ["#3287b3", "#b6f9ff"],
  essencia: ["#7342aa", "#ead3ff"], retorno: ["#387774", "#b9ffdf"],
  erva: ["#416956", "#b0e7b3"], resina: ["#89562e", "#fbc572"],
  runa: ["#865753", "#ffe4aa"], pocao: ["#b63961", "#ffadc2"],
};

const CORTES = {
  fragmento: { borda: [[5,9],[15,6],[18,11],[26,10],[28,17],[19,20],[16,27],[8,25],[10,19],[4,16]], dobra: [15,15] },
  mana: { borda: [[17,2],[23,8],[27,21],[20,28],[11,29],[6,19],[11,13],[10,8]], dobra: [17,16] },
  essencia: { borda: [[16,3],[23,6],[26,13],[24,20],[19,29],[11,26],[6,20],[5,12],[10,6]], dobra: [16,15] },
  retorno: { borda: [[7,8],[18,5],[26,10],[27,22],[21,27],[9,27],[5,19]], dobra: [16,16] },
  runa: { borda: [[9,4],[22,4],[26,10],[24,25],[19,29],[8,26],[6,13]], dobra: [13,13] },
  rubi: { borda: [[9,6],[22,6],[27,12],[24,21],[16,27],[7,21],[5,12]], dobra: [15,13] },
  safira: { borda: [[14,3],[23,7],[26,17],[22,25],[15,29],[7,24],[5,14],[8,7]], dobra: [16,14] },
  esmeralda: { borda: [[11,5],[21,5],[26,10],[26,23],[21,27],[10,27],[5,22],[5,10]], dobra: [17,16] },
  topazio: { borda: [[17,2],[26,11],[28,17],[20,26],[14,29],[4,19],[7,11]], dobra: [14,16] },
};

export function iconeMaterial(id) {
  if (temMaterial(id)) {
    const canvas = arteMaterial(id);
    canvas.removeAttribute("style");
    canvas.className = "icone-material";
    return canvas;
  }
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 32;
  canvas.className = "icone-material";
  canvas.setAttribute("aria-hidden", "true");
  const x = canvas.getContext("2d");
  const [base, luz] = TONS[id] || [GEMAS[id]?.[2] ?? "#7d929a", "#e1f8ff"];
  const forma = (pontos, cor, contorno = false) => {
    x.fillStyle = cor;
    x.beginPath();
    pontos.forEach(([a, b], i) => i ? x.lineTo(a,b) : x.moveTo(a,b));
    x.closePath();
    if (contorno) {
      x.lineWidth = 1.7;
      x.strokeStyle = "#151b2b";
      x.stroke();
    }
    x.fill();
  };
  const linha = (pontos, cor, largura = 1) => {
    x.strokeStyle = cor;
    x.lineWidth = largura;
    x.beginPath();
    pontos.forEach(([a, b], i) => i ? x.lineTo(a,b) : x.moveTo(a,b));
    x.stroke();
  };
  if (id === "pocao") {
    forma([[11,5],[20,5],[20,11],[25,16],[26,23],[22,28],[9,28],[6,23],[7,17],[12,12]], "#283d56", true);
    forma([[10,17],[17,18],[22,16],[24,23],[21,26],[10,26],[8,22]], base);
    linha([[10,18],[9,22],[11,24]], luz, 1.45);
    linha([[21,13],[23,15],[24,17]], "#a1d6ed");
    forma([[11,4],[20,4],[20,9],[11,9]], "#b9957d", true);
    linha([[12,5],[18,5]], "#e6c49e");
    return canvas;
  }

  const { borda, dobra } = CORTES[id] ?? CORTES.fragmento;
  forma(borda, base, true);
  forma([borda[0], borda[1], dobra, borda.at(-1)], luz + "a8");
  forma([dobra, ...borda.slice(2,5)], "#10152a66");
  linha([borda.at(-1), borda[0], borda[1]], luz, 1.2);

  if (id === "fragmento") linha([[9,13],[14,15],[13,19],[17,21]], "#202c37", 1.35);
  if (id === "mana") linha([[17,8],[15,16],[19,18],[17,24]], "#e0fbff", 1.5);
  if (id === "essencia") {
    x.beginPath();
    x.ellipse(16,15,3.9,7,.28,0,2*Math.PI);
    x.fillStyle = "#301b55";
    x.fill();
    linha([[16,9],[14,15],[16,20]], luz, 1.25);
  }
  if (id === "retorno") {
    linha([[20,11],[13,11],[10,15],[14,21],[21,20]], luz, 1.25);
    linha([[14,17],[10,15],[10,21]], luz, 1.25);
  }
  if (id === "runa") {
    linha([[12,21],[15,17],[15,10],[20,12],[17,15],[21,18]], luz, 1.4);
    linha([[10,22],[14,24],[19,23]], "#41252d");
  }
  return canvas;
}
