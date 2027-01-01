import { modoOficial, projetarOficial, ativarAventuraOficial, baixarArquivoDaMigração } from "./aventura-oficial.js";
import { ESPECIALIZACOES } from "./especializacoes.js";
import { abrirMundo } from "./mundo-certificado.js";
import { campanha, registrarIncursao, gerirEquipamentoCertificado } from "./campaign-account.js";
import { slotAtivo } from "./slots.js";
import { bt, el } from "./dom.js";
import { RK } from "./dungeons.js";
import { abrir, menu } from "./interface.js";
import REGRAS from "./registro-associacao.json" with { type: "json" };

export const registroAtual = () => campanha()?.characters[slotAtivo()]?.registroOficial;
export const afinidadeOrdem = REGRAS.afinidades;
let aguardando = false;
let patrimônioAberto = false;
let mensagem = "";

async function executar(command, dados = {}, patrimônio = false) {
  if (aguardando) return;
  aguardando = true;
  mensagem = "";
  menu();
  try {
    const agir = patrimônio ? gerirEquipamentoCertificado : registrarIncursao;
    await agir(slotAtivo(), { command, ...dados });
    projetarOficial();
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
  const oficial = modoOficial();
  el("h3", oficial ? "Registro oficial de Auren" : "Registro certificado de Auren", painel);
  const registro = registroAtual();
  if (mensagem) el("p", mensagem, painel).setAttribute("role", "status");
  if (resumido) {
    el("p", `Rank ${oficial ? "oficial" : "certificado"} ${registro?.classe ? RK[registro.rank] : "pendente"} · ${registro?.cristais ?? 0} Cristais certificados`, painel);
    bt("Abrir registro em Auren", () => abrir("avaliacao"), painel);
    return;
  }
  if (oficial) {
    el("p", `Rank ${RK[registro.rank]} · nível ${registro.nivel} · ${registro.xp}/${registro.nivel * 60} XP · ${registro.cristais} Cristais de Mana`, painel);
    if (registro.combate)
      el("p", `${registro.combate.hp} de vida · ${registro.combate.mana} de mana · ${registro.combate.power} de ataque · ${registro.combate.defense} de defesa`, painel);
    if (registro.despertar) el("p","Segundo Despertar registrado.",painel);
    if (registro.especializacao) el("p",ESPECIALIZACOES[registro.especializacao]?.nome ?? registro.especializacao,painel);
    bt("Realizar avaliação oficial",()=>void executar("measure"),painel,aguardando);
    bt("Baixar cópia do personagem anterior",()=>void baixarArquivoDaMigração(),painel);
    const ultima = registro.historico[0];
    if (ultima) el("p",`${ultima.guardiao} · ${ultima.resultado}${ultima.cristais ? " · +"+ultima.cristais+" Cristais" : ""}`,painel);
    return;
  }
  const migração = el("details","",painel);
  el("summary","Migrar para a aventura unificada",migração);
  el("p","A migração preserva a ficha anterior em um arquivo. O registro de Auren mantém apenas os feitos e o patrimônio já verificados. Algumas rotas antigas ficam indisponíveis durante a transição.",migração);
  bt("Ativar aventura oficial",()=>void ativarAventuraOficial(),migração,Boolean(registro?.incursao));
  if (!registro?.classe) {
    el("p", "Inscreva-se para abrir a ficha usada no ingresso e na fundação de guildas.", painel);
    bt("Registrar caçador com Auren", () => void executar("enroll"), painel, aguardando);
    return;
  }
  el("p", `Rank ${RK[registro.rank]} · nível ${registro.nivel} · ${registro.xp}/${registro.nivel * 60} XP · ${registro.cristais} Cristais certificados`, painel);
  if (registro.combate) {
    const { hp, mana, power, defense } = registro.combate;
    el("p", `Combate certificado · ${hp} de vida · ${mana} de mana · ${power} de ataque · ${defense} de defesa`, painel);
  }
  if (registro.despertar) el("p", "Segundo Despertar certificado · +12 de mana nas incursões do registro.", painel);
  if (registro.especializacao)
    el("p", ESPECIALIZACOES[registro.especializacao]?.nome ?? registro.especializacao, painel);
  if (registro.titulo) el("p", registro.titulo+" · +2 de defesa certificada", painel);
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
    for (let nivel = 0; nivel <= rank; nivel++)
      bt(`Fenda em tempo real · Rank ${RK[nivel]}`, () => void abrirMundo(nivel,"comum"), rotas, aguardando);
    const tipos = [[1,"dupla"],[2,"vermelha"],[3,"secreta"],[2,"individual"]];
    for (const [nível,tipo] of tipos)
      if (rank >= nível && (nível < 2 || tipo === "vermelha" || registro.despertar))
        bt(`Fenda ${tipo} certificada`, () => void abrirMundo(nível,tipo), rotas, aguardando);
    const provas = el("details","",painel);
    el("summary","Provas de Auren por turnos",provas);
    for (let nivel = 0; nivel <= rank; nivel++)
      bt(`Incursão certificada ${RK[nivel]}`, () => void executar("enter", { rank:nivel }), provas, aguardando);
    painelPatrimônio(painel,registro);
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

function painelPatrimônio(pai, registro) {
  const painel = el("details","",pai);
  painel.open = patrimônioAberto;
  painel.addEventListener("toggle",()=>{ patrimônioAberto = painel.open; });
  el("summary","Inventário, forja e baú certificados",painel);
  const materiais = registro.materiais ?? {};
  el("p",`Essências ${materiais.essencia ?? 0} · Pedras Rúnicas ${materiais.runa ?? 0} · Pontos disponíveis ${registro.pontos ?? 0}`,painel);
  const ação = (nome,command,dados={},destino=painel,travado=false) =>
    bt(nome,()=>void executar(command,dados,true),destino,aguardando || travado);
  ação("Comprar arma de ferro · 70 Cristais","buy",{},painel,registro.cristais<70);
  for (const [id,nome] of [["forca","Força"],["vigor","Vigor"],["espirito","Espírito"]]) {
    ação(`${nome} ${registro.atributos?.[id] ?? 0} · +1`,"attribute",{attribute:id},painel,!registro.pontos);
  }
  ação(`Evoluir técnica certificada · grau ${registro.habilidade ?? 0}`,"skill",{},painel,!materiais.runa || registro.nivel<3+(registro.habilidade ?? 0) || registro.habilidade>=5);
  if (registro.despertar && !registro.especializacao)
    ação("Certificar especialização","specialize",{},painel,!registro.missoes?.individual || !registro.habilidade);
  for (const título of registro.titulos ?? [])
    ação(`Ativar título · ${título}`,"title",{title:título},painel,registro.titulo===título);
  if (registro.ultimaExtracao) el("p",registro.ultimaExtracao,painel);
  if (registro.eco && !registro.vestigio) ação("Extrair Vestígio do Limiar","extract",{encounter:registro.eco.id});
  if (registro.vestigio && registro.vestigio<3) ação("Evoluir Vestígio do Limiar","evolve");
  const materiaisBaú = campanha()?.certifiedMaterials ?? {};
  for (const [id,nome] of [["essencia","Essência"],["runa","Pedra Rúnica"]]) {
    ação(`Guardar ${nome} no baú da conta`,"bankMaterial",{material:id},painel,!materiais[id]);
    if (materiaisBaú[id]) ação(`Retirar ${nome} do baú · ${materiaisBaú[id]} disponíveis`,"takeMaterial",{material:id});
  }
  for (const item of registro.itens ?? []) {
    const linha = el("div","",painel);
    linha.className = "atlas-info";
    const equipado = registro.equipado === item.id;
    el("strong",`Arma rank ${RK[item.tier]} +${item.up}`,linha);
    ação(equipado ? "Desequipar" : "Equipar",equipado ? "unequip" : "equip",{item:item.id},linha);
    ação(`Forjar · ${24+item.up*9} Cristais e uma Essência`,"forge",{item:item.id},linha,
      item.up>=15 || !materiais.essencia || registro.cristais<24+item.up*9);
    ação("Guardar no baú pessoal","deposit",{item:item.id,vault:"personal"},linha,equipado);
    ação("Guardar no baú da conta","deposit",{item:item.id},linha,equipado);
    ação("Vender","sell",{item:item.id},linha,equipado);
  }
  const pessoal = registro.reserva ?? [];
  if (pessoal.length) el("h4","Baú certificado pessoal",painel);
  for (const item of pessoal)
    ação(`Retirar arma do baú pessoal · ${RK[item.tier]} +${item.up}`,"withdraw",{item:item.id,vault:"personal"});
  const baú = campanha()?.certifiedVault ?? [];
  if (baú.length) el("h4","Baú certificado da conta",painel);
  for (const item of baú)
    ação(`Resgatar arma rank ${RK[item.tier]} +${item.up}`,"withdraw",{item:item.id});
}
