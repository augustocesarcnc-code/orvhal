import { visitarSede, navegarGuilda } from "./guildas-era.js";
import { viajarRefugio } from "./primordiais.js";
import { ativarAmbiente } from "./ambientes.js";
import { abrir, menu } from "./interface.js";
import { runtime } from "./runtime.js";
import { avisar } from "./sistema.js";

async function atravessar() {
  if (runtime.carregando) return;
  runtime.carregando = true;
  const entrando = runtime.local === "cidade";
  try {
    const destino = entrando ? "associacao" : "cidade";
    await ativarAmbiente(destino);
    if (entrando) runtime.entradaAssociacao = [runtime.h.x, runtime.h.y];
    const [x, y] = entrando
      ? [600, 681]
      : (runtime.entradaAssociacao ?? [600, 560]);
    Object.assign(runtime.h, { x, y, anda: 0 });
    runtime.local = destino;
    runtime.arteCampo = entrando ? destino : undefined;
    runtime.teclas = {};
    runtime.alvo = null;
    menu();
  } catch {
    avisar("pessoal", "A passagem está indisponível. Tente novamente.");
  } finally {
    runtime.carregando = false;
  }
}

export function interagirNpc(npc) {
  if (npc.p === "sairAnexo") { void visitarSede("propria"); return; }
  if (npc.p === "sairSede") { void visitarSede(null); return; }
  if (npc.p === "guilda" && npc.aba) { navegarGuilda(npc.aba, npc); return; }
  if (npc.p === "entradaPresidencia" || npc.p === "retornoPresidencia") {
    void viajarRefugio(npc.p === "entradaPresidencia" ? "presidencia" : "associacao");
    return;
  }
  if (npc.p === "marco") runtime.marcoContinente = npc;
  if (npc.p === "associacao" || npc.p === "sairAssociacao") {
    void atravessar();
    return;
  }
  runtime.categoriaLoja = npc.categoria;
  if (npc.p === "loja") runtime.nomeLoja = npc.setor;
  abrir(npc.p);
}
