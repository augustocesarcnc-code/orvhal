import { modoOficial } from "./aventura-oficial.js";
import { runtime } from "./runtime.js";
import { bt, el } from "./dom.js";
import { menu } from "./interface.js";
import { slotAtivo } from "./slots.js";
import { avisar } from "./sistema.js";
import { retomarMundo } from "./mundo-certificado.js";

let grupo, convite, consulta, carregando = false, entrada = false, slotConsultado;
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
  const anterior = grupo;
  grupo = resultado.party;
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
    const {party} = await pedirGrupo("partyStatus");
    if (party?.active) await retomarMundo();
    if (runtime.aba === "grupo" && era !== JSON.stringify(grupo)) menu();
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
}
