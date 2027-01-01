import CONTRATOS from "./contratos-associacao.json" with { type: "json" };
import { modoOficial, fichaOficial, açãoOficial } from "./aventura-oficial.js";
import { RK } from "./dungeons.js";
import { aliados } from "./party.js";
import { nomeGuilda, temLicenca } from "./association.js";
import { s } from "./save.js";
import { meuRank } from "./progression.js";
import { el, bt } from "./dom.js";
import { feito } from "./interface.js";
import { alterarMaterial } from "./materiais.js";
import { avisar, notificar } from "./sistema.js";

const hoje = () => new Date().toLocaleDateString("sv-SE");
const TITULOS = {
  guerreiro: "Juramento da Lâmina",
  assassino: "Passo entre Sombras",
  guardiao: "A Última Linha",
  mago: "O Primeiro Selo",
  arqueiro: "A Distância Certa",
  clerigo: "Vigília da Luz",
};

function contrato(
  pai,
  [id, grupo, nome, objetivo, valor, meta, recompensa, material],
) {
  const item = el("article", "", pai);
  item.className = "atlas-info";
  el("small", grupo, item);
  el("h3", nome, item);
  el("p", objetivo, item);
  el(
    "p",
    `${Math.min(valor, meta)}/${meta} · ${recompensa} Cristais de Mana${material ? " e material arcano" : ""}`,
    item,
  );
  const recompensas = (s.contratos ??= {});
  bt(
    recompensas[id] ? "Recompensa recebida" : "Receber recompensa",
    () => {
      if (valor < meta || recompensas[id]) return;
      recompensas[id] = true;
      s.cristaisMana += recompensa;
      if (material) alterarMaterial(material, 1);
      notificar("concluida", `Missão concluída · ${nome}`);
      feito();
    },
    item,
    valor < meta || Boolean(recompensas[id]),
  );
}

export function tarefasDoSistema(pai) {
  el("h3", "Contratos do Sistema", pai);
  const grade = el("div", "", pai);
  grade.className = "contratos";
  const ultima = s.treinamento?.historico?.at(-1);
  const treinosHoje = ultima?.dia === hoje() ? 1 : 0;
  const k = s.classe;
  const rank = meuRank();
  const missões = [
    [
      "treino-" + hoje(),
      "EXERCÍCIO DIÁRIO",
      "Disciplina do Caçador",
      "Registre uma sessão no Salão de Treinamento.",
      treinosHoje,
      1,
      12,
      null,
    ],
    [
      "evasao",
      "EVOLUÇÃO",
      "Prontidão de Campo",
      "Conclua duas fendas para abrir o registro de incursões.",
      s.tot.f,
      2,
      45,
      "mana",
    ],
    [
      "avaliacao",
      "PROVA DE RANK",
      "O Selo de Bronze",
      "Atinja o Rank D pela avaliação de Veyr.",
      rank,
      1,
      70,
      "essencia",
    ],
  ];
  if (k)
    missões.push([
      "classe-" + k,
      "DESAFIO DE CLASSE",
      TITULOS[k] ?? "Treino de Classe",
      "Ganhe proficiência com sua classe em incursões convocadas ou no exercício diário.",
      s.treinamento?.proficiencia?.[k] ?? 0,
      2,
      55,
      "fragmento",
    ]);
  if (s.rupturasContidas)
    missões.push([
      "emergencia",
      "URGENTE",
      "A Última Muralha",
      "Contenha a ruptura que ameaça Veyr.",
      s.rupturasContidas,
      1,
      80,
      "essencia",
    ]);
  if (s.exploracao?.fendaOculta)
    missões.push([
      "oculta",
      "REGISTRO RECUPERADO",
      "Passagem sem Nome",
      "Descubra a entrada esquecida no Bosque Sombrio.",
      1,
      1,
      65,
      "mana",
    ]);
  for (const m of missões) contrato(grade, m);
}

const CONTAGEM_LEGADA = {
  solo:[()=>s.tot.k,()=>true,"Individual"],
  grupo:[()=>s.fendasEmGrupo ?? 0,()=>aliados.length>0,"Ao menos um NPC"],
  guilda:[()=>s.operacoesConcluidas ?? 0,()=>nomeGuilda(),"Filiação a uma guilda"],
  especial:[()=>s.rupturasContidas ?? 0,()=>temLicenca("restrita"),"Credencial de área restrita"],
  ressonancia:[()=>s.tot.por[0] ?? 0,()=>s.descobertas.some(id=>id==="portal" || id==="assinatura"),"Descoberta arquivada na Inteligência"],
};
const OFICIAIS = CONTRATOS.filter(([id])=>Object.hasOwn(CONTAGEM_LEGADA,id)).map(([id,grupo,nome,objetivo,rank,meta,prazo,dinheiro,prestígio,local])=>{
  const [contar,equipe,requisitoEquipe] = CONTAGEM_LEGADA[id];
  return [id,grupo,nome,objetivo,rank,meta,prazo,dinheiro,prestígio,contar,equipe,local,requisitoEquipe];
});

function contratosValidados(grade) {
  const contratos = fichaOficial().contratosVisiveis ?? {};
  for (const [id,grupo,nome,objetivo,rank,meta,prazo,cristais,reputação,local] of CONTRATOS) {
    const registro = contratos[id];
    const ficha = el("article","",grade);
    ficha.className = "atlas-info";
    el("small",`${grupo.toUpperCase()} · RANK ${RK[rank]}`,ficha);
    el("h3",nome,ficha);
    el("p",`${objetivo} · ${local} · ${prazo/3600} h · ${cristais} Cristais · ${reputação} de reputação`,ficha);
    if (!registro) {
      el("p","Rota em migração.",ficha);
    } else if (registro.claimed) {
      el("p","Recompensa recebida hoje.",ficha);
    } else if (registro.active) {
      el("p",`${registro.progress}/${meta} · até ${new Date(registro.until*1000).toLocaleTimeString("pt-BR")}`,ficha);
      bt("Receber recompensa",()=>void açãoOficial("claimContract",{contract:id}),ficha,!registro.claim);
    } else {
      bt("Aceitar contrato",()=>void açãoOficial("acceptContract",{contract:id}),ficha,!registro.start);
    }
  }
}

export function contratosOficiais(pai) {
  const grade = el("div", "", pai);
  grade.className = "contratos";
  if (modoOficial()) return contratosValidados(grade);
  const registros = (s.agendasOficiais ??= {});
  for (const [
    id,
    grupo,
    nome,
    objetivo,
    rank,
    meta,
    prazo,
    cristaisMana,
    prestigio,
    contar,
    equipe,
    local,
    requisitoEquipe,
  ] of OFICIAIS) {
    if (id === "ressonancia" && !equipe()) continue;
    const item = el("article", "", grade);
    item.className = "atlas-info";
    el("small", `${grupo.toUpperCase()} · RANK ${RK[rank]}`, item);
    el("h3", nome, item);
    el(
      "p",
      `${objetivo} · ${["Moderado", "Alto", "Crítico"][rank]} · prazo de ${prazo / 3600} h`,
      item,
    );
    el(
      "p",
      `${local} · ${requisitoEquipe} · ${cristaisMana} Cristais de Mana · +${prestigio} reputação`,
      item,
    );
    const r = registros[id];
    if (r?.concluido === hoje()) {
      el("p", "Recompensa recebida hoje", item);
    } else if (r?.ate > Date.now() && !r.concluido) {
      const progresso = Math.min(meta, Math.max(0, contar() - r.inicio));
      el(
        "p",
        `${progresso}/${meta} · até ${new Date(r.ate).toLocaleTimeString("pt-BR")}`,
        item,
      );
      bt(
        "Receber recompensa",
        () => {
          if (r.ate <= Date.now() || contar() - r.inicio < meta || r.concluido)
            return;
          r.concluido = hoje();
          s.cristaisMana += cristaisMana;
          s.meritoAssociacao = (s.meritoAssociacao ?? 0) + prestigio;
          avisar("mundo", `Contrato cumprido · ${nome}`);
          avisar("pessoal", `+${cristaisMana} Cristais de Mana · +${prestigio} reputação`);
          feito();
        },
        item,
        progresso < meta,
      );
    } else {
      bt(
        "Aceitar contrato",
        () => {
          if (meuRank() < rank || !equipe()) return;
          registros[id] = { inicio: contar(), ate: Date.now() + prazo * 1000 };
          feito();
        },
        item,
        meuRank() < rank || !equipe(),
      );
    }
  }
}
