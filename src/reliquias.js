import { ENTIDADES } from "./entidades-catalogo.js";
import { leituraDePoder } from "./progression.js";
import { energiaMax } from "./player.js";
import { somVFX } from "./audio.js";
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

export function registroEntidade(id) {
  if (id === "varkel" && temVestigio()) {
    return { nome: s.sistema.entidades.varkel?.nome, grau: s.sistema.vestigioGrau };
  }
  return s.sistema.entidades[id];
}

export const nomeEntidade = id => registroEntidade(id)?.nome || ENTIDADES[id].nome;
export const custoEvolucao = id => 4 + 3 * (registroEntidade(id)?.grau ?? 0);
export const custoVestigio = () => custoEvolucao("varkel");
export const desenvolverVestigio = () => evoluirEntidade("varkel");

export function evoluirEntidade(id) {
  const registro = registroEntidade(id);
  const custo = custoEvolucao(id);
  if (!registro || registro.grau >= 3 || s.sistema.sigilos < custo) return false;
  s.sistema.sigilos -= custo;
  if (id === "varkel") s.sistema.vestigioGrau++;
  else registro.grau++;
  salvar();
  return true;
}

export function nomearEntidade(id, nome) {
  const registro = registroEntidade(id);
  if (!registro) return false;
  s.sistema.entidades[id] = { ...registro, nome: nome.trim().slice(0, 24) };
  const ativa = runtime.invocacoes.find(a => a.entidade === id);
  if (ativa) ativa.n = nomeEntidade(id);
  salvar();
  return true;
}

export function observarEssencia(monstro) {
  const id = monstro.essencia;
  if (!s.segundoDespertar || !s.sistema.manifesto || !Object.hasOwn(ENTIDADES, id) ||
      registroEntidade(id) || runtime.ecosCaptura[id]) return;
  const proporcao = leituraDePoder() / (monstro.max * .48 + monstro.dano * 5);
  const base = ENTIDADES[id].raro ? .10 : monstro.chefe ? .18 : .23;
  const chance = Math.min(ENTIDADES[id].raro ? .45 : .85, Math.max(.08, base + .27 * proporcao));
  runtime.ecosCaptura[id] = { chance };
  efeitoCombate("pulso", monstro.x, monstro.y - 8, 38, 0, .82);
  notificar("habilidade", `Eco de ${ENTIDADES[id].nome} detectado · Exército no Sistema.`);
}

export function extrairEssencia(id, sortear = Math.random) {
  const eco = runtime.ecosCaptura[id];
  if (!eco || !runtime.ativo || registroEntidade(id)) return false;
  delete runtime.ecosCaptura[id];
  const h = runtime.h;
  const tema = ENTIDADES[id];
  runtime.efeitos.push({ tecelagem: [h.x, h.y - 14, tema.cor, false], t: .89 });
  efeitoCombate("pulso", h.x, h.y - 14, 57, h.ang, .71);
  const sucesso = sortear() < eco.chance;
  somVFX("pulso", sucesso ? 264 : 128, "impacto");
  if (sucesso) {
    s.sistema.entidades[id] = { nome: "", grau: 0 };
    salvar();
  }
  notificar(sucesso ? "recompensa" : "geral", sucesso
    ? `${ENTIDADES[id].nome} agora responde à sua assinatura.`
    : "O eco se desfez. Uma nova criatura elegível pode deixar outro eco.");
  return sucesso;
}

export function limiteInvocacoes() {
  const poder = leituraDePoder(), mana = energiaMax();
  return 1 + Number(poder >= 280 && mana >= 82) + Number(poder >= 430 && mana >= 120);
}

export function podeInvocar(id) {
  const h = runtime.h;
  const perfil = ENTIDADES[id];
  return Boolean(perfil && registroEntidade(id) && runtime.ativo && !runtime.treino &&
    runtime.provaAtiva?.tipo !== "individual" && h.golpe <= 0 && h.energia >= perfil.mana &&
    (runtime.recInvocacoes[id] ?? 0) <= performance.now() &&
    runtime.invocacoes.length < limiteInvocacoes() &&
    !runtime.invocacoes.some(a => a.entidade === id));
}

export function invocarEntidade(id) {
  if (!podeInvocar(id)) return false;
  const h = runtime.h;
  const perfil = ENTIDADES[id], { grau } = registroEntidade(id);
  h.energia -= perfil.mana;
  runtime.recInvocacoes[id] = performance.now() + 36_000;
  runtime.invocacoes.push({
    entidade: id, n: nomeEntidade(id), x: h.x, y: h.y,
    ang: h.ang, golpe: 0, anda: 0, cd: .5, funcao: perfil.funcao,
    duracao: 12 + grau * 2, opacidade: .82, grau, comandante: Boolean(perfil.comando && grau === 3),
  });
  runtime.efeitos.push({ tecelagem: [h.x,h.y - 10,perfil.cor,false], t: .9 });
  efeitoCombate("pulso", h.x, h.y - 10, perfil.raro ? 79 : 56, h.ang, .83);
  somVFX("pulso", perfil.raro ? 332 : 224, "preparacao");
  return true;
}

export function dispensarEntidade(id) {
  const i = runtime.invocacoes.findIndex(a => a.entidade === id);
  if (i < 0) return false;
  dissiparEntidade(runtime.invocacoes[i]);
  runtime.invocacoes.splice(i, 1);
  return true;
}

export function dissiparEntidade(a) {
  runtime.efeitos.push({ tecelagem: [a.x, a.y - 11, ENTIDADES[a.entidade].cor, true], t: .64 });
}
export function preferirEntidade(id) {
  if (!registroEntidade(id)) return false;
  s.sistema.entidadePreferida = id;
  salvar();
  return true;
}

export function invocarVestigio() {
  const preferida = s.sistema.entidadePreferida;
  const id = podeInvocar(preferida) ? preferida : Object.keys(ENTIDADES).find(podeInvocar);
  return id ? invocarEntidade(id) : false;
}
