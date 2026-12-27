import { s } from "./save.js";
import { runtime } from "./runtime.js";
let AC;

let passoM = 0;

function som(f, d, tipo, v, fim) {
  if (!AC || !v) return;
  const o = AC.createOscillator(),
    g = AC.createGain(),
    a = AC.currentTime;
  o.type = tipo;
  o.frequency.setValueAtTime(f, a);
  if (fim) o.frequency.exponentialRampToValueAtTime(fim, a + d);
  g.gain.setValueAtTime(v * 0.15, a);
  g.gain.exponentialRampToValueAtTime(0.001, a + d);
  o.connect(g).connect(AC.destination);
  o.start();
  o.stop(a + d);
}

const sfx = (f, d, tipo = "square", fim) => som(f, d, tipo, s.cfg.sfx, fim);

addEventListener("pointerdown", () => {
  if (!AC)
    try {
      AC = new AudioContext();
    } catch (e) {}
});

setInterval(() => {
  const n = (
    runtime.ativo
      ? [110, 131, 165, 147, 110, 98, 123, 147]
      : [196, 247, 294, 330, 294, 247, 220, 262]
  )[passoM++ % 8];
  som(n, 1.4, "triangle", s.cfg.mus);
  if (passoM % 4 === 1) som(n / 2, 2.4, "sine", s.cfg.mus);
}, 600);
function somInterface(tipo = "abrir") {
  if (tipo === "fechar") sfx(520, 0.09, "sine", 250);
  else if (tipo === "equipar") sfx(330, 0.17, "triangle", 830);
  else sfx(350, 0.12, "sine", 690);
}
export { sfx, somInterface };

// A single filtered noise bed changes character between the square,
// stone interiors and forest. The existing music bus remains independent.
let cama;
function ambiente() {
  if (!AC || AC.state !== "running") return;
  if (!cama) {
    const buffer = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate);
    const amostras = buffer.getChannelData(0);
    let anterior = 0;
    for (let i = 0; i < amostras.length; i++) {
      anterior = anterior * 0.87 + (Math.random() * 2 - 1) * 0.13;
      amostras[i] = anterior;
    }
    const fonte = AC.createBufferSource();
    const filtro = AC.createBiquadFilter();
    const volume = AC.createGain();
    fonte.buffer = buffer;
    fonte.loop = true;
    filtro.type = "lowpass";
    volume.gain.value = 0;
    fonte.connect(filtro).connect(volume).connect(AC.destination);
    fonte.start();
    cama = { filtro, volume };
  }
  const h = runtime.h;
  const floresta = runtime.local === "expedicao";
  const cidade = runtime.local === "cidade";
  const pertoAgua =
    h &&
    (cidade ? Math.hypot(h.x - 600, h.y - 496) < 180 : floresta && h.x > 760);
  const agora = AC.currentTime;
  cama.filtro.frequency.setTargetAtTime(
    pertoAgua ? 1250 : floresta ? 530 : cidade ? 300 : 168,
    agora,
    0.18,
  );
  cama.volume.gain.setTargetAtTime(
    s.cfg.sfx * (pertoAgua ? 0.17 : 0.09),
    agora,
    0.2,
  );
  if (!s.cfg.sfx || !h) return;
  if (floresta && Math.random() < 0.1)
    som(1180, 0.18, "sine", s.cfg.sfx * 0.14, 940);
  else if (!floresta && Math.random() < 0.17)
    som(180, 0.04, "triangle", s.cfg.sfx * 0.15, 97);
}
setInterval(ambiente, 950);

const SONS_SISTEMA = {
  azul: [380, 620],
  violeta: [260, 790],
  dourado: [470, 990],
  vermelho: [320, 112],
};
export function somNotificacao(cor, nivel) {
  const [inicio, fim] = SONS_SISTEMA[cor];
  const v = s.cfg.somSistema;
  som(
    inicio,
    nivel === "comum" ? 0.16 : 0.48,
    cor === "vermelho" ? "triangle" : "sine",
    v,
    fim,
  );
  if (nivel === "cinema")
    som(inicio * 0.5, 1.1, "triangle", v * 0.55, fim * 0.7);
}

// Camadas curtas de ruído filtrado, além do tom. A mesma envolvente serve
// ao palco de testes e ao impacto real, respeitando o volume de efeitos.
let amostraVFX;
export function somVFX(tipo, nota, fase) {
  if (!AC || !s.cfg.sfx) return;
  if (!amostraVFX) {
    amostraVFX = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    const dados = amostraVFX.getChannelData(0);
    let ruido = 74201;
    for (let i = 0; i < dados.length; i++) {
      ruido = (Math.imul(ruido, 1664525) + 1013904223) >>> 0;
      dados[i] = ruido / 2147483648 - 1;
    }
  }
  const portal = tipo === "travessia" || tipo === "fechamento";
  const metal = ["corte", "eclipse", "estocada", "flecha", "ventania", "gelo"].includes(tipo);
  const acerto = fase === "impacto";
  const duracao = portal ? 0.62 : acerto ? 0.34 : 0.24;
  const a = AC.currentTime;
  const fonte = AC.createBufferSource(), faixa = AC.createBiquadFilter(), volume = AC.createGain();
  fonte.buffer = amostraVFX;
  faixa.type = "bandpass";
  faixa.Q.value = metal ? 2.2 : 1.25;
  faixa.frequency.setValueAtTime(acerto ? (metal ? 2400 : 750) : 125, a);
  faixa.frequency.exponentialRampToValueAtTime(acerto ? 92 : 1800 + nota, a + duracao * 0.8);
  volume.gain.setValueAtTime(0.001, a);
  volume.gain.exponentialRampToValueAtTime(s.cfg.sfx * (portal ? 0.37 : acerto ? 0.33 : 0.14) + 0.001, a + (acerto ? 0.016 : 0.12));
  volume.gain.exponentialRampToValueAtTime(0.001, a + duracao);
  fonte.connect(faixa).connect(volume).connect(AC.destination);
  fonte.start(a);
  fonte.stop(a + duracao);
  const desce = acerto && tipo !== "travessia";
  som(nota * (desce ? 0.72 : 0.66), duracao, metal ? "triangle" : "sine", s.cfg.sfx * 0.68, nota * (desce ? 0.23 : 1.85));
  if (portal || (acerto && !metal))
    som(nota * 0.41, duracao * 0.94, "sine", s.cfg.sfx * 0.69, nota * 0.17);
}
