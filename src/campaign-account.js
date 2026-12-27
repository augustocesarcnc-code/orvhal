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
  try {
    estado = await pedido(dados);
    erro = "";
  } catch (e) {
    erro = e.message || "Progresso ainda não sincronizado.";
    throw e;
  }
}

export function agendarCampanha(slot, character) {
  if (!estado) return false;
  pendente = operacao(slot, {
    action: "save",
    character: structuredClone(character),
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
  await sincronizarCampanha();
  transferindo = true;
  const dados = operacao(slot, { action: "transfer", ...pedido });
  try {
    try {
      await enviar(dados);
    } catch (e) {
      if (e.status) throw e;
      // A resposta pode ter se perdido depois do commit.
      await enviar(dados);
    }
    return estado.characters[slot];
  } finally {
    transferindo = false;
  }
}
