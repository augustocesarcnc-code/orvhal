import { alterarMaterial } from "./materiais.js";
import { s } from "./save.js";
import { runtime } from "./runtime.js";
import { dia } from "./quests.js";
import { meuRank } from "./progression.js";
import { fenda, TEMAS } from "./dungeons.js";
import { notificar } from "./sistema.js";
import { premiarSistema } from "./system-journey.js";
import { abrirSecaoSistema } from "./system-panel.js";

const abrirMissao = {
  rotulo: "Ver missão",
  executar: () => abrirSecaoSistema("Missões"),
};

export function atualizarDiariaSistema() {
  if (!s.sistema.manifesto) return;
  const hoje = dia();
  let registro = s.sistema.diario;
  if (registro?.dia !== hoje.dia) {
    registro = s.sistema.diario = {
      dia: hoje.dia,
      concluido: false,
      pronta: false,
    };
    notificar(
      "missao",
      "Registro de campo recebido · derrote oito inimigos em Fendas.",
    );
  }
  if (hoje.mortes >= 8 && !registro.pronta && !registro.concluido) {
    registro.pronta = true;
    notificar("recompensa", "Registro diário pronto para resgate no Sistema.");
  }
}

const encerrar = (fase) => {
  const ocorrencia = s.sistema.ocorrencia;
  runtime.ameacaSistema = null;
  ocorrencia.fase = fase;
  if (fase === "pronta") {
    notificar(
      "concluida",
      `A assinatura de ${ocorrencia.nome} foi estabilizada.`,
    );
    notificar(
      "recompensa",
      ocorrencia.avancada
        ? "Contenção avançada · 7 ecos, 4 Créditos e uma Pedra Rúnica."
        : "Protocolo de Contenção · 4 ecos e 2 Créditos do Sistema disponíveis.",
      { nivel: "importante", acao: abrirMissao },
    );
  } else {
    notificar(
      "geral",
      "O protocolo se desfez. Nenhuma penalidade foi aplicada.",
    );
  }
};

export function perderOcorrencia() {
  if (s.sistema.ocorrencia?.fase === "ativa") encerrar("encerrada");
}

export function atualizarOcorrencia(dt) {
  if (
    !s.sistema.manifesto ||
    !runtime.ativo ||
    runtime.treino ||
    runtime.defesaRuptura
  )
    return;
  const ativa = runtime.ameacaSistema;
  if (ativa) {
    ativa.restante -= dt;
    if (ativa.restante <= 0) encerrar("encerrada");
    const tempo = document.querySelector("[data-prazo-sistema]");
    if (tempo) {
      const texto = `Prazo restante: ${Math.max(0, Math.ceil(ativa.restante))} s`;
      if (tempo.textContent !== texto) tempo.textContent = texto;
    }
    return;
  }
  const registro = s.sistema.ocorrencia;
  if (registro?.dia === dia().dia || registro?.fase === "pronta") return;
  const ameaca = runtime.ms.find(
    (m) =>
      m.nasce <= 0 &&
      m.vida > 0 &&
      (m.elite || (s.segundoDespertar && m.contraface >= 2) ||
        (m.chefe && fenda > meuRank() && fenda <= meuRank() + 2)),
  );
  if (!ameaca) return;
  const avancada = Boolean(s.segundoDespertar && ameaca.contraface >= 2);
  const nome = ameaca.nome ?? (ameaca.elite ? "Guardião da Capela" : TEMAS[fenda][1]);
  const limite = avancada ? 75 : ameaca.elite ? 90 : 120;
  s.sistema.ocorrencia = { nome, dia: dia().dia, fase: "ativa", limite, avancada };
  runtime.ameacaSistema = { ameaca, restante: limite };
  notificar("emergencia", "Protocolo de Contenção ativado.", {
    nivel: "importante",
    acao: abrirMissao,
    detalhe: `Derrote ${nome} em até ${limite} s de combate. Recompensa: ${avancada ? "7 ecos, 4 Créditos e uma Pedra Rúnica" : "4 ecos e 2 Créditos do Sistema"}. Sem penalidade por falha.`,
  });
}

export function registrarContencao(monstro) {
  if (runtime.ameacaSistema?.ameaca !== monstro) return;
  encerrar(runtime.ameacaSistema.restante > 0 ? "pronta" : "encerrada");
}

export function receberContencao() {
  const registro = s.sistema.ocorrencia;
  if (registro?.fase !== "pronta") return false;
  registro.fase = "recebida";
  if (registro.avancada) {
    premiarSistema({ ecos: 7, sigilos: 4 });
    alterarMaterial("runa", 1);
  } else premiarSistema({ ecos: 4, sigilos: 2 });
  notificar(
    "recompensa",
    registro.avancada ? "Contenção avançada resgatada · +7 ecos, +4 Créditos e uma Pedra Rúnica."
      : "Protocolo de Contenção resgatado · +4 ecos, +2 Créditos do Sistema.",
  );
  return true;
}
