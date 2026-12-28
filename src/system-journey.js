import { menu } from "./interface.js";
import { s, salvar } from "./save.js";
import { runtime } from "./runtime.js";
import { vozDoSistema, avisar, notificar } from "./sistema.js";
import { TITULOS_SISTEMA } from "./system-state.js";
import { faiscas } from "./effects.js";
import { vidaMax } from "./player.js";

export const CAPITULOS = [
  {
    nome: "I · O registro de Veyr",
    texto:
      "Seren: «Todo caçador recebe um nome no arquivo. O que você fará com ele começa do lado de fora.»",
    objetivo: "Emita sua licença na recepção da Associação.",
  },
  {
    nome: "II · O sino sem corda",
    texto:
      "Auren: «Há sinos gravados no sepulcro. Nenhum tem corda. Se ouvir um, volte pelo portal.»",
    objetivo:
      "Enfrente o guardião da Cripta registrada ou conclua a primeira incursão.",
  },
  {
    nome: "III · O arquivo impossível",
    texto:
      "Voz do Intervalo: «Você foi registrado duas vezes. Uma delas aconteceu amanhã. Traga-me o que falta entre as duas entradas.»",
    objetivo:
      "Conclua a primeira Fenda após ouvir a voz e abra o painel privado.",
  },
  {
    nome: "IV · Duas margens",
    texto:
      "Auren: «Os selos concordam em tudo, exceto na data da sua chegada.» A voz marca um segundo portal atrás do primeiro.",
    objetivo:
      "Use uma Chave Bifurcada e atravesse as duas câmaras na mesma incursão.",
  },
  {
    nome: "Epílogo · A linha apagada",
    texto:
      "Seren encontra um espaço vazio entre os registros de Veyr. Sua licença agora reflete uma data que o arquivo da Associação nunca gravou.",
    objetivo:
      "O capítulo de abertura está concluído. A Vigília e as tarefas do Sistema continuam disponíveis.",
  },
];

export const grauPratica = (id) =>
  Math.min(5, Math.floor((s.sistema.usos[id] ?? 0) / 10));
export const bonusTitulo = (campo) =>
  TITULOS_SISTEMA[s.sistema.titulo]?.[campo] ?? 0;

export function sincronizarCampanha() {
  if (s.registroCacador && s.sistema.capitulo === 0) {
    s.sistema.capitulo = 1;
    avisar(
      "mundo",
      "Registro validado · Auren recomenda sua primeira incursão.",
    );
    salvar();
  }
}

function manifestar() {
  const sistema = s.sistema;
  if (sistema.manifesto || !s.registroCacador) return;
  sistema.manifesto = true;
  sistema.capitulo = 2;
  vozDoSistema(
    "A segunda inscrição se abriu. Eu conheço a data do seu próximo retorno.",
    true,
  );
  faiscas(runtime.h.x, runtime.h.y - 22, "#a897ff", 48, 145);
  if (s.exploracao?.fendaOculta) descobrirPassagem();
  salvar();
  menu();
}

export function premiarSistema({
  ecos = 0,
  sigilos = 0,
  pontos = 0,
  cura = 0,
} = {}) {
  const sistema = s.sistema;
  const ressonancia = Math.floor(sistema.ecos / 20);
  sistema.ecos += ecos;
  sistema.sigilos += sigilos;
  s.pts += pontos;
  if (cura && runtime.h.vida > 0)
    runtime.h.vida = Math.min(
      vidaMax(),
      runtime.h.vida + Math.ceil(vidaMax() * cura),
    );
  if (pontos)
    notificar(
      "atributo",
      `+${pontos} ponto(s) de atributos · ${s.pts} livres.`,
    );
  if (Math.floor(sistema.ecos / 20) > ressonancia)
    notificar(
      "evolucao",
      `Ressonância ${1 + Math.floor(sistema.ecos / 20)} · sua assinatura mudou.`,
      { nivel: "importante" },
    );
}

function marcar(
  id,
  texto,
  premio,
  titulo,
  categoria = titulo ? "titulo" : "condicao",
) {
  const sistema = s.sistema;
  if (!sistema.manifesto || sistema.marcas[id]) return false;
  sistema.marcas[id] = true;
  if (titulo) sistema.titulos.push(titulo);
  premiarSistema(premio);
  notificar(categoria, texto, {
    nivel: id === "ressonancia" ? "cinema" : "importante",
  });
  salvar();
  return true;
}

export function observarDerrota(monstro, rankFenda, rankOficial, nome) {
  if (monstro.chefe)
    notificar("chefe", `${nome} foi derrotado. O selo se enfraqueceu.`);
  if (monstro.chefe) manifestar();
  if (!s.sistema.manifesto) return;
  if (
    monstro.vida <= 0 &&
    runtime.h.vida > 0 &&
    runtime.h.vida <= vidaMax() * 0.22
  ) {
    marcar(
      "limiar",
      "Você manteve o pulso. Título recebido: Sobrevivente do Limiar (+3 defesa).",
      { ecos: 10, sigilos: 3, pontos: 1, cura: 0.3 },
      "limiar",
    );
  }
  if (monstro.chefe && rankFenda > rankOficial) {
    if (
      marcar(
        "superior",
        "A assinatura do guardião excedia a sua. Uma Chave Bifurcada foi recuperada.",
        { ecos: 14, sigilos: 5 },
      )
    ) {
      s.sistema.chaves.dupla = Math.min(99, s.sistema.chaves.dupla + 1);
      salvar();
    }
  }
}

export function descobrirPassagem() {
  if (
    marcar(
      "passagem",
      "A passagem que você encontrou estava fora do registro. Fragmento de memória armazenado.",
      { ecos: 12, sigilos: 4 },
      undefined,
      "descoberta",
    )
  ) {
    s.sistema.memoria++;
    salvar();
  }
}

export function registrarPratica(id) {
  const sistema = s.sistema;
  if (runtime.treino || !sistema.manifesto || sistema.usos[id] >= 50) return;
  sistema.usos[id]++;
  if (sistema.usos[id] % 10 === 0) {
    notificar(
      "pratica",
      `O gesto se tornou memória. Nível de prática ${grauPratica(id)} desbloqueado.`,
    );
    marcar(
      "ressonancia",
      "Ressonância recuperada · Pulso do Intervalo disponível na barra (Y).",
      { ecos: 8, pontos: 1 },
      undefined,
      "habilidade",
    );
  }
  salvar();
}

export function concluirCapitulo() {
  const sistema = s.sistema;
  if (sistema.capitulo < 2) manifestar();
  if (sistema.capitulo !== 2) return;
  sistema.capitulo = 3;
  sistema.chaves.dupla = Math.min(99, sistema.chaves.dupla + 1);
  premiarSistema({ ecos: 15, sigilos: 6, pontos: 2, cura: 1 });
  vozDoSistema(
    "Capítulo III · O Sistema abriu o Arquivo Intervalar. Uma passagem dupla aguarda sua chave.",
    true,
  );
  salvar();
}

export function premiarProva(tipo) {
  const sistema = s.sistema;
  if (tipo === "dupla") {
    if (sistema.capitulo === 3) sistema.capitulo = 4;
    marcar(
      "dupla",
      "As duas inscrições coincidem. Título recebido: Testemunha do Intervalo (+4 ataque).",
      { ecos: 20, sigilos: 8, pontos: 2 },
      "testemunha",
    );
  }
  if (tipo === "vigilia") {
    marcar(
      "vigilia",
      "O silêncio não tomou a câmara. Título recebido: Vigia do Silêncio (+5 defesa).",
      { ecos: 15, sigilos: 6, pontos: 1 },
      "vigilia",
    );
  }
  premiarSistema({ ecos: 6, sigilos: 2, cura: 1 });
}

export function alertarEmergencia(incursao) {
  const sistema = s.sistema;
  if (!sistema.manifesto || sistema.emergencia === incursao.id) return;
  sistema.emergencia = incursao.id;
  notificar("emergencia", "A rua de Veyr perdeu a própria assinatura.", {
    nivel: "importante",
    detalhe:
      "Contenha a ruptura pela Central de Incursões. Recompensa: 8 ecos, 4 Créditos do Sistema e vitalidade. Sem penalidade por recusa.",
  });
}

export function resolverEmergencia(incursao) {
  if (!incursao || s.sistema.emergencia !== incursao.id) return;
  s.sistema.emergencia = 0;
  premiarSistema({ ecos: 8, sigilos: 4, cura: 1 });
  notificar("concluida", "Emergência encerrada. A rua voltou ao registro.");
  notificar("recompensa", "Ruptura contida · 8 ecos, 4 Créditos do Sistema e vitalidade.");
}

export function observarRetorno() {
  if (!runtime.guardiaoDerrotado || runtime.pocoesFenda || runtime.provaAtiva)
    return;
  marcar(
    "pulsoInteiro",
    "Condição oculta · você fechou uma Fenda sem beber poções.",
    { ecos: 7, sigilos: 2 },
  );
}
