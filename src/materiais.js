import { GEMAS } from "./catalogs.js";
import { s } from "./save.js";

export const MATERIAIS = {
  fragmento: "Fragmento de reforço",
  mana: "Núcleo de mana condensada",
  essencia: "Pedra de Essência",
  retorno: "Pedra de Retorno",
  runa: "Pedra Rúnica",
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
  fragmento: ["#7d929a", "#c9e0d7"], mana: ["#3287b3", "#b6f9ff"],
  essencia: ["#7e4ebb", "#ead3ff"], retorno: ["#468e8a", "#b9ffdf"],
  runa: ["#9b5553", "#ffe4aa"], pocao: ["#b63961", "#ffadc2"],
};
export function iconeMaterial(id) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 32;
  canvas.className = "icone-material";
  canvas.setAttribute("aria-hidden", "true");
  const x = canvas.getContext("2d");
  const [base, luz] = TONS[id] || [GEMAS[id]?.[2] ?? "#7d929a", "#e1f8ff"];
  const forma = (pontos, cor) => {
    x.fillStyle = cor;
    x.beginPath();
    pontos.forEach(([a, b], i) => i ? x.lineTo(a,b) : x.moveTo(a,b));
    x.closePath();
    x.fill();
  };
  if (id === "pocao") {
    forma([[12,4],[20,4],[20,12],[26,20],[24,28],[8,28],[6,20],[12,12]], "#222335");
    forma([[11,16],[21,16],[24,22],[21,26],[10,26],[8,22]], base);
    forma([[12,18],[15,18],[13,23],[10,24]], luz);
    x.fillStyle = "#b9957d";
    x.fillRect(11,5,10,4);
  } else {
    const horizontal = id === "fragmento" || id === "runa" || id === "retorno";
    forma([[16,3],[26,10],[27,21],[16,29],[5,23],[6,12]], "#222335");
    forma([[16,5],[24,11],[25,20],[16,27],[7,22],[8,13]], base);
    forma([[16,5],[17,19],[8,13]], luz);
    if (horizontal) {
      x.strokeStyle = luz;
      x.lineWidth = 1.6;
      x.beginPath();
      x.moveTo(11,20);
      x.lineTo(16,23);
      x.lineTo(21,18);
      if (id === "runa") x.lineTo(19,13);
      x.stroke();
    }
  }
  return canvas;
}
