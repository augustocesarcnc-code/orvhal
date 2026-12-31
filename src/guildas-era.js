import { tinta } from "./assets.js";
import { acompanharEquipeGuilda, aliados } from "./party.js";
import DADOS from "./guildas-dados.json" with { type: "json" };
import { runtime } from "./runtime.js";
import { s } from "./save.js";
import { slotAtivo } from "./slots.js";
import { contaAtiva, gerirGuilda } from "./campaign-account.js";
import { ativarAmbiente } from "./ambientes.js";
import { el, bt } from "./dom.js";
import { abrir, menu } from "./interface.js";
import { avisar, notificar } from "./sistema.js";
import { ANEXOS,dadosSede, posiçãoEntrada, pintarBrasão } from "./sedes-guildas.js";
import { CLASSES } from "./catalogs.js";
import { eventoAtual } from "./incursoes.js";
import { reputacao } from "./association.js";
import { leituraDePoder, meuRank } from "./progression.js";
import { RK } from "./dungeons.js";

export const ORDENS = DADOS.ordens;
export const ESPECIALIDADES_GUILDA = Object.values(ORDENS).map(o => o.especialidade);
const INTERVALO = 480;
let quadro, expiração=0, consultando = false;
function solicitarQuadro() {
  if (consultando || expiração > performance.now()) return;
  consultando = true;
  fetch("/api/guild-board",{cache:"no-store"}).then(r => r.ok ? r.json() : null).then(dados => {
    if (!dados) return;
    quadro = dados;
    expiração = performance.now() + (dados.expires-dados.now)*1000;
    if (runtime.aba === "guilda" && !gravando) menu();
  }).catch(() => {}).finally(() => { consultando = false; });
}
export function navegarGuilda(alvo) {
  if (ABAS.includes(alvo)) aba = alvo;
  abrir("guilda");
}
const ABAS = ["Visão geral","Integrantes","Equipes","Operações","Recrutamento","Tesouraria","Infraestrutura","Diplomacia","Histórico"];
let aba = "Visão geral", gravando = false, mensagem = "";

export function recebeuProposta(ordem) {
  const avaliação = s.avaliacoes?.[0];
  return Boolean(!s.guilda && !s.guildaFundada && meuRank() >= ordem.rank &&
    (s.segundoDespertar || (avaliação?.rank >= ordem.rank && s.operacoesConcluidas >= 2)));
}

export function critériosIngresso(ordem) {
  const preferências = {
    Ofensiva: ["guerreiro","arqueiro"], Defesa: ["guardiao","clerigo"], Exploração: ["arqueiro","assassino"],
    Magia: ["mago","clerigo"], Assassinato: ["assassino","arqueiro"], Estratégia: ["mago","guardiao","clerigo"],
  };
  const exige = ordem.prestigio + (ordem.rank >= 2 && !preferências[ordem.especialidade].includes(s.classe) ? 4 : 0);
  const convite = recebeuProposta(ordem);
  const minimo = [
    [meuRank(),ordem.rank,"rank oficial"],
    [s.lv,ordem.nivel,"nível"],
    [leituraDePoder(),ordem.poder,"poder"],
    [reputacao(),convite ? Math.floor(exige*.78) : exige,"reputação"],
    [s.tot.f,ordem.fendas,"Fendas concluídas"],
  ];
  return minimo.filter(([atual,exigido]) => atual < exigido).map(([,valor,rotulo]) => rotulo === "rank oficial" ? `rank ${RK[valor]}` : `${rotulo} ${valor}`);
}

export async function visitarSede(chave, anexo = null) {
  if (runtime.ativo || runtime.carregando) return;
  const sede = chave ? dadosSede(chave,s.guildaFundada,anexo) : null;
  if (chave && !sede) return;
  runtime.carregando = true;
  try {
    const arte = sede?.arte ?? "associacao";
    await ativarAmbiente(arte);
    if (runtime.local === "associacao") runtime.antesSede = [runtime.h.x,runtime.h.y];
    const [x,y] = sede ? posiçãoEntrada(chave,s.guildaFundada,anexo) : runtime.antesSede ?? [801,262];
    Object.assign(runtime.h,{ x, y: sede ? y-24 : y, anda:0 });
    Object.assign(runtime,{ local:sede ? "sede" : "associacao", arteCampo:arte,
      sedeGuilda:chave, salaSede:anexo, aba:"", alvo:null, teclas:{} });
    if (sede) avisar("mundo", sede.bastião, "REGISTRO DE GUILDAS");
    menu();
  } catch {
    avisar("interface","Não foi possível abrir a sede.");
  } finally {
    runtime.carregando = false;
  }
}

function selo(pai, cor, emblema) {
  const c = el("canvas","",pai);
  c.width = c.height = 50;
  c.className = "brasao-era";
  pintarBrasão(c.getContext("2d"),25,23,cor,emblema,1.12);
}

export function apresentarOrdem(pai, chave) {
  const ordem = ORDENS[chave];
  const linha = el("div","",pai);
  linha.className = "ordem-era";
  selo(linha,ordem.cor,ordem.emblema);
  const ficha = el("div","",linha);
  el("h3",ordem.nome,ficha);
  el("p",ordem.historia,ficha);
  el("small",`${ordem.mestre} · vice ${ordem.vice} · oficial ${ordem.oficial}`,ficha);
  el("p",`Patrimônio inicial ${ordem.patrimonio} Cristais · força militar ${ordem.militar}`,ficha);
  bt(`Visitar ${ordem.bastião}`, () => void visitarSede(chave),ficha,runtime.ativo);
  if (recebeuProposta(ordem) && critériosIngresso(ordem).length === 0)
    el("small","Proposta de ingresso disponível após a reavaliação.",ficha);
}

async function operar(comando, dados = {}) {
  if (gravando || !contaAtiva() || runtime.ativo) return;
  gravando = true;
  mensagem = "Registrando na Associação…";
  menu();
  try {
    const slot = slotAtivo();
    const { character, cristais, sigilos } = await gerirGuilda(slot, { command:comando,...dados });
    if (!contaAtiva() || slotAtivo() !== slot) return;
    if (sigilos > 0) {
      s.sistema.sigilos += sigilos;
      notificar("recompensa", "Só você reconheceu a segunda assinatura · dois Créditos do Sistema.");
    }
    if (character.sistema?.marcas?.testemunha && !s.sistema.marcas.testemunha) {
      s.sistema.marcas.testemunha = true;
      notificar("condicao", "As vozes do relatório cessaram. Uma única testemunha ainda espera na Contraface.");
    }
    s.guildaFundada = character.guildaFundada;
    s.guilda = character.guilda;
    s.cristaisMana += cristais;
    mensagem = "Registro confirmado pela Associação.";
  } catch (erro) {
    mensagem = erro.message;
  } finally {
    gravando = false;
    menu();
  }
}

function ação(rotulo, comando, dados, pai, bloqueio = false) {
  return bt(rotulo,() => void operar(comando,typeof dados === "function" ? dados() : dados),pai,bloqueio || gravando || runtime.ativo);
}

function seletor(pai, legenda, pares, selecionado) {
  const campo = el("select","",el("label",legenda + " ",pai));
  for (const [valor,nome] of pares) el("option",nome,campo).value = valor;
  if (selecionado !== undefined) campo.value = selecionado;
  return campo;
}

function fundação(pai) {
  el("h3","Fundação de guilda",pai);
  el("p","Registro presencial para rank oficial S ou SS. Taxa de 300 Cristais de Mana e conferência dos feitos da Associação.",pai);
  const nome=el("input","",el("label","Nome da guilda ",pai));
  nome.maxLength=32;
  const especialidade = seletor(pai,"Especialidade",ESPECIALIDADES_GUILDA.map(n=>[n,n]));
  const brasão = seletor(pai,"Brasão",DADOS.emblemas.map(n=>[n,n]));
  const cor = seletor(pai,"Paleta",Object.keys(DADOS.cores).map(n=>[n,n]));
  const sede = seletor(pai,"Sede inicial",[["treino","Pátio de exercícios"],["associacao","Salão de arquivo"],["presidencia","Câmara nobre"]]);
  ação("Fundar guilda","found",()=>({name:nome.value,specialty:especialidade.value,emblem:brasão.value,sede:sede.value,color:cor.value}),
    pai,runtime.local !== "associacao" || meuRank()<5 || s.cristaisMana<300).className="primario";
}

function retrato(pai,perfil) {
  const canvas=el("canvas","",pai);
  canvas.width=52; canvas.height=52;
  canvas.className="retrato-guilda";
  canvas.setAttribute("aria-hidden","true");
  const ctx=canvas.getContext("2d");
  ctx.imageSmoothingEnabled=false;
  const cabelo=["assassino","mago"].includes(perfil.classe)?"cab2":"cab3";
  for(const id of ["corpo","camisa","cabeca",cabelo]) {
    const imagem=tinta(id+"_walk");
    if(imagem?.width) ctx.drawImage(imagem,18,128+13,28,32,3,1,46,50);
  }
}

function integrantes(pai,g,contratar) {
  for(const [nome,perfil] of Object.entries(DADOS.candidatos)){
    if(contratar === Boolean(g.membros[nome])) continue;
    const item=el("article","",pai);
    item.className="atlas-info";
    retrato(item,perfil);
    el("h4",nome,item);
    el("p",`${CLASSES[perfil.classe][0]} · rank ${RK[perfil.rank]} · nível ${perfil.nivel} · ${perfil.traco}`,item);
    el("small",`Especialidade · ${perfil.habilidade}`,item);
    const carreira = g.carreira?.[nome] ?? {};
    el("small",`Experiência ${carreira.xp ?? 0} · lealdade ${carreira.lealdade ?? 65} · ${carreira.operações ?? 0} operações`,item);
    if(contratar) {
      const custo = Object.values(g.membros).includes("Oficial de recrutamento") ? Math.ceil(perfil.custo*.9) : perfil.custo;
      ação(`Contratar · ${custo} Cristais`,"hire",{member:nome},item,
        Object.keys(g.membros).length >= 3+g.infraestrutura || g.tesouro<custo);
      el("p",`Soldo por operação · ${perfil.soldo} Cristais`,item);
    } else {
      const ocupado = g.ativos.some(op=>op.equipe.includes(nome));
      if(carreira.historico?.length) el("p","Última missão · "+carreira.historico[0],item);
      if(ocupado || carreira.indisponivel>Date.now()/1000) el("p",ocupado ? "Em operação" : "Em recuperação",item);
      const cargo = seletor(item,"Cargo",DADOS.cargos.map(c=>[c,c]),g.membros[nome]);
      ação("Confirmar cargo","role",()=>({member:nome,role:cargo.value}),item,ocupado);
      ação("Dispensar","dismiss",{member:nome},item,ocupado);
      const kit=carreira.kit ?? 0;
      if(kit<3) ação(`Equipamento coletivo ${kit+1} · ${40+kit*25} Cristais`,"outfit",{member:nome},item,
        ocupado || g.infraestrutura<=kit || g.tesouro<40+kit*25);
    }
  }
}

function equipes(pai,g) {
  const nomes=Object.keys(g.membros);
  if(!nomes.length) { el("p","Contrate caçadores antes de formar uma equipe.",pai); return; }
  const líder=seletor(pai,"Líder da equipe",nomes.map(n=>[n,n]),g.equipe[0]);
  const escolhas=new Map();
  for(const nome of nomes) {
    const linha=el("label",nome+" ",pai);
    const caixa=el("input","",linha);
    caixa.type="checkbox";
    caixa.checked=g.equipe.includes(nome);
    escolhas.set(nome,caixa);
  }
  ação("Salvar formação","team",()=>({team:[líder.value,...nomes.filter(n=>n!==líder.value && escolhas.get(n).checked)]}),pai);
  bt("Levar equipe ao campo", () => {
    mensagem=acompanharEquipeGuilda(g.equipe)
      ? "Equipe pessoal montada. Sua vaga conta no limite de cinco."
      : "A formação não tem caçadores disponíveis para o grupo de campo.";
    menu();
  },pai,!g.equipe.length || runtime.ativo);
  el("p","Até cinco caçadores por grupo. No campo, sua vaga limita a escolta a quatro NPCs.",pai);
}

function cronômetro(elemento,liberar,fim) {
  const atualização=()=>{
    if(!elemento.isConnected) return;
    const espera=Math.max(0,fim-Math.floor(Date.now()/1000));
    elemento.textContent=espera ? `Retorno estimado em ${espera} s` : "Equipe de volta à sede";
    liberar.disabled = espera>0 || gravando || runtime.ativo;
    if(espera) setTimeout(atualização,1000);
  };
  setTimeout(atualização,0);
}

function operações(pai,g) {
  for(const op of g.ativos) {
    const item=el("article","",pai);
    item.className="atlas-info";
    el("h4",op.tipo,item);
    el("p",`${op.equipe.join(" · ")} · chance de sucesso ${op.chance}%`,item);
    if(op.parceira) el("small",`Operação conjunta com ${ORDENS[op.parceira]?.nome}`,item);
    const espera=el("small","",item);
    const guardar=ação("Arquivar relatório","claim",{contract:op.id},item,true);
    cronômetro(espera,guardar,op.fim);
  }
  solicitarQuadro();
  if (!quadro) {
    el("p","Consultando as ofertas da Associação…",pai);
    return;
  }
  const ciclo=quadro.cycle;
  const validade = el("small", "", pai);
  const atualizarValidade = () => {
    if (!validade.isConnected) return;
    const segundos = Math.max(0, Math.ceil((expiração - performance.now()) / 1000));
    if (segundos === 0) {
      validade.textContent = "Atualizando ofertas da Associação…";
      solicitarQuadro();
    } else {
      const minutos = Math.floor(segundos / 60);
      validade.textContent = `Ofertas renovadas em ${minutos}m ${segundos % 60}s`;
    }
    setTimeout(atualizarValidade, segundos ? 1000 : 2000);
  };
  setTimeout(atualizarValidade, 0);
  const noCampo = g.equipe.some(nome => aliados.some(npc => npc.n === nome));
  const evento=eventoAtual();
  for (const contrato of quadro.offers) {
    const item=el("article","",pai);
    item.className="atlas-info";
    el("h4",`${contrato.tipo} · ${contrato.local}`,item);
    el("p",`Rank ${RK[contrato.rank]} · risco ${contrato.risco}/100 · ${contrato.segundos}s em campo · até ${contrato.premio} Cristais e ${contrato.mineral} minerais`,item);
    el("p",`Concorrente · ${ORDENS[contrato.rival]?.nome}`,item);
    ação(contrato.option === 0 ? "Disputar direito e enviar equipe" : `Enviar equipe · ${contrato.tipo}`,
      "dispatch",{cycle:ciclo,option:contrato.option},item,!g.equipe.length || noCampo ||
      g.concluidos.includes(contrato.id) || g.ativos.some(op=>op.id===contrato.id)).className="primario";
  }
  if(evento?.fase === "ruptura" || evento?.fase === "instavel") {
    el("p",`Ordem de Odran Veyl · Central de Incursões em alerta. Rank estimado ${RK[evento.indice]}.`,pai);
    if (evento.fase === "ruptura") {
      const vínculo = 1_000_000_000 + evento.id;
      ação("Delegar defesa convocada por Odran","dispatch",{cycle:ciclo,emergency:true},pai,
        !g.equipe.length || noCampo || (g.ultimaRuptura ?? 0)>=evento.id || g.concluidos.includes(vínculo) || g.ativos.some(op=>op.id===vínculo));
    }
  }
  if (g.resgate && g.resgate.até > Date.now()/1000) {
    el("p",`Equipe desaparecida · ${g.resgate.grupo.join(" · ")}`,pai);
    ação("Enviar equipe de resgate","dispatch",{cycle:ciclo,rescue:true},pai,
      !g.equipe.length || noCampo || g.equipe.some(nome=>g.resgate.grupo.includes(nome)) || g.ativos.some(op=>op.id===g.resgate.id));
  }
  const boletim=el("details","",pai);
  el("summary","Boletim das operações NPC",boletim);
  for (const relatório of quadro.reports.slice(0,8)) {
    if (g.concluidos.includes(relatório.id) || g.ativos.some(op=>op.id === relatório.id)) continue;
    el("p",`${ORDENS[relatório.rival]?.nome} · ${relatório.local} · ${relatório.resultado}`,boletim);
  }

}

export function painelEra(pai) {
  if(!contaAtiva()) return;
  const g=s.guildaFundada;
  if(!g) {
    if(runtime.local === "associacao") fundação(pai);
    return;
  }
  const bloco=el("section","",pai);
  bloco.className="painel-era";
  const cab=el("div","",bloco);
  cab.className="ordem-era";
  selo(cab,DADOS.cores[g.cor] ?? "#d9b580",g.emblema);
  const titulo=el("div","",cab);
  el("h3",g.nome,titulo);
  el("small",`${DADOS.categorias[(g.categoria ?? 1)-1]} · mestre ${s.nome} · ${g.tesouro} Cristais`,titulo);
  if(mensagem) el("p",mensagem,bloco).setAttribute("role","status");
  const nav=el("nav","",bloco);
  nav.className="abas-era";
  nav.setAttribute("aria-label","Administração de guilda");
  for(const seção of ABAS) {
    const botão=bt(seção,()=>{aba=seção;mensagem="";menu();},nav);
    botão.setAttribute("aria-pressed",String(seção===aba));
  }
  const era=g.era===5?g:{...g,infraestrutura:1,ativos:[],concluidos:[],registro:g.registro??[],membros:g.membros??{},equipe:[],relacoes:{}};
  if(aba==="Visão geral") {
    const poder = Object.keys(era.membros).reduce((total,nome) => {
      const perfil = DADOS.candidatos[nome];
      const c = era.carreira?.[nome];
      return total + (perfil ? 12 + perfil.rank*6 + (c?.kit ?? 0)*4 + Math.min(9,Math.floor((c?.xp ?? 0)/45)) : 0);
    },0);
    el("p",`${Object.keys(era.membros).length} integrantes · poder operacional ${poder} · ${era.vitorias ?? 0} vitórias · reputação ${era.reputacao ?? 0}`,bloco);
    bt("Visitar minha sede",()=>void visitarSede("propria"),bloco,runtime.ativo);
  }
  if(aba==="Integrantes") {
    el("p","Vice-mestre e comandante elevam a capacidade operacional quando lideram a equipe. As decisões administrativas pertencem ao mestre da conta.",bloco);
    integrantes(bloco,era,false);
  }
  if(aba==="Recrutamento") integrantes(bloco,era,true);
  if(aba==="Equipes") equipes(bloco,era);
  if(aba==="Operações") operações(bloco,era);
  if(aba==="Tesouraria") {
    el("p",`Tesouro coletivo ${era.tesouro} Cristais · Depósito coletivo ${era.minerais ?? 0} minerais`,bloco);
    ação("Depositar 100 Cristais","deposit",{},bloco,s.cristaisMana<100);
    const preço = Object.values(era.membros).includes("Oficial de recursos") ? 50 : 45;
    ação(`Vender três minerais coletivos · ${preço} Cristais`,"trade",{},bloco,(era.minerais??0)<3);
  }
  if(aba==="Infraestrutura") {
    el("p",`Sede · estágio ${era.infraestrutura}/5 · ${3+era.infraestrutura} vagas`,bloco);
    ação(`Ampliar · ${era.infraestrutura*115} Cristais`,"invest",{},bloco,
      era.infraestrutura>=5 || era.tesouro<era.infraestrutura*115 || (era.vitorias??0)<(era.infraestrutura-1)*2);
    for (const [id,sala] of Object.entries(ANEXOS)) {
      if (era.infraestrutura >= sala.nível)
        bt(`Entrar · ${sala.nome}`,()=>void visitarSede("propria",id),bloco,runtime.ativo);
      else el("p",`${sala.nome} · ampliações da sede no estágio ${sala.nível}`,bloco);
    }
  }
  if(aba==="Diplomacia") for(const [id,ordem] of Object.entries(ORDENS)){
    const campo=seletor(bloco,ordem.nome,[["neutralidade","Neutralidade"],["cooperar","Cooperação"],["disputar","Rivalidade"]],era.relacoes[id]??"neutralidade");
    ação("Registrar relação","diplomacy",()=>({order:id,stance:campo.value}),bloco);
  }
  if(aba==="Histórico") for(const linha of era.registro) el("p",linha,bloco);
}
