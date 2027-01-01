import { modoOficial, fichaOficial, açãoOficial } from "./aventura-oficial.js";
import { abrirMundo } from "./mundo-certificado.js";
import { ganhar } from "./items.js";
import {
  aprenderEgide, custoEvolucao, dispensarEntidade, evoluirEntidade,
  extrairEssencia, invocarEntidade, limiteInvocacoes, nomearEntidade, nomeEntidade,
  podeInvocar, preferirEntidade, registroEntidade,
} from "./reliquias.js";
import { ENTIDADES } from "./entidades-catalogo.js";
import { ESPECIALIZACOES } from "./especializacoes.js";
import { aprenderTalento, custoTalento, grauTalento, podeAprenderTalento } from "./skills.js";
import { alterarMaterial, quantidade } from "./materiais.js";
import { receberContencao, atualizarDiariaSistema } from "./system-missions.js";
import { eventoAtual } from "./incursoes.js";
import { s } from "./save.js";
import { el, bt } from "./dom.js";
import { runtime } from "./runtime.js";
import { abrir, feito, menu, abaStatus, abaPoderes } from "./interface.js";
import { CLASSES } from "./catalogs.js";
import { CAPITULOS, grauPratica, premiarSistema } from "./system-journey.js";
import { iniciarProva, PROVAS, podeEvoluirClasse, podeAbrirContraface, podeOuvirTestemunha } from "./system-trials.js";
import { TITULOS_SISTEMA } from "./system-state.js";
import { HAB } from "./skills.js";
import { dia } from "./quests.js";
import { historicoSistema, notificar, marcarHistoricoLido } from "./sistema.js";
import { tarefasDoSistema } from "./missoes.js";
import { vidaMax } from "./player.js";

let aba = "Jornada";
const abas = [
  "Jornada",
  "Missões",
  "Status e atributos",
  "Habilidades",
  "Recompensas",
  "Arquivo dimensional",
  "Exército",
  "Provas",
  "Histórico",
];

function secao(pai, etiqueta, titulo, texto) {
  const area = el("section", "", pai);
  area.className = "intervalo-cartao";
  el("small", etiqueta, area);
  el("h3", titulo, area);
  if (texto) el("p", texto, area);
  return area;
}

function jornada(pai) {
  const progresso = s.sistema.capitulo;
  const atual = CAPITULOS[progresso];
  const area = secao(pai, "CAMPANHA PRINCIPAL", atual.nome, atual.texto);
  el("p", atual.objetivo, area).className = "intervalo-objetivo";
  if (progresso === 0) {
    el(
      "p",
      "Em Veyr, procure Maelis junto à placa da Associação, a oeste do portal. Entre e fale com Seren no balcão à esquerda.",
      area,
    );
    if (!s.classe)
      bt("Completar criação do personagem", () => abrir("perso"), area);
  }
  if (progresso === 3)
    bt(
      "Ver provas do Sistema",
      () => {
        aba = "Provas";
        menu();
      },
      area,
    ).className = "primario";
  if (progresso) {
    const resumo = el("details", "", pai);
    resumo.className = "intervalo-cartao";
    el("summary", "Capítulos já percorridos", resumo);
    for (const c of CAPITULOS.slice(0, progresso)) {
      el("h4", c.nome, resumo);
      el("p", c.texto, resumo);
    }
  }
}

function diario(pai) {
  atualizarDiariaSistema();
  const sistema = s.sistema;
  const hoje = dia();
  const entregue = sistema.diario?.dia === hoje.dia && sistema.diario.concluido;
  const area = secao(
    pai,
    "MISSÃO DIÁRIA",
    "Registrar atividade de campo",
    `Derrote oito inimigos em Fendas. ${Math.min(8, hoje.mortes)}/8 · 5 ecos, 3 Créditos do Sistema, 1 ponto e recuperação de vitalidade.`,
  );
  bt(
    entregue ? "Recompensa recebida" : "Receber recompensa diária",
    () => {
      if (
        hoje !== dia() ||
        hoje.mortes < 8 ||
        (sistema.diario?.dia === hoje.dia && sistema.diario.concluido)
      )
        return;
      sistema.diario = { dia: hoje.dia, concluido: true, pronta: true };
      premiarSistema({ ecos: 5, sigilos: 3, pontos: 1, cura: 0.5 });
      notificar("concluida", "Registro diário concluído.");
      notificar(
        "recompensa",
        "5 ecos, 3 Créditos do Sistema, 1 ponto e recuperação de vitalidade.",
      );
      feito();
    },
    area,
    entregue || hoje.mortes < 8,
  );
}

function ocorrencia(pai) {
  const r = s.sistema.ocorrencia;
  if (!r) return;
  const painel = secao(
    pai,
    "PROTOCOLO DE CONTENÇÃO",
    r.nome,
    "Derrote a ameaça dentro do prazo. Sem penalidade por falha.",
  );
  painel.classList.add("intervalo-emergencia");
  if (r.fase === "ativa")
    el(
      "p",
      `Prazo restante: ${Math.ceil(runtime.ameacaSistema?.restante ?? 0)} s`,
      painel,
    ).dataset.prazoSistema = "";
  if (r.fase === "encerrada") el("p", "Protocolo encerrado.", painel);
  if (r.fase === "recebida") el("p", "Recompensa recebida.", painel);
  if (r.fase === "pronta")
    bt(
      r.avancada ? "Resgatar 7 ecos, 4 Créditos e uma Pedra Rúnica" : "Resgatar 4 ecos e 2 Créditos do Sistema",
      () => {
        if (receberContencao()) feito();
      },
      painel,
    ).className = "primario";
}

function missoes(pai) {
  diario(pai);
  ocorrencia(pai);
  const sistema = s.sistema;
  if (sistema.prova) {
    secao(
      pai,
      "PROVA EM CURSO",
      PROVAS[sistema.prova.tipo].nome,
      "Conclua o objetivo e atravesse o portal. O prazo e as penalidades constam na aba Provas.",
    );
  }
  for (const [id, texto] of [
    ["limiar", "Sobreviveu no limiar da vitalidade"],
    ["superior", "Derrotou um guardião de rank superior"],
    ["passagem", "Descobriu uma passagem secreta"],
    [
      "ressonancia",
      "Desbloqueou o Pulso do Intervalo pelo domínio de habilidade",
    ],
    ["pulsoInteiro", "Fechou uma Fenda sem usar poções"],
  ]) {
    if (sistema.marcas[id]) secao(pai, "CONDIÇÃO OCULTA ATENDIDA", texto, "");
  }
  if (sistema.emergencia && eventoAtual()?.id === sistema.emergencia)
    secao(
      pai,
      "EMERGÊNCIA ATIVA",
      "O nome que faltava",
      "Proteja Veyr pela Central de Incursões. Recompensa: 8 ecos, 4 Créditos do Sistema e recuperação de vitalidade.",
    );
  if (s.segundoDespertar) {
    const hoje = dia();
    const feitoHoje = sistema.avancadaDia === hoje.dia;
    const objetivo = secao(pai, "MISSÃO DIÁRIA AVANÇADA", "Leitura em campo",
      `Registre duas Fendas fechadas em um dia · ${Math.min(2, hoje.fendas)}/2 · 3 Créditos do Sistema e uma Pedra de Essência.`);
    bt(feitoHoje ? "Leitura recebida" : "Receber leitura em campo", () => {
      if (sistema.avancadaDia === hoje.dia || hoje !== dia() || hoje.fendas < 2) return;
      sistema.avancadaDia = hoje.dia;
      premiarSistema({ sigilos: 3 });
      alterarMaterial("essencia", 1);
      notificar("recompensa", "Leitura em campo confirmada · 3 Créditos e uma Essência.");
      feito();
    }, objetivo, feitoHoje || hoje.fendas < 2);
    if (sistema.camaraNivel >= 3 && Object.keys(sistema.entidades).some(id => id !== "varkel")) {
      const lacre = secao(pai, "MISSÃO OCULTA", "Os nomes que permanecem",
        "Três Contrafaces vencidas e uma essência capturada. O Sistema reconheceu o vínculo.");
      bt(sistema.concordancia ? "Lacre recebido" : "Receber lacre da Contraface", () => {
        if (sistema.concordancia) return;
        sistema.concordancia = true;
        premiarSistema({ sigilos: 5 });
        ganhar("elmo", 3, undefined, "elmo-contraface");
        notificar("recompensa", "Lacre concedido · Máscara do Fio Partido +0.");
        feito();
      }, lacre, sistema.concordancia);
    }
  }
  tarefasDoSistema(pai);
}

function arquivo(pai) {
  const sistema = s.sistema;
  const bolsa = secao(
    pai,
    "INVENTÁRIO DIMENSIONAL",
    "Arquivo do Intervalo",
    `${sistema.chaves.dupla} Chave(s) Bifurcada(s) · ${sistema.chaves.vigilia} Chave(s) de Vigília · ${sistema.memoria} Fragmento(s) de memória`,
  );
  if (sistema.memoria)
    bt(
      "Dissolver fragmento · +4 Créditos do Sistema",
      () => {
        if (!sistema.memoria) return;
        sistema.memoria--;
        sistema.sigilos += 4;
        feito();
      },
      bolsa,
    );
  const loja = secao(
    pai,
    "LOJA DO SISTEMA",
    "Permuta de Créditos do Sistema",
    "As ofertas respondem à sua ressonância.",
  );
  for (const [nome, custo, disponivel, comprar] of [
    [
      "Chave Bifurcada",
      6,
      () => sistema.capitulo >= 3 && sistema.chaves.dupla < 99,
      () => sistema.chaves.dupla++,
    ],
    [
      "Chave de Vigília",
      5,
      () => sistema.ecos >= 15 && sistema.chaves.vigilia < 99,
      () => sistema.chaves.vigilia++,
    ],
    [
      "Restaurar 40% de vitalidade",
      3,
      () => runtime.h.vida > 0 && runtime.h.vida < vidaMax(),
      () => premiarSistema({ cura: 0.4 }),
    ],
  ]) {
    bt(
      `${nome} · ${custo} Créditos do Sistema`,
      () => {
        if (!disponivel() || sistema.sigilos < custo) return;
        sistema.sigilos -= custo;
        comprar();
        notificar("recompensa", `Permuta concluída · ${nome}.`);
        feito();
      },
      loja,
      !disponivel() || sistema.sigilos < custo,
    );
  }
  const runas = secao(pai, "PEDRAS RÚNICAS", "Égide Rúnica",
    sistema.egide ? "Aprendida · K em combate · 22 de mana · recarga de 15 s."
      : "Absorva uma Pedra Rúnica da Fenda Vermelha para aprender uma barreira.");
  if (!sistema.egide)
    bt("Absorver Pedra Rúnica", () => { if (aprenderEgide()) feito(); }, runas, !quantidade("runa"));
  const titulos = secao(
    pai,
    "IDENTIDADE",
    "Títulos",
    sistema.titulos.length
      ? "Escolha um título ativo."
      : "Títulos são revelados por feitos de campo.",
  );
  for (const id of sistema.titulos) {
    const t = TITULOS_SISTEMA[id];
    const on = id === sistema.titulo;
    bt(
      `${on ? "Retirar" : "Equipar"} · ${t.nome} · +${t.ataque || t.defesa} ${t.ataque ? "ataque" : "defesa"}`,
      () => {
        s.sistema.titulo = on ? null : id;
        feito();
      },
      titulos,
      runtime.ativo,
    );
  }
}

function exercito(pai) {
  const cab = secao(pai, "CATÁLOGO DE ECOS", "Exército do Limiar",
    `${runtime.invocacoes.length}/${limiteInvocacoes()} em campo · L convoca a primeira entidade disponível. As entidades retornam ao arquivo ao sair da área.`);
  if (!s.segundoDespertar) el("p", "Auren pode reconhecer o Segundo Despertar após a Fenda Vermelha.", cab);
  const grade = el("div", "", pai);
  grade.className = "ecos-grade";
  for (const [id, perfil] of Object.entries(ENTIDADES)) {
    const registro = registroEntidade(id), eco = runtime.ecosCaptura[id];
    const ativo = runtime.invocacoes.some(a => a.entidade === id);
    const cartao = secao(grade, `RANK ${perfil.rank} · ${perfil.funcao}`, nomeEntidade(id),
      perfil.texto);
    if (!registro) {
      if (eco) bt(`Extrair ${perfil.nome} · ${Math.round(eco.chance * 100)}%`, () => {
        extrairEssencia(id);
        menu();
      }, cartao).className = "primario";
      else el("p", "A assinatura ainda não foi encontrada.", cartao);
      continue;
    }
    el("p", `Grau ${registro.grau}/3${registro.grau === 3 && perfil.comando ? " · Comandante" : ""} · ${perfil.mana} de mana · ${12 + registro.grau * 2} s em campo · recarga de 36 s`, cartao);
    const rotulo = el("label", "Nome da entidade ", cartao);
    const nome = el("input", "", rotulo);
    nome.maxLength = 24;
    nome.value = registro.nome ?? "";
    nome.placeholder = perfil.nome;
    bt("Salvar nome", () => { if (nomearEntidade(id, nome.value)) menu(); }, cartao);
    bt(ativo ? "Dispensar" : "Convocar", () => {
      if (ativo ? dispensarEntidade(id) : invocarEntidade(id)) menu();
    }, cartao, !ativo && !podeInvocar(id));
    const preferida = s.sistema.entidadePreferida === id;
    bt(preferida ? "Principal · L" : "Priorizar em L", () => {
      if (preferirEntidade(id)) menu();
    }, cartao, preferida);
    if (registro.grau < 3) bt(`Evoluir · ${custoEvolucao(id)} Créditos`,
      () => { if (evoluirEntidade(id)) menu(); }, cartao, s.sistema.sigilos < custoEvolucao(id));
  }
}

function habilidades(pai) {
  const sistema = s.sistema;
  abaPoderes(pai);
  const especialidade = ESPECIALIZACOES[s.classe];
  if (especialidade) {
    const arvore = secao(pai, "ÁRVORE DE ESPECIALIZAÇÃO", especialidade.nome,
      `Habilidade-base: ${HAB[especialidade.pratica][0]} · prática ${grauPratica(especialidade.pratica)}/5.`);
    const passos = el("ol", "", arvore);
    const passivo = { guardiao: "recarga da Barreira reduzida", clerigo: "cura base +10%" };
    const suprema = s.classe === "guardiao" ? "barreira suprema dura mais 2 s" : "dano base da suprema +12%";
    [`Fundamento · ${passivo[s.classe] ?? "potência da habilidade-base +10%"}`,
      `${especialidade.secreto} · P · ${especialidade.descricao}`, `Suprema Ascendente · ${suprema}`]
      .forEach((nome, i) => {
        const no = el("li", nome, passos);
        if (i < grauTalento()) el("small", "Aprendido", no);
        else if (i === grauTalento()) {
          el("small", `Prática ${i + 1} e conclusão do Pulso Duplo`, no);
          bt(`Desbloquear · ${custoTalento()} Créditos`, () => { if (aprenderTalento()) menu(); },
            no, !podeAprenderTalento()).className = "primario";
        }
      });
  }
  const pratica = secao(
    pai,
    "PRÁTICA",
    "Memória muscular",
    "A cada dez usos válidos a habilidade ganha potência e reduz a recarga, até o grau 5.",
  );
  for (const [i, h] of HAB.entries()) {
    el(
      "p",
      `${h[0]} · ${grauPratica(i)}/5 · ${sistema.usos[i]}/50 usos`,
      pratica,
    );
  }
  if (sistema.marcas.ressonancia)
    el(
      "p",
      "Pulso do Intervalo · Y · causa dano e retarda inimigos próximos.",
      pratica,
    );
}

function provas(pai) {
  const sistema = s.sistema;
  if (runtime.provaAtiva) {
    secao(
      pai,
      "PROVA EM CURSO",
      PROVAS[runtime.provaAtiva.tipo].nome,
      "Siga as orientações do painel de campo até o portal de saída.",
    );
    return;
  }
  const bloqueado = runtime.ativo || sistema.capitulo < 3;
  const grade = el("div", "", pai);
  grade.className = "intervalo-grade";
  const dupla = secao(
    grade,
    "FENDA DUPLA",
    "Duas Margens",
    "Atravesse duas câmaras encadeadas. A segunda preserva sua vitalidade da primeira. Limite de 12 min.",
  );
  bt(
    "Abrir Fenda dupla",
    () => void iniciarProva("dupla"),
    dupla,
    bloqueado || !sistema.chaves.dupla,
  ).className = "primario";
  const vigilia = secao(
    grade,
    "SOBREVIVÊNCIA",
    "A Vigília",
    "Suporte 45 s de ondas. Elimine os inimigos restantes e saia. Falha ou abandono consome até 2 Créditos do Sistema, além da chave.",
  );
  bt(
    "Iniciar Vigília",
    () => void iniciarProva("vigilia"),
    vigilia,
    bloqueado || !sistema.chaves.vigilia || sistema.ecos < 15,
  );
  if (s.segundoDespertar && s.classe) {
    const descrição = { guerreiro: "+3 de ataque base", arqueiro: "+3 de ataque base",
      mago: "+8 de mana", clerigo: "+8 de mana", guardiao: "+4 de defesa base",
      assassino: "+3 pontos percentuais de crítico" };
    const evolucao = secao(grade, "ESPECIALIZAÇÃO", "Provação do Pulso Duplo",
      `48 segundos de ondas · ${descrição[s.classe]} para a classe atual · entrada de 4 Créditos do Sistema.`);
    bt(sistema.evolucoes.includes(s.classe) ? "Especialização registrada" : "Iniciar evolução de classe",
      () => void iniciarProva("evolucao"), evolucao, bloqueado || !podeEvoluirClasse());
  }
  if (s.segundoDespertar) {
    const nivel = Math.min(3, sistema.camaraNivel + 1);
    const camara = secao(grade, "FENDA INDIVIDUAL", "Câmara da Contraface",
      `Profundidade ${nivel}/3 · Neral ajusta o ataque à sua posição e muda de fase duas vezes. Requer concluir o Pulso Duplo. Entrada individual por até 6 min.`);
    bt("Abrir Câmara da Contraface", () => void iniciarProva("individual"), camara,
      bloqueado || !podeAbrirContraface()).className = "primario";
  }
  if (sistema.marcas.testemunha) {
    const marca = secao(grade, "CONVOCAÇÃO PRIVADA", "A Testemunha Sem Nome",
      "A assinatura detectada durante a ruptura espera em uma passagem da Contraface. Derrote o carcereiro e sua escolta. Requer concluir o Pulso Duplo.");
    bt(sistema.marcas.testemunhaLiberta ? "Testemunha libertada" : "Seguir a assinatura",
      () => void iniciarProva("individual", "testemunha"), marca, bloqueado || !podeOuvirTestemunha());
  }
  if (sistema.penalidade) {
    const camara = secao(grade, "CONTENÇÃO", "Câmara de Compensação",
      "Persista por 32 segundos e alcance o portal após vencer os ecos restantes.");
    bt("Entrar na Câmara de Compensação", () => void iniciarProva("penalidade"), camara, bloqueado);
  }
  const classe = secao(
    grade,
    "MUDANÇA DE CLASSE",
    "A Outra Assinatura",
    "Conclua a Cripta sozinho em até 8 min. Cada classe escolhe o guardião e o padrão final de ataque. Falha ou abandono consome até 2 Créditos do Sistema.",
  );
  if (sistema.ramos.length)
    el(
      "p",
      "Mudanças registradas: " +
        sistema.ramos.map((id) => CLASSES[id][0]).join(", "),
      classe,
    );
  const destino = el("select", "", el("label", "Classe desejada ", classe));
  for (const [id, [nome]] of Object.entries(CLASSES)) {
    if (id !== s.classe) el("option", nome, destino).value = id;
  }
  const regras = el("p", "", classe);
  const atualizarDesafio = () => {
    const desafio = ESPECIALIZACOES[destino.value];
    regras.textContent = desafio ? `${desafio.prova} · ${desafio.perfil}` : "";
  };
  destino.onchange = atualizarDesafio;
  atualizarDesafio();
  bt(
    "Aceitar prova de classe",
    () => void iniciarProva("classe", destino.value),
    classe,
    bloqueado || !s.classe || s.lv < 6,
  );
}

export function abrirSecaoSistema(nome) {
  if (!abas.includes(nome)) return;
  aba = nome;
  if (aba === "Histórico") marcarHistoricoLido();
  if (runtime.aba === "sistema") menu();
  else abrir("sistema");
}

export function telaSistema(pai) {
  pai.classList.add("intervalo");
  if (modoOficial()) {
    const ficha = fichaOficial();
    jornada(pai);
    if (ficha.especializacao) bt("Abrir habilidades e talentos",()=>abrir("poder"),pai);
    const hoje = new Date().toISOString().slice(0,10);
    const tarefa = ficha.diario?.dia === hoje ? ficha.diario : null;
    const missões = secao(pai,"INTERVALO","Tarefa diária",`${tarefa?.vitorias ?? 0}/2 vitórias oficiais · 25 Cristais de Mana e 3 Créditos do Sistema`);
    bt(tarefa?.recebido ? "Recompensa recebida" : "Receber recompensa diária",
      ()=>void açãoOficial("claimDaily"), missões, !tarefa || tarefa.vitorias<2 || tarefa.recebido);
    if (ficha.contencao) {
      const relatório = ficha.contencao;
      const protocolo = secao(pai,"PROTOCOLO DE CONTENÇÃO",relatório.guardiao,"Recompensa · 2 Créditos do Sistema");
      bt(relatório.recebido ? "Contenção resgatada" : "Receber contenção",
        ()=>void açãoOficial("claimContainment",{encounter:relatório.encontro}),protocolo,relatório.recebido);
    }
    const limites = secao(pai,"PROVAS","Portais do Intervalo");
    if (ficha.rank>=1 && ficha.capitulo>=3) bt("Abrir Fenda dupla",()=>void abrirMundo(1,"dupla"),limites);
    if (ficha.capitulo>=3) {
      const créditos = ficha.creditosSistema ?? 0;
      const classes = el("select","",el("label","Classe desejada ",limites));
      for (const [id,info] of Object.entries(CLASSES))
        if (id!==s.classe) el("option",info[0],classes).value = id;
      bt("Aceitar prova de classe",()=>void iniciarProva("classe",classes.value),limites,ficha.nivel<6);
      bt("Chave de Vigília · 5 Créditos do Sistema",()=>void açãoOficial("purchaseTrialKey"),limites,créditos<5);
      bt("Iniciar Vigília",()=>void iniciarProva("vigilia"),limites,!ficha.chavesOficiais?.vigilia ||
        ficha.vitorias.reduce((a,b)=>a+b,0)<3);
      if (ficha.compensacao) bt("Abrir Câmara de Compensação",()=>void iniciarProva("penalidade"),limites);
      el("p","Vigília, mudança de classe e Pulso Duplo reservam até dois Créditos durante a tentativa. Estes Créditos retornam na vitória.",limites);
    }
    if (ficha.despertar) {
      bt("Abrir Fenda individual",()=>void abrirMundo(2,"individual"),limites);
      if(ficha.rank>=3) bt("Abrir Fenda secreta",()=>void abrirMundo(3,"secreta"),limites);
      if (ficha.especializacao && ficha.testemunhaConvocada && !ficha.testemunhaLiberta)
        bt("Ouvir a Testemunha Sem Nome",()=>void iniciarProva("individual","testemunha"),limites);
      if(!ficha.especializacao && ficha.capitulo>=3) bt("Iniciar Provação do Pulso Duplo",
        ()=>void iniciarProva("evolucao"),limites,(ficha.creditosSistema ?? 0)<4);
    }
    const exército = secao(pai,"EXÉRCITO","Entidades do Intervalo",
      `${ficha.creditosSistema ?? 0} Créditos do Sistema · use L para convocar ou I para escolher em combate.`);
    for (const [id,eco] of Object.entries(ficha.ecosEntidades ?? {})) {
      bt("Extrair · "+ENTIDADES[id].nome,()=>void açãoOficial("extractEntity",{entity:id,encounter:eco.encounter}),exército);
    }
    if (ficha.ultimaExtracao?.entity)
      el("p",ficha.ultimaExtracao.success ? "A entidade reconheceu sua assinatura." : "O eco se desfez.",exército);
    for (const [id,entidade] of Object.entries(ficha.entidades ?? {})) {
      const perfil = ENTIDADES[id];
      const cartão = secao(exército,"RANK "+perfil.rank,entidade.name || perfil.nome,perfil.texto);
      const custo = 4+3*entidade.grade;
      el("p",`Grau ${entidade.grade}/3${entidade.grade===3 && perfil.comando ? " · Comandante" : ""}`,cartão);
      const rótulo = el("label","Nome da entidade ",cartão);
      const campo = el("input","",rótulo);
      campo.maxLength = 24;
      campo.value = entidade.name;
      bt("Salvar nome",()=>void açãoOficial("nameEntity",{entity:id,name:campo.value}),cartão);
      bt("Priorizar convocação",()=>void açãoOficial("preferEntity",{entity:id}),cartão,ficha.entidadePreferida===id);
      bt(`Evoluir por ${custo} Créditos`,()=>void açãoOficial("evolveEntity",{entity:id}),cartão,
        entidade.grade===3 || (ficha.creditosSistema ?? 0)<custo);
    }
    for(const título of ficha.titulos ?? [])
      bt("Ativar título · "+título,()=>void açãoOficial("title",{title:título}),exército,ficha.titulo===título);
    const arquivo = {
      manifestacao:"A segunda inscrição se abriu. Eu conheço a data do seu próximo retorno.",
      chave:"Auren arquivou a segunda vitória. Chave Bifurcada disponível.",
      epilogo:"Seren encontrou a linha apagada. O capítulo de abertura está concluído.",
      contencao:"Protocolo de Contenção concluído.",
      limiar:"Título recebido · Sobrevivente do Limiar.",
      testemunha:"A Testemunha Sem Nome encontrou passagem. Um eco permanece com você.",
    };
    for (const evento of ficha.eventosOficiais ?? []) if (arquivo[evento]) el("p",arquivo[evento],pai);
    historicoSistema(pai);
    return;
  }
  const sistema = s.sistema;
  if (!sistema.manifesto) {
    jornada(pai);
    return;
  }
  const cab = el("div", "", pai);
  cab.className = "intervalo-resumo";
  el("strong", `Ressonância ${1 + Math.floor(sistema.ecos / 20)}`, cab);
  el("span", `${sistema.ecos} ecos`, cab);
  el("span", `${sistema.sigilos} Créditos do Sistema`, cab);
  const nav = el("nav", "", pai);
  nav.className = "trilhas-tabs";
  nav.setAttribute("aria-label", "Seções do Sistema");
  for (const nome of abas) {
    const botao = bt(
      nome,
      () => {
        abrirSecaoSistema(nome);
        document
          .querySelector('.intervalo nav button[aria-current="true"]')
          ?.focus();
      },
      nav,
    );
    botao.classList.toggle("on", nome === aba);
    if (nome === aba) botao.setAttribute("aria-current", "true");
  }
  if (aba === "Jornada") jornada(pai);
  if (aba === "Missões") missoes(pai);
  if (aba === "Status e atributos") abaStatus(el("section", "", pai));
  if (aba === "Habilidades") habilidades(pai);
  if (aba === "Recompensas") {
    diario(pai);
    ocorrencia(pai);
    bt(
      "Consultar contratos do Sistema",
      () => abrirSecaoSistema("Missões"),
      pai,
    );
  }
  if (aba === "Arquivo dimensional") arquivo(pai);
  if (aba === "Provas") provas(pai);
  if (aba === "Exército") exercito(pai);
  if (aba === "Histórico") {
    marcarHistoricoLido();
    historicoSistema(pai);
  }
}
