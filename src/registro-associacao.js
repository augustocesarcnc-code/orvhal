import { campanha, registrarIncursao } from "./campaign-account.js";
import { slotAtivo } from "./slots.js";
import { bt, el } from "./dom.js";
import { RK } from "./dungeons.js";
import { abrir, menu } from "./interface.js";
import REGRAS from "./registro-associacao.json" with { type: "json" };

export const registroAtual = () => campanha()?.characters[slotAtivo()]?.registroOficial;
export const afinidadeOrdem = REGRAS.afinidades;
let aguardando = false;
let mensagem = "";

async function executar(command, dados = {}) {
  if (aguardando) return;
  aguardando = true;
  mensagem = "";
  menu();
  try {
    await registrarIncursao(slotAtivo(), { command, ...dados });
  } catch (error) {
    mensagem = error.message;
  } finally {
    aguardando = false;
    menu();
  }
}

export function painelRegistro(pai, resumido = false) {
  const painel = el("section", "", pai);
  painel.className = "atlas-info registro-certificado";
  el("h3", "Registro certificado de Auren", painel);
  const registro = registroAtual();
  if (mensagem) el("p", mensagem, painel).setAttribute("role", "status");
  if (resumido) {
    el("p", `Rank certificado ${registro?.classe ? RK[registro.rank] : "pendente"} · ${registro?.cristais ?? 0} Cristais certificados`, painel);
    bt("Abrir registro em Auren", () => abrir("avaliacao"), painel);
    return;
  }
  if (!registro?.classe) {
    el("p", "Inscreva-se para abrir a ficha usada no ingresso e na fundação de guildas.", painel);
    bt("Registrar caçador com Auren", () => void executar("enroll"), painel, aguardando);
    return;
  }
  el("p", `Rank ${RK[registro.rank]} · nível ${registro.nivel} · ${registro.xp}/${registro.nivel * 60} XP · ${registro.cristais} Cristais certificados`, painel);
  if (registro.despertar) el("p", "Segundo Despertar certificado · +12 de mana nas incursões do registro.", painel);
  const luta = registro.incursao;
  if (luta) {
    el("h4", REGRAS.guardioes[luta.rank], painel);
    el("p", `Vida ${luta.vida}/${luta.vidaMax} · mana ${luta.mana}/${luta.manaMax} · guardião ${luta.boss}/${luta.bossMax}`, painel);
    el("p", luta.turno % 3 === 1 ? "O guardião prepara um golpe pesado." : "O guardião mantém a pressão.", painel);
    const jogar = command => void executar(command, { encounter: luta.id, turn: luta.turno });
    const controles = el("div", "", painel);
    controles.className = "abas-era";
    bt("Atacar guardião", () => jogar("attack"), controles, aguardando);
    bt("Defender e recuperar mana", () => jogar("guard"), controles, aguardando);
    bt("Usar técnica · 8 mana", () => jogar("skill"), controles, aguardando || luta.mana < 8);
    bt("Retirar da incursão certificada", () => jogar("leave"), controles, aguardando);
  } else {
    const rank = registro.rank;
    if (rank < 6) el("p", `Próximo rank · ${Math.min(2,registro.vitorias[rank])}/2 vitórias em ${RK[rank]} · nível ${rank+2} exigido`, painel);
    bt("Realizar medição certificada", () => void executar("measure"), painel, aguardando);
    const rotas = el("div", "", painel);
    rotas.className = "abas-era";
    for (let nivel = 0; nivel <= rank; nivel++) {
      bt(`Incursão certificada ${RK[nivel]}`, () => void executar("enter", { rank:nivel }), rotas, aguardando);
    }
  }
  const ultimo = registro.historico[0];
  if (ultimo) {
    const premio = ultimo.cristais ? ` · +${ultimo.xp} XP · +${ultimo.cristais} Cristais` : "";
    el("p", `${ultimo.guardiao} · ${ultimo.resultado}${premio}`, painel).setAttribute("role", "status");
  }
  if (registro.conquistas.length) {
    const feitos = el("details", "", painel);
    el("summary", "Conquistas verificadas", feitos);
    for (const conquista of registro.conquistas) el("p", conquista, feitos);
  }
}
