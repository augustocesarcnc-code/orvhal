import { campanha, gerirEquipamentoCertificado, migrarCampanha, lerArquivoCampanha } from "./campaign-account.js";
import { slotAtivo } from "./slots.js";
import { s, migrar } from "./save.js";
import { runtime } from "./runtime.js";
import { avisar } from "./sistema.js";
import { menu } from "./interface.js";
import { atualizarTutorial } from "./tutorial.js";

const personagem = () => campanha()?.characters[slotAtivo()];
export const fichaOficial = () => personagem()?.registroOficial;
export const modoOficial = () => fichaOficial()?.migration === 1;
let enviando = false;

export function projetarOficial() {
  const ficha = personagem();
  if (!modoOficial() || !ficha) return;
  const id = runtime.sel?.id;
  const atualizado = migrar(ficha);
  for (const key of Object.keys(s)) if (!(key in atualizado)) delete s[key];
  Object.assign(s, atualizado);
  runtime.sel = s.bag.find(i => i.id === id) ?? null;
  atualizarTutorial();
}

export async function ativarAventuraOficial() {
  if (enviando) return false;
  enviando = true;
  try {
    await migrarCampanha(slotAtivo());
    projetarOficial();
    menu();
    return true;
  } catch (erro) {
    avisar("sistema", erro.message);
    return false;
  } finally {
    enviando = false;
  }
}

export async function açãoOficial(command, dados = {}, antesDeRenderizar = () => {}) {
  if (enviando || !modoOficial()) return false;
  enviando = true;
  try {
    await gerirEquipamentoCertificado(slotAtivo(),{ command, ...dados });
    projetarOficial();
    antesDeRenderizar();
    menu();
    return true;
  } catch (erro) {
    avisar("interface", erro.message);
    return false;
  } finally {
    enviando = false;
  }
}

export async function baixarArquivoDaMigração() {
  try {
    const {archive} = await lerArquivoCampanha(slotAtivo());
    const url = URL.createObjectURL(new Blob([JSON.stringify(archive,null,2)],{type:"application/json"}));
    const link = document.createElement("a");
    link.href = url;
    link.download = "orvhal-arquivo-personagem.json";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  } catch (erro) {
    avisar("interface",erro.message);
  }
}

export function rotaPendente() {
  avisar("interface","Esta rota ainda aguarda migração para o registro oficial.");
  return false;
}
