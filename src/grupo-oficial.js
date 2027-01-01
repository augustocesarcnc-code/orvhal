import { modoOficial } from "./aventura-oficial.js";
import { runtime } from "./runtime.js";
import { bt, el } from "./dom.js";
import { menu } from "./interface.js";
import { slotAtivo } from "./slots.js";
import { avisar } from "./sistema.js";
import { retomarMundo } from "./mundo-certificado.js";

let grupo, raid, conviteRaid, convite, consulta, carregando = false, entrada = false, slotConsultado;
export const entrarComGrupo = () => entrada && grupo?.leader === grupo?.you;

export async function pedirGrupo(action, data = {}) {
  const slot = slotAtivo();
  const response = await fetch("/api/world",{
    method:"POST",headers:{"Content-Type":"application/json"},signal:AbortSignal.timeout(5000),
    body:JSON.stringify({action,slot,...data}),
  });
  const resultado = await response.json();
  if (!response.ok) throw new Error(resultado.error);
  if (slot !== slotAtivo() || !modoOficial()) return {};
  if (resultado.raidMessages) return resultado;
  const anterior = grupo;
  if ("raid" in resultado) raid = resultado.raid;
  if (!raid) conviteRaid = "";
  if (resultado.raidInvite) conviteRaid = resultado.raidInvite;
  if ("party" in resultado) grupo = resultado.party;
  slotConsultado = slot;
  if (!grupo || grupo.id !== anterior?.id || grupo.leader !== grupo.you) {
    entrada = false;
    convite = "";
  }
  if (resultado.invite) convite = resultado.invite;
  return resultado;
}

async function agir(action,data) {
  if (carregando) return;
  carregando = true;
  try {
    await pedirGrupo(action,data);
  } catch (erro) {
    avisar("interface",erro.message);
  } finally {
    carregando = false;
    menu();
  }
}

async function consultar() {
  if (!modoOficial() || runtime.ativo || carregando || consulta) return;
  const era = JSON.stringify(grupo);
  consulta = true;
  try {
    const composição = JSON.stringify(raid);
    const {party} = await pedirGrupo("partyStatus");
    if (party?.active) await retomarMundo();
    if (runtime.aba === "grupo" && (era !== JSON.stringify(grupo) || composição !== JSON.stringify(raid))) menu();
  } catch {
    // A próxima consulta pode recuperar uma conexão temporariamente indisponível.
  } finally {
    consulta = false;
  }
}

setInterval(()=>void consultar(),2500);

export function painelGrupoOficial(d) {
  if (slotConsultado !== slotAtivo()) {
    grupo = undefined;
    raid = undefined;
    conviteRaid = "";
    convite = "";
    entrada = false;
  }
  if (grupo === undefined) void consultar();
  const área = el("section","",d);
  área.className = "atlas-info";
  el("h3","Grupo de caçadores",área);
  if (!grupo) {
    bt("Criar grupo oficial",()=>void agir("partyCreate"),área);
    const rótulo = el("label","Código de convite ",área);
    const código = el("input","",rótulo);
    código.maxLength = 12;
    código.autocomplete = "off";
    bt("Aceitar convite",()=>void agir("partyJoin",{code:código.value.trim()}),área);
    return;
  }
  const líder = grupo.leader === grupo.you;
  el("p",`${grupo.members.length} de 5 caçadores`,área);
  for (const integrante of grupo.members) {
    const linha = el("p",integrante.name+(integrante.id===grupo.leader ? " · Líder" : ""),área);
    if (líder && integrante.id!==grupo.you)
      bt("Transferir liderança",()=>void agir("partyLead",{member:integrante.id}),linha,grupo.active);
  }
  if (líder) {
    bt("Gerar código de convite",()=>void agir("partyInvite"),área,grupo.active);
    if (convite) el("p",`Convite válido por dez minutos · ${convite}`,área);
    const etiqueta = el("label"," ",el("p","",área));
    const juntos = el("input","",etiqueta);
    juntos.type = "checkbox";
    juntos.checked = entrada;
    juntos.onchange = ()=>{ entrada = juntos.checked; };
    etiqueta.append("Entrar em grupo pelo próximo portal");
    el("p","Todos os integrantes devem atender aos requisitos da rota.",área);
  } else el("p","O grupo acompanha o líder quando ele abre uma incursão em grupo.",área);
  bt("Sair do grupo",()=>void agir("partyLeave"),área,grupo.active);
  const formação = el("section","",d);
  formação.className = "atlas-info";
  el("h3","Raid de caçadores",formação);
  if (!raid) {
    if (líder) {
      bt("Criar raid",()=>void agir("raidCreate"),formação,grupo.active);
      const código = el("input","",el("label","Convite da raid ",formação));
      código.maxLength = 12;
      bt("Aceitar convite da raid",()=>void agir("raidJoin",{code:código.value.trim()}),formação,grupo.active);
    } else el("p","Seu líder organiza a participação do grupo.",formação);
    return;
  }
  for (const [i,equipe] of raid.groups.entries()){
    const nomes = equipe.members.map(p=>p.id===equipe.leader ? p.name+" (líder)" : p.name);
    el("p",`Grupo ${i+1} · ${equipe.ready ? "confirmado" : "aguardando"} · ${nomes.join(", ")}`,formação);
  }
  if (líder) {
    if (raid.isLeader) {
      bt("Gerar convite da raid",()=>void agir("raidInvite"),formação,raid.active);
      if (conviteRaid) el("p",`Convite da raid · ${conviteRaid}`,formação);
      el("p","Com os grupos confirmados, escolha Raid de caçadores no embarque em Valdrak.",formação);
    }
    bt(raid.confirmed ? "Cancelar confirmação" : "Confirmar meu grupo",()=>void agir("raidReady",{ready:!raid.confirmed}),formação,raid.active);
    bt(raid.isLeader ? "Dissolver raid" : "Retirar grupo da raid",()=>void agir("raidLeave"),formação,raid.active);
  }
  painelCanalRaid(formação);
}

export function painelCanalRaid(pai) {
  const saída = el("div","",pai);
  saída.setAttribute("aria-live","polite");
  const campo = el("input","",el("label","Mensagem para a raid ",pai));
  campo.maxLength = 240;
  let últimaMensagem;
  function mostrar(resposta) {
    const mensagens = resposta.raidMessages ?? [];
    const última = mensagens.at(-1)?.id ?? null;
    if (!saída.isConnected || última===últimaMensagem) return;
    últimaMensagem = última;
    saída.replaceChildren();
    for (const mensagem of mensagens)
      el("p",`${mensagem.name} · ${mensagem.body}`,saída);
  }
  const carregar = ()=>pedirGrupo("raidMessages").then(mostrar);
  async function acompanhar() {
    if (!saída.isConnected) return;
    await carregar().catch(()=>{});
    if (saída.isConnected) setTimeout(acompanhar,2500);
  }
  bt("Atualizar mensagens",()=>void carregar().catch(e=>avisar("interface",e.message)),pai);
  bt("Enviar à raid",()=>void pedirGrupo("raidChat",{message:campo.value}).then(r=>{
    campo.value = "";
    mostrar(r);
  }).catch(e=>avisar("interface",e.message)),pai);
  void acompanhar();
}
