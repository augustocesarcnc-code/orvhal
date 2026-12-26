import { s } from "./save.js";
import { meuRank } from "./progression.js";
import { el, bt } from "./dom.js";
import { feito } from "./interface.js";
import { alterarMaterial } from "./materiais.js";
import { avisar } from "./sistema.js";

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
    `${Math.min(valor, meta)}/${meta} · ${recompensa} ouro${material ? " e material arcano" : ""}`,
    item,
  );
  const recompensas = (s.contratos ??= {});
  bt(
    recompensas[id] ? "Recompensa recebida" : "Receber recompensa",
    () => {
      if (valor < meta || recompensas[id]) return;
      recompensas[id] = true;
      s.ouro += recompensa;
      if (material) alterarMaterial(material, 1);
      avisar("pessoal", `Missão concluída · ${nome}`);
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
