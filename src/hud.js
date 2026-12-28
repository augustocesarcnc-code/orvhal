import { $ } from "./canvas.js";
import { s, salvar } from "./save.js";
import { avisar } from "./sistema.js";

export function aplicarHUD() {
  const jogo = $("orvhal");
  jogo.dataset.pronto = String(Boolean(s.criado));
  jogo.dataset.tamanhoHud = s.cfg.hudTamanho;
  jogo.classList.toggle("hud-oculto", s.cfg.hudOculto);
  jogo.style.setProperty("--escala-hud", s.cfg.hudEscala);
  jogo.style.setProperty("--opacidade-hud", s.cfg.hudOpacidade);
  $("mostrar-hud").hidden = !s.criado || !s.cfg.hudOculto;
}

export function alternarHUD() {
  s.cfg.hudOculto = !s.cfg.hudOculto;
  aplicarHUD();
  salvar();
}

export async function alternarTelaCheia() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    avisar("interface", "O navegador não pôde abrir a tela cheia.", "INTERFACE");
  }
}

$("mostrar-hud")?.addEventListener("click", alternarHUD);
