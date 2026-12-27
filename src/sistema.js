import { s } from "./save.js";
import { runtime } from "./runtime.js";
import { el } from "./dom.js";
import { sfx } from "./audio.js";

const filas = { mundo: [], pessoal: [], extraordinario: [] };
const atual = { mundo: null, pessoal: null, extraordinario: null };
const historico = [];
let ultimaFaixa;

export function avisar(
  tipo,
  texto,
  origem = tipo === "mundo" ? "ASSOCIAÇÃO" : "SISTEMA",
) {
  if (!filas[tipo] || !texto) return;
  const fila = filas[tipo];
  if (fila.some((n) => n.texto === texto) || atual[tipo]?.texto === texto)
    return;
  const nota = {
    tipo,
    texto,
    origem,
    tempo: tipo === "extraordinario" ? 5 : tipo === "mundo" ? 4 : 2.65,
  };
  if (fila.length >= 7) fila.shift();
  fila.push(nota);
  historico.unshift(nota);
  if (historico.length > 35) historico.pop();
}

export function atualizarSistema(dt) {
  if (runtime.faixa?.t > 0 && runtime.faixa !== ultimaFaixa) {
    ultimaFaixa = runtime.faixa;
    avisar("pessoal", runtime.faixa.txt);
  }
  for (const tipo of Object.keys(filas)) {
    const area = document.getElementById(
      tipo === "mundo"
        ? "notificacao-mundo"
        : tipo === "extraordinario"
          ? "manifestacao"
          : "notificacao",
    );
    if (tipo === "extraordinario" && runtime.aba) {
      area.hidden = true;
      continue;
    }
    if (atual[tipo]) {
      area.hidden = false;
      atual[tipo].tempo -= dt;
      if (atual[tipo].tempo > 0) continue;
      atual[tipo] = null;
      area.hidden = true;
    }
    const nota = filas[tipo].shift();
    if (!nota) continue;
    atual[tipo] = nota;
    area.replaceChildren();
    const card = el("div", "", area);
    card.className = "toast";
    el("small", nota.origem, card);
    el("strong", nota.texto, card);
    area.hidden = false;
    if (tipo === "mundo") sfx(225, 0.24, "sine", 490);
    if (tipo === "extraordinario") {
      sfx(196, 0.62, "triangle", 392);
      sfx(587, 0.9, "sine", 784);
    } else if (nota.origem === "SISTEMA · INTERVALO")
      sfx(390, 0.2, "sine", 730);
  }
}

export function historicoSistema(pai) {
  el("h3", "Histórico do Sistema", pai);
  const arquivo = s.sistema.historico;
  for (const nota of arquivo.slice(0, 12)) {
    el(
      "p",
      `${new Date(nota.quando).toLocaleDateString("pt-BR")} · ${nota.texto}`,
      pai,
    );
  }
  if (!historico.length && !arquivo.length) {
    el("p", "As comunicações desta sessão aparecerão aqui.", pai);
    return;
  }
  for (const nota of historico.filter(
    (n) => n.origem !== "SISTEMA · INTERVALO",
  ))
    el("p", `${nota.origem} · ${nota.texto}`, pai);
}

export function vozDoSistema(texto, destaque = false) {
  s.sistema.historico.unshift({ texto, quando: Date.now() });
  s.sistema.historico.length = Math.min(40, s.sistema.historico.length);
  avisar(destaque ? "extraordinario" : "pessoal", texto, "SISTEMA · INTERVALO");
}
