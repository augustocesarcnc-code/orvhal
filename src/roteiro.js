import { provaDeOndas } from "./system-trials.js";
import { runtime } from "./runtime.js";
import { s, salvar } from "./save.js";
import { chamar, concluirFenda } from "./dungeons.js";
import { sfx } from "./audio.js";

export const criptaSalas = [
  { nome: "Vestíbulo das Vigílias", x: 600, y: 589, entrada: 690 },
  { nome: "Galeria dos Esquecidos", x: 226, y: 411, entrada: 500 },
  { nome: "Ossuário dos Exilados", x: 970, y: 412, entrada: 449 },
  { nome: "Sepulcro do Rei Ossário", x: 600, y: 197, entrada: 260 },
];

export const pertoDo = (o, raio) =>
  Math.hypot(runtime.h.x - o.x, runtime.h.y - o.y) < raio;
const tesouro = { x: 1023, y: 411 };
const saida = { x: 600, y: 142 };

export const salasAtuais = () => runtime.campoFenda?.roteiro ?? criptaSalas;
export const saidaAtual = () => runtime.campoFenda?.saida ?? saida;
export const bauAtual = () => runtime.campoFenda?.tesouro ?? tesouro;

export function guiaCripta() {
  if (runtime.saidaCripta) return saidaAtual();
  if (runtime.ms.length) return null;
  if (provaDeOndas(runtime.provaAtiva?.tipo)) return null;
  const sala = salasAtuais()[runtime.onda];
  if (!sala) return null;
  if (runtime.campoFenda) return sala;
  if (runtime.onda === 1 && runtime.h.y > 434) return { x: 600, y: 409 };
  if (runtime.onda === 2 && runtime.h.x < 458) return { x: 510, y: 413 };
  if (runtime.onda === 3 && (runtime.h.x < 468 || runtime.h.x > 732))
    return { x: 600, y: 414 };
  return sala;
}

export function avancarCripta() {
  if (!runtime.criptaNova || runtime.ms.length ||
      (provaDeOndas(runtime.provaAtiva?.tipo) && !runtime.saidaCripta)) return;
  if (runtime.saidaCripta) {
    if (runtime.auto && pertoDo(saidaAtual(), 44)) concluirFenda();
    return;
  }
  const sala = salasAtuais()[runtime.onda];
  if (sala && pertoDo(sala, 97) && runtime.h.y <= sala.entrada) {
    chamar();
    runtime.faixa = { txt: sala.nome, t: 2 };
  } else if (runtime.onda === 4) {
    runtime.saidaCripta = true;
    runtime.faixa = {
      txt: "Guardião derrotado · portal de saída aberto",
      t: 3,
    };
  }
}

export function acaoCripta() {
  if (!runtime.criptaNova) return null;
  if (runtime.saidaCripta && pertoDo(saidaAtual(), 48))
    return {
      rotulo:
        runtime.provaAtiva?.tipo === "dupla" && runtime.provaAtiva.etapa === 1
          ? "Atravessar para a segunda margem"
          : "Atravessar portal de saída",
      executar: concluirFenda,
    };
  if (!s.fendaRubra && !runtime.bauCripta && runtime.onda >= 3 && pertoDo(bauAtual(), 44))
    return {
      rotulo: "Abrir baú da passagem lateral",
      executar() {
        runtime.bauCripta = true;
        s.cristaisMana += 24;
        s.pocoes++;
        runtime.faixa = { txt: "Baú dos Exilados · 24 Cristais de Mana e uma poção", t: 3 };
        sfx(290, 0.25, "triangle", 740);
        salvar();
      },
    };
  return null;
}

export function pontosCripta() {
  if (!runtime.criptaNova) return [];
  if (runtime.saidaCripta) return [{ ...saidaAtual(), cor: "#85e3ff" }];
  if (!s.fendaRubra && runtime.onda >= 3 && !runtime.bauCripta)
    return [{ ...bauAtual(), cor: "#dfb479" }];
  const alvo = guiaCripta();
  return alvo ? [{ ...alvo, cor: "#99aaf2" }] : [];
}
