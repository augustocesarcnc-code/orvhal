import { fichaOficial, modoOficial, açãoOficial, ativarAventuraOficial } from "./aventura-oficial.js";
import { contaAtiva } from "./campaign-account.js";
import { sincronizarCampanha } from "./system-journey.js";
import { s } from "./save.js";
import { RK, TEMAS } from "./dungeons.js";
import { meuRank } from "./progression.js";
import { retrato } from "./inventory.js";
import { CLASSES, GUILDAS } from "./catalogs.js";
import { el, bt } from "./dom.js";
import { feito } from "./interface.js";
import { eventoAtual } from "./incursoes.js";
import { avisar } from "./sistema.js";

export const reputacao = () =>
  s.tot.f * 2 +
  (s.incursaoVitorias ?? 0) * 8 +
  (s.rupturasContidas ?? 0) * 12 +
  (s.meritoAssociacao ?? 0);

export const nomeGuilda = () => s.guildaFundada?.nome ?? GUILDAS[s.guilda]?.[0];
const faixas = ["Registrado", "Reconhecido", "Veterano", "Referência"];
const LICENCAS = {
  solo: ["Incursão solo", () => s.tot.f >= 1, "Conclua uma Fenda"],
  exploracao: ["Exploração", () => reputacao() >= 5, "Reputação 5"],
  lideranca: [
    "Liderança",
    () => meuRank() >= 1 && reputacao() >= 20,
    "Rank D e reputação 20",
  ],
  inteligencia: [
    "Inteligência",
    () => (s.descobertas?.length ?? 0) >= 1,
    "Arquive uma descoberta",
  ],
  especial: [
    "Operações especiais",
    () => meuRank() >= 5 && reputacao() >= 100,
    "Rank S e reputação 100",
  ],
  restrita: [
    "Área restrita",
    () => meuRank() >= 2 && reputacao() >= 50,
    "Rank C e reputação 50",
  ],
};

export const temLicenca = (id) =>
  Boolean(s.registroCacador && s.credenciais?.includes(id));

export function telaLicenca(pai) {
  const ficha = el("section", "", pai);
  ficha.className = "credencial-cacador";
  retrato(ficha);
  const dados = el("div", "", ficha);
  el("small", "ASSOCIAÇÃO DOS CAÇADORES · VEYR", dados);
  el("h3", s.nome, dados);
  el("p", s.registroCacador ?? "Registro pendente", dados);
  el(
    "p",
    `${CLASSES[s.classe]?.[0] ?? "Sem classe"} · Rank ${RK[meuRank()]} · Nível ${s.lv}`,
    dados,
  );
  el(
    "p",
    `Guilda: ${nomeGuilda() ?? "Independente"} · Reputação: ${reputacao()} · ${faixas[reputacao() >= 100 ? 3 : reputacao() >= 50 ? 2 : reputacao() >= 20 ? 1 : 0]}`,
    dados,
  );
  el(
    "p",
    `Especialização: ${CLASSES[s.classe]?.[0] ?? "Em formação"} · Fendas: ${s.tot.f} · Operações: ${s.operacoesConcluidas ?? 0}`,
    dados,
  );
  if (!s.registroCacador && modoOficial()) {
    bt("Emitir licença de caçador",()=>void açãoOficial("hunterLicense"),pai).className = "primario";
  } else if (!s.registroCacador && contaAtiva()) {
    el("p","Seren arquiva a ficha anterior e usa os feitos verificados pela Associação.",pai);
    bt("Emitir licença e iniciar aventura oficial",()=>void ativarAventuraOficial(),pai).className = "primario";
  } else if (!s.registroCacador) {
    bt(
      "Emitir licença de caçador",
      () => {
        s.registroCacador =
          "VEYR-" + crypto.randomUUID().slice(0, 8).toUpperCase();
        sincronizarCampanha();
        avisar("mundo", "Registro oficial de caçador expedido.");
        feito();
      },
      pai,
    ).className = "primario";
  }
  const registro = modoOficial() ? fichaOficial() : null;
  for (const [id, [nome, habilitada, requisito]] of Object.entries(LICENCAS)) {
    const item = el("article", "", pai);
    item.className = "atlas-info";
    el("h3", nome, item);
    el("p", requisito, item);
    const disponível = registro ? registro.credenciaisDisponiveis?.[id] : habilitada();
    bt(
      temLicenca(id) ? "Licença ativa" : "Credenciar",
      () => {
        if (!s.registroCacador || !disponível || temLicenca(id)) return;
        if (registro) return void açãoOficial("issueCredential",{credential:id});
        (s.credenciais ??= []).push(id);
        avisar("mundo", `Credencial expedida · ${nome}`);
        feito();
      },
      item,
      !s.registroCacador || !disponível || temLicenca(id),
    );
  }
  el("h3", "Avaliações registradas", pai);
  if (!s.avaliacoes.length) el("p", "Nenhuma avaliação arquivada.", pai);
  for (const a of s.avaliacoes)
    el(
      "p",
      `${new Date(a.quando).toLocaleDateString("pt-BR")} · Rank ${RK[a.rank]} · ${a.energia} unidades`,
      pai,
    );
}

export function telaInteligencia(pai) {
  const registro = modoOficial() ? fichaOficial() : null;
  const evento = registro ? null : eventoAtual();
  const itens = el("div", "", pai);
  itens.className = "contratos";
  const dossie = (titulo, texto) => {
    const area = el("article", "", itens);
    area.className = "atlas-info";
    el("h3", titulo, area);
    el("p", texto, area);
  };
  dossie(
    "Assinaturas desconhecidas",
    evento
      ? `${TEMAS[evento.indice][0]} · situação: ${evento.fase === "ruptura" ? "ruptura confirmada" : evento.fase === "instavel" ? "Fenda instável" : "em monitoramento"}`
      : "Aguardando nova detecção.",
  );
  dossie(
    "Criaturas e chefes",
    TEMAS.filter((_, i) => i <= meuRank())
      .map((tema) => `${tema[0]} · ${tema[1]}`)
      .join(" / "),
  );
  dossie(
    "Regiões corrompidas",
    `Rupturas contidas: ${s.rupturasContidas ?? 0}. Incursões concluídas: ${s.incursaoVitorias ?? 0}.`,
  );
  dossie(
    "Portais ocultos",
    temLicenca("inteligencia")
      ? "Operação de rastreamento liberada no Comando."
      : "Arquive uma descoberta de campo e solicite a credencial de Inteligência.",
  );
  const fontes = [
    [
      "portal",
      "Coordenadas da fenda oculta do Bosque",
      s.exploracao?.fendaOculta === true,
    ],
    [
      "assinatura",
      "Assinatura dimensional inédita",
      s.relatorios.some((r) => r.descoberta && r.resultado === "Concluída"),
    ],
    ["cripta", "Resíduo do selo da Cripta", s.tot.por[0] >= 1],
    ["ruptura", "Amostra de ruptura dimensional", s.rupturasContidas >= 1],
    ["campo", "Anomalia registrada em operação", s.operacoesConcluidas >= 1],
  ];
  for (const [id, titulo, evidênciaLocal] of fontes) {
    const verificada = registro ? registro.evidenciasPatrulha?.[id] : evidênciaLocal;
    const arquivada = s.descobertas?.includes(id);
    bt(
      arquivada ? `Arquivado · ${titulo}` : `Entregar · ${titulo}`,
      () => {
        if (!verificada || s.descobertas?.includes(id)) return;
        if (registro) return void açãoOficial("archiveDiscovery",{discovery:id});
        (s.descobertas ??= []).push(id);
        s.meritoAssociacao = (s.meritoAssociacao ?? 0) + 5;
        avisar("mundo", `Descoberta arquivada · ${titulo}`);
        if (["portal", "assinatura"].includes(id)) {
          avisar("mundo", "Novo contrato no mural · Ressonância da Cripta");
        }
        feito();
      },
      pai,
      !verificada || arquivada,
    );
  }
}
