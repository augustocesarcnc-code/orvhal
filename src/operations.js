import PATRULHAS from "./patrulhas-veyr.json" with { type: "json" };
import { modoOficial, fichaOficial, açãoOficial } from "./aventura-oficial.js";
import { EQUIPE_NPC } from "./party.js";
import { s } from "./save.js";
import { REGIOES } from "./expedicoes.js";
import { RK } from "./dungeons.js";
import { CLASSES, EXPS } from "./catalogs.js";
import { el, bt } from "./dom.js";
import { feito } from "./interface.js";
import { meuRank, ganharXP } from "./progression.js";
import { usa } from "./equipment.js";
import { ganhar, val } from "./items.js";
import { alterarMaterial } from "./materiais.js";
import { avisar } from "./sistema.js";
import { temLicenca } from "./association.js";
import { acompanharPatrulha, dia } from "./quests.js";

const TAREFAS = PATRULHAS.tasks;
let regiao = 0;
let tarefa = 0;
const selecionados = new Set(["Kael", "Élia"]);

function botoesOperacao(pai, reg, tipo) {
  const [nome, especialidade, risco, credencial] = tipo;
  const classe = CLASSES[s.classe]?.[0];
  const papeis = new Set([...selecionados].map((n) => EQUIPE_NPC[n]));
  if (classe) papeis.add(classe);
  const equipamento = Object.keys(s.eq)
    .map(usa)
    .filter(Boolean)
    .reduce((total, i) => total + val(i), 0);
  const forca =
    36 +
    Math.min(45, s.lv + meuRank() * 6) +
    papeis.size * 5 +
    (papeis.has(especialidade) ? 12 : 0) +
    Math.min(18, Math.round(equipamento / 7));
  const probabilidade = Math.max(
    15,
    Math.min(95, forca - reg.rank * 11 - risco * 8),
  );
  const nivel = Math.max(reg.rank, risco);
  const x = EXPS[regiao];
  const oficial = modoOficial();
  el("p", `${nome} · Rank ${RK[nivel]} · ${x[1]} min · até ${x[2]} Cristais de Mana e ${x[3]} XP`,pai);
  if (!oficial) el("p",`${probabilidade}% de chance de sucesso`,pai);
  if (nome === "Mineração de veios")
    el("p", "A equipe recupera núcleos de mana e Pedras de Essência. Um tanque reduz o risco do trabalho.", pai);
  if (nome === "Coleta de materiais")
    el("p", "A equipe recolhe fragmentos para a forja. Um arqueiro melhora o reconhecimento.", pai);
  if (credencial && !temLicenca(credencial))
    el("p", "Credencial necessária: " + credencial, pai);
  const autorizado = () =>
    meuRank() >= nivel && (!credencial || temLicenca(credencial));
  bt(
    "Despachar equipe",
    () => {
      if (!autorizado() || !selecionados.size) return;
      if (oficial) return void açãoOficial("dispatchPatrol",{region:regiao,task:tarefa,team:[...selecionados]});
      if (s.exp) return;
      const dado = Math.random() * 100;
      const resultado =
        dado < probabilidade
          ? "Concluída"
          : dado < probabilidade + 15
            ? "Parcial"
            : "Retirada";
      s.exp = {
        i: regiao,
        fim: Date.now() + x[1] * 60_000,
        plano: {
          nome,
          equipe: [...selecionados],
          resultado,
          descoberta:
            resultado === "Concluída" &&
            [
              "Investigação",
              "Investigação de portais",
              "Coleta de inteligência",
            ].includes(nome)
              ? "A equipe mapeou uma assinatura dimensional inédita."
              : "",
          reforco:
            resultado === "Retirada" && risco >= 1
              ? "Reforço solicitado ao Comando."
              : "",
          incidente:
            resultado === "Concluída"
              ? "Nenhuma baixa registrada."
              : papeis.has("Curandeiro")
                ? "Ferimentos leves tratados em campo."
                : "Um NPC retornou com ferimentos.",
        },
      };
      avisar("mundo", `Equipe despachada · ${reg.nome}`);
      feito();
    },
    pai,
    !autorizado() || !selecionados.size,
  ).className = "primario";
}

export function telaOperacoes(pai, legado) {
  const registro = modoOficial() ? fichaOficial() : null;
  const patrulha = registro?.patrulhaAtiva;
  const ativa = registro ? null : s.exp;
  if (patrulha) {
    el("h3",`${patrulha.nome} · ${patrulha.local}`,pai);
    el("p",patrulha.equipe.join(" · "),pai);
    const tempo = el("p","",pai);
    const prêmio = bt("Arquivar relatório e receber recompensas",
      ()=>void açãoOficial("claimPatrol",{patrol:patrulha.id}),pai,true);
    acompanharPatrulha(patrulha.fim*1000,falta=>{
      tempo.textContent = falta ? "Retorno em "+falta : "Equipe de volta a Veyr";
      prêmio.disabled = Boolean(falta);
    });
  } else if (ativa && !ativa.plano) {
    legado(pai);
  } else if (ativa) {
    const { plano, fim, i } = ativa;
    const x = EXPS[i];
    el("h3", `${plano.nome} · ${REGIOES[i].nome}`, pai);
    el("p", plano.equipe.join(" · NPC / ") + " · NPC", pai);
    const tempo = el("p", "", pai);
    const premio = bt(
      "Arquivar relatório e receber recompensas",
      () => {
        if (s.exp !== ativa || Date.now() < fim) return;
        s.exp = null;
        const fator =
          plano.resultado === "Concluída"
            ? 1
            : plano.resultado === "Parcial"
              ? 0.5
              : 0;
        const cristaisMana = Math.floor(x[2] * fator);
        const xp = Math.floor(x[3] * fator);
        s.cristaisMana += cristaisMana;
        ganharXP(xp);
        if (fator > 0) {
          dia().exp++;
          s.operacoesConcluidas = (s.operacoesConcluidas ?? 0) + 1;
          s.meritoAssociacao = (s.meritoAssociacao ?? 0) + Math.ceil(5 * fator);
          const materiais = plano.nome === "Mineração de veios"
            ? { mana: Math.ceil(3 * fator), essencia: Math.floor(2 * fator) }
            : plano.nome === "Coleta de materiais"
              ? { fragmento: Math.ceil(4 * fator) }
              : { [i >= 2 ? "mana" : "fragmento"]: 1 };
          for (const [chave, total] of Object.entries(materiais)) alterarMaterial(chave, total);
          if (plano.nome === "Mineração de veios" || plano.nome === "Coleta de materiais")
            avisar("mundo", `Carga técnica registrada · ${Object.values(materiais).reduce((a,b) => a+b,0)} materiais.`);
        }
        if (fator === 1 && i >= 2) ganhar("luvas", i >= 4 ? 2 : 1);
        (s.relatorios ??= []).unshift({
          ...plano,
          local: REGIOES[i].nome,
          cristaisMana,
          xp,
        });
        s.relatorios.length = Math.min(s.relatorios.length, 12);
        if (plano.reforco) avisar("mundo", plano.reforco);
        avisar("mundo", `Operação encerrada · ${plano.resultado}`);
        feito();
      },
      pai,
    );
    premio.className = "primario";
    acompanharPatrulha(fim, (falta) => {
      tempo.textContent = falta
        ? `Retorno em ${falta}`
        : "Equipe de volta a Veyr";
      premio.disabled = Boolean(falta);
    });
  } else {
    const grade = el("div", "", pai);
    grade.className = "atlas-layout";
    const mapa = el("div", "", grade);
    mapa.className = "atlas";
    for (const [i, r] of REGIOES.entries()) {
      const pino = bt(
        RK[r.rank],
        () => {
          regiao = i;
          feito();
        },
        mapa,
      );
      pino.className = "atlas-pino" + (regiao === i ? " on" : "");
      pino.style.left = r.x + "%";
      pino.style.top = r.y + "%";
      pino.setAttribute("aria-label", r.nome);
    }
    const ficha = el("div", "", grade);
    ficha.className = "atlas-info";
    const r = REGIOES[regiao];
    el("h3", r.nome, ficha);
    el("p", `${r.perigo} · ${r.criaturas}`, ficha);
    const linha = el("label", "Tipo de operação ", ficha);
    const select = el("select", "", linha);
    for (const [i, [nome]] of TAREFAS.entries())
      el("option", nome, select).value = i;
    select.value = tarefa;
    select.onchange = () => {
      tarefa = +select.value;
      feito();
    };
    for (const [nome, papel] of Object.entries(EQUIPE_NPC)) {
      const rotulo = el(
        "label",
        ` ${nome} · ${papel} · NPC`,
        el("div", "", ficha),
      );
      const caixa = el("input", "", rotulo);
      caixa.type = "checkbox";
      caixa.checked = selecionados.has(nome);
      caixa.onchange = () => {
        if (caixa.checked) selecionados.add(nome);
        else selecionados.delete(nome);
        feito();
      };
    }
    botoesOperacao(ficha, r, TAREFAS[tarefa]);
  }
  const relatórios = registro ? registro.relatoriosPatrulha ?? [] : s.relatorios ?? [];
  if (relatórios.length) el("h3", "Relatórios de operações", pai);
  for (const r of relatórios) {
    const ficha = el("article", "", pai);
    ficha.className = "atlas-info";
    el("h3", `${r.nome} · ${r.local}`, ficha);
    if (r.descoberta) el("p", registro ? "A equipe mapeou uma assinatura dimensional inédita." : r.descoberta, ficha);
    if (r.reforco) el("p", r.reforco, ficha);
    el(
      "p",
      `${r.resultado} · ${r.equipe.join(", ")} (NPCs)${r.incidente ? " · "+r.incidente : ""} · ${r.cristaisMana ?? r.ouro ?? 0} Cristais de Mana e ${r.xp} XP`,
      ficha,
    );
  }
}
