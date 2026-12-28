import { alterarMaterial } from "./materiais.js";
import { efeitoCombate } from "./combat-motion.js";
import { notificar } from "./sistema.js";
import { runtime } from "./runtime.js";
import { s, salvar } from "./save.js";

export function aprenderEgide() {
  if (!s.sistema.manifesto || s.sistema.egide || !alterarMaterial("runa", -1)) return false;
  s.sistema.egide = true;
  notificar("habilidade", "Pedra Rúnica absorvida · Égide Rúnica disponível em K.");
  salvar();
  return true;
}

export function usarEgide() {
  const h = runtime.h;
  if (!s.sistema.egide || !runtime.ativo || runtime.treino || h.golpe > 0 ||
      h.energia < 22 || (h.egideEm ?? 0) > performance.now()) return false;
  h.energia -= 22;
  h.egideEm = performance.now() + 15_000;
  runtime.barreira = Math.max(runtime.barreira, 2.8);
  efeitoCombate("escudo", h.x, h.y - 12, 50, h.ang, .75);
  return true;
}

export const temVestigio = () => Boolean(s.segundoDespertar && s.rotasRubras);
export const custoVestigio = () => 4 + 3 * s.sistema.vestigioGrau;

export function desenvolverVestigio() {
  const sistema = s.sistema;
  const custo = custoVestigio();
  if (!temVestigio() || sistema.vestigioGrau >= 3 || sistema.sigilos < custo) return false;
  sistema.sigilos -= custo;
  sistema.vestigioGrau++;
  salvar();
  return true;
}

export function invocarVestigio() {
  const h = runtime.h;
  if (!temVestigio() || !runtime.ativo || runtime.treino || h.golpe > 0 || runtime.vestigio ||
      h.energia < 25 || (h.vestigioEm ?? 0) > performance.now()) return false;
  h.energia -= 25;
  h.vestigioEm = performance.now() + 36_000;
  runtime.vestigio = {
    n: "Vestígio de Varkel", vestigio: true, x: h.x, y: h.y,
    ang: h.ang, golpe: 0, anda: 0, cd: .5,
    duracao: 12 + s.sistema.vestigioGrau * 2, opacidade: .72,
  };
  efeitoCombate("pulso", h.x, h.y - 7, 50, h.ang, .7);
  return true;
}
