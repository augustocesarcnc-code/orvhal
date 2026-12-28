import { s, salvar } from "./save.js";
import { runtime } from "./runtime.js";
import { aliados } from "./party.js";
import { entrar, criatura, fim } from "./dungeons.js";
import { podeEquipar, ganharExclusivo, nome } from "./items.js";
import { CLASSES } from "./catalogs.js";
import { menu } from "./interface.js";
import { notificar, vozDoSistema } from "./sistema.js";
import { premiarProva, premiarSistema } from "./system-journey.js";
import { vidaMax, energiaMax } from "./player.js";

export const PROVAS = {
  dupla: { nome: "Fenda dupla · Duas Margens", minutos: 12, penalidade: 0 },
  vigilia: { nome: "Sobrevivência · A Vigília", minutos: 3, penalidade: 2 },
  classe: { nome: "Prova de mudança de classe", minutos: 8, penalidade: 2 },
  penalidade: { nome: "Câmara de Compensação", minutos: 3, penalidade: 0 },
  evolucao: { nome: "Provação do Pulso Duplo", minutos: 4, penalidade: 2 },
};

export const podeEvoluirClasse = () => Boolean(s.segundoDespertar && s.classe &&
  !s.sistema.evolucoes.includes(s.classe) && s.sistema.sigilos >= 4);

export const provaDeOndas = (tipo) => ["vigilia", "penalidade", "evolucao"].includes(tipo);

export function resolverProva(sucesso) {
  const sistema = s.sistema;
  if (!sistema.prova) return;
  const { tipo, alvo } = sistema.prova;
  const partida = runtime.provaAtiva;
  if (partida) aliados.splice(0, aliados.length, ...partida.aliados);
  runtime.provaAtiva = null;
  sistema.prova = null;
  if (sucesso) {
    if (tipo === "classe") {
      s.classe = alvo;
      if (!sistema.ramos.includes(alvo)) sistema.ramos.push(alvo);
      for (const slot of Object.keys(s.eq)) {
        const item = s.bag.find((peca) => peca.id === s.eq[slot]);
        if (item && !podeEquipar(item)) delete s.eq[slot];
      }
      premiarSistema({ ecos: 12, pontos: 1, cura: 1 });
      notificar(
        "classe",
        `Mudança de classe concluída · ${CLASSES[alvo][0]}.`,
        { nivel: "cinema" },
      );
    } else if (tipo === "evolucao") {
      if (!sistema.evolucoes.includes(alvo)) sistema.evolucoes.push(alvo);
      notificar("classe", `Especialização confirmada · ${CLASSES[alvo][0]}.`, { nivel: "cinema" });
    } else if (tipo === "penalidade") {
      sistema.penalidade = false;
      notificar("concluida", "A Câmara de Compensação liberou sua assinatura.");
    } else {
      premiarProva(tipo);
      const exclusivo =
        tipo === "dupla"
          ? ganharExclusivo("fratura")
          : ganharExclusivo("farol");
      if (exclusivo)
        notificar("recompensa", `${nome(exclusivo)} encontrado · +0.`);
      notificar("concluida", `${PROVAS[tipo].nome} concluída.`);
    }
  } else {
    const penalidade = Math.min(sistema.sigilos, PROVAS[tipo].penalidade);
    sistema.sigilos -= penalidade;
    if (["vigilia", "classe", "evolucao"].includes(tipo)) sistema.penalidade = true;
    // An interrupted campaign run refunds the story key until the chapter is complete.
    if (tipo === "dupla" && sistema.capitulo === 3)
      sistema.chaves.dupla = Math.min(99, sistema.chaves.dupla + 1);
    notificar(
      penalidade ? "penalidade" : "geral",
      penalidade
        ? `Prova encerrada · ${penalidade} Créditos do Sistema consumidos.`
        : "O Sistema registrou uma tentativa interrompida.",
    );
  }
  salvar();
}

export async function iniciarProva(tipo, alvo = "") {
  const sistema = s.sistema;
  if (
    !Object.hasOwn(PROVAS, tipo) ||
    !sistema.manifesto ||
    sistema.capitulo < 3 ||
    runtime.ativo ||
    runtime.carregando ||
    sistema.prova
  )
    return false;
  if (tipo === "classe") {
    if (
      !Object.hasOwn(CLASSES, alvo) ||
      !s.classe ||
      alvo === s.classe ||
      s.lv < 6
    )
      return false;
  } else if (tipo === "evolucao") {
    if (!podeEvoluirClasse()) return false;
    alvo = s.classe;
  } else if (tipo === "penalidade") {
    if (!sistema.penalidade) return false;
  } else if (!sistema.chaves[tipo]) return false;
  if (tipo === "vigilia" && sistema.ecos < 15) return false;

  if (!(await entrar(0, tipo))) return false;
  if (tipo === "vigilia" || tipo === "dupla") sistema.chaves[tipo]--;
  if (tipo === "evolucao") sistema.sigilos -= 4;
  sistema.prova = {
    tipo,
    alvo,
    prazo: Date.now() + PROVAS[tipo].minutos * 60_000,
  };
  runtime.provaAtiva = {
    tipo,
    etapa: 1,
    aliados: aliados.splice(0),
    restante: tipo === "penalidade" ? 32 : tipo === "evolucao" ? 48 : 45,
    reforco: 0,
    trocando: false,
  };
  if (provaDeOndas(tipo)) {
    runtime.h.x = 600;
    runtime.h.y = 648;
  }
  notificar(
    "missao",
    `${PROVAS[tipo].nome} aberta. Esta passagem reconhece uma única assinatura.`,
    { nivel: "importante" },
  );
  salvar();
  menu();
  return true;
}

export function atravessarProva() {
  const prova = runtime.provaAtiva;
  if (!prova || prova.trocando) return;
  if (Date.now() >= s.sistema.prova.prazo)
    return fim("O prazo da prova terminou.");
  if (prova.tipo === "dupla" && prova.etapa === 1) {
    prova.trocando = true;
    const { vida, energia } = runtime.h;
    void entrar(1, "dupla").then((entrou) => {
      prova.trocando = false;
      if (!entrou || runtime.provaAtiva !== prova) return;
      prova.etapa = 2;
      runtime.h.vida = Math.min(vida, vidaMax());
      runtime.h.energia = Math.min(energia, energiaMax());
      vozDoSistema(
        "A segunda margem recebeu você. A vitalidade atravessou com o mesmo pulso.",
        true,
      );
    });
    return;
  }
  resolverProva(true);
  fim("Prova do Sistema concluída.");
}

export function passoProva(dt) {
  const prova = runtime.provaAtiva;
  if (!prova || prova.trocando) return;
  if (Date.now() >= s.sistema.prova.prazo) {
    fim("O prazo da prova terminou.");
    return;
  }
  if (!provaDeOndas(prova.tipo) || runtime.saidaCripta) return;
  prova.restante = Math.max(0, prova.restante - dt);
  prova.reforco -= dt;
  if (prova.restante > 0 && prova.reforco <= 0) {
    const evolução = prova.tipo === "evolucao";
    prova.reforco = evolução ? 7 : 9;
    for (const [i, x] of [548, 599, 651].entries())
      runtime.ms.push(
        criatura(
          x,
          579 + i * 6,
          (evolução ? 68 : 22) + 3 * Math.floor(((evolução ? 48 : prova.tipo === "penalidade" ? 32 : 45) - prova.restante) / 9),
          evolução ? 14 : 6,
          false,
          evolução ? ["caveira", "esq"] : null,
        ),
      );
  }
  if (
    !prova.restante &&
    runtime.ms.length === 0 &&
    runtime.drops.length === 0
  ) {
    runtime.saidaCripta = true;
    vozDoSistema("Câmara estabilizada. Alcance o portal de saída.");
  }
}
