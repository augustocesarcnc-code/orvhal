import { aprenderEgide, temVestigio, custoVestigio, desenvolverVestigio } from "./reliquias.js";
import { quantidade } from "./materiais.js";
import { receberContencao, atualizarDiariaSistema } from "./system-missions.js";
import { eventoAtual } from "./incursoes.js";
import { s } from "./save.js";
import { el, bt } from "./dom.js";
import { runtime } from "./runtime.js";
import { abrir, feito, menu, abaStatus, abaPoderes } from "./interface.js";
import { CLASSES } from "./catalogs.js";
import { CAPITULOS, grauPratica, premiarSistema } from "./system-journey.js";
import { iniciarProva, PROVAS, podeEvoluirClasse } from "./system-trials.js";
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
      "Resgatar 4 ecos e 2 Créditos do Sistema",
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
  if (temVestigio()) {
    const vestigio = secao(pai, "INVOCAÇÃO", "Vestígio de Varkel",
      `Grau ${sistema.vestigioGrau} de 3 · L em combate · 25 de mana · ${12 + sistema.vestigioGrau * 2} s de presença.`);
    bt(`Desenvolver vestígio · ${custoVestigio()} Créditos`,
      () => { if (desenvolverVestigio()) feito(); },
      vestigio, sistema.vestigioGrau >= 3 || sistema.sigilos < custoVestigio());
  }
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

function habilidades(pai) {
  const sistema = s.sistema;
  abaPoderes(pai);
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
  if (sistema.penalidade) {
    const camara = secao(grade, "CONTENÇÃO", "Câmara de Compensação",
      "Persista por 32 segundos e alcance o portal após vencer os ecos restantes.");
    bt("Entrar na Câmara de Compensação", () => void iniciarProva("penalidade"), camara, bloqueado);
  }
  const classe = secao(
    grade,
    "MUDANÇA DE CLASSE",
    "A Outra Assinatura",
    "Conclua a Cripta sozinho em até 8 min. A nova classe é concedida ao sair. Falha ou abandono consome até 2 Créditos do Sistema.",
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
  if (aba === "Histórico") {
    marcarHistoricoLido();
    historicoSistema(pai);
  }
}
