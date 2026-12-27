import { s, salvar } from "./save.js";
import { runtime } from "./runtime.js";
import { el, bt } from "./dom.js";
import { sfx, somNotificacao } from "./audio.js";
import { EVENTOS } from "./system-events.js";

const filas = { mundo: [], pessoal: [], centro: [] };
const atuais = { mundo: null, pessoal: null, centro: null };
const AREAS = {
  mundo: "notificacao-mundo",
  pessoal: "notificacao",
  centro: "manifestacao",
};
const TEMPO = { comum: 3, importante: 5, cinema: 6.5, mundo: 4 };
let ultimaFaixa;

function enfileirar(nota) {
  const fila = filas[nota.canal];
  const ativa = atuais[nota.canal];
  if (
    nota.canal === "centro" &&
    ativa &&
    nota.prioridade >= ativa.nota.prioridade + 3
  ) {
    fila.unshift({ ...ativa.nota, restante: Math.max(1.5, ativa.tempo) });
    atuais.centro = null;
  }
  fila.push(nota);
  fila.sort((a, b) => b.prioridade - a.prioridade);
  if (fila.length > 12) fila.pop();
}

export function avisar(
  tipo,
  texto,
  origem = tipo === "mundo" ? "ASSOCIAÇÃO" : "SISTEMA",
) {
  if (!texto) return;
  const canal =
    tipo === "mundo"
      ? "mundo"
      : tipo === "extraordinario"
        ? "centro"
        : "pessoal";
  if (
    filas[canal].some((n) => n.texto === texto) ||
    atuais[canal]?.nota.texto === texto
  )
    return;
  enfileirar({
    canal,
    texto,
    origem,
    categoria: "geral",
    nivel:
      canal === "mundo" ? "mundo" : canal === "centro" ? "importante" : "comum",
    prioridade: 0,
  });
}

export function notificar(
  categoria,
  texto,
  { nivel = "comum", detalhe = "", acao, agrupar = texto } = {},
) {
  if (!Object.hasOwn(EVENTOS, categoria) || !texto) return;
  const [, , prioridade] = EVENTOS[categoria];
  const arquivo = s.sistema.historico;
  const agora = Date.now();
  const repetida = arquivo.find(
    (n) =>
      n.categoria === categoria &&
      n.grupo === agrupar &&
      agora - n.quando < 4200,
  );
  if (repetida) {
    repetida.quantidade = Math.min(9999, repetida.quantidade + 1);
    repetida.quando = agora;
    repetida.texto = texto;
    repetida.lida = false;
    arquivo.splice(arquivo.indexOf(repetida), 1);
    arquivo.unshift(repetida);
  }
  const registro = repetida ?? {
    categoria,
    texto,
    quando: agora,
    quantidade: 1,
    lida: false,
    grupo: agrupar,
  };
  if (!repetida) arquivo.unshift(registro);
  if (arquivo.length > 60) arquivo.pop();
  salvar();

  const canal = nivel === "comum" ? "pessoal" : "centro";
  const fila = filas[canal];
  const ativa = atuais[canal];
  if (ativa?.nota.registro === registro) {
    ativa.tempo = Math.max(ativa.tempo, 1.8);
    return;
  }
  if (fila.some((n) => n.registro === registro)) return;
  enfileirar({
    canal,
    categoria,
    nivel,
    texto,
    prioridade,
    detalhe,
    acao,
    registro,
    origem: s.sistema.manifesto ? "SISTEMA · INTERVALO" : "REGISTRO DO CAÇADOR",
  });
}

export function vozDoSistema(texto, destaque = false) {
  notificar(destaque ? "narrativa" : "geral", texto, {
    nivel: destaque ? "cinema" : "comum",
  });
}

export const contarNaoLidas = () =>
  s.sistema.historico.reduce((total, n) => total + Number(!n.lida), 0);

export function marcarHistoricoLido() {
  if (!contarNaoLidas()) return;
  for (const nota of s.sistema.historico) nota.lida = true;
  salvar();
}

function desenharNota(area, nota) {
  area.replaceChildren();
  const cartao = el("div", "", area);
  cartao.className = nota.canal === "mundo" ? "toast" : "toast sistema-toast";
  const [categoria, cor] = EVENTOS[nota.categoria];
  cartao.dataset.cor = cor;
  cartao.dataset.nivel = nota.nivel;
  el("small", nota.origem, cartao);
  if (nota.registro)
    el("span", categoria, cartao).className = "sistema-categoria";
  const frase = el("strong", nota.registro?.texto ?? nota.texto, cartao);
  if (nota.detalhe) el("p", nota.detalhe, cartao);
  if (nota.nivel === "cinema") {
    const rastro = el("span", "", cartao);
    rastro.className = "sistema-rastro";
    rastro.setAttribute("aria-hidden", "true");
  }
  if (nota.acao)
    bt(
      nota.acao.rotulo,
      () => {
        atuais[nota.canal] = null;
        area.hidden = true;
        nota.acao.executar();
      },
      cartao,
    ).className = "sistema-acao";
  return frase;
}

function mostrar(canal, dt, suspenso) {
  const area = document.getElementById(AREAS[canal]);
  const permitido =
    canal === "mundo" ||
    s.cfg.notificacoes === "todas" ||
    (s.cfg.notificacoes === "essenciais" && canal === "centro");
  if (!permitido) {
    filas[canal].length = 0;
    atuais[canal] = null;
  }
  if (suspenso || !permitido) {
    area.hidden = true;
    return;
  }
  let ativa = atuais[canal];
  if (ativa) {
    area.hidden = false;
    ativa.tempo -= dt;
    if (ativa.tempo > 0) {
      const { registro } = ativa.nota;
      if (registro) {
        const texto =
          registro.texto +
          (registro.quantidade > 1 ? ` · ×${registro.quantidade}` : "");
        if (ativa.frase.textContent !== texto) ativa.frase.textContent = texto;
      }
      area.classList.toggle("dissolvendo", ativa.tempo <= 0.35);
      return;
    }
  }
  const nota = filas[canal].shift();
  if (!nota) {
    area.hidden = true;
    atuais[canal] = null;
    return;
  }
  area.classList.remove("dissolvendo");
  const frase = desenharNota(area, nota);
  atuais[canal] = { nota, tempo: nota.restante ?? TEMPO[nota.nivel], frase };
  area.hidden = false;
  if (canal === "mundo") sfx(225, 0.24, "sine", 490);
  else if (nota.registro && !nota.restante)
    somNotificacao(EVENTOS[nota.categoria][1], nota.nivel);
}

export function atualizarSistema(dt) {
  if (runtime.faixa?.t > 0 && runtime.faixa !== ultimaFaixa) {
    ultimaFaixa = runtime.faixa;
    if (!runtime.faixa.registrada) avisar("pessoal", runtime.faixa.txt);
  }
  mostrar("mundo", dt, false);
  mostrar("centro", dt, Boolean(runtime.aba));
  mostrar("pessoal", dt, Boolean(runtime.aba || atuais.centro));
  const selo = document.querySelector("[data-mensagens-sistema]");
  if (selo) {
    const n = contarNaoLidas();
    const texto = n > 99 ? "99+" : String(n);
    selo.hidden = !n;
    if (selo.textContent !== texto) selo.textContent = texto;
  }
}

export function historicoSistema(pai) {
  el("h3", "Histórico do Sistema", pai);
  const arquivo = s.sistema.historico;
  if (!arquivo.length)
    el("p", "Os acontecimentos registrados aparecerão aqui.", pai);
  const lista = el("ol", "", pai);
  lista.className = "registro-sistema";
  for (const nota of arquivo) {
    const item = el("li", "", lista);
    const [categoria, cor] = EVENTOS[nota.categoria] ?? EVENTOS.geral;
    item.dataset.cor = cor;
    el(
      "small",
      `${categoria} · ${new Date(nota.quando).toLocaleString("pt-BR")}`,
      item,
    );
    el(
      "p",
      nota.texto + (nota.quantidade > 1 ? ` · ×${nota.quantidade}` : ""),
      item,
    );
  }
}
