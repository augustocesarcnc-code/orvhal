import { modoOficial, rotaPendente } from "./aventura-oficial.js";
import { abrirMundo } from "./mundo-certificado.js";
import { COLECOES } from "./arsenal-expansao.js";
import { PECAS } from "./arsenal.js";
import { ESPECIALIZACOES } from "./especializacoes.js";
import { alterarMaterial } from "./materiais.js";
import { s, salvar } from "./save.js";
import { runtime } from "./runtime.js";
import { aliados } from "./party.js";
import { entrar, criatura, fim } from "./dungeons.js";
import { podeEquipar, ganhar, ganharExclusivo, nome } from "./items.js";
import { CLASSES } from "./catalogs.js";
import { menu } from "./interface.js";
import { notificar, vozDoSistema } from "./sistema.js";
import { premiarProva, premiarSistema } from "./system-journey.js";
import { vidaMax, energiaMax } from "./player.js";

export const PROVAS = {
  individual: { nome: "Fenda individual · Câmara da Contraface", minutos: 6, penalidade: 0 },
  dupla: { nome: "Fenda dupla · Duas Margens", minutos: 12, penalidade: 0 },
  vigilia: { nome: "Sobrevivência · A Vigília", minutos: 3, penalidade: 2 },
  classe: { nome: "Prova de mudança de classe", minutos: 8, penalidade: 2 },
  penalidade: { nome: "Câmara de Compensação", minutos: 3, penalidade: 0 },
  evolucao: { nome: "Provação do Pulso Duplo", minutos: 4, penalidade: 2 },
};

export const podeEvoluirClasse = () => Boolean(s.segundoDespertar && s.classe &&
  !s.sistema.evolucoes.includes(s.classe) && s.sistema.sigilos >= 4);

export const podeAbrirContraface = () => Boolean(s.segundoDespertar && s.sistema.evolucoes.includes(s.classe));
export const podeOuvirTestemunha = () => podeAbrirContraface() &&
  s.sistema.marcas.testemunha && !s.sistema.marcas.testemunhaLiberta;
export const provaDeOndas = (tipo) => ["vigilia", "penalidade", "evolucao"].includes(tipo);
export const provaDeArena = tipo => provaDeOndas(tipo) || tipo === "individual";

export function resolverProva(sucesso) {
  const sistema = s.sistema;
  if (!sistema.prova) return;
  const { tipo, alvo } = sistema.prova;
  const partida = runtime.provaAtiva;
  if (partida) aliados.splice(0, aliados.length, ...partida.aliados);
  runtime.provaAtiva = null;
  sistema.prova = null;
  if (sucesso && (!["classe", "evolucao"].includes(tipo) || Object.hasOwn(CLASSES, alvo))) {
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
    } else if (tipo === "individual" && partida?.testemunha) {
      sistema.marcas.testemunhaLiberta = true;
      premiarSistema({ ecos: 16, sigilos: 6 });
      alterarMaterial("runa", 1);
      notificar("concluida", "A Testemunha Sem Nome encontrou passagem. Um eco permanece com você.");
    } else if (tipo === "individual") {
      const nivel = partida?.etapa ?? 1;
      if (nivel > sistema.camaraNivel) {
        sistema.camaraNivel = nivel;
        premiarSistema({ ecos: 7 + nivel * 3, sigilos: 2 + nivel, cura: .25 });
        alterarMaterial("runa", 1);
        if (nivel === 1) notificar("habilidade", "Pulso do Intervalo agora enfraquece alvos por mais tempo na borda de sua onda.");
        if (nivel === 1) sistema.marcas.ressonancia = true;
      }
      const colecao = COLECOES[alvo || s.classe]?.find(kit => kit.contraface);
      if (nivel === 3 && colecao && Math.random() < .28) {
        const novos = colecao.modelos.filter(modelo => !s.bag.some(item => item.modelo === modelo));
        const urnas = novos.length ? novos : colecao.modelos;
        const modelo = urnas[Math.floor(Math.random() * urnas.length)];
        const peca = PECAS[modelo];
        const item = ganhar(peca.slot, peca.t, peca.tipo, modelo);
        notificar("recompensa", `${nome(item)} · troféu de linhagem em +0.`);
      }
      const exclusivo = ganharExclusivo("elmo-contraface");
      if (exclusivo) notificar("recompensa", `${nome(exclusivo)} encontrado · +0.`);
      notificar("concluida", `Contraface vencida · profundidade ${nivel}.`);
    } else if (tipo === "penalidade") {
      sistema.penalidade = false;
      notificar("concluida", "A Câmara de Compensação liberou sua assinatura.");
    } else {
      premiarProva(tipo);
      if (tipo === "dupla" && partida?.margemAvancada) {
        alterarMaterial("runa", 1);
        notificar("recompensa", "Segunda Margem estabilizada · Pedra Rúnica registrada.");
      }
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
  if (modoOficial()) {
    if (tipo === "dupla") return abrirMundo(1,"dupla");
    if (tipo === "individual") return abrirMundo(2,alvo==="testemunha" ? "testemunha" : "individual");
    if (["classe","vigilia","evolucao","penalidade"].includes(tipo))
      return abrirMundo(0,"prova",tipo,false,undefined,{trialClass:alvo});
    return rotaPendente();
  }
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
  } else if (tipo === "individual") {
    if (!podeAbrirContraface()) return false;
  } else if (tipo === "penalidade") {
    if (!sistema.penalidade) return false;
  } else if (!sistema.chaves[tipo]) return false;
  const testemunha = tipo === "individual" && alvo === "testemunha";
  if (testemunha && !podeOuvirTestemunha()) return false;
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
    margemAvancada: tipo === "dupla" && sistema.capitulo === 4,
    etapa: tipo === "individual" ? (testemunha ? 3 : Math.min(3, sistema.camaraNivel + 1)) : 1,
    testemunha,
    aliados: aliados.splice(0),
    restante: tipo === "penalidade" ? 32 : tipo === "evolucao" ? 48 : 45,
    reforco: 0,
    trocando: false,
  };
  if (provaDeArena(tipo)) {
    runtime.h.x = 600;
    runtime.h.y = 648;
  }
  if (tipo === "individual") {
    const nivel = runtime.provaAtiva.etapa;
    const guardiao = criatura(600, 581, 460 + nivel * 140, 19 + nivel * 7, true, ["vampire", "#74cabd"]);
    Object.assign(guardiao, { nome: "Neral do Fio Partido", contraface: nivel, essencia: "neral" });
    runtime.ms.push(guardiao);
    if (testemunha) {
      guardiao.nome = "Carcereiro das Vozes";
      guardiao.essencia = null;
      for (const x of [535, 665]) {
        const escolta = criatura(x, 554, 180, 14, false, ["vampire", "#b8a2e5"]);
        Object.assign(escolta, { nome: "Eco do cárcere", essencia: null });
        runtime.ms.push(escolta);
      }
      vozDoSistema("Carcereiro · A Associação encerrou seu relatório. Aqui, o último depoimento é meu.", true);
    } else {
      vozDoSistema("Neral · Você trouxe sua assinatura. Eu trouxe o que ela esconde.", true);
    }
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
        prova.margemAvancada
          ? "A segunda margem endureceu. O Vigia do Espelho prepara sua resposta."
          : "A segunda margem recebeu você. A vitalidade atravessou com o mesmo pulso.",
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
  if (runtime.saidaCripta) return;
  if (prova.tipo === "individual") {
    if (runtime.guardiaoDerrotado && !runtime.ms.length) {
      runtime.saidaCripta = true;
      vozDoSistema(prova.testemunha
        ? "O cárcere se abriu. Alcance o portal antes que as vozes regressem."
        : "Neral cedeu. Volte ao portal e feche a Contraface.");
    }
    return;
  }
  if (!provaDeOndas(prova.tipo)) return;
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
          evolução ? ESPECIALIZACOES[s.classe]?.inimigos ?? null : null,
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
