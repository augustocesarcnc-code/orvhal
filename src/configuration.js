import { sincronizarCampanha, alertaCampanha } from "./campaign-account.js";
import { s, salvar, apagarSave, avisoSave } from "./save.js";
import { runtime } from "./runtime.js";
import { el, bt } from "./dom.js";
import { feito, menu } from "./interface.js";

export async function trocarPersonagem() {
  if (runtime.bauOcupado) return;
  if (runtime.viagem) {
    runtime.aviso = "Use o ancoradouro de retirada antes de trocar de personagem.";
    menu();
    return;
  }
  salvar();
  try { await sincronizarCampanha(); } catch (e) {
    runtime.aviso = e.message;
    menu();
    return;
  }
  location.hash = "personagens";
  location.reload();
}

function config(d) {
  const c = s.cfg;
  if (avisoSave || alertaCampanha()) el("p", alertaCampanha() || avisoSave, d).setAttribute("role", "status");
  const audio = el("section", "", d);
  audio.className = "ajustes-grupo";
  el("h3", "Áudio", audio);
  for (const [k, n] of [
    ["mus", "Música"],
    ["sfx", "Efeitos"],
    ["somSistema", "Voz do Sistema"],
  ]) {
    const l = el("label", n + " ", el("div", "", audio)),
      r = el("input", "", l);
    r.type = "range";
    r.max = 1;
    r.step = 0.1;
    r.value = c[k];
    r.oninput = () => {
      c[k] = +r.value;
      salvar();
    };
  }
  const video = el("section", "", d);
  video.className = "ajustes-grupo";
  el("h3", "Vídeo", video);
  for (const [k, n] of [
    ["tremor", "Tremor da tela"],
    ["part", "Partículas"],
    ["num", "Números de dano"],
    ["brilho", "Brilho da forja"],
    ["aura", "Aura de rank"],
  ])
    bt(
      `${n}: ${c[k] ? "sim" : "não"}`,
      () => {
        c[k] = c[k] ? 0 : 1;
        feito();
      },
      video,
    );
  bt(
    "Tela cheia",
    () => {
      try {
        document.fullscreenElement
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen().catch(() => {});
      } catch (e) {}
    },
    video,
  );
  const rotulos = el("label", "Rótulos de saque (Tab) ", d);
  const modo = el("select", "", rotulos);
  for (const [valor, nome] of [
    ["manter", "Manter pressionado"],
    ["alternar", "Alternar"],
  ]) {
    el("option", nome, modo).value = valor;
  }
  modo.value = c.lootTab;
  modo.onchange = () => {
    c.lootTab = modo.value;
    runtime.lootVisivel = false;
    salvar();
  };
  const canal = el("select", "", el("label", "Manifestações do Sistema ", d));
  for (const [id, nome] of [
    ["todas", "Todas"],
    ["essenciais", "Somente importantes"],
    ["silenciosas", "Somente no histórico"],
  ])
    el("option", nome, canal).value = id;
  canal.value = c.notificacoes;
  canal.onchange = () => {
    c.notificacoes = canal.value;
    salvar();
  };
  bt("Voltar à seleção de personagens", trocarPersonagem, d);
  let certeza = 0;
  const z = bt(
    "Novo personagem (apaga o progresso)",
    async () => {
      if (!certeza++) {
        z.textContent = "Toque de novo para apagar";
        return;
      }
      if (!apagarSave()) return menu();
      try { await sincronizarCampanha(); location.reload(); }
      catch (e) { runtime.aviso = e.message; menu(); }
    },
    d,
    runtime.ativo,
  );
  el(
    "p",
    "",
    el(
      "small",
      "Créditos dos sprites: Liberated Pixel Cup (LPC), OGA-BY 3.0, CC-BY-SA 3.0 ou GPL 3.0. Autores: AntumDeluge, Benjamin K. Smith (BenCreating), Daniel Eddeland (daneeklu), Durrani, Eliza Wyatt (ElizaWy), ElizaWy, ElizaWy; walk and down by JaidynReiman, Evert, JaidynReiman, Joe White, Johannes Sjölund (wulax), Manuel Riecke (MrBeast), Matthew Krohn (makrohn), Michael Whitlock (bigbeargames), MuffinElZangano, Napsio, Napsio (Vitruvian Studio), Nila122, Sander Frenken (castelonia), Stephen Challener (Redshrike), TheraHedwig, Tuomo Untinen (reemax), William.Thompsonj, William.Thomsponj, Zi Ye, bluecarrot16, kcilds/Rocetti/Eredah. Fonte: github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator",
      d,
    ),
  );
}

export { config };
