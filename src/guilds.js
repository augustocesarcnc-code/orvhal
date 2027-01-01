import { fichaOficial, modoOficial } from "./aventura-oficial.js";
import { abrirMundo } from "./mundo-certificado.js";
import { contaAtiva } from "./campaign-account.js";
import { ORDENS, ESPECIALIDADES_GUILDA, apresentarOrdem, critériosIngresso, recebeuProposta, painelEra, solicitarIngresso, fichaSede } from "./guildas-era.js";
import { aliados, EQUIPE_NPC } from "./party.js";
import { nomeGuilda, temLicenca } from "./association.js";
import { meuRank } from "./progression.js";
import { runtime } from "./runtime.js";
import { avisar } from "./sistema.js";
import { RK, entrar } from "./dungeons.js";
import { GUILDAS } from "./catalogs.js";
import { s } from "./save.js";
import { el, bt } from "./dom.js";
import { feito } from "./interface.js";
const nivelG = () => 1 + Math.floor((s.doado?.[s.guilda] || 0) / 300),
  bonusG = (k) => (s.guilda === k ? Math.min(0.4, 0.05 + nivelG() * 0.05) : 0);

function abaGuilda(d) {
  if (fichaSede(d)) return;
  el(
    "p",
    s.guilda
      ? `Sua guilda: ${GUILDAS[s.guilda][0]}, nível ${nivelG()}, +${Math.round(bonusG(s.guilda) * 100)}% de ${GUILDAS[s.guilda][1]}.`
      : nomeGuilda()
        ? `Sua guilda: ${nomeGuilda()}`
        : "Registro de guildas de Veyr.",
    d,
  );
  const departamento = runtime.local === "associacao";
  if (departamento) {
    const filtros = el("div", "", d);
    filtros.className = "atlas-info";
    filtro(filtros, "rank", "Rank máximo", [
      ["", "Todos"],
      ...RK.slice(0, 7).map((r, i) => [i, r]),
    ]);
    filtro(filtros, "especialidade", "Especialidade", [
      ["", "Todas"],
      ...ESPECIALIDADES.map((n) => [n, n]),
    ]);
    filtro(filtros, "prestigio", "Reputação exigida", [
      ["", "Qualquer"],
      [0, "Sem exigência"],
      [8, "Até 8"],
    ]);
    filtro(filtros, "vagas", "Vagas mínimas", [
      ["", "Qualquer"],
      [2, "2+"],
      [3, "3+"],
      [4, "4+"],
    ]);
  }
  if (departamento || !contaAtiva() || !s.guildaFundada) for (const k in GUILDAS) {
    const [, x] = GUILDAS[k];
    const p = ORDENS[k];
    const requisitos = critériosIngresso(p);
    if (
      departamento &&
      ((FILTROS.rank && p.rank > +FILTROS.rank) ||
        (FILTROS.especialidade && p.especialidade !== FILTROS.especialidade) ||
        (FILTROS.prestigio && p.prestigio > +FILTROS.prestigio) ||
        (FILTROS.vagas && p.vagas < +FILTROS.vagas))
    )
      continue;
    const item = el("article", "", d);
    item.className = "atlas-info";
    apresentarOrdem(item,k);
    el(
      "p",
      `${p.especialidade} · Rank ${RK[p.rank]} · reputação ${p.prestigio} · ${p.vagas} vagas · bônus de ${x}`,
      item,
    );
    if (requisitos.length) el("small", "Exige " + requisitos.join(", "), item);
    bt(
      s.guilda === k ? "Membro · Recruta" : recebeuProposta(p) && !requisitos.length ? "Aceitar convite" : "Solicitar ingresso",
      () => {
        if (s.guildaFundada || requisitos.length)
          return;
        if (contaAtiva()) {
          void solicitarIngresso(k);
          return;
        }
        s.guilda = k;
        feito();
      },
      item,
      Boolean(s.guildaFundada) ||
        s.guilda === k ||
        requisitos.length,
    );
  }
  if (contaAtiva()) painelEra(d);
  if (departamento) {
    if (!contaAtiva()) telaFundacao(d);
    if (nomeGuilda()) telaMandato(d);
  }
  if (s.guilda)
    bt(
      "Doar 100 Cristais de Mana à guilda",
      () => {
        s.cristaisMana -= 100;
        s.doado = { ...s.doado, [s.guilda]: (s.doado?.[s.guilda] || 0) + 100 };
        feito();
      },
      d,
      s.cristaisMana < 100,
    );
}
export { bonusG, abaGuilda };

const ESPECIALIDADES = ESPECIALIDADES_GUILDA;
const FILTROS = {};
const FUNCOES = ["Recruta", "Oficial", "Estrategista"];

function filtro(pai, chave, rotulo, opcoes) {
  const campo = el("select", "", el("label", rotulo + " ", pai));
  for (const [valor, texto] of opcoes) el("option", texto, campo).value = valor;
  campo.value = FILTROS[chave] ?? "";
  campo.onchange = () => {
    FILTROS[chave] = campo.value;
    feito();
  };
}

function telaFundacao(pai) {
  const g = s.guildaFundada;
  const setor = el("section", "", pai);
  setor.className = "atlas-info";
  el("h3", g?.nome ?? "Fundação de guilda", setor);
  if (!g) {
    el(
      "p",
      "Registro para caçadores de Rank S ou SS · taxa de 300 Cristais de Mana",
      setor,
    );
    const nome = el("input", "", el("label", "Nome da guilda ", setor));
    nome.maxLength = 32;
    const especialidade = el(
      "select",
      "",
      el("label", " Especialidade ", setor),
    );
    for (const perfil of ESPECIALIDADES)
      el("option", perfil, especialidade).value = perfil;
    bt(
      "Fundar guilda",
      () => {
        const registro = nome.value.trim();
        if (
          runtime.local !== "associacao" ||
          meuRank() < 5 ||
          s.cristaisMana < 300 ||
          s.guildaFundada
        )
          return;
        if (
          registro.length < 3 ||
          Object.values(GUILDAS).some(
            ([n]) => n.toLocaleLowerCase() === registro.toLocaleLowerCase(),
          )
        ) {
          avisar(
            "pessoal",
            "Informe um nome original com pelo menos três caracteres.",
          );
          return;
        }
        s.cristaisMana -= 300;
        s.guilda = null;
        s.guildaFundada = {
          nome: registro,
          especialidade: especialidade.value,
          tesouro: 0,
          membros: {},
          registro: ["Guilda fundada"],
        };
        avisar("mundo", `Guilda registrada · ${registro}`);
        feito();
      },
      setor,
      meuRank() < 5 || s.cristaisMana < 300,
    );
    return;
  }
  el(
    "p",
    `${g.especialidade} · Fundador: ${s.nome} · Tesouro: ${g.tesouro} Cristais de Mana`,
    setor,
  );
  bt(
    "Depositar 100 Cristais de Mana",
    () => {
      if (s.cristaisMana < 100) return;
      s.cristaisMana -= 100;
      g.tesouro += 100;
      registrar(g, "Contribuição de 100 Cristais de Mana");
    },
    setor,
    s.cristaisMana < 100,
  );
  bt(
    "Financiar exercício de guilda · 150 Cristais de Mana",
    () => {
      if (
        g.tesouro < 150 ||
        !Object.keys(g.membros).length ||
        g.ultimoExercicio === new Date().toDateString()
      )
        return;
      g.tesouro -= 150;
      g.ultimoExercicio = new Date().toDateString();
      s.meritoAssociacao = (s.meritoAssociacao ?? 0) + 8;
      avisar("mundo", `Exercício de guilda · ${g.nome}`);
      registrar(g, "Exercício financiado · +8 reputação");
    },
    setor,
    g.tesouro < 150 ||
      !Object.keys(g.membros).length ||
      g.ultimoExercicio === new Date().toDateString(),
  );
  const total = Object.keys(g.membros).length;
  el("h3", `Recrutamento · ${total}/4 vagas ocupadas`, setor);
  for (const [n, papel] of Object.entries(EQUIPE_NPC)) {
    const linha = el("div", "", setor);
    if (!g.membros[n]) {
      bt(
        `Convidar ${n} · ${papel} · NPC`,
        () => {
          if (Object.keys(g.membros).length >= 4 || g.membros[n]) return;
          g.membros[n] = FUNCOES[0];
          registrar(g, `${n} aceitou o convite`);
        },
        linha,
        total >= 4,
      );
    } else {
      const funcao = el("select", "", el("label", n + " · NPC ", linha));
      for (const f of FUNCOES) el("option", f, funcao).value = f;
      funcao.value = g.membros[n];
      funcao.onchange = () => {
        g.membros[n] = funcao.value;
        registrar(g, `${n} assumiu a função de ${funcao.value}`);
      };
      bt(
        "Dispensar " + n,
        () => {
          delete g.membros[n];
          registrar(g, `${n} deixou a guilda`);
        },
        linha,
      );
    }
  }
  el("h3", "Atas de administração", setor);
  for (const linha of g.registro) el("p", linha, setor);
}
function registrar(g, nota) {
  g.registro.unshift(nota);
  g.registro.length = Math.min(g.registro.length, 10);
  feito();
}

function telaMandato(pai) {
  const item = el("section", "", pai);
  item.className = "atlas-info";
  el("small", "MANDATO EXCLUSIVO DE GUILDA · RANK S", item);
  el("h3", "Selo do Reino Perdido", item);
  if (modoOficial()) {
    el("p","Mandato oficial individual. Requer rank S e vínculo com uma guilda.",item);
    const concluído = fichaOficial().mandatoDia === Math.floor(Date.now()/86400000);
    bt(concluído ? "Mandato concluído hoje" : "Iniciar incursão de guilda",
      ()=>void abrirMundo(5,"guilda"),item,concluído || meuRank()<5);
    return;
  }
  el(
    "p",
    "Feche a Fenda das Ruínas do Reino Perdido com uma equipe. Recompensa: 250 Cristais de Mana, duas essências e 20 de reputação.",
    item,
  );
  const hoje = new Date().toDateString();
  const liberado = () =>
    meuRank() >= 5 &&
    temLicenca("especial") &&
    aliados.length > 0 &&
    s.mandatoGuildaFeito !== hoje &&
    runtime.local === "associacao";
  el(
    "p",
    "Requer licença de operações especiais e ao menos um NPC no grupo.",
    item,
  );
  bt(
    s.mandatoGuildaFeito === hoje
      ? "Mandato concluído hoje"
      : "Iniciar incursão de guilda",
    async () => {
      if (!liberado() || runtime.carregando) return;
      await entrar(5, "guilda");
      if (runtime.ativo) {
        runtime.mandatoGuilda = true;
        avisar("mundo", "Mandato de guilda ativo · Selo do Reino Perdido");
      }
    },
    item,
    !liberado(),
  ).className = "primario";
}
