import { PLANTAS_GUILDA } from "./plantas-guildas.js";
import DADOS from "./guildas-dados.json" with { type: "json" };

export const ORDENS = DADOS.ordens;
const ATAVIOS = {
  laminas: ["@peito-guerreiro-2","@espada","#b88669"],
  vigias: ["@peito-arqueiro-2","@arco","#92664d"],
  forja: ["@peito-guardiao-2","@martelo","#b38a65"],
  meridiano: ["@peito-mago-3","@prisma","#c0927b"],
  veu: ["@peito-assassino-2","@adaga","#a57057"],
  concordia: ["@peito-clerigo-2","@fonte","#71513f"],
  propria: ["@peito-legiao","@espada","#af795d"],
};
const MESTRES = {
  laminas: ["@peito-guerreiro-5","@capa-guerreiro-5","@montante","cab3|#873c2e"],
  vigias: ["@peito-arqueiro-5","@capa-arqueiro-5","@farol","cab1|#b0875a"],
  forja: ["@peito-guardiao-5","@capa-guardiao-5","@martelo","cab3|#62504a","@escudo"],
  meridiano: ["@peito-mago-5","@capa-mago-5","@fratura","cab2|#bdb3dc"],
  veu: ["@peito-assassino-5","@capa-assassino-5","@adaga","cab0|#29252e"],
  concordia: ["@peito-clerigo-5","@capa-clerigo-5","@fonte","cab2|#c2b098"],
};
const POSICOES = {
  treino: [[372,535],[720,386],[520,575],[600,703]],
  associacao: [[367,491],[699,334],[825,508],[600,672]],
  presidencia: [[399,516],[600,336],[810,490],[600,678]],
};

export const ANEXOS = {
  arsenal:{ nome:"Arsenal da sede", arte:"treino", nível:2, aba:"Infraestrutura", cor:"#c8a87e" },
  estratégia:{ nome:"Sala do Conselho", arte:"presidencia", nível:3, aba:"Diplomacia", cor:"#aa9dcf" },
  depósito:{ nome:"Depósito e tesouraria", arte:"associacao", nível:4, aba:"Tesouraria", cor:"#b7ad7d" },
  treinamento:{ nome:"Sala de treinamento", arte:"treino", nível:5, aba:"Equipes", cor:"#90b4ba" },
};

export function dadosSede(chave, guilda, anexo = null) {
  if (chave === "propria" && guilda) {
    const sala = anexo ? ANEXOS[anexo] : null;
    if (anexo && (!sala || sala.nível > (guilda.infraestrutura ?? 1))) return;
    if (sala) return { ...sala, bastião:sala.nome, emblema:guilda.emblema ?? "escudo", mestre:guilda.nome };
    return { bastião: guilda.nome, nome: guilda.nome, arte: guilda.sede ?? "treino",
      cor:DADOS.cores[guilda.cor] ?? "#d9b580", emblema:guilda.emblema ?? "escudo", mestre: "Sua administração",
      vice:"Ione do Registro", oficial:"Neris", especialidade:guilda.especialidade };
  }
  return ORDENS[chave];
}

export function equipeSede(chave, guilda, anexo = null) {
  const sede = dadosSede(chave,guilda,anexo);
  if (!sede) return [];
  const [roupa, arma, tom] = ATAVIOS[chave];
  const planta = PLANTAS_GUILDA[sede.arte];
  const [recepção,estratégia,operações,saída] = planta?.postos ?? POSICOES[sede.arte];
  const funções=[
    [sede.vice,planta?.setores[0] ?? "Recepção e recrutamento","Recrutamento",recepção],
    [sede.mestre,planta?.setores[1] ?? "Salão do mestre","Visão geral",estratégia],
    [sede.oficial,planta?.setores[2] ?? "Central de operações","Operações",operações],
    ["Porteiro da Associação","Voltar à Associação",null,saída],
  ];
  if (anexo) {
    funções.splice(0, funções.length,
      ["Encarregada da sede",sede.nome,sede.aba,operações],
      ["Guarda do salão","Retornar ao salão da sede",null,saída]);
  }
  if (chave === "propria" && !anexo) {
    const [x,y] = estratégia;
    funções.push(
      ["Ena dos Inventários","Depósito e tesouraria","Tesouraria",[x-110,y+96]],
      ["Fenn da Pedra","Arsenal e infraestrutura","Infraestrutura",[x-74,y+149]],
      ["Darel da Guarnição","Área de treinamento","Equipes",[x+75,y+174]],
    );
    if (guilda.infraestrutura >= 3)
      funções.push(["Lira do Acordo","Sala de reuniões","Diplomacia",[x+90,y-6]]);
  }
  return funções.map(([n,setor,aba,[x,y]],i)=>{
    const líder = i === 1 && MESTRES[chave];
    return {
      n,x,y,setor,aba,p:anexo && i===1 ? "sairAnexo" : i===3 ? "sairSede" : "guilda",
      roupa:líder?.[0] ?? (i===3 ? "peito1" : roupa), capa:líder?.[1],
      arma:líder?.[2] ?? (i===3 ? "@lança" : arma), escudo:líder?.[4],
      cabelo:líder?.[3] ?? ("cab"+(i%4)+"|"+["#6f5643","#d1a77b","#535567","#38323b"][i%4]),
      tom,ang:Math.PI/2,golpe:0,anda:0,esc:líder ? 1.16 : 1,
      ...(i===2 ? { rota:planta?.ronda ?? [[x,y],[x-48,y-28],[x-62,y+15]], parada:2.4, indice:1 } : {}),
      rank:i===1 ? Math.min(6,(sede.rank??4)+2) : 1,
    };
  });
}
export const posiçãoEntrada = (chave,guilda,anexo) => {
  const arte = dadosSede(chave,guilda,anexo).arte;
  return (PLANTAS_GUILDA[arte]?.postos ?? POSICOES[arte])[3];
};

function traço(ctx, pontos, cor, largura = 2) {
  ctx.beginPath();
  for (const [i,[x,y]] of pontos.entries()) i ? ctx.lineTo(x,y) : ctx.moveTo(x,y);
  ctx.strokeStyle = cor;
  ctx.lineWidth = largura;
  ctx.stroke();
}

export function pintarBrasão(ctx,x,y,cor,tipo,t=1) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(t,t);
  ctx.beginPath();
  ctx.moveTo(-16,-17);
  ctx.lineTo(16,-17);
  ctx.lineTo(14,7);
  ctx.quadraticCurveTo(11,16,0,21);
  ctx.quadraticCurveTo(-12,16,-14,7);
  ctx.closePath();
  ctx.fillStyle = "#191922";
  ctx.fill();
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = cor;
  ctx.stroke();
  const formas = {
    espada: [[0,-12],[-3,-7],[0,6],[3,-7],[0,-12]],
    bússola: [[0,-12],[3,-2],[11,0],[3,2],[0,12],[-3,2],[-11,0],[-3,-2],[0,-12]],
    escudo: [[-8,-7],[8,-7],[7,3],[0,10],[-7,3],[-8,-7]],
    prisma: [[0,-11],[8,1],[0,11],[-8,1],[0,-11],[0,11]],
    lua: [[6,-10],[-1,-7],[-4,0],[-1,6],[6,9],[-2,10],[-8,5],[-9,-2],[-3,-9],[6,-10]],
    ponte: [[-10,7],[-10,1],[-4,-6],[4,-6],[10,1],[10,7]],
  };
  traço(ctx,formas[tipo] ?? formas.escudo,cor,1.4);
  if (tipo === "espada") traço(ctx,[[-6,3],[6,3]],cor);
  if (tipo === "ponte") traço(ctx,[[-11,2],[11,2]],cor);
  ctx.restore();
}

const MOBILIÁRIO_PRÓPRIO = [[-126,108,"mesa"],[113,123,"arsenal"]];
const MÓVEIS_ANEXO = {
  arsenal:[[-140,81,"armas"],[100,117,"escudos"]],
  estratégia:[[-135,93,"mapa"],[126,112,"mapa"]],
  depósito:[[-150,124,"mesa"],[101,90,"arsenal"]],
  treinamento:[[-117,103,"estandarte"],[110,120,"armas"]],
};

function posiçãoMóveis(chave,guilda,anexo) {
  const sede=dadosSede(chave,guilda,anexo);
  if (!sede) return [];
  const [x,y]=POSICOES[sede.arte][1];
  return (MÓVEIS_ANEXO[anexo] ?? MOBILIÁRIO_PRÓPRIO).slice(0, chave === "propria" && (guilda.infraestrutura ?? 1) < 2 ? 1 : 2)
    .map(([dx,dy,tipo])=>[x+dx,y+dy,tipo]);
}

export function pisoEntreMóveis(chave,guilda,x,y,anexo) {
  return !posiçãoMóveis(chave,guilda,anexo).some(([a,b])=>Math.abs(x-a)<30 && y>b-11 && y<b+9);
}

function polígono(g,pontos,cor,borda="#171421") {
  g.beginPath();
  for (const [i,[x,y]] of pontos.entries()) i ? g.lineTo(x,y) : g.moveTo(x,y);
  g.closePath();
  g.fillStyle=cor;
  g.fill();
  g.strokeStyle=borda;
  g.lineWidth=1;
  g.stroke();
}

function mesa(g,tono,tecido) {
  polígono(g,[[-31,-12],[31,-12],[31,2],[25,12],[23,2],[-25,2],[-25,12],[-31,8]],"#31252b");
  polígono(g,[[-31,-12],[-21,-24],[20,-24],[31,-12],[31,-6],[-31,-6]],tono,"#352a2b");
  polígono(g,[[-19,-22],[18,-22],[23,-13],[-24,-13]],tecido,"#211c29");
  traço(g,[[-26,-8],[25,-8]],"#d1a47a46",1);
}

function montar(ctx,x,y,tipo,cor) {
  ctx.save();
  ctx.translate(x,y);
  ctx.fillStyle="#0a091654"; ctx.beginPath();ctx.ellipse(4,3,40,14,0,0,2*Math.PI);ctx.fill();
  if (tipo === "mapa" || tipo === "mesa") {
    mesa(ctx,"#896749",tipo === "mapa" ? "#c1a478" : "#635580");
    if (tipo === "mapa") {
      traço(ctx,[[-16,-16],[-11,-20],[-6,-19],[0,-21],[8,-18],[18,-19]],"#614d43",1);
      traço(ctx,[[-12,-14],[-4,-17],[2,-15],[6,-17],[12,-15]],"#69614b",1);
      traço(ctx,[[9,-20],[10,-15],[13,-19]],"#914645",1);
    } else {
      polígono(ctx,[[-10,-20],[1,-21],[12,-19],[9,-14],[0,-15],[-12,-14]],"#e2cb9d");
      traço(ctx,[[0,-21],[0,-15]],"#a68c68",1);
      ctx.fillStyle=cor;ctx.fillRect(19,-20,3,5);
    }
  } else if(tipo === "bigorna") {
    polígono(ctx,[[-22,-1],[-13,-10],[10,-10],[20,0],[13,8],[-13,8]],"#5d4639");
    polígono(ctx,[[-23,-22],[16,-22],[30,-18],[14,-16],[7,-11],[9,-6],[-9,-6],[-7,-13],[-19,-15]],"#526077");
    traço(ctx,[[-21,-22],[14,-22],[24,-19]],"#e0cfad",1.3);
    polígono(ctx,[[-27,-8],[-31,-11],[-36,-8],[-35,-3],[-30,-2]],"#b87a48");
  } else if(tipo === "lente") {
    polígono(ctx,[[-21,-1],[-14,-17],[14,-17],[22,-1],[14,8],[-15,8]],"#544e69");
    traço(ctx,[[-11,-10],[-6,-24],[6,-24],[11,-10]],"#bca482",2);
    ctx.fillStyle="#597893"; ctx.beginPath();ctx.ellipse(0,-28,14,7,-.18,0,2*Math.PI);ctx.fill();
    ctx.strokeStyle=cor;ctx.stroke();
    traço(ctx,[[-7,-29],[-1,-33],[7,-31]],"#e0d6ff",1.1);
  } else if(tipo === "biombo") {
    for(const offset of [-19,0,19]) {
      polígono(ctx,[[offset-10,-4],[offset-10,-37],[offset+10,-42],[offset+10,-13]],"#292531","#aa88677d");
      traço(ctx,[[offset-7,-8],[offset-7,-33],[offset+6,-35]],"#956895",1);
      traço(ctx,[[offset-11,-1],[offset-11,-39]],"#a38066",1.4);
    }
  } else if(tipo === "escudos") {
    mesa(ctx,"#91654f","#4b4149");
    pintarBrasão(ctx,-13,-25,cor,"escudo",.67);
    pintarBrasão(ctx,11,-26,"#92afc6","escudo",.58);
  } else if(tipo === "estandarte") {
    polígono(ctx,[[-19,0],[-11,-6],[12,-6],[18,0],[16,7],[-14,7]],"#695143");
    traço(ctx,[[0,0],[0,-63]],"#a88670",3);
    polígono(ctx,[[-18,-59],[18,-59],[16,-29],[0,-23],[-17,-30]],"#753841");
    pintarBrasão(ctx,0,-44,cor,"espada",.58);
  } else {
    mesa(ctx,"#907154","#3b3349");
    for (const [a,b] of [[-15,-11],[-3,-14],[11,-12]]) {
      traço(ctx,[[a-6,b-5],[a+5,b-15]],"#a3b6cc",2.7);
      traço(ctx,[[a-7,b-8],[a-3,b-3]],cor,1.5);
    }
  }
  ctx.restore();
}

function desenharDecoraçãoSede(ctx,chave,guilda,anexo) {
  const sede=dadosSede(chave,guilda,anexo);
  if (!sede) return;
  const planta = PLANTAS_GUILDA[sede.arte];
  if (planta) {
    for (const [x,y] of planta.estandartes) {
      polígono(ctx,[[x-16,y-35],[x+16,y-35],[x+14,y+12],[x,y+20],[x-14,y+12]],"#212032",sede.cor);
      pintarBrasão(ctx,x,y-10,sede.cor,sede.emblema,.75);
    }
    return;
  }
  const [x,y] = POSICOES[sede.arte][1];
  const nivel = chave === "propria" ? guilda.infraestrutura ?? 1 : (sede.rank ?? 0) + 1;
  const cor=sede.cor;
  ctx.save();
  ctx.fillStyle="#111624a6";
  ctx.beginPath();
  ctx.moveTo(x-85,y+47); ctx.lineTo(x+85,y+47); ctx.lineTo(x+122,y+143); ctx.lineTo(x-122,y+143); ctx.closePath();
  ctx.fill();
  ctx.strokeStyle=cor+"a6"; ctx.lineWidth=2; ctx.stroke();
  const posições = [[x-67,y-28],[x+67,y-28],[x,y+93],[x-111,y+113],[x+111,y+113]];
  for(let i=0;i<Math.min(5,nivel+1);i++){
    const [a,b]=posições[i];
    if(i<2){
      ctx.fillStyle="#2b2332"; ctx.fillRect(a-13,b-47,26,53);
      ctx.fillStyle=cor+"89"; ctx.fillRect(a-12,b-45,1,46); ctx.fillRect(a+11,b-45,1,46);
    }
    pintarBrasão(ctx,a,b,cor,sede.emblema,i<2?.79:.55);
  }
  ctx.font="13px Georgia";ctx.textAlign="center";
  ctx.fillStyle="#e6dcc8";
  ctx.fillText(sede.bastião,x,y+138);
  for (const [a,b,tipo] of posiçãoMóveis(chave,guilda,anexo)) montar(ctx,a,b,tipo,cor);
  ctx.restore();
}

let decoração;
export function pintarDecoraçãoSede(ctx,chave,guilda,anexo) {
  const assinatura = [chave,anexo,guilda?.infraestrutura,guilda?.cor,guilda?.sede,guilda?.emblema,guilda?.nome].join("|");
  if (decoração?.assinatura !== assinatura) {
    const imagem = document.createElement("canvas");
    const planta = PLANTAS_GUILDA[dadosSede(chave,guilda,anexo)?.arte];
    const pontos = planta?.estandartes;
    const x = pontos ? Math.min(...pontos.map(ponto=>ponto[0]))-18 : 0;
    const y = pontos ? Math.min(...pontos.map(ponto=>ponto[1]))-37 : 0;
    imagem.width = pontos ? Math.max(...pontos.map(ponto=>ponto[0]))+18-x : 1200;
    imagem.height = pontos ? Math.max(...pontos.map(ponto=>ponto[1]))+22-y : 800;
    const desenho = imagem.getContext("2d");
    desenho.translate(-x,-y);
    desenharDecoraçãoSede(desenho,chave,guilda,anexo);
    decoração = { assinatura, imagem, x, y };
  }
  ctx.drawImage(decoração.imagem,decoração.x,decoração.y);
}
