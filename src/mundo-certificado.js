import COMPANHEIROS from "./companheiros-veyr.json" with { type: "json" };
import { aliados } from "./party.js";
import { ENTIDADES } from "./entidades-catalogo.js";
import { dissiparEntidade } from "./reliquias.js";
import { somVFX } from "./audio.js";
import { entrarComGrupo, pedirGrupo } from "./grupo-oficial.js";
import { CAB, CORES, PELES } from "./catalogs.js";
import { modoOficial, projetarOficial } from "./aventura-oficial.js";
import { ativarAmbiente } from "./ambientes.js";
import { campanha, contaAtiva, atualizarCampanha, sincronizarCampanha } from "./campaign-account.js";
import { animarCombate, avancarMovimento, avancarArte, efeitoCombate, GOLPES, MOVIMENTOS } from "./combat-motion.js";
import { camadasCom, aplicarRefino, usa } from "./equipment.js";
import { criatura } from "./dungeons.js";
import { texto } from "./effects.js";
import { menu } from "./interface.js";
import { novo } from "./player.js";
import { transicaoPortal } from "./portais.js";
import { runtime } from "./runtime.js";
import { slotAtivo } from "./slots.js";
import { avisar } from "./sistema.js";

export const fichaDoMundo = () => campanha()?.characters[slotAtivo()]?.registroOficial;
const armas = {guerreiro:"espada", arqueiro:"arco", mago:"cajado",
  clerigo:"cajado", guardiao:"maça", assassino:"adaga"};
export function aparênciaMundo() {
  const ficha = fichaDoMundo();
  const armaTipo = armas[ficha?.classe] ?? "espada";
  const item = ficha?.itens?.find(peça => peça.id === ficha.equipado);
  const arma = (modoOficial() ? usa("arma") : null) ?? {slot:"arma",armaTipo,t:item?.tier ?? 0,up:item?.up ?? 0};
  return aplicarRefino(camadasCom(slot => slot === "arma" ?
    arma : usa(slot)));
}
const INTERVALO = 120;
let sessão, abrindo = false;

async function pedido(data) {
  const resposta = await fetch("/api/world", {
    method:"POST", signal:AbortSignal.timeout(4000), headers:{"Content-Type":"application/json"},
    body: JSON.stringify({ slot:slotAtivo(), ...data }),
  });
  const resultado = await resposta.json();
  if (!resposta.ok) throw Object.assign(new Error(resultado.error), { status:resposta.status });
  return resultado.world;
}

async function montar(fenda) {
  const arte = fenda.room?.arte ?? "cripta";
  await ativarAmbiente(arte);
  novo();
  const agora = performance.now();
  sessão = { snap:fenda, recebido:agora, envio:agora, plano:null, espera:null, ultimoEvento:0 };
  Object.assign(runtime, { mundo:fenda, ativo:true, local:"cripta", arteCampo:arte, criptaNova:false,
    campoFenda:null, treino:null, exploracao:null, aba:"", alvo:null, teclas:{}, ms:[], drops:[],
    grupoMundo:[], efeitos:[], meteoros:[], tremor:0, furia:0, barreira:0, rec:Array(9).fill(0), portalAtual:null });
  Object.assign(runtime.h,{x:fenda.x,y:fenda.y,vida:fenda.vida,energia:fenda.mana,golpe:0});
  reconciliar(sessão, fenda);
  transicaoPortal(true, fenda.rank, fenda.type);
  if (fenda.trial) avisar("extraordinario",fenda.trial.name+" · desafio individual do Sistema.");
  if (fenda.containment && fenda.containment.until>fenda.serverTime)
    avisar("extraordinario","Protocolo de Contenção · derrote "+fenda.containment.boss+" antes do prazo.");
  menu();
}

export async function abrirMundo(rank, type, route,
  grupo = !["treino","individual","testemunha","prova"].includes(type) && entrarComGrupo(), formation, detalhes = {}) {
  if (abrindo || runtime.ativo || !contaAtiva()) return;
  abrindo = true;
  try {
    await sincronizarCampanha();
    const fenda = formation==="raid-jogadores" ? (await pedirGrupo("raidStart",{route})).world : grupo
      ? (await pedirGrupo("partyStart",{rank,type,route})).world
      : await pedido({ action:"start",rank,type,route,formation,...detalhes,
          companions:modoOficial() && !["individual","testemunha","treino","prova"].includes(type) && formation!=="solo"
            ? aliados.filter(a=>Object.hasOwn(COMPANHEIROS,a.n)).map(a=>a.n) : [] });
    if (!fenda || fenda.state!=="active") return false;
    await montar(fenda);
    return true;
  } catch (erro) {
    avisar("interface", erro.message);
  } finally {
    abrindo = false;
  }
}

export async function retomarMundo() {
  if (!fichaDoMundo()?.classe || runtime.ativo || abrindo) return;
  abrindo = true;
  try {
    const fenda = await pedido({ action:"resume" });
    if (fenda?.state === "active") await montar(fenda);
  } catch (erro) {
    avisar("interface", erro.message);
  } finally {
    abrindo = false;
  }
}

export function intençãoMundo(action, target) {
  if (!sessão || sessão.snap.state !== "active") return;
  sessão.plano = {command:action,target};
}

export function retirarMundo() {
  if (sessão?.aguardaSaída) {
    sessão.aguardaSaída = false;
    void fechar(sessão, "vitória");
  } else if (sessão?.snap.type !== "vermelha") intençãoMundo("leave");
}

export function passagemOficial() {
  const luta = runtime.mundo;
  if (!luta || luta.state!=="active") return null;
  const alvo = (luta.passages ?? []).find(p=>Math.hypot(luta.x-p.x,luta.y-p.y)<=(p.action==="gather" || p.action==="expeditionReturn" ? 46 : 55));
  return alvo ? {rotulo:alvo.label,executar:()=>intençãoMundo(alvo.action,alvo.target)} : null;
}

function entrada() {
  if (runtime.aba) return [0,0,false];
  const t = runtime.teclas;
  let x = Number(Boolean(t.d || t.arrowright))-Number(Boolean(t.a || t.arrowleft));
  let y = Number(Boolean(t.s || t.arrowdown))-Number(Boolean(t.w || t.arrowup));
  if (runtime.alvo) {
    const deltaX = runtime.alvo.x-runtime.h.x;
    const deltaY = runtime.alvo.y-runtime.h.y;
    x = Math.abs(deltaX)>9 ? Math.sign(deltaX) : 0;
    y = Math.abs(deltaY)>9 ? Math.sign(deltaY) : 0;
  }
  return [x,y,Boolean(t.shift || runtime.correr)];
}

function reconciliar(atual, resposta) {
  const anterior = atual.snap;
  atual.snap = runtime.mundo = resposta;
  atual.recebido = performance.now();
  runtime.h.vida = Math.max(0, resposta.vida);
  runtime.h.energia = resposta.mana;
  if (anterior.seal && !resposta.seal) {
    efeitoCombate("pulso", anterior.seal.x, anterior.seal.y, 58, 0, .65);
    avisar("mundo","O selo do arquivo despertou o guardião.");
  }
  if (anterior.expeditionEvent!==resposta.expeditionEvent && resposta.expeditionEvent) {
    avisar("mundo",resposta.expeditionEvent==="ambush"
      ? "Emboscada · um batedor seguia a patrulha."
      : "Rastros encontrados · vasculhe o marco da patrulha.");
  }
  if (anterior.phase !== resposta.phase) transicaoPortal(true,resposta.rank,resposta.type);
  if (resposta.vida < anterior.vida) runtime.h.dor = .16;
  const anteriores = new Map(runtime.ms.map(m => [m.id,m]));
  runtime.ms = resposta.enemies.map(estado => {
    const m = anteriores.get(estado.id) ?? criatura(estado.x, estado.y, estado.max, 0, estado.chefe, estado.tema ?? ["vampire","#927097"]);
    const dx = estado.x-m.x, dy = estado.y-m.y;
    const direcao = Math.hypot(dx,dy)>2 ? Math.atan2(dy,dx) : m.ang;
    Object.assign(m,{ id:estado.id, ax:estado.x, ay:estado.y, vida:estado.vida, max:estado.max,
      nome:estado.nome, ang:direcao, anda:Math.hypot(dx,dy)>2 ? m.anda || .05 : 0, nasce:0 });
    const prepara = Number(estado.attack > resposta.serverTime);
    if (prepara && !m.preparaMundo && estado.aim)
      efeitoCombate("escudo", ...estado.aim, estado.chefe ? 72 : 44, 0, (estado.attack-resposta.serverTime)/1000);
    m.preparaMundo = prepara;
    return m;
  });
  reconciliarProjéteis(resposta,anterior);
  const movimento = (ação,classe)=>MOVIMENTOS[["suprema","tecnica"].includes(ação) ? classe : ação==="egide" ? "barreira" : ação];
  const companheiros = new Map(runtime.grupoMundo.map(e=>[e.id,e]));
  runtime.grupoMundo = (resposta.party ?? []).filter(p=>p.state!=="retirada").map(p=>{
    const aliado = companheiros.get(p.id) ?? {
      id:p.id,n:p.name,x:p.x,y:p.y,aliado:1,golpe:0,ang:0,anda:0,
      traje:COMPANHEIROS[p.id.startsWith("npc:") ? p.name : ""] && p.id.startsWith("npc:") ?
        ["corpo","camisa","calca","cabeca",...COMPANHEIROS[p.name].clothes] : camadasCom(slot=>{
        const modelo = p.looks.gear?.[slot];
        return modelo || slot==="arma" ? {slot,modelo,armaTipo:armas[p.class],t:0,up:0} : null;
      },(CAB[p.looks.cab] ?? CAB[0])+(CORES[p.looks.cor] && p.looks.cor ? "|"+CORES[p.looks.cor] : ""),
      PELES[p.looks.pele] && p.looks.pele ? "|"+PELES[p.looks.pele] : ""),
    };
    aliado.anda = Math.hypot(aliado.x-p.x,aliado.y-p.y)>2 ? aliado.anda || .05 : 0;
    Object.assign(aliado,{ax:p.x,ay:p.y,ang:Math.atan2(p.direction[1],p.direction[0]),
      vida:p.life,max:p.maxLife,opacidade:p.online && (p.life>0 || p.id.startsWith("npc:")) ? 1 : .42});
    if (p.event && p.event.seq!==aliado.seq && (p.life>0 || p.id.startsWith("npc:"))) {
      aliado.seq = p.event.seq;
      const perfil = movimento(p.event.action,p.class) ?? GOLPES[armas[p.class]];
      if (p.event.action==="attack" || p.event.hits)
        animarCombate(aliado,perfil,()=>{},{classe:p.class,habilidade:Boolean(p.event.hits)});
    }
    return aliado;
  });
  if (resposta.army) reconciliarExército(resposta);
  const evento = resposta.event;
  if (evento && evento.seq > atual.ultimoEvento) {
    atual.ultimoEvento = evento.seq;
    if (evento.action==="gathered") return;
    if (["guard","dash","potion"].includes(evento.action)) {
      efeitoCombate({guard:"escudo",dash:"avanco",potion:"cura"}[evento.action], runtime.h.x, runtime.h.y, 35, runtime.h.ang);
      return;
    }
    const alvo = runtime.ms.find(m => m.id === evento.target) ?? anteriores.get(evento.target);
    if (alvo) runtime.h.ang = Math.atan2(alvo.y-runtime.h.y,alvo.x-runtime.h.x);
    const classe = fichaDoMundo()?.classe;
    if (evento.hits) {
      const perfil = movimento(evento.action,classe);
      const h = runtime.h;
      const primeiro = evento.hits[0];
      if (primeiro) h.ang = Math.atan2(primeiro.y-h.y,primeiro.x-h.x);
      const impacto = () => {
        efeitoCombate(perfil.efeito,evento.x,evento.y,
          Math.max(30,Math.min(140,resposta.abilities[evento.action].radius)),h.ang);
        for (const hit of evento.hits) {
          const inimigo = runtime.ms.find(m=>m.id===hit.id);
          if (inimigo) inimigo.dor = .16;
          texto(hit.x,hit.y-20,String(hit.damage),hit.critical ? "#fbe7a8" : "#d7e9ff");
        }
      };
      if (!animarCombate(h,perfil,impacto,{classe,habilidade:true})) impacto();
      return;
    }
    const assinatura = { guerreiro:"avanco", arqueiro:"onda", mago:"meteoro",
      clerigo:"pulso", guardiao:"barreira", assassino:"furia" }[classe];
    const técnica = evento.action === "skill" && MOVIMENTOS[assinatura];
    const perfil = técnica || GOLPES[usa("arma")?.armaTipo] || GOLPES[armas[classe] ?? "desarmado"];
    animarCombate(runtime.h, perfil, () => {}, { classe });
    if (alvo && evento.damage) {
      alvo.dor = .16;
      efeitoCombate(perfil.efeito, alvo.x, alvo.y, evento.critical ? 40 : 25, runtime.h.ang);
      texto(alvo.x, alvo.y-20, String(evento.damage), evento.critical ? "#fbe7a8" : "#d7e9ff");
    }
  }
}

function reconciliarProjéteis(resposta, anterior) {
  const remotos = new Map((anterior.party ?? []).map(p=>[p.id,p]));
  const fontes = [[resposta,anterior],...(resposta.party ?? []).map(p=>[p,remotos.get(p.id)])];
  const projéteis = (runtime.h.projeteis ??= []);
  for (const [fonte,antiga] of fontes) {
    const dono = fonte === resposta ? "local" : fonte.id;
    const anteriores = new Set((antiga?.projectiles ?? []).map(p=>p.id));
    const impactos = new Set((antiga?.impacts ?? []).map(p=>p.id));
    for (const tiro of fonte.projectiles ?? []) {
      if (anteriores.has(tiro.id)) continue;
      const a = {x:tiro.x,y:tiro.y-7};
      const b = {x:tiro.tx,y:tiro.ty-7};
      const dur = (tiro.arrives-tiro.launched)/1000;
      const tempo = Math.max(0,(resposta.serverTime-tiro.launched)/1000);
      if (tempo<dur) projéteis.push({
        chave:dono+":"+tiro.id,tipo:GOLPES[tiro.weapon].efeito,a,b,x:a.x,y:a.y,
        ang:Math.atan2(b.y-a.y,b.x-a.x),dur,tempo,impacto:()=>{},
      });
    }
    for (const impacto of fonte.impacts ?? []) {
      if (impactos.has(impacto.id)) continue;
      const pendente = projéteis.findIndex(tiro=>tiro.chave===dono+":"+impacto.id);
      if (pendente>=0) projéteis.splice(pendente,1);
      efeitoCombate(impacto.weapon==="arco" ? "estocada" : "arcano",impacto.x,impacto.y-7,22,0,.28);
      if (impacto.damage>0) {
        if (dono==="local")
          somVFX(GOLPES[impacto.weapon].efeito,impacto.weapon==="arco" ? 382 : 510,"impacto");
        texto(impacto.x,impacto.y-20,String(impacto.damage),impacto.critical ? "#fbe7a8" : "#d7e9ff");
      }
    }
  }
}

function reconciliarExército(resposta) {
  const própria = resposta.summons.map(e=>({...e,key:"local:"+e.id}));
  const remota = (resposta.party ?? []).flatMap(p=>p.summons.map(e=>({...e,key:p.id+":"+e.id})));
  const anteriores = new Map(runtime.invocacoes.map(e=>[e.key,e]));
  runtime.invocacoes = [...própria,...remota].map(e=>{
    const ativo = anteriores.get(e.key) ?? {key:e.key,entidade:e.id,n:e.nome,x:e.x,y:e.y,anda:0,golpe:0,ang:0};
    if (!anteriores.delete(e.key) && e.key.startsWith("local:")) {
      const perfil = ENTIDADES[e.id];
      runtime.efeitos.push({tecelagem:[e.x,e.y-10,perfil.cor,false],t:.9});
      efeitoCombate("pulso",e.x,e.y-10,perfil.raro ? 79 : 56,0,.83);
      somVFX("pulso",perfil.raro ? 332 : 224,"preparacao");
    }
    const dx = e.x-ativo.x, dy = e.y-ativo.y;
    if (Math.hypot(dx,dy)>2) {
      ativo.ang = Math.atan2(dy,dx);
      ativo.anda ||= .05;
    } else ativo.anda = 0;
    if (e.attack>0 && ativo.attack!==e.attack) ativo.golpe = .42;
    Object.assign(ativo,{ax:e.x,ay:e.y,attack:e.attack,n:e.nome,comandante:e.commander,opacidade:.82});
    return ativo;
  });
  for (const anterior of anteriores.values()) dissiparEntidade(anterior);
}

async function fechar(atual, estado) {
  const destino = atual.snap.type==="maritima" ? "valdrak" : atual.snap.type==="ruptura" ? "cidade" : "associacao";
  let capítulo;
  try {
    const antes = fichaDoMundo()?.capitulo;
    await atualizarCampanha();
    projetarOficial();
    const depois = fichaDoMundo()?.capitulo;
    if (depois>antes) capítulo = depois;
    await ativarAmbiente(destino);
  } catch (erro) {
    avisar("interface", erro.message);
  } finally {
    if (sessão !== atual) return;
    sessão = null;
    Object.assign(runtime,{mundo:null,ativo:false,criptaNova:false,local:destino,arteCampo:destino,
      ms:[],grupoMundo:[],drops:[],efeitos:[],alvo:null,teclas:{},aba:modoOficial() ? "" : "avaliacao"});
    novo();
    Object.assign(runtime.h,{x:destino==="cidade" ? 824 : 600,y:destino==="valdrak" ? 728 : destino==="cidade" ? 675 : 603});
    transicaoPortal(false,atual.snap.rank,atual.snap.type);
    const mensagem = {2:"A segunda inscrição se abriu. Eu conheço a data do seu próximo retorno.",
      3:"O Arquivo Impossível registrou a Chave Bifurcada.",4:"Seren encontrou a linha apagada."}[capítulo];
    if (mensagem) avisar("extraordinario",mensagem);
    avisar("mundo", estado === "vitória" ? (modoOficial() ? "Fenda concluída. Auren recebeu o registro." : "Fenda certificada concluída. Auren recebeu o registro.") : "Fenda encerrada · "+estado);
    menu();
  }
}

async function enviar(atual, x, y, sprint) {
  atual.ocupado = true;
  const início = performance.now();
  const comando = atual.plano;
  const pacote = atual.espera ?? {action:"input", encounter:atual.snap.id, seq:atual.snap.seq+1, x,y,sprint,...comando};
  if (!atual.espera) atual.plano = null;
  atual.espera = pacote;
  try {
    const resposta = await pedido(pacote);
    if (sessão !== atual) return;
    atual.espera = null;
    atual.falhas = 0;
    const novaArte = resposta.room?.arte ?? "cripta";
    if (novaArte!==runtime.arteCampo) {
      await ativarAmbiente(novaArte);
      if (sessão!==atual) return;
      Object.assign(runtime,{arteCampo:novaArte,alvo:null,teclas:{},ms:[],grupoMundo:[],efeitos:[]});
      Object.assign(runtime.h,{x:resposta.x,y:resposta.y});
      transicaoPortal(true,resposta.rank,resposta.type);
      avisar("mundo",resposta.room.nome);
    }
    const coleta = resposta.event?.action==="gathered" && resposta.event.seq!==atual.snap.event?.seq;
    reconciliar(atual,resposta);
    if (coleta) avisar("mundo",`Coleta registrada · ${resposta.event.name}`);
    if (resposta.state !== "active") {
      atual.encerrando = true;
      if (resposta.state === "vitória" && resposta.loot && modoOficial()) {
        atual.aguardaSaída = true;
        const {item,x,y} = resposta.loot;
        runtime.drops = [{tipo:"item",x,y,oficial:true,v:{slot:"arma",...item,t:Math.min(item.tier,4)}}];
        avisar("mundo","Saque entregue à mochila · TAB mostra a peça.");
        menu();
      } else await fechar(atual,resposta.state);
    }
  } catch (erro) {
    atual.falhas = (atual.falhas ?? 0)+1;
    if (erro.status === 429) return;
    if (erro.status && erro.status < 500) {
      try {
        const resposta = await pedido({action:"resume"});
        if (resposta?.id === atual.snap.id && resposta.state === "active") {
          atual.espera = null;
          reconciliar(atual,resposta);
          return;
        }
      } catch {}
      atual.encerrando = true;
      await fechar(atual,"sessão interrompida");
    } else if (atual.falhas === 3) avisar("mundo","Reconectando à Fenda certificada…");
  } finally {
    atual.envio = atual.falhas ? performance.now()+850 : Math.max(início+INTERVALO, performance.now());
    atual.ocupado = false;
  }
}

export function passoMundo(dt) {
  const atual = sessão;
  if (!atual || atual.encerrando) return;
  const t = performance.now();
  const [x,y,sprint] = entrada();
  if (t >= atual.envio && !atual.ocupado) void enviar(atual,x,y,sprint);
  const f = atual.snap;
  const h = runtime.h;
  const l = Math.hypot(x,y);
  const velocidade = sprint && f.stamina >= 1.5 ? 158 : 105;
  const previsão = l && t-atual.recebido <= 240 ? Math.min(t-atual.recebido,200)*velocidade/1000 : 0;
  const [esquerda,direita,topo,base] = f.room ? [0,1200,0,800] : f.bounds;
  const mx = Math.max(esquerda,Math.min(direita,f.x+(l ? x/l*previsão : 0)));
  const my = Math.max(topo,Math.min(base,f.y+(l ? y/l*previsão : 0)));
  const interpolação = Math.min(1, dt*18);
  const piso = (a,b) => {
    if (!f.room) return true;
    const contém = ([x1,y1,x2,y2]) => a>=x1 && a<=x2 && b>=y1 && b<=y2;
    return f.room.salas.some(contém) && !f.room.obstaculos.some(contém);
  };
  const tx = piso(mx,f.y) ? mx : f.x;
  const ty = piso(tx,my) ? my : f.y;
  h.x += (tx-h.x)*interpolação;
  h.y += (ty-h.y)*interpolação;
  if (l && h.golpe <= 0) h.ang = Math.atan2(y,x);
  h.anda = previsão ? h.anda+dt : 0;
  h.golpe = Math.max(0,h.golpe-dt);
  h.dor = Math.max(0,h.dor-dt);
  avancarMovimento(h);
  avancarArte(h,dt,false);
  if (f.army) {
    for (const a of runtime.invocacoes) {
      a.x += (a.ax-a.x)*interpolação;
      a.y += (a.ay-a.y)*interpolação;
      if (a.anda) a.anda += dt;
      a.golpe = Math.max(0,a.golpe-dt);
    }
  } else if (f.entity) {
    const aliada = runtime.invocacoes[0] ?? { entidade:"varkel", n:f.entity.nome, esc:1.1,
      x:h.x-34, y:h.y+14, ang:h.ang, anda:0, golpe:0 };
    aliada.x += (h.x-34-aliada.x)*interpolação;
    aliada.y += (h.y+14-aliada.y)*interpolação;
    aliada.anda = previsão ? aliada.anda+dt : 0;
    runtime.invocacoes = [aliada];
  } else if (runtime.invocacoes.length) runtime.invocacoes = [];
  for (const a of runtime.grupoMundo) {
    a.x += (a.ax-a.x)*interpolação;
    a.y += (a.ay-a.y)*interpolação;
    if (a.anda) a.anda += dt;
    a.golpe = Math.max(0,a.golpe-dt);
    avancarMovimento(a);
    avancarArte(a,dt,false);
  }
  for (const m of runtime.ms) {
    m.x += (m.ax-m.x)*interpolação;
    m.y += (m.ay-m.y)*interpolação;
    if (m.anda) m.anda += dt;
    m.dor = Math.max(0,(m.dor ?? 0)-dt);
  }
}
