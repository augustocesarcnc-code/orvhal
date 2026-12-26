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
