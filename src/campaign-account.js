// The legacy guest slots stay local. A signed-in campaign has its own slots.
let id;
let estado;
let pendente;
let salvando;
let timer;
let transferindo = false;
let erro = "";
const local = () => `orvhal-campanha-pendente-${id}`;

async function pedido(dados) {
  const resposta = await fetch(
    "/api/campaign",
    dados
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(dados),
        }
      : { cache: "no-store" },
  );
  const resultado = await resposta.json();
  if (!resposta.ok)
    throw Object.assign(new Error(resultado.error), {
      status: resposta.status,
    });
  return resultado;
}

export const contaAtiva = () => Boolean(id);
export const campanha = () => estado;
export const alertaCampanha = () => erro;

export async function ligarCampanha(account) {
  if (id === account.id && estado) return;
  const recebida = await pedido();
  id = account.id;
  estado = recebida;
  erro = "";
  // Recover a write interrupted by a reload only on its original revision.
  try {
    const fila = JSON.parse(localStorage.getItem(local()));
    if (fila && fila.revision === estado.revision) {
      pendente = fila;
      await sincronizarCampanha();
    } else if (fila) {
      localStorage.setItem(local() + "-recuperacao", JSON.stringify(fila));
      localStorage.removeItem(local());
    }
  } catch {
    // The server copy remains available even when local storage is unavailable.
  }
}

export function desligarCampanha() {
  clearTimeout(timer);
  id = estado = pendente = undefined;
  erro = "";
}

function backup(valor) {
  try {
    if (valor) localStorage.setItem(local(), JSON.stringify(valor));
    else localStorage.removeItem(local());
  } catch {}
}

function operacao(slot, dados) {
  return {
    ...dados,
    slot,
    revision: estado.revision,
    operation: crypto.randomUUID(),
  };
}

async function enviar(dados) {
  const conta = id;
  try {
    const resposta = await pedido(dados);
    if (id !== conta)
      throw Object.assign(new Error("A conta foi trocada durante a operação."), { status: 409 });
    estado = resposta;
    erro = "";
  } catch (e) {
    if (id === conta) erro = e.message || "Progresso ainda não sincronizado.";
    throw e;
  }
}

export function agendarCampanha(slot, character) {
  if (!estado) return false;
  const oficial = estado.characters[slot]?.registroOficial?.migration===1;
  pendente = operacao(slot,{
    action:"save",
    character:structuredClone(oficial && character ? {cfg:character.cfg} : character),
  });
  backup(pendente);
  clearTimeout(timer);
  timer = setTimeout(() => void sincronizarCampanha().catch(() => {}), 320);
  return true;
}

export function sincronizarCampanha() {
  clearTimeout(timer);
  if (salvando) return salvando;
  if (transferindo) return Promise.resolve();
  salvando = (async () => {
    while (pendente) {
      const atual = pendente;
      await enviar(atual);
      if (pendente === atual) pendente = undefined;
      else pendente.revision = estado.revision;
      backup(pendente);
    }
  })().finally(() => {
    salvando = undefined;
  });
  return salvando;
}

export async function moverNoBau(slot, pedido) {
  return transacaoCampanha(slot, "transfer", pedido);
}

export async function gerirGuilda(slot, pedido) {
  return transacaoCampanha(slot, "guild", pedido);
}

export async function registrarIncursao(slot, pedido) {
  return transacaoCampanha(slot, "registry", pedido);
}

export const migrarCampanha = (slot) => transacaoCampanha(slot,"migrate",{});
export const lerArquivoCampanha = (slot) => pedido(operacao(slot,{action:"migrationArchive"}));

export function gerirEquipamentoCertificado(slot, pedido) {
  return transacaoCampanha(slot, "certified", pedido);
}

export async function atualizarCampanha() {
  const conta = id;
  if (!conta) return;
  await salvando?.catch(() => {});
  const resposta = await pedido();
  if (id !== conta) return;
  estado = resposta;
  if (pendente) {
    pendente.revision = estado.revision;
    backup(pendente);
    await sincronizarCampanha();
  }
}

async function transacaoCampanha(slot, action, pedido) {
  await sincronizarCampanha();
  if (transferindo) throw new Error("Aguarde a transação em andamento.");
  transferindo = true;
  const dados = operacao(slot, { ...pedido, action });
  const anterior = estado.characters[slot];
  try {
    try {
      await enviar(dados);
    } catch (e) {
      if (e.status) throw e;
      // A resposta pode ter se perdido depois do commit.
      await enviar(dados);
    }
    const character = estado.characters[slot];
    if (action === "guild") {
      const cristais = (character.cristaisMana ?? 0) - (anterior.cristaisMana ?? 0);
      const sigilos = (character.sistema?.sigilos ?? 0) - (anterior.sistema?.sigilos ?? 0);
      if (pendente) {
        pendente.revision = estado.revision;
        if (pendente.slot===slot && pendente.character && character.registroOficial?.migration!==1) {
          const salvo = pendente.character;
          salvo.cristaisMana += cristais;
          if (sigilos && salvo.sistema) salvo.sistema.sigilos += sigilos;
          if (character.sistema?.marcas?.testemunha && salvo.sistema?.marcas)
            salvo.sistema.marcas.testemunha = true;
          salvo.guilda = character.guilda;
          salvo.guildaFundada = character.guildaFundada;
        }
        backup(pendente);
      }
      return { character, cristais, sigilos };
    }
    if (["registry", "certified", "migrate"].includes(action) && pendente) {
      pendente.revision = estado.revision;
      backup(pendente);
    }
    return character;
  } finally {
    transferindo = false;
    if (pendente) {
      clearTimeout(timer);
      timer = setTimeout(() => void sincronizarCampanha().catch(() => {}), 320);
    }
  }
}
