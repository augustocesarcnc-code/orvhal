import { ENTIDADES, normalizarEntidades } from "./entidades-catalogo.js";
import { EVENTOS } from "./system-events.js";
import { CLASSES } from "./catalogs.js";

const numero = (valor, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(valor) && valor >= 0 ? Math.min(valor, max) : 0;

export const TITULOS_SISTEMA = {
  limiar: { nome: "Sobrevivente do Limiar", defesa: 3, ataque: 0 },
  testemunha: { nome: "Testemunha do Intervalo", defesa: 0, ataque: 4 },
  vigilia: { nome: "Vigia do Silêncio", defesa: 5, ataque: 0 },
};

export function migrarSistema(fonte = {}) {
  fonte = fonte ?? {};
  const titulos = Array.isArray(fonte.titulos)
    ? [
        ...new Set(
          fonte.titulos.filter((id) => Object.hasOwn(TITULOS_SISTEMA, id)),
        ),
      ]
    : [];
  const diario = fonte.diario;
  return {
    capitulo: numero(fonte.capitulo, 4),
    manifesto: fonte.manifesto === true,
    ecos: numero(fonte.ecos),
    sigilos: numero(fonte.sigilos),
    egide: fonte.egide === true,
    entidades: normalizarEntidades(fonte.entidades),
    entidadePreferida: Object.hasOwn(ENTIDADES, fonte.entidadePreferida) ? fonte.entidadePreferida : null,
    vestigioGrau: numero(fonte.vestigioGrau, 3),
    penalidade: fonte.penalidade === true,
    evolucoes: Array.isArray(fonte.evolucoes)
      ? [...new Set(fonte.evolucoes.filter((id) => Object.hasOwn(CLASSES, id)))]
      : [],
    talentos: Object.fromEntries(Object.keys(CLASSES).map(id => [id, numero(fonte.talentos?.[id], 3)])),
    avancadaDia: typeof fonte.avancadaDia === "string" ? fonte.avancadaDia.slice(0, 32) : "",
    concordancia: fonte.concordancia === true,
    camaraNivel: numero(fonte.camaraNivel, 3),
    chaves: {
      dupla: numero(fonte.chaves?.dupla, 99),
      vigilia: numero(fonte.chaves?.vigilia, 99),
    },
    memoria: numero(fonte.memoria, 99),
    titulos,
    titulo: titulos.includes(fonte.titulo) ? fonte.titulo : null,
    marcas: Object.fromEntries(
      [
        "limiar",
        "superior",
        "passagem",
        "ressonancia",
        "vigilia",
        "dupla",
        "pulsoInteiro",
        "testemunha",
        "testemunhaLiberta",
      ].map((id) => [id, fonte.marcas?.[id] === true]),
    ),
    usos: Array.from({ length: 7 }, (_, i) => numero(fonte.usos?.[i], 50)),
    ramos: Array.isArray(fonte.ramos)
      ? [...new Set(fonte.ramos.filter((id) => Object.hasOwn(CLASSES, id)))]
      : [],
    diario:
      typeof diario?.dia === "string"
        ? {
            dia: diario.dia,
            concluido: diario.concluido === true,
            pronta: diario.pronta === true,
          }
        : null,
    emergencia: numero(fonte.emergencia),
    ocorrencia:
      typeof fonte.ocorrencia?.dia === "string" &&
      typeof fonte.ocorrencia.nome === "string" &&
      ["ativa", "pronta", "encerrada", "recebida"].includes(
        fonte.ocorrencia.fase,
      )
        ? {
            nome: fonte.ocorrencia.nome.slice(0, 80),
            dia: fonte.ocorrencia.dia,
            fase: fonte.ocorrencia.fase,
            limite: numero(fonte.ocorrencia.limite, 120),
            avancada: fonte.ocorrencia.avancada === true,
          }
        : null,
    prova: ["dupla", "vigilia", "classe", "penalidade", "evolucao", "individual"].includes(fonte.prova?.tipo)
      ? {
          tipo: fonte.prova.tipo,
          prazo: numero(fonte.prova.prazo),
          alvo: typeof fonte.prova.alvo === "string" ? fonte.prova.alvo : "",
        }
      : null,
    historico: Array.isArray(fonte.historico)
      ? fonte.historico
          .filter(
            (n) => typeof n?.texto === "string" && Number.isFinite(n.quando),
          )
          .slice(0, 60)
          .map((n) => ({
            texto: n.texto.slice(0, 240),
            quando: n.quando,
            categoria: Object.hasOwn(EVENTOS, n.categoria)
              ? n.categoria
              : "geral",
            quantidade: numero(n.quantidade, 9999) || 1,
            lida: n.lida !== false,
            grupo:
              typeof n.grupo === "string"
                ? n.grupo.slice(0, 240)
                : n.texto.slice(0, 240),
          }))
      : [],
  };
}
